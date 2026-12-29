/**
 * E133 — o evento `started` do player principal precisa levar `latencyMs`,
 * que e o campo que `get_preview_telemetry_summary` usa para a media e o P95
 * da primeira imagem. Antes so `durationMs` era enviado.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useVideoStream } from '@/hooks/useVideoStream';

const ref = { current: null as HTMLVideoElement | null };
const noop = vi.fn();
const hlsRef = { current: null };
const estado = { status: 'idle', currentQuality: 'auto', extra: 0 };

vi.mock('@/hooks/video-stream/useStreamState', () => ({
  initialStats: {},
  useStreamState: () => ({
    state: {
      status: estado.status,
      error: null,
      isPlaying: estado.status === 'playing',
      currentQuality: estado.currentQuality,
      availableLevels: [],
      stats: { bitrate: 0, fps: 0, resolution: '', droppedFrames: 0, bufferLength: 0, latency: 0 },
    },
    setState: noop,
    updateState: noop,
    setStatus: noop,
    setError: noop,
    clearError: noop,
    resetState: noop,
  }),
}));

vi.mock('@/hooks/video-stream/useHLSConnection', () => ({
  useHLSConnection: () => ({ hlsRef, connectHLS: vi.fn(async () => undefined), destroyHLS: noop }),
}));
vi.mock('@/hooks/video-stream/useWhepConnection', () => ({
  useWhepConnection: () => ({ connectWhep: vi.fn(async () => undefined), closeWhep: noop }),
}));
vi.mock('@/hooks/video-stream/useMjpegConnection', () => ({
  useMjpegConnection: () => ({ connectMjpeg: vi.fn(async () => undefined), closeMjpeg: noop }),
}));
vi.mock('@/hooks/video-stream/useStreamControls', () => ({
  useStreamControls: () => ({ play: noop, pause: noop, setVolume: noop, setQuality: noop }),
}));
vi.mock('@/hooks/video-stream/useStreamStats', () => ({
  useStreamStats: () => ({ updateStats: noop, statsIntervalRef: ref }),
}));

const logPreviewEventMock = vi.fn(async () => undefined);
vi.mock('@/lib/previewTelemetry', () => ({
  logPreviewEvent: (e: unknown) => logPreviewEventMock(e as never),
}));

function eventosStarted() {
  return logPreviewEventMock.mock.calls
    .map((c) => c[0] as Record<string, unknown>)
    .filter((e) => e.eventType === 'started');
}

describe('useVideoStream — latencia da primeira imagem', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    estado.status = 'idle';
    estado.currentQuality = 'auto';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('envia latencyMs e durationMs com o mesmo valor, uma vez por conexao', async () => {
    const agora = vi.spyOn(performance, 'now').mockReturnValue(1000);
    const { result, rerender, unmount } = renderHook(() =>
      useVideoStream({ url: 'https://cam/x.m3u8', cameraId: 'cam-1', protocol: 'hls' })
    );

    await act(async () => {
      await result.current.connect();
    });

    agora.mockReturnValue(1420);
    estado.status = 'playing';
    act(() => {
      void rerender();
    });
    // render extra com outro valor de relogio: o evento nao pode se repetir
    agora.mockReturnValue(9999);
    estado.currentQuality = 'high';
    act(() => {
      void rerender();
    });

    unmount();

    const started = eventosStarted();
    expect(started).toHaveLength(1);
    expect(started[0]).toMatchObject({ cameraId: 'cam-1', latencyMs: 420, durationMs: 420 });
  });
});
