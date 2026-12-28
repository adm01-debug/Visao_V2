import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

/**
 * E052 (N-367) — o filtro padrão de severidade era um array literal dentro do
 * hook: cada render criava um array novo, `showAlertToast` mudava de identidade
 * e o efeito refazia a assinatura do canal. Três renders rasos precisam abrir
 * um único canal.
 */
const canal = vi.hoisted(() => ({ chamadas: 0 }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    channel: (_nome: string) => {
      canal.chamadas += 1;
      const ch = { on: () => ch, subscribe: () => ch };
      return ch;
    },
    removeChannel: vi.fn(),
  },
}));

vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  }),
}));

import { useRealtimeAlertNotifications } from '@/hooks/useRealtimeAlertNotifications';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

beforeEach(() => {
  canal.chamadas = 0;
});

describe('useRealtimeAlertNotifications', () => {
  it('abre um único canal mesmo com renders seguidos', () => {
    const { rerender, unmount } = renderHook(() => useRealtimeAlertNotifications(), { wrapper });
    rerender();
    rerender();
    unmount();

    expect(canal.chamadas).toBeLessThanOrEqual(1);
  });

  it('não abre canal nenhum quando está desligado', () => {
    const { unmount } = renderHook(() => useRealtimeAlertNotifications({ enabled: false }), {
      wrapper,
    });
    unmount();

    expect(canal.chamadas).toBe(0);
  });
});
