import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const from = vi.fn();
const rpc = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => from(...args),
    rpc: (...args: unknown[]) => rpc(...args),
  },
}));

vi.mock('@/contexts/AuthContext', () => {
  // Objeto estavel: `useAuth` devolve a mesma referencia a cada render, senao o
  // `useCallback` de carga muda de identidade e o efeito recarrega sem parar.
  const usuario = { id: 'user-1' };
  return { useAuth: () => ({ user: usuario, loading: false }) };
});

vi.mock('@/components/PageMeta', () => ({ PageMeta: () => null }));

vi.mock('@/components/layout/MainLayout', () => ({
  PageContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

import MonitoringCentersPage from '@/pages/MonitoringCentersPage';

interface Cadeia {
  select: () => Cadeia;
  order: () => Cadeia;
  limit: () => Cadeia;
  then: (res: (valor: unknown) => unknown) => Promise<unknown>;
}

/** Cadeia encadeavel que devolve `data` quando aguardada. */
function cadeia(data: unknown[]): Cadeia {
  const alvo: Record<string, unknown> = {};
  const encadeia = () => alvo;
  alvo.select = encadeia;
  alvo.order = encadeia;
  alvo.limit = encadeia;
  alvo.then = (res: (valor: unknown) => unknown) =>
    Promise.resolve({ data, error: null }).then(res);
  return alvo as unknown as Cadeia;
}

const CONTA = {
  id: 'acc-1',
  label: 'Sigma matriz',
  provider: 'sigma',
  account_code: '1A2B',
  partition_code: '00',
  receiver_number: '1',
  line_prefix: '1',
  endpoint_url: 'https://receptora.exemplo.com.br/dc09',
  event_kinds: ['intrusion', 'heartbeat'],
  enabled: true,
  last_heartbeat_at: null,
};

const DESPACHO = {
  id: 'd-1',
  account_id: 'acc-1',
  event_kind: 'intrusion',
  contact_code: '130',
  qualifier: 'E',
  zone_code: '002',
  status: 'failed',
  attempts: 2,
  next_attempt_at: '2026-12-07T18:45:00.000Z',
  last_error: 'timeout ao entregar',
  created_at: '2026-12-07T18:30:00.000Z',
};

beforeEach(() => {
  from.mockReset();
  rpc.mockReset();
  from.mockImplementation((tabela: string) =>
    cadeia(tabela === 'monitoring_center_accounts' ? [] : [])
  );
});

describe('MonitoringCentersPage', () => {
  it('mostra o estado vazio com caminho para cadastrar a primeira central', async () => {
    render(<MonitoringCentersPage />);

    expect(await screen.findByText(/Nenhuma central cadastrada/)).toBeInTheDocument();
    expect(screen.getByText(/Nenhum despacho registrado/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Cadastrar a primeira central/ })
    ).toBeInTheDocument();
  });

  it('lista a conta cadastrada e mostra o quadro DC-09 que sera entregue', async () => {
    from.mockImplementation((tabela: string) =>
      cadeia(tabela === 'monitoring_center_accounts' ? [CONTA] : [])
    );

    render(<MonitoringCentersPage />);

    expect((await screen.findAllByText('Sigma matriz')).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/1A2B/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/ADM-CID/).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Enfileirar evento de teste/ })).toBeInTheDocument();
  });

  it('mostra a fila com estado traduzido e o ultimo erro', async () => {
    from.mockImplementation((tabela: string) =>
      cadeia(tabela === 'monitoring_center_accounts' ? [CONTA] : [DESPACHO])
    );

    render(<MonitoringCentersPage />);

    expect(await screen.findByText('Falhou')).toBeInTheDocument();
    expect(screen.getByText('timeout ao entregar')).toBeInTheDocument();
    expect(screen.getByText('intrusion')).toBeInTheDocument();
  });
});
