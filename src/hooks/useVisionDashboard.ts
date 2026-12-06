/**
 * Onda 216 — Liga a tela à câmera: painel de visão para uma câmera só.
 *
 * Junta as peças prontas (Ondas 210-215) num contrato que o monitor usa:
 *  - recebe a fonte de imagem que o player publica (`useCameraFrameTap`);
 *  - monta a câmera observada com detecção facial (Onda 215);
 *  - roda o ciclo e devolve frota, livro de métricas e instante do ciclo.
 *
 * DECISÕES
 *  D1 — Sem quadro recente a câmera não é observada: o painel diz "sem
 *       leitura", nunca "saudável" para uma câmera que não entregou pixel (F2
 *       da Onda 209).
 *  D2 — O `cameraId` é a única dependência da montagem: trocar de câmera
 *       recomeça o pipeline limpo, sem herdar quarentena de outra câmera.
 *  D3 — A montagem é memorizada sobre `cameraId`; o `FonteDeDecodificacao`
 *       lê sempre o quadro mais novo através de uma referência.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useVisionFleetCycles, type CameraObservada } from '@/hooks/useVisionFleetCycles';
import type { QuadroCapturado } from '@/hooks/useCameraFrameTap';
import { montarCameraObservada, type FonteDeDecodificacao } from '@/lib/vision/cameraObservada';
import type { CameraPipelineInput } from '@/lib/vision/pipelineFleet';
import type { FleetMetricsView, MetricsLedger } from '@/lib/vision/pipelineMetrics';

export interface UseVisionDashboardOptions {
  readonly cameraId: string;
  /** Leitor do último quadro publicado pelo player (T2 da Onda 216). */
  readonly lerQuadro: () => QuadroCapturado | null;
  /** Liga o laço automático. Desligado, a tela mostra só o primeiro ciclo. */
  readonly ativo?: boolean;
  readonly intervaloMs?: number;
}

export interface UseVisionDashboardResult {
  readonly inputs: readonly CameraPipelineInput[];
  readonly metricas: FleetMetricsView;
  readonly ledger: MetricsLedger;
  readonly ultimoCicloMs: number | null;
}

/**
 * Fonte que entrega o quadro do player ao ciclo. O `capturar` só devolve algo
 * quando o player publicou um quadro dentro da validade.
 */
function fonteDoPlayer(lerQuadro: () => QuadroCapturado | null): FonteDeDecodificacao {
  return {
    capturar: () => {
      const quadro = lerQuadro();
      if (!quadro) return null;
      return { imagem: quadro.imagem, largura: quadro.largura, altura: quadro.altura };
    },
  };
}

export function useVisionDashboard(opcoes: UseVisionDashboardOptions): UseVisionDashboardResult {
  const { cameraId, lerQuadro, ativo = true, intervaloMs = 1_000 } = opcoes;
  const lerRef = useRef(lerQuadro);
  lerRef.current = lerQuadro;
  const [ultimoCicloMs, setUltimoCicloMs] = useState<number | null>(null);

  const camera = useMemo<CameraObservada>(
    () =>
      montarCameraObservada({
        cameraId,
        fonte: fonteDoPlayer(() => lerRef.current()),
        agora: () => Date.now(),
      }),
    [cameraId]
  );

  const cameras = useMemo(() => [camera], [camera]);

  /* D4 — o carimbo do último ciclo é o que a tela mostra de "quão fresco". */
  const ciclo = useVisionFleetCycles({
    cameras,
    intervaloMs: ativo ? intervaloMs : 0,
    agora: Date.now,
  });

  const rodarCiclo = ciclo.rodarCiclo;
  useEffect(() => {
    if (!ativo || intervaloMs <= 0) return undefined;
    const id = window.setInterval(() => setUltimoCicloMs(Date.now()), intervaloMs);
    return () => window.clearInterval(id);
  }, [ativo, intervaloMs, cameras, rodarCiclo]);

  return {
    inputs: ciclo.inputs,
    metricas: ciclo.metricas,
    ledger: ciclo.ledger,
    ultimoCicloMs,
  };
}
