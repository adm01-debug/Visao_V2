import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  clips: [] as Record<string, unknown>[],
  update: vi.fn(),
  erro: vi.fn(),
  recusa: false,
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: h.erro } }));
vi.mock('@/hooks/useCameras', () => ({ useCameras: () => ({ cameras: [] }) }));
vi.mock('@/components/recordings/OfflineClipsPanel', () => ({ OfflineClipsPanel: () => null }));
vi.mock('@/components/recordings/RetentionSettingsPanel', () => ({
  RetentionSettingsPanel: () => null,
}));
vi.mock('@/components/recordings/VideoPlayerDialog', () => ({ VideoPlayerDialog: () => null }));
vi.mock('@/components/PageMeta', () => ({ PageMeta: () => null }));
vi.mock('@/integrations/supabase/client', () => {
  const lista = {
    select: () => lista,
    order: () => lista,
    gte: () => lista,
    then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: h.clips, error: null }).then(ok),
    update: (marcas: unknown) => ({
      in: (_: string, ids: string[]) => ({
        select: async () => {
          h.update(ids, marcas);
          return { data: h.recusa ? [] : ids.map((id) => ({ id })), error: null };
        },
      }),
    }),
  };
  return {
    supabase: { from: () => lista, auth: { getUser: async () => ({ data: { user: null } }) } },
  };
});

import { RecordingsPage } from '@/pages/RecordingsPage';

const clip = (id: string, marcas = {}) => ({
  id,
  cameras: { name: `Câmera ${id}` },
  start_time: new Date().toISOString(),
  duration: 5,
  status: 'completed',
  file_url: null,
  thumbnail_url: `https://x/${id}.jpg`,
  ...marcas,
});
const abrir = async () => {
  render(
    <MemoryRouter>
      <RecordingsPage />
    </MemoryRouter>
  );
  await screen.findByText('Câmera a');
};
const menu = async (posicao: number) => {
  await userEvent.click(screen.getAllByRole('button', { name: 'Mais opções' })[posicao]!);
  await screen.findByRole('menuitem', { name: 'Reproduzir' });
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  h.recusa = false;
  h.clips = [
    clip('a', { is_favorite: false, is_viewed: false }),
    clip('b', { is_favorite: true, is_viewed: true }),
  ];
});

describe('RecordingsPage · favoritas e vistas', () => {
  it('favorita pelo menu', async () => {
    await abrir();
    await menu(0);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Favoritar' }));
    expect(h.update).toHaveBeenCalledWith(['a'], { is_favorite: true });
    await waitFor(() => expect(screen.getAllByLabelText('Favorita')).toHaveLength(2));
  });

  it('abrir a gravação nova marca como vista, uma vez só', async () => {
    await abrir();
    expect(screen.getByText('Nova')).toBeInTheDocument();
    fireEvent.click(screen.getByAltText('Clip a'));
    await waitFor(() => expect(screen.queryByText('Nova')).toBeNull());
    expect(h.update).toHaveBeenCalledTimes(1);
    expect(h.update).toHaveBeenCalledWith(['a'], { is_viewed: true });
  });

  it('marca as selecionadas de uma vez', async () => {
    await abrir();
    await userEvent.click(screen.getAllByRole('checkbox')[0]!);
    await userEvent.click(screen.getByRole('button', { name: 'Marcar como vistas (2)' }));
    expect(h.update).toHaveBeenCalledWith(['a', 'b'], { is_viewed: true });
  });

  it('gravação recusada pelo banco avisa e não muda a tela', async () => {
    h.recusa = true;
    await abrir();
    await menu(0);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Favoritar' }));
    await waitFor(() => expect(h.erro).toHaveBeenCalled());
    expect(screen.getAllByLabelText('Favorita')).toHaveLength(1);
  });

  it('banco sem as colunas: não oferece as marcas', async () => {
    h.clips = [clip('a')];
    await abrir();
    expect(screen.queryByText('Nova')).toBeNull();
    expect(screen.queryByLabelText('Filtrar por marcação')).toBeNull();
    fireEvent.click(screen.getByAltText('Clip a'));
    await menu(0);
    expect(screen.queryByRole('menuitem', { name: 'Favoritar' })).toBeNull();
    expect(h.update).not.toHaveBeenCalled();
  });
});
