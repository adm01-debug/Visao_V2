/**
 * Onda 216 — Torna a imagem que já está na tela legível para o pipeline.
 *
 * O ciclo de visão (Ondas 207-215) precisa de pixels, mas nenhuma tela
 * armazenava o último quadro: cada cartão capturava na hora, sob demanda, e
 * o quadro morria. Este hook guarda apenas a referência do último quadro
 * capturado pelo próprio player e a repassa a quem pedir — sem cópia, sem
 * `console`, sem persistência. Quando o registro vence, ele é esquecido.
 *
 * DECISÕES
 *  T1 — O player é quem captura (já tem máscara, canvas e política de
 *       redação); este hook não captura nada por conta própria.
 *  T2 — Quadro velho é ausência: passado `validadeMs`, `ultima()` devolve
 *       `null`. Uma análise sobre imagem de dois minutos atrás seria mentira.
 *  T3 — Nada sai do registro em desmontar.
 */

import { useCallback, useRef } from 'react';

export interface QuadroCapturado {
  /** Data URL do quadro, já redigido conforme a política do player. */
  readonly imagem: string;
  readonly largura: number;
  readonly altura: number;
  readonly capturadoEmMs: number;
}

export interface UseCameraFrameTapResult {
  /** Chamado pelo player a cada quadro; sobrescreve o anterior. */
  readonly publicar: (imagem: string, largura?: number, altura?: number) => void;
  /** Último quadro válido, ou `null` quando não há quadro recente (T2). */
  readonly ultima: () => QuadroCapturado | null;
}

export const VALIDADE_QUADRO_PADRAO_MS = 5_000;

export function useCameraFrameTap(validadeMs = VALIDADE_QUADRO_PADRAO_MS): UseCameraFrameTapResult {
  const quadroRef = useRef<QuadroCapturado | null>(null);

  const publicar = useCallback((imagem: string, largura?: number, altura?: number) => {
    if (!imagem || !imagem.startsWith('data:image/')) return;
    quadroRef.current = {
      imagem,
      largura: largura ?? 0,
      altura: altura ?? 0,
      capturadoEmMs: Date.now(),
    };
  }, []);

  const ultima = useCallback((): QuadroCapturado | null => {
    const quadro = quadroRef.current;
    if (!quadro) return null;
    if (Date.now() - quadro.capturadoEmMs > validadeMs) return null;
    return quadro;
  }, [validadeMs]);

  return { publicar, ultima };
}
