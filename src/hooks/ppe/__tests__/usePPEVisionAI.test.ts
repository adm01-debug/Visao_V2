import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const invoke = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));

import { usePPEVisionAI } from '../usePPEVisionAI';

describe('usePPEVisionAI', () => {
  beforeEach(() => invoke.mockReset());

  it('preserva a confianca informada pela IA', async () => {
    invoke.mockResolvedValue({
      data: { analysis: { items: [{ type: 'helmet', status: 'detected', confidence: 0.42 }] } },
      error: null,
    });
    const { result } = renderHook(() => usePPEVisionAI());
    let out: unknown;
    await act(async () => {
      out = await result.current.detectWithVisionAI('img', ['helmet']);
    });
    expect(out).toEqual([
      { type: 'helmet', status: 'detected', confidence: 0.42, detectionMethod: 'vision-ai' },
    ]);
  });

  it('nao inventa 0.8 quando a IA nao manda confianca', async () => {
    invoke.mockResolvedValue({
      data: { analysis: { items: [{ type: 'vest', status: 'missing' }] } },
      error: null,
    });
    const { result } = renderHook(() => usePPEVisionAI());
    let out: unknown;
    await act(async () => {
      out = await result.current.detectWithVisionAI('img', ['vest']);
    });
    expect((out as Array<{ confidence: number | null }>)[0].confidence).toBeNull();
  });

  it('limita confianca fora de 0..1', async () => {
    invoke.mockResolvedValue({
      data: { analysis: { items: [{ type: 'mask', status: 'detected', confidence: 7 }] } },
      error: null,
    });
    const { result } = renderHook(() => usePPEVisionAI());
    let out: unknown;
    await act(async () => {
      out = await result.current.detectWithVisionAI('img', ['mask']);
    });
    expect((out as Array<{ confidence: number | null }>)[0].confidence).toBe(1);
  });

  it('repassa o motivo da falha em vez de engolir', async () => {
    // mockImplementation (e nao mockRejectedValue) para o erro nao escapar como unhandled.
    invoke.mockImplementation(async () => {
      throw new Error('analyze-image 503');
    });
    const onError = vi.fn();
    const { result } = renderHook(() => usePPEVisionAI({ onError }));
    let out: unknown;
    await act(async () => {
      try {
        out = await result.current.detectWithVisionAI('img', ['helmet']);
      } catch (e) {
        console.log('DBG ERRO PROPAGADO:', String(e));
        throw e;
      }
    });
    console.log('DBG out=', JSON.stringify(out), 'err=', onError.mock.calls);
    expect(out).toEqual([]);
    expect(onError).toHaveBeenCalledWith('analyze-image 503');
  });
});
