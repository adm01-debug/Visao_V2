import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const getSession = vi.fn(async () => ({ data: { session: { access_token: 'jwt-do-dono' } } }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { auth: { getSession: () => getSession() } },
}));

const toast = vi.fn();
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast }) }));

import { ApiKeysPanel } from '@/components/api-keys/ApiKeysPanel';

const CHAVE_EXISTENTE = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'ERP da matriz',
  key_prefix: 'vsk_ac33c06c',
  last_used_at: null,
  expires_at: null,
  revoked_at: null,
  created_at: '2026-12-12T10:00:00.000Z',
  updated_at: '2026-12-12T10:00:00.000Z',
};

function renderizar() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ApiKeysPanel />
    </QueryClientProvider>
  );
}

function resposta(status: number, corpo: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => corpo,
  } as unknown as Response;
}

describe('ApiKeysPanel (N-182)', () => {
  beforeEach(() => {
    toast.mockClear();
    getSession.mockClear();
    vi.unstubAllGlobals();
  });

  it('lista as chaves do dono com prefixo e situação', async () => {
    const fetchMock = vi.fn(async () => resposta(200, { keys: [CHAVE_EXISTENTE] }));
    vi.stubGlobal('fetch', fetchMock);
    renderizar();

    expect(await screen.findByText('ERP da matriz')).toBeInTheDocument();
    expect(screen.getByText('vsk_ac33c06c…')).toBeInTheDocument();
    expect(screen.getByText('Ativa')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/functions/v1/api-keys'),
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer jwt-do-dono' }),
      })
    );
  });

  it('mostra estado vazio quando não há chave', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => resposta(200, { keys: [] }))
    );
    renderizar();
    expect(await screen.findByText(/Nenhuma chave criada/)).toBeInTheDocument();
  });

  it('cria a chave e exibe o valor uma única vez', async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) =>
      init.method === 'POST'
        ? resposta(201, {
            key: {
              id: 'novo',
              key: 'vsk_abc123def456',
              key_prefix: 'vsk_abc123de',
              name: 'BI',
              expires_at: null,
            },
          })
        : resposta(200, { keys: [] })
    );
    vi.stubGlobal('fetch', fetchMock);
    renderizar();

    await screen.findByText(/Nenhuma chave criada/);
    await userEvent.type(screen.getByLabelText('Nome da integração'), 'BI');
    await userEvent.click(screen.getByRole('button', { name: /Criar chave/ }));

    expect(await screen.findByText('vsk_abc123def456')).toBeInTheDocument();
    const chamadaPost = fetchMock.mock.calls.find(
      ([, init]) => (init as RequestInit).method === 'POST'
    );
    expect(JSON.parse((chamadaPost![1] as RequestInit).body as string)).toEqual({
      name: 'BI',
      expires_at: null,
    });
  });

  it('revoga a chave existente e avisa que integrações perdem acesso', async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) =>
      init.method === 'DELETE'
        ? resposta(200, { revoked: true, deleted: false })
        : resposta(200, { keys: [CHAVE_EXISTENTE] })
    );
    vi.stubGlobal('fetch', fetchMock);
    renderizar();

    await screen.findByText('ERP da matriz');
    await userEvent.click(screen.getByRole('button', { name: 'Revogar ERP da matriz' }));

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Chave revogada' }))
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(`/functions/v1/api-keys/${CHAVE_EXISTENTE.id}`),
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('mostra o erro do servidor quando o limite de chaves é atingido', async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) =>
      init.method === 'POST'
        ? resposta(400, { error: 'limite de 10 chaves ativas por usuario' })
        : resposta(200, { keys: [] })
    );
    vi.stubGlobal('fetch', fetchMock);
    renderizar();

    await screen.findByText(/Nenhuma chave criada/);
    await userEvent.type(screen.getByLabelText('Nome da integração'), 'ERP');
    await userEvent.click(screen.getByRole('button', { name: /Criar chave/ }));

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Não foi possível criar',
          description: 'limite de 10 chaves ativas por usuario',
        })
      )
    );
  });
});
