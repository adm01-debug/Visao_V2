import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ClipCard } from '@/components/recordings/ClipCard';

/**
 * E050 / D36 — gravação é prova: a opção de apagar só existe para quem tem
 * `recordings.delete`. O piso por papel já dava a permissão só ao admin, então
 * não houve migration: o que se prova aqui é a guarda da tela.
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

function abrirMenu(podeExcluir?: boolean) {
  render(
    <ClipCard
      clip={clip}
      isSelected={false}
      onSelect={vi.fn()}
      onPlay={vi.fn()}
      onDownload={vi.fn()}
      onDelete={vi.fn()}
      podeExcluir={podeExcluir}
    />
  );
  fireEvent.pointerDown(screen.getByLabelText(/Mais op/i), {
    button: 0,
    ctrlKey: false,
    pointerType: 'mouse',
  });
}

describe('ClipCard - apagar gravacao (E050)', () => {
  it('sem podeExcluir o menu abre com Reproduzir e Download, sem Excluir', async () => {
    abrirMenu(false);
    const menu = await screen.findByRole('menu');
    await waitFor(() => expect(menu.textContent).toContain('Download'));
    expect(menu.textContent).toContain('Reproduzir');
    expect(menu.textContent).not.toContain('Excluir');
    expect(screen.queryByText('Excluir')).toBeNull();
  });

  it('com podeExcluir o menu abre com a opcao Excluir', async () => {
    abrirMenu(true);
    const menu = await screen.findByRole('menu');
    await waitFor(() => expect(menu.textContent).toContain('Excluir'));
  });

  it('onDelete so dispara clicando em Excluir', async () => {
    const onDelete = vi.fn();
    render(
      <ClipCard
        clip={clip}
        isSelected={false}
        onSelect={vi.fn()}
        onPlay={vi.fn()}
        onDownload={vi.fn()}
        onDelete={onDelete}
        podeExcluir
      />
    );
    fireEvent.pointerDown(screen.getByLabelText(/Mais op/i), {
      button: 0,
      ctrlKey: false,
      pointerType: 'mouse',
    });
    fireEvent.click(await screen.findByText('Excluir'));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});
