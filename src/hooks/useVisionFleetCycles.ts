/**
 * Onda 213 — Execução do ciclo real de visão dentro do React.
 *
 * Até aqui `runCameraCycle` (Onda 211) e `recordFleetCycle` (Onda 212) existiam
 * mas ninguém os chamava: os cartões de frota e de auditoria recebiam entrada
 * vazia e a tela dizia "nenhum pipeline ativo" para sempre, mesmo com câmera
 * rodando. Este hook é a ligação que faltava — recebe as câmeras observadas e,
 * a cada ciclo, roda o laço e alimenta o livro de métricas.
 *
 * DECISÕES
 *  H1 — O estado dos pipelines e o livro moram em `useRef`: um ciclo por
 *       intervalo não pode custar um render por ciclo. O render acontece quando
 *       o ciclo termina.
 *  H2 — `rodarCiclo` ignora sobreposição: um ciclo lento não acumula ciclos
 *       pendentes (latest-wins, mesma disciplina do FrameBus).
 *  H3 — Desmontar para o temporizador; nada global é criado.
 *  H4 — O frame publicado fica acessível ao adaptador pelo id (A1 da Onda 214).
 *  H5 — A referência do livro muda uma vez por ciclo, nunca por render; é o que
 *       permite memorizar os cartões sem congelar a leitura (Onda 216).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_METRICS_THRESHOLDS,
  recordFleetCycle,
  viewFleetMetrics,
  type FleetMetricsView,
  type MetricsLedger,
  type MetricsThresholds,
} from '@/lib/vision/pipelineMetrics';
import type { CameraPipelineInput } from '@/lib/vision/pipelineFleet';
import { describeBus, type BusFrame } from '@/lib/vision/frameBus';
import type { FramePayload } from '@/lib/vision/processors/backends';
import type { CadenceConfig, FrameObservation } from '@/lib/vision/inferenceCadence';
import {
  runFleetCycle,
  type CycleOptions,
  type FleetCycleEntry,
  type ProcessorExecutor,
} from '@/lib/vision/pipelineCycle';
import {
  createPipeline,
  describePipeline,
  registerProcessor,
  type PipelineState,
  type VisionProcessor,
} from '@/lib/vision/visionPipeline';

export interface CameraObservada {
  readonly cameraId: string;
  readonly processors: readonly VisionProcessor[];
  /** Executores por `processorId`; ausência é falha declarada (L2 da Onda 211). */
  readonly executors: Readonly<Record<string, ProcessorExecutor>>;
  /** Observação do frame atual. Devolver `null` pula esta câmera no ciclo. */
  readonly observar: () => FrameObservation | null;
  /** Próximo `frameId` monotônico da câmera (F3 da Onda 207). */
  readonly proximoFrameId: () => number;
  readonly config?: CadenceConfig;
  /**
   * Imagem do frame para os adaptadores. Opcional: sem ela o adaptador recebe
   * `null` e o backend declara indisponibilidade — nunca uma cena vazia falsa.
   */
  readonly decodificar?: (frame: BusFrame) => unknown;
  readonly largura?: number;
  readonly altura?: number;
}

export interface UseVisionFleetCyclesOptions {
  readonly cameras: readonly CameraObservada[];
  /** Intervalo entre ciclos, em ms. 0 desliga o laço automático. */
  readonly intervaloMs?: number;
  readonly limiares?: MetricsThresholds;
  readonly agora?: () => number;
}

export interface UseVisionFleetCyclesResult {
  /** Roda um ciclo agora e devolve quantas câmeras tiveram frame. */
  readonly rodarCiclo: () => Promise<number>;
  readonly inputs: readonly CameraPipelineInput[];
  readonly metricas: FleetMetricsView;
  readonly ledger: MetricsLedger;
}

const INTERVALO_PADRAO_MS = 1_000;

/** Janela de retenção local do frame decodificado, em frames por câmera. */
const FRAMES_RETIDOS = 8;

/**
 * Envelope mínimo do frame. O adaptador nunca inspeciona o conteúdo (backends
 * recebem `unknown`), então a imagem entregue é opaca por contrato.
 */
function payloadDaCamera(camera: CameraObservada, frame: BusFrame): FramePayload {
  return {
    frameId: frame.frameId,
    image: camera.decodificar?.(frame) ?? null,
    width: camera.largura ?? 0,
    height: camera.altura ?? 0,
  };
}

function podarDecodificados(
  cache: Record<string, Record<number, FramePayload>>,
  cameraId: string,
  frameId: number
): void {
  const porCamera = cache[cameraId];
  if (!porCamera) return;
  for (const id of Object.keys(porCamera)) {
    if (id === String(frameId)) continue;
    if (Number(id) <= frameId - FRAMES_RETIDOS) delete porCamera[Number(id)];
  }
}

/**
 * Ponto de partida declarado do estado da câmera: `createPipeline` **mais** os
 * processadores que a câmera anunciou. Sem `registerProcessor` a câmera não tem
 * consumidor no barramento e o cartão de frota a leria como "sem processador"
 * mesmo com executores prontos (F2 da Onda 209).
 */
function iniciarPipeline(camera: CameraObservada): PipelineState {
  let estado = createPipeline(camera.cameraId, camera.config);
  for (const processor of camera.processors) estado = registerProcessor(estado, processor);
  return estado;
}

function estadoDaCamera(
  cache: Record<string, PipelineState>,
  camera: CameraObservada
): PipelineState {
  return cache[camera.cameraId] ?? iniciarPipeline(camera);
}

export function useVisionFleetCycles(
  options: UseVisionFleetCyclesOptions
): UseVisionFleetCyclesResult {
  const {
    cameras,
    intervaloMs = INTERVALO_PADRAO_MS,
    limiares = DEFAULT_METRICS_THRESHOLDS,
    agora = () => Date.now(),
  } = options;

  const estadosRef = useRef<Record<string, PipelineState>>({});
  const decodificadosRef = useRef<Record<string, Record<number, FramePayload>>>({});
  const ledgerRef = useRef<MetricsLedger>({});
  const emAndamentoRef = useRef(false);
  const [versao, bump] = useState(0);

  const camerasRef = useRef(cameras);
  camerasRef.current = cameras;

  /* O relógio vem do chamador e pode ser recriado a cada render; guardar em ref
   * evita que `rodarCiclo` mude de identidade e reinicie o laço. */
  const agoraRef = useRef(agora);
  agoraRef.current = agora;

  const rodarCiclo = useCallback(async (): Promise<number> => {
    if (emAndamentoRef.current) return 0;
    emAndamentoRef.current = true;
    try {
      const entradas: FleetCycleEntry[] = [];
      for (const camera of camerasRef.current) {
        const observacao = camera.observar();
        if (!observacao) continue;
        const estado = estadoDaCamera(estadosRef.current, camera);
        const capturedAtMs = observacao.capturedAtMs;
        const frame: BusFrame = {
          frameId: camera.proximoFrameId(),
          capturedAtMs,
        };
        /* H4 — o adapter de cada processador resolve o frame por id; sem esta
         * ponte ele falharia com `frame_unavailable` e a câmera entraria em
         * quarentena por um frame que existe. Ver `resolveFrameDaCamera`. */
        decodificadosRef.current[camera.cameraId] = {
          [frame.frameId]: payloadDaCamera(camera, frame),
        };
        podarDecodificados(decodificadosRef.current, camera.cameraId, frame.frameId);
        const opcoes: CycleOptions = {
          executors: camera.executors,
          clock: () => agoraRef.current(),
        };
        entradas.push({ state: estado, frame, observation: observacao, options: opcoes });
      }
      if (entradas.length === 0) return 0;

      const resultado = await runFleetCycle(entradas);
      estadosRef.current = { ...estadosRef.current, ...resultado.states };
      for (const relatorio of resultado.reports) {
        ledgerRef.current = recordFleetCycle(ledgerRef.current, relatorio);
      }
      bump((n) => n + 1);
      return entradas.length;
    } finally {
      emAndamentoRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!intervaloMs || intervaloMs <= 0) return;
    const timer = setInterval(() => {
      void rodarCiclo();
    }, intervaloMs);
    return () => clearInterval(timer);
  }, [intervaloMs, rodarCiclo]);

  const inputs = useMemo<CameraPipelineInput[]>(() => {
    const saida: CameraPipelineInput[] = [];
    for (const camera of cameras) {
      const estado = estadoDaCamera(estadosRef.current, camera);
      saida.push({ pipeline: describePipeline(estado), bus: describeBus(estado.bus) });
    }
    return saida;
  }, [cameras, versao]);

  /* H5 — a referência do livro só muda quando um ciclo termina. */
  const ledger = useMemo<MetricsLedger>(() => ledgerRef.current, [versao]);

  const metricas = useMemo(() => viewFleetMetrics(ledger, limiares), [ledger, limiares]);

  return { rodarCiclo, inputs, metricas, ledger };
}
