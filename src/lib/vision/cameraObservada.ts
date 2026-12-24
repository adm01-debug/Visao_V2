/**
 * Onda 215 — Da câmera cadastrada à câmera observada pelo ciclo de visão.
 *
 * As Ondas 206-214 montaram as réguas, o laço, o livro de métricas e os
 * adaptadores. Este módulo é a última milha: montar, para uma câmera, o
 * registro de processadores e o contrato que `useVisionFleetCycles` consome.
 *
 * DECISÕES
 *  O1 — Backend ausente não vira processador. `buildProcessorRegistry` já
 *       decide isso; aqui só entregamos o backend certo por câmera.
 *  O2 — Sem captura, sem frame. `observar()` devolve `null` quando não há
 *       imagem decodificável neste instante — a câmera é pulada no ciclo em vez
 *       de fabricar uma observação sem conteúdo.
 *  O3 — Um `frameId` por câmera, monotônico (F1/F3 da Onda 207).
 *  O4 — O frame publicado fica retido por id para o adaptador resolver
 *       (A1 da Onda 214); só os últimos 8 ficam, o resto é descartado.
 *  O5 — `onDegrade` é repassado ao chamador, nunca engolido.
 */

import type { CadenceConfig } from './inferenceCadence';
import type { FramePayload } from './processors/backends';
import { buildProcessorRegistry } from './processors/index';
import type { OutputSink } from './processorContract';
import { criarFaceBackend } from './cameraPipelines';
import type { CameraObservada } from '@/hooks/useVisionFleetCycles';

/** Quantos frames ficam retidos por câmera para os adaptadores. */
const FRAMES_RETIDOS = 8;

/** Uma captura viva: os pixels do frame corrente. */
export interface Captura {
  readonly imagem: unknown;
  readonly largura: number;
  readonly altura: number;
}

/** Fonte de imagem ao vivo de uma câmera. */
export interface FonteDeDecodificacao {
  /** Extrai os pixels do frame corrente. `null` = sem frame agora (O2). */
  readonly capturar: () => Captura | null;
}

export interface OpcoesCameraObservada {
  readonly cameraId: string;
  readonly fonte: FonteDeDecodificacao;
  /** Tempo real injetável — a tela passa `Date.now`, os testes passam o seu. */
  readonly agora: () => number;
  readonly config?: CadenceConfig;
  readonly onDegrade?: (evento: {
    readonly processorId: string;
    readonly frameId: number;
    readonly from: 'track' | 'identify';
    readonly to: 'track' | 'identify';
    readonly reason: string;
  }) => void;
  /** Recebe todo laudo normalizado — ponte para o livro de métricas. */
  readonly sink?: OutputSink;
}

/**
 * Monta a câmera observada com detecção facial baseada na edge `detect-faces`.
 *
 * Sem `fonte.capturar()` devolvendo imagem, nada é observado — e a tela mostra
 * "sem leitura", jamais uma câmera "saudável" que nunca viu um pixel.
 */
export function montarCameraObservada(opcoes: OpcoesCameraObservada): CameraObservada {
  const { cameraId, fonte, agora } = opcoes;
  const retidos = new Map<number, FramePayload>();
  let capturaAtual: Captura | null = null;
  let ultimoFrameId = 0;

  const registro = buildProcessorRegistry(
    { face: criarFaceBackend() },
    {
      cameraId,
      clock: agora,
      /* O4 — o envelope é montado aqui mesmo, no instante da publicação. */
      resolveFrame: (frameId) => retidos.get(frameId) ?? null,
      onDegrade: opcoes.onDegrade,
      sink: opcoes.sink,
    }
  );

  const podar = (frameId: number) => {
    for (const id of [...retidos.keys()]) {
      if (id <= frameId - FRAMES_RETIDOS) retidos.delete(id);
    }
  };

  return {
    cameraId,
    processors: registro.processors,
    executors: registro.executors,
    config: opcoes.config,
    observar: () => {
      const captura = fonte.capturar();
      if (!captura || captura.imagem === null || captura.imagem === undefined) return null;
      capturaAtual = captura;
      return {
        capturedAtMs: agora(),
        hasActivity: true,
        trackId: null,
        trackEverIdentified: false,
      };
    },
    proximoFrameId: () => {
      const frameId = ++ultimoFrameId;
      if (capturaAtual) {
        retidos.set(frameId, {
          frameId,
          image: capturaAtual.imagem,
          width: capturaAtual.largura,
          height: capturaAtual.altura,
        });
        podar(frameId);
      }
      return frameId;
    },
  };
}
