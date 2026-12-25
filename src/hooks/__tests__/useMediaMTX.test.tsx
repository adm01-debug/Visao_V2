import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));

import { useMediaMTX } from '../useMediaMTX';

describe('useMediaMTX', () => {
  beforeEach(() => invoke.mockReset());

  afterEach(() => {
    vi.useRealTimers();
  });

  it('carrega os paths pelo proxy', async () => {
    invoke.mockResolvedValue({ data: { items: [{ name: 'cam1', ready: true }] }, error: null });

    const { result } = renderHook(() => useMediaMTX({ autoRefresh: false }));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(invoke).toHaveBeenCalledWith('mediamtx-proxy', { body: { action: 'list' } });
    expect(result.current.paths).toEqual([{ name: 'cam1', ready: true }]);
    expect(result.current.connected).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it('transforma erro do proxy em mensagem e chama onError', async () => {
    invoke.mockResolvedValue({ data: null, error: { message: 'Falha no mediamtx-proxy' } });
    const onError = vi.fn();

    const { result } = renderHook(() => useMediaMTX({ autoRefresh: false, onError }));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.connected).toBe(false);
    expect(result.current.error).toBe('Falha no mediamtx-proxy');
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('sem autoRefresh nao consulta o proxy repetidamente', async () => {
    vi.useFakeTimers();
    invoke.mockResolvedValue({ data: { items: [] }, error: null });

    renderHook(() => useMediaMTX({ autoRefresh: false, refreshInterval: 5000 }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });

    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it('monta as URLs de HLS e WebRTC a partir do path', async () => {
    invoke.mockResolvedValue({ data: { items: [] }, error: null });

    const { result } = renderHook(() => useMediaMTX({ autoRefresh: false }));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.getHlsUrl('/cam1')).toBe('http://localhost:8888/cam1/index.m3u8');
    expect(result.current.getHlsUrl('cam1')).toBe('http://localhost:8888/cam1/index.m3u8');
    expect(result.current.getWebRTCUrl('/cam1')).toBe('http://localhost:8889/cam1');
  });
});
