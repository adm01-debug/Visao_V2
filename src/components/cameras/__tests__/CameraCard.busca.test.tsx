import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { TooltipProvider } from '@/components/ui/tooltip';

vi.mock('@/components/VideoStreamPlayer', () => ({ VideoStreamPlayer: () => null }));
vi.mock('@/components/ClipRecorderControls', () => ({ ClipRecorderControls: () => null }));

import { CameraCard } from '../CameraCard';

const onRemove = vi.fn();
const abrir = (searchQuery: string) =>
  render(
    <MemoryRouter>
      <TooltipProvider>
        <CameraCard
          camera={{ id: 'c1', name: 'Doca Norte', location: 'Pátio', status: 'online' } as never}
          isSelected={false}
          viewMode="grid-2x2"
          onSelect={vi.fn()}
          onExpand={vi.fn()}
          onSettings={vi.fn()}
          onRemove={onRemove}
          searchQuery={searchQuery}
        />
      </TooltipProvider>
    </MemoryRouter>
  );

describe('CameraCard', () => {
  it('destaca o trecho buscado no nome e no local', () => {
    const { container } = abrir('do');
    expect([...container.querySelectorAll('mark')].map((m) => m.textContent)).toEqual(['Do']);
  });

  it('sem busca não destaca nada', () => {
    const { container } = abrir('');
    expect(container.querySelector('mark')).toBeNull();
    expect(screen.getByText('Doca Norte')).toBeInTheDocument();
  });

  it('o menu leva para a página de status da câmera', async () => {
    abrir('');
    await userEvent.click(screen.getByRole('button', { name: 'Ação' }));
    expect(await screen.findByRole('menuitem', { name: 'Ver status' })).toHaveAttribute(
      'href',
      '/cameras/c1/status'
    );
  });

  it('Remover pede a remoção desta câmera', async () => {
    abrir('');
    await userEvent.click(screen.getByRole('button', { name: 'Ação' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Remover' }));
    expect(onRemove).toHaveBeenCalledOnce();
  });
});
