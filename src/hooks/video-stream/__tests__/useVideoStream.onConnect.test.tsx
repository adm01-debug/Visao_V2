import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

import { useVideoStream } from '@/hooks/useVideoStream';

/**
 * E134 — `connect()` terminava com `onConnect?.()` mesmo quando a conexão
 * falhou. O player consumia isso como "vídeo no ar" e escondia o erro.
 */

const estado = {
  status: 'idle' as string,
  error: null as unknown,
  stats: {} as unknown,
  currentQuality: 'auto',
};
const hlsMock = vi.fn();

vi.mock('@/hooks/video-stream/useStreamState', () => ({
  useStreamState: () => ({
    state: estado,
    setState: vi.fn(),
    updateState: vi.fn(),
    setStatus: (s: string) => {
      estado.status = s;
    },
    setError: () => {
      estado.status = 'error';
    },
    clearError: vi.fn(),
    resetState: vi.fn(),
  }),
}));

vi.mock('@/hooks/video-stream/useStreamControls', () => ({
  useStreamControls: () => ({
    play: vi.fn(),
    pause: vi.fn(),
    mute: vi.fn(),
    unmute: vi.fn(),
    setVolume: vi.fn(),
    setPlaybackRate: vi.fn(),
    takeSnapshot: vi.fn(),
    toggleFullscreen: vi.fn(),
    seek: vi.fn(),
  }),
}));

vi.mock('@/hooks/video-stream/useStreamStats', () => ({
  useStreamStats: () => ({ stats: {}, updateStats: vi.fn(), statsIntervalRef: { current: null } }),
}));

vi.mock('@/hooks/video-stream/useHLSConnection', () => ({
  useHLSConnection: () => ({
    // connect() chama connectHLS(ref, url) — useHLSConnection.ts:51
    connectHLS: (...args: unknown[]) => hlsMock(...args),
    destroyHLS: vi.fn(),
    sharedHlsRef: { current: null },
  }),
}));

vi.mock('@/hooks/video-stream/useWhepConnection', () => ({
  useWhepConnection: () => ({ connectWhep: vi.fn(), closeWhep: vi.fn() }),
}));

vi.mock('@/hooks/video-stream/useMjpegConnection', () => ({
  useMjpegConnection: () => ({ connectMjpeg: vi.fn(), closeMjpeg: vi.fn() }),
}));

describe('useVideoStream — onConnect (E134)', () => {
  beforeEach(() => {
    estado.status = 'idle';
    estado.error = null;
    hlsMock.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('conexao recusada nao avisa onConnect', async () => {
    hlsMock.mockImplementation(async () => {
      estado.status = 'error';
    });
    const onConnect = vi.fn();
    const { result } = renderHook(() =>
      useVideoStream({ url: 'http://camera.invalida/live.m3u8', protocol: 'hls', onConnect })
    );

    await act(async () => {
      await result.current.connect();
    });

    // o mount auto-conecta (useVideoStream.ts:340) e o teste pede outra tentativa
    expect(hlsMock.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(estado.status).toBe('error');
    expect(onConnect).toHaveBeenCalledTimes(0);
  });

  it('ao entrar em playing avisa onConnect uma vez so', async () => {
    let disparar = () => {};
    const onConnect = vi.fn();
    const { result, rerender } = renderHook(
      ({ s }) => {
        estado.status = s;
        return useVideoStream({ url: 'http://camera/live.m3u8', protocol: 'hls', onConnect });
      },
      { initialProps: { s: 'idle' } }
    );
    disparar = () => rerender({ s: 'playing' });

    expect(onConnect).toHaveBeenCalledTimes(0);
    await act(async () => {
      disparar();
    });
    expect(onConnect).toHaveBeenCalledTimes(1);

    await act(async () => {
      rerender({ s: 'playing' });
      rerender({ s: 'playing' });
    });
    expect(onConnect).toHaveBeenCalledTimes(1);

    void result;
  });

  it('reconectar depois de cair avisa de novo', async () => {
    const onConnect = vi.fn();
    const { result, rerender } = renderHook(
      ({ s }) => {
        estado.status = s;
        return useVideoStream({ url: 'http://camera/live.m3u8', protocol: 'hls', onConnect });
      },
      { initialProps: { s: 'idle' } }
    );

    await act(async () => {
      rerender({ s: 'playing' });
    });
    expect(onConnect).toHaveBeenCalledTimes(1);

    await act(async () => {
      rerender({ s: 'error' });
      await result.current.connect();
    });

    await act(async () => {
      rerender({ s: 'playing' });
    });
    expect(onConnect).toHaveBeenCalledTimes(2);
  });
});
