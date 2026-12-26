import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, screen, waitFor, within, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';

/**
 * E050 / D36 — gravação é prova: os botões de apagar só existem para quem tem
 * `recordings.delete`. O piso por papel já dava a permissão só ao admin, então
 * aqui não há migration: o que se prova é a guarda da tela.
 */
class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as unknown as { ResizeObserver: typeof RO }).ResizeObserver = RO;
if (!(Element.prototype as unknown as { hasPointerCapture?: () => boolean }).hasPointerCapture) {
  (Element.prototype as unknown as { hasPointerCapture: () => boolean }).hasPointerCapture = () =>
    false;
  (Element.prototype as unknown as { releasePointerCapture: () => void }).releasePointerCapture =
    () => {};
  (Element.prototype as unknown as { scrollIntoView: () => void }).scrollIntoView = () => {};
}

const perms = { capabilities: new Set<string>() };

vi.mock('@/hooks/useCapabilities', () => ({
  useCapabilities: () => ({
    capabilities: perms.capabilities,
    loading: false,
    error: null,
    can: (c: string) => perms.capabilities.has(c),
    canAny: (...l: string[]) => l.some((c) => perms.capabilities.has(c)),
    canAll: (...l: string[]) => l.every((c) => perms.capabilities.has(c)),
    refetch: async () => {},
  }),
}));

const dbClips: Record<string, unknown>[] = [];
function buildChain() {
  const chain = {
    select: () => chain,
    order: () => chain,
    gte: () => chain,
    lt: () => chain,
    eq: () => chain,
    in: () => chain,
    delete: () => chain,
    then: async (onOk: (v: unknown) => unknown) => onOk({ data: dbClips.slice(), error: null }),
  };
  return chain;
}

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: null } }) },
    storage: {
      from: () => ({
        createSignedUrl: async (path: string) => ({
          data: { signedUrl: `https://signed/${path}` },
          error: null,
        }),
        remove: async () => ({ error: null }),
      }),
    },
    from: () => buildChain(),
  },
}));
vi.mock('@/hooks/useCameras', () => ({
  useCameras: () => ({ cameras: [{ id: 'cam-1', name: 'Entrada' }], loading: false }),
}));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' }, loading: false }),
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function makeClip(id: string) {
  const when = new Date(Date.now() - 60 * 60_000).toISOString();
  const filePath = `user-1/cam-1/clip-${id}.webm`;
  return {
    id,
    camera_id: 'cam-1',
    cameras: { name: 'Entrada' },
    start_time: when,
    end_time: when,
    duration: 30,
    size_bytes: 1024,
    status: 'completed',
    created_at: when,
    file_url: `https://x.supabase.co/storage/v1/object/sign/camera-clips/${filePath}?token=t${id}`,
    thumbnail_url: `https://x.supabase.co/storage/v1/object/sign/camera-clips/${filePath.replace('.webm', '.jpg')}?token=u${id}`,
  };
}

async function renderPage() {
  dbClips.length = 0;
  dbClips.push(makeClip('a1'));
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const { RecordingsPage } = await import('@/pages/RecordingsPage');
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <RecordingsPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
  // A lista carregou quando aparece o nome da câmera do clipe.
  await waitFor(() => expect(screen.getAllByText('Entrada').length).toBeGreaterThan(0), {
    timeout: 4000,
  });
}

afterEach(() => cleanup());

describe('RecordingsPage - apagar gravação (E050)', () => {
  beforeEach(() => {
    perms.capabilities = new Set(['cameras.view', 'recordings.view', 'alerts.view']);
  });

  it('sem recordings.delete não mostra o botão de excluir do cartão', async () => {
    await renderPage();
    // O cartão tem um menu (⋯) com Download; o item Excluir não pode existir.
    // Em grade e em lista o menu do cartão existe; em nenhum dos dois pode
    // aparecer a opção Excluir sem a permissão.
    const menus = screen.queryAllByLabelText(/Mais op/i);
    for (const m of menus) {
      fireEvent.click(m);
      expect(within(document.body).queryByText('Excluir')).toBeNull();
      fireEvent.keyDown(document.body, { key: 'Escape' });
    }
    expect(screen.queryByText('Excluir')).toBeNull();
  });

  it('com recordings.delete, o menu oferece excluir', async () => {
    perms.capabilities = new Set([
      'cameras.view',
      'recordings.view',
      'alerts.view',
      'recordings.delete',
    ]);
    await renderPage();
    const menus = screen.queryAllByLabelText(/Mais op/i);
    expect(menus.length).toBeGreaterThan(0);
    fireEvent.click(menus[0]);
    await waitFor(() => expect(screen.getAllByText('Excluir').length).toBeGreaterThan(0));
  });
});