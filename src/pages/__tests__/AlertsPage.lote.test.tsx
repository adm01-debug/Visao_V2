import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

/**
 * E038 — as acoes em lote de alertas (marcar como lido/arquivar) sao a
 * permissao alerts.acknowledge. Um viewer, que so tem alerts.view, nao deve
 * ve-las; o operator, que tem a permissao, deve.
 */
const state = { capabilities: new Set<string>(), loading: false };

vi.mock('@/hooks/useCapabilities', () => ({
  useCapabilities: () => ({
    capabilities: state.capabilities,
    loading: state.loading,
    error: null,
    can: (c: string) => state.capabilities.has(c),
    canAny: (...l: string[]) => l.some((c) => state.capabilities.has(c)),
    canAll: (...l: string[]) => l.every((c) => state.capabilities.has(c)),
    refetch: async () => {},
  }),
}));

vi.mock('@/contexts/NotificationContext', () => ({
  useNotifications: () => ({ resetUnreadAlerts: vi.fn() }),
}));

vi.mock('@/hooks/useCameras', () => ({
  useCameras: () => ({ cameras: [], loading: false, refetch: vi.fn() }),
}));

vi.mock('@/components/layout/MainLayout', () => ({
  PageContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('@/components/PageMeta', () => ({ PageMeta: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const markAsRead = vi.fn(async () => {});
const archiveAlerts = vi.fn(async () => {});

vi.mock('@/hooks/useAlerts', () => ({
  useAlerts: () => ({
    alerts: [
      {
        id: 'a1',
        user_id: 'u1',
        camera_id: 'c1',
        camera_name: 'Entrada',
        type: 'security',
        severity: 'high',
        title: 'Movimento',
        message: 'Alguem passou',
        is_read: false,
        created_at: new Date().toISOString(),
        timestamp: new Date().toISOString(),
        metadata: {},
      },
    ],
    loading: false,
    error: null,
    fetchAlerts: vi.fn(),
    refetch: vi.fn(),
    createAlert: vi.fn(),
    markAsRead,
    markAllAsRead: vi.fn(),
    archiveAlerts,
    unreadCount: 1,
  }),
}));

import { TooltipProvider } from '@/components/ui/tooltip';
import { AlertsPage } from '@/pages/AlertsPage';

const renderPagina = () =>
  render(
    <TooltipProvider>
      <AlertsPage />
    </TooltipProvider>
  );

function selecionarPrimeiro() {
  const caixas = screen.getAllByRole('checkbox');
  fireEvent.click(caixas[caixas.length - 1]);
}

describe('AlertsPage - acoes em lote (E038)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.loading = false;
  });

  it('sem alerts.acknowledge nao mostra marcar como lido nem arquivar', async () => {
    state.capabilities = new Set(['alerts.view']);
    renderPagina();
    await waitFor(() => expect(screen.getByText(/Mostrando/)).toBeDefined());
    selecionarPrimeiro();
    await waitFor(() => expect(screen.getByText(/alertas selecionados/)).toBeDefined());
    expect(screen.queryByText('Marcar como lidos')).toBeNull();
    expect(screen.queryByText('Arquivar')).toBeNull();
    // o Cancelar sempre existe, para ninguem ficar preso na selecao
    expect(screen.getByText('Cancelar')).toBeDefined();
  });

  it('com alerts.acknowledge mostra e executa marcar como lido', async () => {
    state.capabilities = new Set(['alerts.view', 'alerts.acknowledge']);
    renderPagina();
    await waitFor(() => expect(screen.getByText(/Mostrando/)).toBeDefined());
    selecionarPrimeiro();
    const botao = await screen.findByText('Marcar como lidos');
    fireEvent.click(botao);
    await waitFor(() => expect(markAsRead).toHaveBeenCalledWith('a1'));
  });

  it('com alerts.acknowledge arquiva os selecionados só depois de confirmar', async () => {
    state.capabilities = new Set(['alerts.view', 'alerts.acknowledge']);
    renderPagina();
    await waitFor(() => expect(screen.getByText(/Mostrando/)).toBeDefined());
    selecionarPrimeiro();
    fireEvent.click(await screen.findByRole('button', { name: 'Arquivar' }));
    expect(archiveAlerts).not.toHaveBeenCalled();
    expect(await screen.findByText('Arquivar o alerta?')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Arquivar' }));
    await waitFor(() => expect(archiveAlerts).toHaveBeenCalledWith(['a1']));
    await waitFor(() => expect(screen.queryByText(/alertas selecionados/)).toBeNull());
  });
});
