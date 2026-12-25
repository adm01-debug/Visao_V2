import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => cadeia()),
    rpc: vi.fn(() => Promise.resolve({ data: [], error: null })),
    channel: vi.fn(() => ({ on: () => ({ subscribe: () => ({}) }) })),
    removeChannel: vi.fn(),
    functions: { invoke: vi.fn(() => Promise.resolve({ data: null, error: null })) },
  },
}));

vi.mock('@/contexts/AuthContext', () => {
  const usuario = { id: 'user-1' };
  return { useAuth: () => ({ user: usuario, loading: false }) };
});

vi.mock('@/components/PageMeta', () => ({ PageMeta: () => null }));

vi.mock('@/components/layout/MainLayout', () => ({
  PageContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('@/components/local-agents/RelayReliabilityCard', () => ({
  RelayReliabilityCard: () => null,
}));
vi.mock('@/components/local-agents/RelayPurgeHistoryCard', () => ({
  RelayPurgeHistoryCard: () => null,
}));
vi.mock('@/components/local-agents/RelayCameraTestCard', () => ({
  RelayCameraTestCard: () => null,
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

import LocalAgentsPage from '@/pages/LocalAgentsPage';

function cadeia() {
  const alvo: Record<string, unknown> = {};
  const encadeia = () => alvo;
  ['select', 'order', 'eq', 'limit', 'single', 'maybeSingle'].forEach((m) => {
    alvo[m] = encadeia;
  });
  alvo.then = (res: (valor: unknown) => unknown) =>
    Promise.resolve({ data: [], error: null }).then(res);
  return alvo;
}

describe('aba Como instalar', () => {
  it('nao mostra imagem de registry inexistente e manda compilar antes de rodar', async () => {
    const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={cliente}>
        <LocalAgentsPage />
      </QueryClientProvider>
    );
    await userEvent.click(screen.getByRole('tab', { name: /Como instalar/i }));

    const instrucoes = await screen.findAllByText((_, el) => el?.tagName === 'PRE');
    const texto = instrucoes.map((el) => el.textContent ?? '').join('\n');

    expect(texto).not.toMatch(/ghcr\.io\/visao/);
    expect(texto).toMatch(/docker build -t visao-agent \.\/agent/);
    expect(texto).toMatch(/cd agent && npm ci && npm run build/);
    expect(texto).toMatch(/node dist\/index\.js/);
  });
});
