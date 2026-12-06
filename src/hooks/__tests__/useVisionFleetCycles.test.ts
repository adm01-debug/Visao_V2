import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FrameObservation } from '@/lib/vision/inferenceCadence';
import type { ProcessorExecutor } from '@/lib/vision/pipelineCycle';
import { DEFAULT_PROCESSOR, type VisionProcessor } from '@/lib/vision/visionPipeline';
import { useVisionFleetCycles, type CameraObservada } from '@/hooks/useVisionFleetCycles';

const PROCESSOR: VisionProcessor = {
  ...DEFAULT_PROCESSOR,
  id: 'tracker',
  capabilities: ['track'],
};

function camera(cameraId: string, overrides: Partial<CameraObservada> = {}): CameraObservada {
  let frameId = 0;
  return {
    cameraId,
    processors: [PROCESSOR],
    executors: { tracker: (() => undefined) as ProcessorExecutor },
    observar: (): FrameObservation => ({
      capturedAtMs: Date.now(),
      hasActivity: true,
      trackId: null,
      trackEverIdentified: false,
    }),
    proximoFrameId: () => ++frameId,
    ...overrides,
  };
}

describe('useVisionFleetCycles', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it('roda o ciclo e alimenta o livro de métricas', async () => {
    const cameraObservada = camera('cam-1');
    const { result } = renderHook(() =>
      useVisionFleetCycles({ cameras: [cameraObservada], intervaloMs: 0 })
    );

    let rodadas = 0;
    await act(async () => {
      rodadas = await result.current.rodarCiclo();
    });

    expect(rodadas).toBe(1);
    expect(result.current.metricas.cameras.map((c) => c.cameraId)).toEqual(['cam-1']);
  });

  it('declara o processador da câmera mesmo antes do primeiro ciclo', () => {
    const { result } = renderHook(() =>
      useVisionFleetCycles({ cameras: [camera('cam-1')], intervaloMs: 0 })
    );
    expect(result.current.inputs[0]?.pipeline.processors).toHaveLength(1);
  });

  it('câmera sem observação é pulada, não contada como ciclo', async () => {
    const { result } = renderHook(() =>
      useVisionFleetCycles({
        cameras: [camera('cam-1', { observar: () => null })],
        intervaloMs: 0,
      })
    );
    let rodadas = -1;
    await act(async () => {
      rodadas = await result.current.rodarCiclo();
    });
    expect(rodadas).toBe(0);
  });

  it('ciclos sobrepostos são descartados (latest-wins)', async () => {
    const execucoes: number[] = [];
    const lenta = camera('cam-1', {
      executors: {
        tracker: () =>
          new Promise<void>((resolve) => {
            execucoes.push(1);
            setTimeout(resolve, 50);
          }),
      },
    });
    const { result } = renderHook(() => useVisionFleetCycles({ cameras: [lenta], intervaloMs: 0 }));

    await act(async () => {
      const primeiro = result.current.rodarCiclo();
      const segundo = result.current.rodarCiclo();
      await expect(segundo).resolves.toBe(0);
      await primeiro;
    });
    expect(execucoes).toHaveLength(1);
  });

  it('desmonta o laço automático', async () => {
    const observar = vi.fn(() => ({
      capturedAtMs: Date.now(),
      hasActivity: true,
      trackId: null,
      trackEverIdentified: false,
    }));
    const { unmount } = renderHook(() =>
      useVisionFleetCycles({ cameras: [camera('cam-1', { observar })], intervaloMs: 20 })
    );
    await waitFor(() => expect(observar.mock.calls.length).toBeGreaterThan(0), {
      timeout: 2000,
    });
    unmount();
    const depois = observar.mock.calls.length;
    await new Promise((r) => setTimeout(r, 100));
    expect(observar.mock.calls.length).toBe(depois);
  });
});
