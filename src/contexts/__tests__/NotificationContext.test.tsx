import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, cleanup, waitFor } from '@testing-library/react';

/**
 * E043 (N-369 parcial) — NotificationContext de verdade: o contador de não
 * lidos sobe com alerta novo (só os de severidade alta) e zera com
 * resetUnreadAlerts.
 */
type RealtimeHandler = (payload: { new: Record<string, unknown> }) => void;
const rt = vi.hoisted(() => ({
  handler: null as RealtimeHandler | null,
  removeChannel: vi.fn(),
  invalidate: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    channel: () => {
      const ch = {
        on: (_event: string, _filter: unknown, handler: RealtimeHandler) => {
          rt.handler = handler;
          return ch;
        },
        subscribe: () => ch,
      };
      return ch;
    },
    removeChannel: rt.removeChannel,
  },
}));

vi.mock('sonner', () => ({ toast: { warning: vi.fn(), info: vi.fn(), error: vi.fn() } }));

vi.mock('@tanstack/react-query', async (orig) => {
  const real = await orig<typeof import('@tanstack/react-query')>();
  return {
    ...real,
    useQueryClient: () => ({ invalidateQueries: rt.invalidate }),
  };
});

import { NotificationProvider, useNotifications } from '@/contexts/NotificationContext';

function Sonda() {
  const { unreadAlertsCount, resetUnreadAlerts } = useNotifications();
  return (
    <div>
      <span data-testid="contador">{unreadAlertsCount}</span>
      <button onClick={resetUnreadAlerts}>zerar</button>
    </div>
  );
}

function montar() {
  return render(
    <NotificationProvider>
      <Sonda />
    </NotificationProvider>
  );
}

const alerta = (severidade: string) => ({
  id: 'a1',
  timestamp: new Date().toISOString(),
  camera_name: 'Entrada',
  severity: severidade,
  title: 'Movimento',
  message: 'Alguem passou',
  type: 'security',
  created_at: new Date().toISOString(),
});

beforeEach(() => {
  rt.handler = null;
  rt.removeChannel.mockClear();
  rt.invalidate.mockClear();
});
afterEach(() => cleanup());

describe('NotificationContext', () => {
  it('comeca zerado', async () => {
    montar();
    expect(screen.getByTestId('contador').textContent).toBe('0');
  });

  it('alerta critico novo sobe o contador', async () => {
    montar();
    await waitFor(() => expect(rt.handler).not.toBeNull());
    act(() => {
      rt.handler!({ new: alerta('critical') });
    });
    await waitFor(() => expect(screen.getByTestId('contador').textContent).toBe('1'));
  });

  it('alerta de severidade baixa nao conta como nao lido', async () => {
    montar();
    await waitFor(() => expect(rt.handler).not.toBeNull());
    act(() => {
      rt.handler!({ new: alerta('low') });
    });
    expect(screen.getByTestId('contador').textContent).toBe('0');
  });

  it('resetUnreadAlerts zera o contador', async () => {
    montar();
    await waitFor(() => expect(rt.handler).not.toBeNull());
    act(() => {
      rt.handler!({ new: alerta('high') });
    });
    await waitFor(() => expect(screen.getByTestId('contador').textContent).toBe('1'));
    act(() => {
      screen.getByText('zerar').click();
    });
    await waitFor(() => expect(screen.getByTestId('contador').textContent).toBe('0'));
  });

  it('alerta novo invalida as consultas de alertas', async () => {
    montar();
    await waitFor(() => expect(rt.handler).not.toBeNull());
    act(() => {
      rt.handler!({ new: alerta('critical') });
    });
    await waitFor(() => expect(rt.invalidate).toHaveBeenCalled());
  });

  it('desmontar remove o canal de tempo real', async () => {
    const { unmount } = montar();
    await waitFor(() => expect(rt.handler).not.toBeNull());
    unmount();
    expect(rt.removeChannel).toHaveBeenCalledTimes(1);
  });
});
