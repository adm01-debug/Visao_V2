import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useIdleTimeout } from '@/hooks/useIdleTimeout';

const KEY = 'test:last-activity';
const MIN = 60_000;
const NOW = 1_700_000_000_000;


describe('useIdleTimeout', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it('regra desligada nao conta prazo nem grava atividade', () => {
    const disabled = renderHook(() =>
      useIdleTimeout({ enabled: false, timeoutMinutes: 30, storageKey: KEY })
    );
    expect(disabled.result.current.expired).toBe(false);
    expect(disabled.result.current.warning).toBe(false);
    expect(disabled.result.current.secondsLeft).toBe(0);
    expect(window.localStorage.getItem(KEY)).toBeNull();
  });

  it('timeout zero desliga a regra mesmo com enabled', () => {
    const { result } = renderHook(() =>
      useIdleTimeout({ enabled: true, timeoutMinutes: 0, storageKey: KEY })
    );
    expect(result.current.secondsLeft).toBe(0);
    act(() => {
      vi.advanceTimersByTime(60 * MIN);
    });
    expect(result.current.expired).toBe(false);
  });

  it('grava o instante inicial e conta a partir dele', () => {
    const { result } = renderHook(() =>
      useIdleTimeout({ enabled: true, timeoutMinutes: 10, storageKey: KEY })
    );
    expect(Number(window.localStorage.getItem(KEY))).toBe(NOW);
    expect(result.current.secondsLeft).toBe(600);

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.secondsLeft).toBe(540);
    expect(result.current.expired).toBe(false);
  });

  it('avisa dentro da janela de 2 minutos e expira no prazo', () => {
    const { result } = renderHook(() =>
      useIdleTimeout({ enabled: true, timeoutMinutes: 10, warningMinutes: 2, storageKey: KEY })
    );

    act(() => {
      vi.advanceTimersByTime(7 * MIN);
    });
    expect(result.current.warning).toBe(false);

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.warning).toBe(true);
    expect(result.current.expired).toBe(false);

    act(() => {
      vi.advanceTimersByTime(2 * MIN);
    });
    expect(result.current.expired).toBe(true);
    expect(result.current.warning).toBe(false);
    expect(result.current.secondsLeft).toBe(0);
  });

  it('atividade do usuario renova o prazo e cancela o aviso', () => {
    const { result } = renderHook(() =>
      useIdleTimeout({ enabled: true, timeoutMinutes: 10, warningMinutes: 2, storageKey: KEY })
    );

    act(() => {
      vi.advanceTimersByTime(9 * MIN);
    });
    expect(result.current.warning).toBe(true);

    act(() => {
      window.dispatchEvent(new Event('keydown'));
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.warning).toBe(false);
    expect(result.current.expired).toBe(false);
    expect(result.current.secondsLeft).toBeGreaterThan(9 * 60);
  });

  it('keepAlive renova o prazo mesmo apos expirado', () => {
    const { result } = renderHook(() =>
      useIdleTimeout({ enabled: true, timeoutMinutes: 5, storageKey: KEY })
    );

    act(() => {
      vi.advanceTimersByTime(6 * MIN);
    });
    expect(result.current.expired).toBe(true);

    act(() => {
      result.current.keepAlive();
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.expired).toBe(false);
    expect(result.current.secondsLeft).toBeGreaterThan(4 * 60);
  });

  it('atividade de outra aba renova o prazo', () => {
    const { result } = renderHook(() =>
      useIdleTimeout({ enabled: true, timeoutMinutes: 5, storageKey: KEY })
    );

    act(() => {
      vi.advanceTimersByTime(4 * MIN);
    });
    expect(result.current.secondsLeft).toBeLessThan(70);

    act(() => {
      const future = String(Date.now() + 1000);
      window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: future }));
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.secondsLeft).toBeGreaterThan(4 * 60);
  });

  it('evento de storage de outra chave e ignorado', () => {
    const { result } = renderHook(() =>
      useIdleTimeout({ enabled: true, timeoutMinutes: 5, storageKey: KEY })
    );

    act(() => {
      vi.advanceTimersByTime(4 * MIN);
    });
    const before = result.current.secondsLeft;

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'outra:chave', newValue: String(Date.now() + 9e9) })
      );
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.secondsLeft).toBeLessThan(before);
  });

  it('retoma do instante gravado em vez de reiniciar o prazo', () => {
    const stored = String(NOW - 8 * MIN);
    window.localStorage.setItem(KEY, stored);

    const { result } = renderHook(() =>
      useIdleTimeout({ enabled: true, timeoutMinutes: 10, storageKey: KEY })
    );
    expect(result.current.secondsLeft).toBe(120);
  });

  it('descarta instante gravado no futuro', () => {
    window.localStorage.setItem(KEY, String(NOW + 60 * MIN));

    const { result } = renderHook(() =>
      useIdleTimeout({ enabled: true, timeoutMinutes: 10, storageKey: KEY })
    );
    expect(result.current.secondsLeft).toBe(600);
    expect(Number(window.localStorage.getItem(KEY))).toBe(NOW);
  });
});