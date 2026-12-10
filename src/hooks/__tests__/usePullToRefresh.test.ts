import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';

function definirScrollY(valor: number) {
  Object.defineProperty(window, 'scrollY', { value: valor, configurable: true, writable: true });
}

function toque(tipo: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel', clientY?: number) {
  const evento = new Event(tipo, { cancelable: true }) as Event & {
    touches: Array<{ clientX: number; clientY: number }>;
  };
  Object.defineProperty(evento, 'touches', {
    value: typeof clientY === 'number' ? [{ clientX: 0, clientY }] : [],
    configurable: true,
  });
  act(() => {
    window.dispatchEvent(evento);
  });
}

afterEach(() => {
  definirScrollY(0);
});

describe('usePullToRefresh (N-221)', () => {
  it('arrasto curto nao atualiza', () => {
    const onRefresh = vi.fn();
    renderHook(() => usePullToRefresh({ onRefresh, threshold: 80 }));
    definirScrollY(0);
    toque('touchstart', 0);
    toque('touchmove', 40);
    toque('touchend');
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('arrasto longo dispara onRefresh uma vez e sinaliza isRefreshing', async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => usePullToRefresh({ onRefresh, threshold: 80 }));
    definirScrollY(0);
    toque('touchstart', 0);
    toque('touchmove', 200);
    expect(result.current.progress).toBeGreaterThan(0);
    await act(async () => {
      toque('touchend');
    });
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(result.current.isRefreshing).toBe(false);
    expect(result.current.pullDistance).toBe(0);
  });

  it('nao engata quando o documento ja rolou', () => {
    const onRefresh = vi.fn();
    renderHook(() => usePullToRefresh({ onRefresh, threshold: 80 }));
    definirScrollY(240);
    toque('touchstart', 0);
    toque('touchmove', 200);
    toque('touchend');
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('disabled ignora o gesto', () => {
    const onRefresh = vi.fn();
    renderHook(() => usePullToRefresh({ onRefresh, threshold: 80, disabled: true }));
    definirScrollY(0);
    toque('touchstart', 0);
    toque('touchmove', 200);
    toque('touchend');
    expect(onRefresh).not.toHaveBeenCalled();
  });
});
