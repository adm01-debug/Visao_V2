import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useStreamStats } from '../useStreamStats';

/**
 * E133: o painel precisa mostrar quanto tempo o player levou para exibir a
 * primeira imagem. O relógio começa junto com a conexão (`connectionStartRef`)
 * e para no primeiro quadro (`loadeddata`), não quando o vídeo começa a tocar.
 */
const AGORA = 1_700_000_000_000;

function montar(startedAt: number) {
  const video = document.createElement('video');
  const connectionStartRef = { current: startedAt } as React.MutableRefObject<number>;

  const { result } = renderHook(() =>
    useStreamStats({
      videoRef: { current: video } as React.RefObject<HTMLVideoElement>,
      hlsRef: { current: null } as never,
      connectionStartRef,
      reconnectAttempts: 0,
      isPlaying: false,
      updateState: vi.fn(),
      onStatsUpdate: undefined,
    }),
  );

  return { video, connectionStartRef, result };
}

describe('useStreamStats — tempo até a primeira imagem (E133)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('fica em 0 enquanto nenhuma imagem apareceu', () => {
    vi.spyOn(Date, 'now').mockReturnValue(AGORA);
    const { result } = montar(AGORA - 3000);

    expect(result.current.firstFrameTimeRef.current).toBe(0);
  });

  it('mede do início da conexão até o primeiro quadro', () => {
    const spy = vi.spyOn(Date, 'now').mockReturnValue(AGORA - 1500);
    const { video, result } = montar(AGORA - 1500);

    spy.mockReturnValue(AGORA);
    act(() => {
      video.dispatchEvent(new Event('loadeddata'));
    });

    expect(result.current.firstFrameTimeRef.current).toBe(1500);
  });

  it('nao soma de novo quando a mesma conexao entrega outro quadro', () => {
    const spy = vi.spyOn(Date, 'now').mockReturnValue(AGORA - 1000);
    const { video, result } = montar(AGORA - 1000);

    spy.mockReturnValue(AGORA);
    act(() => {
      video.dispatchEvent(new Event('loadeddata'));
    });
    spy.mockReturnValue(AGORA + 9000);
    act(() => {
      video.dispatchEvent(new Event('playing'));
    });

    expect(result.current.firstFrameTimeRef.current).toBe(1000);
  });

  it('reconta quando a conexao comeca de novo', () => {
    const spy = vi.spyOn(Date, 'now').mockReturnValue(AGORA - 800);
    const { video, connectionStartRef, result } = montar(AGORA - 800);

    spy.mockReturnValue(AGORA);
    act(() => {
      video.dispatchEvent(new Event('loadeddata'));
    });
    expect(result.current.firstFrameTimeRef.current).toBe(800);

    // reconexao: novo inicio, novo primeiro quadro
    connectionStartRef.current = AGORA + 2000;
    spy.mockReturnValue(AGORA + 2600);
    act(() => {
      video.dispatchEvent(new Event('loadeddata'));
    });

    expect(result.current.firstFrameTimeRef.current).toBe(600);
  });
});
