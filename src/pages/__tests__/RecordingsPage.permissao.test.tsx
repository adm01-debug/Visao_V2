import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { ClipCard } from '@/components/recordings/ClipCard';

/**
 * E116 — gravação é prova: o card não oferece mais Excluir nem Download.
 * O que sobra é Reproduzir; apagar deixou de existir na tela e virou arquivo
 * pelo gatilho do banco.
 */
const clip = {
  id: 'a1',
  camera_id: 'cam-1',
  cameras: { name: 'Entrada' },
  start_time: new Date().toISOString(),
  end_time: new Date().toISOString(),
  duration: 30,
  size_bytes: 1024,
  status: 'completed',
  created_at: new Date().toISOString(),
  file_url: 'https://x/a.webm',
  thumbnail_url: 'https://x/a.jpg',
} as never;

function abrirMenu() {
  render(<ClipCard clip={clip} isSelected={false} onSelect={vi.fn()} onPlay={vi.fn()} />);
  fireEvent.pointerDown(screen.getByLabelText(/Mais op/i), {
    button: 0,
    ctrlKey: false,
    pointerType: 'mouse',
  });
}

afterEach(() => cleanup());

describe('ClipCard - gravacao nao se apaga nem se baixa (E116)', () => {
  it('o menu abre so com Reproduzir', async () => {
    abrirMenu();
    await waitFor(() => expect(screen.getAllByRole('menu').length).toBeGreaterThan(0));
    const menus = screen.getAllByRole('menu');
    expect(menus.map((m) => m.textContent ?? '').join('|')).toContain('Reproduzir');
    const tudo = menus.map((m) => m.textContent).join('|');
    expect(tudo).not.toContain('Excluir');
    expect(tudo).not.toContain('Download');
  });

  it('Reproduzir dispara onPlay', async () => {
    const onPlay = vi.fn();
    render(<ClipCard clip={clip} isSelected={false} onSelect={vi.fn()} onPlay={onPlay} />);
    fireEvent.pointerDown(screen.getByLabelText(/Mais op/i), {
      button: 0,
      ctrlKey: false,
      pointerType: 'mouse',
    });
    fireEvent.click(await screen.findByText('Reproduzir'));
    expect(onPlay).toHaveBeenCalledTimes(1);
  });
});
