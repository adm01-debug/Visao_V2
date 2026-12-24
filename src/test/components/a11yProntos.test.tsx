import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LiveRegion } from '@/components/LiveRegion';
import { SkipLink } from '@/components/common/SkipLink';

describe('LiveRegion', () => {
  it('anuncia a mensagem como regiao viva polite e limpa depois do tempo', async () => {
    const { rerender } = render(<LiveRegion message="3 alertas, 1 não lido" clearAfter={100} />);
    const region = screen.getByText('3 alertas, 1 não lido');
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.getAttribute('aria-atomic')).toBe('true');

    rerender(<LiveRegion message="4 alertas, 2 não lidos" clearAfter={100} />);
    expect(screen.getByText('4 alertas, 2 não lidos')).toBeTruthy();

    // clearAfter curto: o timer do componente nao corre contra o timeout do waitFor.
    await waitFor(() => expect(screen.queryByText('4 alertas, 2 não lidos')).toBeNull(), {
      timeout: 3000,
    });
  });

  it('mantem a mensagem quando clearAfter e 0', async () => {
    const { unmount } = render(<LiveRegion message="Contagem fixa" clearAfter={0} />);
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByText('Contagem fixa')).toBeTruthy();
    unmount();
  });
});

describe('SkipLink', () => {
  beforeEach(() => {
    // jsdom nao implementa scroll suave
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('move o foco para o alvo ao ser acionado', async () => {
    const alvo = document.createElement('main');
    alvo.id = 'main-content';
    alvo.tabIndex = -1;
    document.body.appendChild(alvo);

    render(<SkipLink targetId="main-content" />);
    fireEvent.click(screen.getByText('Pular para conteúdo principal'));

    await waitFor(() => expect(document.activeElement).toBe(alvo));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
    alvo.remove();
  });

  it('nao quebra quando o alvo nao existe', () => {
    render(<SkipLink targetId="nao-existe" />);
    expect(() => fireEvent.click(screen.getByText('Pular para conteúdo principal'))).not.toThrow();
  });
});
