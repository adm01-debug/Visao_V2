import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

/**
 * Exportacao do status dos canais (CSV/PDF) e aviso de camera desarmada,
 * resgatados do ramo feat-resgata-938 (PR #981) que nao entraram na main.
 */
vi.mock('@/integrations/supabase/client', () => {
  const query = {
    select: () => query,
    eq: () => query,
    order: async () => ({
      data: [
        { id: 'c1', channel_number: 1, name: 'Portaria', status: 'online' },
        { id: 'c2', channel_number: 2, name: 'Estacionamento', status: 'offline' },
      ],
      error: null,
    }),
    maybeSingle: async () => ({
      data: {
        id: 'n1',
        name: 'NVR Matriz',
        brand: 'intelbras',
        host: '10.0.0.2',
        rtsp_port: 554,
        channel_count: 2,
      },
      error: null,
    }),
  };
  const channel = { on: () => channel, subscribe: () => channel };
  return {
    supabase: { from: () => query, channel: () => channel, removeChannel: vi.fn() },
  };
});
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
vi.mock('@/components/layout/MainLayout', () => ({
  PageContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/PageMeta', () => ({ PageMeta: () => null }));

import NvrDetailPage from '../NvrDetailPage';

function montar() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/nvrs/n1']}>
        <Routes>
          <Route path="/nvrs/:id" element={<NvrDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('NvrDetailPage — status dos canais', () => {
  it('mostra os botoes de exportar CSV e PDF do status dos canais', async () => {
    montar();
    // A aba padrao e a Lista; os botoes de exportar ficam na aba Mosaico.
    const tab = await screen.findByRole('tab', { name: /mosaico/i });
    fireEvent.mouseDown(tab);
    fireEvent.click(tab);
    expect(await screen.findByLabelText('Exportar status dos canais em CSV')).toBeTruthy();
    expect(screen.getByLabelText('Exportar status dos canais em PDF')).toBeTruthy();
  });

  it('exibe o aviso de camera desarmada na tela de horarios', async () => {
    const { default: SchedulesPage } = await import('../SchedulesPage');
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/horarios']}>
          <SchedulesPage />
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(
      await screen.findByText(/Câmera desarmada não envia aviso nem inicia gravação/)
    ).toBeTruthy();
  });
});
