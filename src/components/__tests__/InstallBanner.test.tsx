import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InstallBanner } from '@/components/InstallBanner';

function simularInstalavel() {
  const evento = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: string; platform: string }>;
  };
  evento.prompt = vi.fn().mockResolvedValue(undefined);
  evento.userChoice = Promise.resolve({ outcome: 'accepted', platform: 'web' });
  act(() => {
    window.dispatchEvent(evento);
  });
  return evento;
}

describe('InstallBanner', () => {
  beforeEach(() => window.sessionStorage.clear());

  it('não aparece sem o evento do navegador', () => {
    render(<InstallBanner />);
    expect(screen.queryByRole('region', { name: /instalar aplicativo/i })).toBeNull();
  });

  it('aparece quando o navegador permite instalar', () => {
    render(<InstallBanner />);
    simularInstalavel();
    expect(screen.getByRole('region', { name: /instalar aplicativo/i })).toBeTruthy();
  });

  it('instala e avisa o chamador', async () => {
    const onInstalled = vi.fn();
    render(<InstallBanner onInstalled={onInstalled} />);
    const evento = simularInstalavel();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^instalar$/i }));
    });
    expect(evento.prompt).toHaveBeenCalled();
    expect(onInstalled).toHaveBeenCalledTimes(1);
  });

  it('dispensar fecha e lembra até o fim da sessão', () => {
    const { unmount } = render(<InstallBanner />);
    simularInstalavel();
    fireEvent.click(screen.getByRole('button', { name: /dispensar/i }));
    expect(screen.queryByRole('region', { name: /instalar aplicativo/i })).toBeNull();
    unmount();

    render(<InstallBanner />);
    simularInstalavel();
    expect(screen.queryByRole('region', { name: /instalar aplicativo/i })).toBeNull();
  });
});
