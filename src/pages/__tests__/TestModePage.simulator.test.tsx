/**
 * `components/dashboard/EventSimulator.tsx` recebeu o gate de modo de teste e a
 * marca `is_test=true` (`:91-121`) e ficou preso num componente órfão: o único
 * importador era `components/dashboard/DashboardControlsBar.tsx:56`, que também
 * não é montado por ninguém. Resultado: `TestModePage` armava o dry-run e lia o
 * relatório de sombra (`DryRunReportCard`), mas não existia UI que produzisse o
 * evento de sombra.
 *
 * Este teste trava a ligação: o botão está na tela do modo de teste, inerte fora
 * da sessão e ativo dentro dela.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';

class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as unknown as { ResizeObserver: typeof RO }).ResizeObserver = RO;

let sessaoAtiva: {
  scope: string;
  scope_ids: string[];
  duration_minutes: number;
  expires_at: string;
} | null = null;
let cameras: { id: string; name: string }[] = [];

vi.mock('@/hooks/useTestMode', () => ({
  useTestMode: () => ({
    activeSession: sessaoAtiva,
    isActive: Boolean(sessaoAtiva),
    stop: vi.fn(),
    refetch: vi.fn(),
    isLoading: false,
  }),
}));
vi.mock('@/hooks/useCameras', () => ({
  useCameras: () => ({ cameras, loading: false, error: null }),
}));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1' }, loading: false }),
}));
vi.mock('@/integrations/supabase/client', () => {
  const chain = {
    select: () => chain,
    order: () => chain,
    limit: () => chain,
    eq: () => chain,
    insert: () => Promise.resolve({ error: null }),
    then: (onOk: (v: unknown) => unknown) => onOk({ data: [], error: null }),
  };
  return {
    supabase: {
      from: () => chain,
      channel: () => ({ on: () => ({ subscribe: () => ({}) }), subscribe: () => ({}) }),
      removeChannel: () => Promise.resolve('ok'),
    },
  };
});
vi.mock('@/components/layout/MainLayout', () => ({
  PageContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/PageMeta', () => ({ PageMeta: () => null }));
vi.mock('@/components/testMode/TestModeDialog', () => ({ TestModeDialog: () => null }));
vi.mock('@/components/testMode/DryRunReportCard', () => ({ DryRunReportCard: () => null }));

import TestModePage from '@/pages/TestModePage';

function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <MemoryRouter>
      <QueryClientProvider client={qc}>
        <TooltipProvider>
          <TestModePage />
        </TooltipProvider>
      </QueryClientProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  sessaoAtiva = null;
  cameras = [{ id: 'cam-1', name: 'Portaria' }];
});
afterEach(cleanup);

describe('TestModePage — simulador de evento de sombra', () => {
  it('o botão de simular está na tela', async () => {
    montar();
    expect(await screen.findByRole('button', { name: 'Simular eventos' })).toBeInTheDocument();
  });

  it('sem sessão de teste ativa o botão fica desabilitado', async () => {
    sessaoAtiva = null;
    montar();
    expect(await screen.findByRole('button', { name: 'Simular eventos' })).toBeDisabled();
  });

  it('com sessão de teste ativa o botão fica habilitado', async () => {
    sessaoAtiva = {
      scope: 'all',
      scope_ids: [],
      duration_minutes: 15,
      expires_at: new Date(Date.now() + 900_000).toISOString(),
    };
    montar();
    expect(await screen.findByRole('button', { name: 'Simular eventos' })).toBeEnabled();
  });
});
