import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';

/**
 * Com a busca falhando, Alertas e Panico nao podem parecer vazios ("tudo
 * tranquilo", cartoes em zero): e o erro e o "Tentar novamente" que aparecem.
 */
const banco = { falha: true };

vi.mock('@/integrations/supabase/client', () => {
  const resposta = () =>
    banco.falha ? { data: null, error: new Error('sem rede') } : { data: [], error: null };
  const consulta = () => {
    const q = {
      select: () => q,
      eq: () => q,
      maybeSingle: async () => resposta(),
      order: () => q,
      limit: async () => resposta(),
      abortSignal: async () => resposta(),
    };
    return q;
  };
  const auth = { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) };
  return { supabase: { from: consulta, auth } };
});
vi.mock('@/contexts/AuthContext', () => {
  const user = { id: 'u1' };
  return { useAuth: () => ({ user }) };
});
vi.mock('@/hooks/useRealtimeAlerts', () => ({ useRealtimeAlerts: () => {} }));
vi.mock('@/hooks/useCameras', () => ({ useCameras: () => ({ cameras: [] }) }));
vi.mock('@/contexts/NotificationContext', () => ({
  useNotifications: () => ({ resetUnreadAlerts: vi.fn() }),
}));
vi.mock('@/hooks/useCapabilities', () => ({
  useCapabilities: () => ({ can: () => true, loading: false, capabilities: new Set() }),
}));
vi.mock('@/components/layout/MainLayout', () => ({
  PageContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/PageMeta', () => ({ PageMeta: () => null }));

import AlertsPage from '../AlertsPage';
import PanicEventsPage from '../PanicEventsPage';

function abrir(tela: React.ReactElement) {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter>
        <TooltipProvider>{tela}</TooltipProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('busca falhando nao vira "tudo tranquilo"', () => {
  beforeEach(() => {
    banco.falha = true;
    onlineManager.setOnline(true);
  });

  it('Alertas mostra o erro, sem cartoes em zero, e se recupera', async () => {
    abrir(<AlertsPage />);

    await screen.findByText('Não foi possível carregar os alertas');
    expect(screen.queryByText(/tranquilo/i)).toBeNull();
    expect(screen.queryByText('Nenhum alerta registrado')).toBeNull();
    expect(screen.getByText('— alertas • — não lidos')).toBeInTheDocument();

    banco.falha = false;
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    await screen.findByText('Seu sistema está tranquilo!');
    expect(screen.queryByText('Não foi possível carregar os alertas')).toBeNull();
    expect(screen.getByText('0 alertas • 0 não lidos')).toBeInTheDocument();
    // os cartoes aparecem uma vez so (a copia sem "carregando" mostrava zero falso)
    expect(screen.getAllByText('Não Lidos')).toHaveLength(1);
  });

  it('Panico sem rede nao diz que nunca houve evento', async () => {
    onlineManager.setOnline(false);
    abrir(<PanicEventsPage />);

    await screen.findByText('Não foi possível carregar os eventos de pânico');
    expect(screen.queryByText('Nenhum evento de pânico registrado ainda')).toBeNull();
  });

  it('Panico mostra o erro em vez de "nenhum evento" e se recupera', async () => {
    abrir(<PanicEventsPage />);

    await screen.findByText('Não foi possível carregar os eventos de pânico');
    expect(screen.queryByText('Nenhum evento de pânico registrado ainda')).toBeNull();

    banco.falha = false;
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    await screen.findByText('Nenhum evento de pânico registrado ainda');
  });
});
