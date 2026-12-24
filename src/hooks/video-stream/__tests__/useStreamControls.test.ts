/**
 * Regressao dos controles de reproducao em useStreamControls.
 *
 * Comportamento observavel: play/pause alternam o estado apenas quando
 * <video> existe, volume e limitado a 0..1, a fonte de frame cai do <video>
 * para o <img> MJPEG (N-032) e canvas contaminado nao lanca.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useStreamControls } from '../useStreamControls';
import type { StreamQuality } from '@/types/streaming';

type HlsMock = {
  levels: { height: number }[];
  currentLevel: number;
};

function makeOptions(overrides: Record<string, unknown> = {}) {
  const updateState = vi.fn();
  const videoRef = { current: null as HTMLVideoElement | null };
  const hlsRef = { current: null as HlsMock | null };
  return { updateState, videoRef, hlsRef, ...overrides };
}

function renderControls(overrides: Record<string, unknown> = {}) {
  const opts = makeOptions(overrides);
  const { result } = renderHook(() =>
    useStreamControls({
      videoRef: opts.videoRef as never,
      hlsRef: opts.hlsRef as never,
      updateState: opts.updateState,
      onPlay: opts.onPlay as never,
      onPause: opts.onPause as never,
      onSnapshot: opts.onSnapshot as never,
      onFrame: opts.onFrame as never,
      onQualityChange: opts.onQualityChange as never,
      imageRef: opts.imageRef as never,
    })
  );
  return { result, ...opts };
}

describe('useStreamControls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sem <video> nao altera estado em play, pause, mute nem volume', async () => {
    const { result, updateState } = renderControls();

    await act(async () => {
      await result.current.play();
    });
    act(() => result.current.pause());
    act(() => result.current.toggleMute());
    act(() => result.current.setVolume(0.5));

    expect(updateState).not.toHaveBeenCalled();
  });

  it('play marca playing e chama onPlay', async () => {
    const play = vi.fn().mockResolvedValue(undefined);
    const { result, updateState, onPlay } = renderControls();
    (result as unknown as { current: unknown });
    const video = { play, pause: vi.fn(), muted: false, volume: 1 };
    const opts = makeOptions({ onPlay, videoRef: { current: video } });
    const hook = renderHook(() =>
      useStreamControls({
        videoRef: opts.videoRef as never,
        hlsRef: opts.hlsRef as never,
        updateState: opts.updateState,
        onPlay,
      })
    );

    await act(async () => {
      await hook.result.current.play();
    });

    expect(play).toHaveBeenCalled();
    expect(opts.updateState).toHaveBeenCalledWith({ status: 'playing', isPlaying: true });
    expect(onPlay).toHaveBeenCalledTimes(1);
    expect(updateState).not.toHaveBeenCalled();
  });

  it('play com rejeicao do navegador apenas desmarca isPlaying', async () => {
    const video = { play: vi.fn().mockRejectedValue(new Error('blocked')), pause: vi.fn() };
    const { result, updateState } = renderControls({ videoRef: { current: video } });

    await act(async () => {
      await result.current.play();
    });

    expect(updateState).toHaveBeenCalledWith({ isPlaying: false });
    expect(updateState).not.toHaveBeenCalledWith(
      expect.objectContaining({ status: 'playing' })
    );
  });

  it('togglePlay pausa quando ja reproduzindo e da play quando parado', async () => {
    const video = {
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      muted: false,
      volume: 1,
    };
    const { result, updateState } = renderControls({ videoRef: { current: video } });

    await act(async () => {
      await result.current.togglePlay(true);
    });
    expect(video.pause).toHaveBeenCalledTimes(1);
    expect(updateState).toHaveBeenCalledWith({ status: 'paused', isPlaying: false });

    await act(async () => {
      await result.current.togglePlay(false);
    });
    expect(video.play).toHaveBeenCalledTimes(1);
  });

  it('toggleMute inverte muted e publica no estado', () => {
    const video = { muted: false };
    const { result, updateState } = renderControls({ videoRef: { current: video } });

    act(() => result.current.toggleMute());
    expect(video.muted).toBe(true);
    expect(updateState).toHaveBeenLastCalledWith({ isMuted: true });

    act(() => result.current.toggleMute());
    expect(video.muted).toBe(false);
    expect(updateState).toHaveBeenLastCalledWith({ isMuted: false });
  });

  it('setVolume limita a faixa 0..1 e trata volume zero como mudo', () => {
    const video = { volume: 1, muted: false };
    const { result, updateState } = renderControls({ videoRef: { current: video } });

    act(() => result.current.setVolume(2.5));
    expect(video.volume).toBe(1);

    act(() => result.current.setVolume(-1));
    expect(video.volume).toBe(0);
    expect(updateState).toHaveBeenLastCalledWith({ volume: 0, isMuted: true });

    act(() => result.current.setVolume(0.4));
    expect(video.volume).toBe(0.4);
    expect(updateState).toHaveBeenLastCalledWith({ volume: 0.4, isMuted: false });
  });

  it('setQuality usa -1 para auto e o indice do nivel para qualidade fixa', () => {
    const hls = { levels: [{ height: 1080 }, { height: 720 }, { height: 480 }], currentLevel: -1 };
    const { result, updateState, onQualityChange } = renderControls({
      hlsRef: { current: hls },
      onQualityChange: vi.fn(),
    });

    act(() => result.current.setQuality('auto' as StreamQuality));
    expect(hls.currentLevel).toBe(-1);

    act(() => result.current.setQuality('720p' as StreamQuality));
    expect(hls.currentLevel).toBe(1);
    expect(updateState).toHaveBeenLastCalledWith({ currentQuality: '720p' });
  });

  it('setQuality sem hls ativo nao altera estado', () => {
    const { result, updateState } = renderControls();

    act(() => result.current.setQuality('720p' as StreamQuality));

    expect(updateState).not.toHaveBeenCalled();
  });

  it('takeSnapshot sem fonte de frame retorna null', () => {
    const { result, onSnapshot } = renderControls();

    let data: string | null = 'x';
    act(() => {
      data = result.current.takeSnapshot();
    });

    expect(data).toBeNull();
    expect(onSnapshot).not.toHaveBeenCalled();
  });

  it('takeSnapshot cai para o <img> MJPEG quando o video nao tem frame (N-032)', () => {
    const image = { naturalWidth: 640, naturalHeight: 480 } as HTMLImageElement;
    const drawImage = vi.fn();
    const toDataURL = vi.fn(() => 'data:image/jpeg;base64,AAA');
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
      getImageData: vi.fn(),
    } as never);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(toDataURL);

    const onSnapshot = vi.fn();
    const { result } = renderControls({
      videoRef: { current: { videoWidth: 0 } },
      imageRef: { current: image },
      onSnapshot,
    });

    let data: string | null = null;
    act(() => {
      data = result.current.takeSnapshot();
    });

    expect(drawImage).toHaveBeenCalledWith(image, 0, 0);
    expect(data).toBe('data:image/jpeg;base64,AAA');
    expect(onSnapshot).toHaveBeenCalledWith('data:image/jpeg;base64,AAA');
  });

  it('takeSnapshot com canvas contaminado devolve null sem lancar', () => {
    const drawImage = vi.fn(() => {
      throw new Error('tainted canvas');
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
      getImageData: vi.fn(),
    } as never);

    const onSnapshot = vi.fn();
    const { result } = renderControls({
      videoRef: { current: { videoWidth: 320, videoHeight: 240 } },
      onSnapshot,
    });

    let data: string | null = 'x';
    act(() => {
      data = result.current.takeSnapshot();
    });

    expect(data).toBeNull();
    expect(onSnapshot).not.toHaveBeenCalled();
  });
});
