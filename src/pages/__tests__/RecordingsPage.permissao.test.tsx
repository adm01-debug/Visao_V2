import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ClipCard } from '@/components/recordings/ClipCard';

/**
 * E050 / D36 — gravação é prova.
 *
 * Antes esta tela provava que só quem tem `recordings.delete` via "Excluir".
 * A regra do dono (E116: guardar tudo para sempre) tirou a exclusão de vez:
 * o que se prova aqui é que a opção não existe para ninguém.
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
  render(
    <ClipCard
      clip={clip}
      isSelected={false}
      onSelect={vi.fn()}
      onPlay={vi.fn()}
      onDownload={vi.fn()}
    />
  );
  fireEvent.pointerDown(screen.getByLabelText(/Mais op/i), {
    button: 0,
    ctrlKey: false,
    pointerType: 'mouse',
  });
}

describe('ClipCard - apagar gravacao removido (E050/E116)', () => {
  it('o menu abre com Reproduzir e Download, sem Excluir', async () => {
    abrirMenu();
    const menu = await screen.findByRole('menu');
    await waitFor(() => expect(menu.textContent).toContain('Download'));
    expect(menu.textContent).toContain('Reproduzir');
    expect(menu.textContent).not.toContain('Excluir');
    expect(screen.queryByText('Excluir')).toBeNull();
  });
});
