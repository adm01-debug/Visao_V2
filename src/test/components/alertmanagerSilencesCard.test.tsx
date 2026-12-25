/**
 * N-327 " sem Alertmanager no ar o cartao mostra um formulario que so devolve erro.
 * Agora mostra o estado "nao conectado" e para de consultar.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AlertmanagerSilencesCard } from '@/components/admin/AlertmanagerSilencesCard';

const invoke = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));

const log: unknown[] = [];
function renderCard() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AlertmanagerSilencesCard />
    </QueryClientProvider>
  );
}

beforeEach(() => invoke.mockReset());
afterEach(() => vi.clearAllTimers());

describe('AlertmanagerSilencesCard', () => {
  it('sem ALERTMANAGER_URL: mostra nao conectado, sem formulario e com uma unica chamada', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    invoke.mockResolvedValue({ data: { configured: false, silences: [] }, error: null });
    renderCard();

    expect(await screen.findByText(/Alertmanager nao conectado/)).toBeInTheDocument();
    expect(screen.queryByText(/Criar novo silence/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Criar silence/)).not.toBeInTheDocument();

    await vi.advanceTimersByTimeAsync(95_000);
    expect(invoke).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('configurado e com silence: mostra o formulario e o item', async () => {
    invoke.mockResolvedValue({
      data: {
        configured: true,
        silences: [
          {
            id: 'abc123def4',
            matchers: [{ name: 'alertname', value: 'CameraOffline', isRegex: false }],
            startsAt: new Date().toISOString(),
            endsAt: new Date(Date.now() + 3_600_000).toISOString(),
            createdBy: 'admin@visao.app',
            comment: 'manutencao',
            status: { state: 'active' },
          },
        ],
      },
      error: null,
    });
    renderCard();

    expect(await screen.findByText(/Criar novo silence/)).toBeInTheDocument();
    expect(screen.queryByText(/Alertmanager nao conectado/)).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText(/Nenhum silence ativo/)).not.toBeInTheDocument();
    });
    expect(screen.queryByText(/Falha ao listar/)).not.toBeInTheDocument();
    expect({ calls: invoke.mock.calls.length, args: invoke.mock.calls[0] }).toEqual('X');
  });
});
