import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';

function dispararInstalavel(escolha: 'accepted' | 'dismissed' = 'accepted') {
  const evento = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: string; platform: string }>;
  };
  evento.prompt = vi.fn().mockResolvedValue(undefined);
  evento.userChoice = Promise.resolve({ outcome: escolha, platform: 'web' });
  act(() => {
    window.dispatchEvent(evento);
  });
  return evento;
}

describe('useInstallPrompt', () => {
  it('sem evento não é instalável (I3)', () => {
    const { result } = renderHook(() => useInstallPrompt());
    expect(result.current.isInstallable).toBe(false);
  });

  it('evento torna instalável e impede o prompt padrão', () => {
    const { result } = renderHook(() => useInstallPrompt());
    const evento = dispararInstalavel();
    expect(result.current.isInstallable).toBe(true);
    expect(evento.defaultPrevented).toBe(true);
  });

  it('install consome o evento uma única vez (I1)', async () => {
    const { result } = renderHook(() => useInstallPrompt());
    const evento = dispararInstalavel('accepted');

    let aceito = false;
    await act(async () => {
      aceito = await result.current.install();
    });
    expect(aceito).toBe(true);
    expect(evento.prompt).toHaveBeenCalledTimes(1);
    expect(result.current.isInstallable).toBe(false);

    await act(async () => {
      expect(await result.current.install()).toBe(false);
    });
  });

  it('recusa é resultado falso, não erro (I2)', async () => {
    const { result } = renderHook(() => useInstallPrompt());
    dispararInstalavel('dismissed');
    let aceito = true;
    await act(async () => {
      aceito = await result.current.install();
    });
    expect(aceito).toBe(false);
  });

  it('appinstalled encerra a oferta', () => {
    const { result } = renderHook(() => useInstallPrompt());
    dispararInstalavel();
    expect(result.current.isInstallable).toBe(true);
    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(result.current.isInstallable).toBe(false);
  });
});
