import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

/**
 * A tela quebrava ao abrir: o refetchInterval da busca de canais lia
 * autoRefreshPaused/autoRefreshSeconds antes da declaracao (ReferenceError).
 */
vi.mock('@/integrations/supabase/client', () => {
  const query = {
    select: () => query,
    eq: () => query,
    order: async () => ({ data: [], error: null }),
    maybeSingle: async () => ({
      data: {
        id: 'n1',
        name: 'NVR Matriz',
        brand: 'intelbras',
        host: '10.0.0.2',
        rtsp_port: 554,
        channel_count: 4,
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

describe('NvrDetailPage', () => {
  it('abre o gravador em vez de cair na tela de erro', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/nvrs/n1']}>
          <Routes>
            <Route path="/nvrs/:id" element={<NvrDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect((await screen.findAllByText(/NVR Matriz/)).length).toBeGreaterThan(0);
  });
});
