import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { TooltipProvider } from '@/components/ui/tooltip';

const alerta = (id: string, message: string, severity: string, type: string) => ({
  id,
  camera_id: id === 'a1' ? 'cam-1' : 'cam-2',
  camera_name: id === 'a1' ? 'Portaria' : 'Doca',
  type,
  severity,
  message,
  timestamp: new Date(Date.now() - 60_000).toISOString(),
  is_read: true,
  thumbnail: null,
  escalation_level: 0,
});
const alertas = [
  alerta('a1', 'Pânico acionado na portaria', 'critical', 'panic'),
  alerta('a2', 'Câmera da doca sem sinal', 'high', 'camera_offline'),
];
const camera = (id: string, name: string) => ({
  id,
  name,
  location: 'Entrada',
  status: 'online',
  detected_people: 0,
  alerts_count: 0,
});

vi.mock('@/hooks/useCameras', () => ({
  useCameras: () => ({
    cameras: [camera('cam-1', 'Portaria'), camera('cam-2', 'Doca')],
    loading: false,
    updateCamera: vi.fn(),
    refetch: vi.fn(),
  }),
}));
vi.mock('@/hooks/useAlerts', () => ({
  useAlerts: () => ({
    alerts: alertas,
    loading: false,
    unreadCount: 0,
    markAllAsRead: vi.fn(),
    refetch: vi.fn(),
  }),
}));
vi.mock('@/hooks/useRules', () => ({ useRules: () => ({ rules: [], loading: false }) }));
vi.mock('@/hooks/useDashboardLayout', () => ({
  useDashboardLayout: () => ({
    widgets: [],
    isWidgetVisible: (id: string) => id === 'alerts',
    toggleWidget: vi.fn(),
    reorderWidgets: vi.fn(),
    resetLayout: vi.fn(),
  }),
}));
vi.mock('@/components/dashboard/WidgetBoard', () => ({ WidgetBoard: () => null }));
vi.mock('@/components/arquivados/AvisoDeArquivados', () => ({ AvisoDeArquivados: () => null }));

import { DashboardV2 } from '../DashboardV2';

function abre() {
  render(
    <HelmetProvider>
      <MemoryRouter>
        <TooltipProvider>
          <DashboardV2 />
        </TooltipProvider>
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('DashboardV2 — filtros de alerta', () => {
  beforeEach(() => {
    localStorage.clear();
    // O tour abre sozinho, toma o foco e fecharia o painel de filtros.
    localStorage.setItem('visao-onboarding-v1', 'true');
  });

  it('filtra por gravidade, conta quantos sobraram e limpa', async () => {
    const user = userEvent.setup();
    abre();
    expect(screen.getByText(/Pânico acionado/)).toBeInTheDocument();
    expect(screen.getByText(/doca sem sinal/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Filtros/ }));
    const painel = await screen.findByRole('dialog');
    await user.click(within(painel).getByRole('button', { name: 'Crítica' }));
    expect(screen.getByText(/Pânico acionado/)).toBeInTheDocument();
    expect(screen.queryByText(/doca sem sinal/)).toBeNull();
    expect(screen.getByText('Mostrando 1 de 2 alertas')).toBeInTheDocument();

    await user.click(within(painel).getByRole('button', { name: 'Baixa' }));
    expect(screen.getByText('Nenhum alerta encontrado')).toBeInTheDocument();

    await user.click(within(painel).getByRole('button', { name: 'Limpar' }));
    expect(screen.getByText(/doca sem sinal/)).toBeInTheDocument();
    expect(screen.queryByText(/Mostrando/)).toBeNull();
  });
});
