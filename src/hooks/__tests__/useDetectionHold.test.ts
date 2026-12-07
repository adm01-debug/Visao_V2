import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDetectionHold } from '@/hooks/useDetectionHold';

const a = { id: 'a' };
const b = { id: 'b' };

describe('useDetectionHold', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('lista vazia nao gera overlay', () => {
    const { result } = renderHook(() => useDetectionHold([]));
    expect(result.current).toEqual([]);
  });

  it('segura a leitura anterior e envelhece a cada segundo', () => {
    const { result, rerender } = renderHook(({ d }) => useDetectionHold(d), {
      initialProps: { d: [a, b] },
    });
    expect(result.current).toHaveLength(2);
    expect(result.current[0]!.sustentada).toBe(false);

    rerender({ d: [] });
    expect(result.current).toEqual([]);

    rerender({ d: [a] });
    expect(result.current[0]!.sustentada).toBe(false);

    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    expect(result.current).toHaveLength(1);
    expect(result.current[0]!.sustentada).toBe(false);
  });

  it('descartar em vez de segurar quando inativo', () => {
    const { result, rerender } = renderHook(({ d, ativo }) => useDetectionHold(d, ativo), {
      initialProps: { d: [a], ativo: true },
    });
    expect(result.current).toHaveLength(1);
    rerender({ d: [a], ativo: false });
    expect(result.current).toEqual([]);
  });
});
