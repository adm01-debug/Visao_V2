import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const _snapshots: { data: unknown; error: unknown }[] = [];
let respostaAtual: { data: unknown; error: unknown } = { data: [], error: null };

const queryBuilder = () => {
  const b: Record<string, unknown> = {};
  ['select', 'eq', 'gte', 'order', 'limit'].forEach((m) => {
    b[m] = vi.fn(() => b);
  });
  b.then = (resolve: (v: unknown) => unknown) => Promise.resolve(respostaAtual).then(resolve);
  return b;
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: vi.fn(() => queryBuilder()) },
}));

import { useHeatmap } from '../useHeatmap';

beforeEach(() => {
  respostaAtual = { data: [], error: null };
});

describe('useHeatmap.loadHistory', () => {
  it('snapshot sem coordenadas nao cria ponto no centro', async () => {
    respostaAtual = {
      data: [
        {
          id: 'snap-1',
          period_start: '2026-12-25T10:00:00.000Z',
          period_end: '2026-12-25T11:00:00.000Z',
          resolution: 10,
          avg_intensity: 0.9,
          data_points: 120,
          metadata: null,
        },
      ],
      error: null,
    };
    const { result } = renderHook(() => useHeatmap({ cameraId: 'cam-1', width: 320, height: 240 }));
    await act(async () => {
      await result.current.loadHistory('24h');
    });
    expect(result.current.heatmapData).toBeNull();
    expect(result.current.erroHistorico).toBeNull();
  });

  it('erro na consulta aparece na tela e nao vira mancha no centro', async () => {
    respostaAtual = { data: null, error: { message: 'permission denied for heatmap_snapshots' } };
    const { result } = renderHook(() => useHeatmap({ cameraId: 'cam-1', width: 320, height: 240 }));
    await act(async () => {
      await result.current.loadHistory('24h');
    });
    expect(result.current.heatmapData).toBeNull();
    expect(result.current.erroHistorico).toBe('permission denied for heatmap_snapshots');
  });

  it('snapshot com coordenadas reconstroi os pontos', async () => {
    respostaAtual = {
      data: [
        {
          id: 'snap-2',
          period_start: '2026-12-25T10:00:00.000Z',
          period_end: '2026-12-25T11:00:00.000Z',
          resolution: 10,
          avg_intensity: 0.5,
          data_points: 2,
          metadata: { points: [{ x: 40, y: 80, v: 3 }] },
        },
      ],
      error: null,
    };
    const { result } = renderHook(() => useHeatmap({ cameraId: 'cam-1', width: 320, height: 240 }));
    await act(async () => {
      await result.current.loadHistory('24h');
    });
    expect(result.current.erroHistorico).toBeNull();
    const total = result.current.heatmapData?.grid.flat().reduce((a, b) => a + b, 0) ?? 0;
    expect(total).toBeGreaterThan(0);
  });
});
