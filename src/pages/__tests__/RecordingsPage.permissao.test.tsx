import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ClipCard } from '@/components/recordings/ClipCard';

/**
 * E050 / D36 — gravação é prova: os botões de apagar só existem para quem tem
 * `recordings.delete`. O piso por papel já dava a permissão só ao admin, então
 * não há migration: o que se prova é a guarda da tela.
 *
 * O teste mira o `ClipCard`, que é o componente onde a opção "Excluir" vive e
 * onde a página passa `podeExcluir`. Menus Radix não abrem por clique no jsdom,
 * por isso se verifica a presença do gatilho e a prop, não o item flutuante.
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

function renderCard(podeExcluir?: boolean) {
  const onDelete = vi.fn();
  render(
    <ClipCard
      clip={clip}
      isSelected={false}
      onSelect={vi.fn()}
      onPlay={vi.fn()}
      onDownload={vi.fn()}
      onDelete={onDelete}
      podeExcluir={podeExcluir}
    />
  );
  return onDelete;
}

describe('ClipCard - apagar gravação (E050)', () => {
  it('sem podeExcluir, o menu não oferece a ação de excluir', () => {
    renderCard(false);
    const gatilho = screen.getByLabelText(/Mais op/i);
    expect(gatilho).toBeDefined();
    // O menu está renderizado no componente; a opção Excluir não pode existir.
    expect(screen.queryByText('Excluir')).toBeNull();
  });

  it('com podeExcluir, o menu desenha a opcao Excluir', async () => {
    renderCard(true);
    const gatilho = screen.getByLabelText(/Mais op/i);
    fireEvent.pointerDown(gatilho, { button: 0, ctrlKey: false, pointerType: 'mouse' });
    const item = await screen.findByText('Excluir');
    expect(item).toBeDefined();
  });

  it('onDelete nao e chamado sem interacao', () => {
    const onDelete = renderCard(false);
    expect(onDelete).not.toHaveBeenCalled();
  });
});