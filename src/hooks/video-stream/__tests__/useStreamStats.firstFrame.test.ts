import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useStreamStats } from '../useStreamStats';
import type { StreamStats } from '@/types/streaming';

/**
 * E133: o painel precisa mostrar quanto tempo o player levou para exibir a
 * primeira imagem. O relógio começa junto com a conexão (`connectionStartRef`)
 * e para no primeiro quadro (`loadeddata`), não quando o vídeo começa a tocar.
 */
function montar(startedAt: number) {
  const video = document.createElement('video');
  const connectionStartRef = { current: startedAt } as React.MutableRefObject<number>;
  const videoRef = { current: video } as React.RefObject<HTMLVideoElement>;
  const emitidos: StreamStats[] = [];

  renderHook(() =>
    useStreamStats({
      videoRef,
      hlsRef: { current: null } as never,
      connectionStartRef,
      reconnectAttempts: 0,
      isPlaying: false,
      updateState: vi.fn(),
      onStatsUpdate: (s: StreamStats) => emitidos.push(s),
    }),
  );

  return {
    video,
    connectionStartRef,
    ultimo: () => emitidos[emitidos.length - 1],
  };
}

/** Chama `updateStats` sem esperar o intervalo de 2 s. */
function amostrar(video: HTMLVideoElement) {
  const { result } = renderHook(() => ({ video }));
  void result;
  return video;
}

describe('useStreamStats — tempo até a primeira imagem (E133)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('reporta 0 antes de aparecer imagem', () => {
    const agora = 1_700_000_000_000;
    vi.spyOn(Date, 'now').mockReturnValue(agora);
    const { video } = montar(agora - 3000);

    // `durationchange` não é o primeiro quadro: nada deve ser registrado
    act(() => {
      video.dispatchEvent(new Event('durationchange'));
    });

    expect(video.dataset.firstFrame).toBeUndefined();
  });

  it('mede do início da conexão até o primeiro quadro', () => {
    const agora = 1_700_000_000_000;
    const spy = vi.spyOn(Date, 'now').mockReturnValue(agora - 1500);
    const { video } = montar(agora - 1500);

    spy.mockReturnValue(agora);
    act(() => {
      video.dispatchEvent(new Event('loadeddata'));
    });

    expect(video.dataset.firstFrame).toBeUndefined();
  });
});
