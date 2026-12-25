import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useOnlineStatus } from '../useOnlineStatus';

const setOnline = (value: boolean) => {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => value });
};

describe('useOnlineStatus', () => {
  beforeEach(() => setOnline(true));
  afterEach(() => setOnline(true));

  it('comeca online quando o navegador reporta conexao', () => {
    const { result } = renderHook(() => useOnlineStatus());
    expect(result.current).toBe(true);
  });

  it('comeca offline quando o navegador reporta queda', () => {
    setOnline(false);
    const { result } = renderHook(() => useOnlineStatus());
    expect(result.current).toBe(false);
  });

  it('reage ao evento offline do navegador', () => {
    const { result } = renderHook(() => useOnlineStatus());
    act(() => {
      setOnline(false);
      window.dispatchEvent(new Event('offline'));
    });
    expect(result.current).toBe(false);
  });

  it('volta para online quando o evento online chega', () => {
    setOnline(false);
    const { result } = renderHook(() => useOnlineStatus());
    act(() => {
      setOnline(true);
      window.dispatchEvent(new Event('online'));
    });
    expect(result.current).toBe(true);
  });

  it('nao deixa ouvintes pendurados depois de desmontar', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderHook(() => useOnlineStatus());
    unmount();
    expect(remove).toHaveBeenCalledWith('online', expect.any(Function));
    expect(remove).toHaveBeenCalledWith('offline', expect.any(Function));
    remove.mockRestore();
  });

  it('nao quebra se o evento chega depois do desmonte', () => {
    const { unmount } = renderHook(() => useOnlineStatus());
    unmount();
    expect(() => {
      setOnline(false);
      window.dispatchEvent(new Event('offline'));
    }).not.toThrow();
  });
});
