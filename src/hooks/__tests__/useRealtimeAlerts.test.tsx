/**
 * `useRealtimeAlerts` — acumulo e estado de conexao.
 *
 * O documento REAL-TIME.md especifica `{ alerts, isConnected }` alem do
 * callback `onNewAlert`. Estes casos fixam que o acumulo respeita o filtro de
 * severidade, que `isConnected` reflete o status do canal e que o callback
 * continua recebendo todos os alertas (consumidores anteriores dependem disso).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { DbAlert } from '../useAlerts';

type Handler = (payload: { new: unknown; old: unknown }) => void;

const handlers: Record<string, Handler> = {};
let subscribeCb: ((status: string) => void) | null = null;
const removeChannel = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    channel: () => {
      const chain = {
        on: (_evt: string, filter: { event: string }, cb: Handler) => {
          // O hook registra INSERT/UPDATE/DELETE neste mesmo canal; a chave
          // precisa ser o evento do filtro, senao o ultimo sobrescreve os outros.
          handlers[filter.event] = cb;
          return chain;
        },
        subscribe: (cb: (status: string) => void) => {
          subscribeCb = cb;
          return chain;
        },
      };
      return chain;
    },
    removeChannel,
  },
}));

vi.mock('sonner', () => ({ toast: { error: vi.fn(), warning: vi.fn(), info: vi.fn() } }));
vi.mock('@/lib/alertSounds', () => ({ playAlertSound: vi.fn(), playCriticalAlertSound: vi.fn() }));
vi.mock('@/lib/browserNotifications', () => ({
  showBrowserNotification: vi.fn(),
  getBrowserNotificationsEnabled: () => false,
  getNotificationPermission: () => 'default',
}));
vi.mock('@/lib/logger', () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

async function importarHook() {
  const mod = await import('../useRealtimeAlerts');
  return mod.useRealtimeAlerts;
}

const alerta = (id: string, severity: string): DbAlert =>
  ({ id, severity, message: `msg ${id}`, camera_name: 'Camera 1', type: 'security' }) as DbAlert;

const baseOptions = {
  onNewAlert: vi.fn(),
  onAlertUpdated: vi.fn(),
  onAlertDeleted: vi.fn(),
};

describe('useRealtimeAlerts', () => {
  beforeEach(() => {
    for (const k of Object.keys(handlers)) delete handlers[k];
    subscribeCb = null;
    removeChannel.mockClear();
    baseOptions.onNewAlert.mockClear();
  });

  it('acumula os alertas recebidos e marca conexao ao receber SUBSCRIBED', async () => {
    const useRealtimeAlerts = await importarHook();
    const { result } = renderHook(() => useRealtimeAlerts(baseOptions));

    expect(result.current.alerts).toEqual([]);
    expect(result.current.isConnected).toBe(false);

    act(() => subscribeCb?.('SUBSCRIBED'));
    act(() => handlers.INSERT?.({ new: alerta('a1', 'high'), old: {} }));

    expect(result.current.isConnected).toBe(true);
    expect(result.current.alerts.map((a) => a.id)).toEqual(['a1']);
  });

  it('filtra o acumulo pela severidade pedida mas entrega tudo ao callback', async () => {
    const useRealtimeAlerts = await importarHook();
    const { result } = renderHook(() =>
      useRealtimeAlerts({ ...baseOptions, severity: ['critical'] })
    );

    act(() => handlers.INSERT?.({ new: alerta('baixo', 'low'), old: {} }));
    act(() => handlers.INSERT?.({ new: alerta('critico', 'critical'), old: {} }));

    expect(result.current.alerts.map((a) => a.id)).toEqual(['critico']);
    expect(baseOptions.onNewAlert).toHaveBeenCalledTimes(2);
  });

  it('remove do acumulo quando o alerta e excluido', async () => {
    const useRealtimeAlerts = await importarHook();
    const { result } = renderHook(() => useRealtimeAlerts(baseOptions));

    act(() => handlers.INSERT?.({ new: alerta('x1', 'medium'), old: {} }));
    expect(result.current.alerts).toHaveLength(1);

    act(() => handlers.DELETE?.({ new: {}, old: { id: 'x1' } }));
    expect(result.current.alerts).toHaveLength(0);
  });

  it('nao inscreve no realtime quando desabilitado', async () => {
    const useRealtimeAlerts = await importarHook();
    const { result } = renderHook(() => useRealtimeAlerts({ ...baseOptions, enabled: false }));

    expect(Object.keys(handlers)).toHaveLength(0);
    expect(result.current.isConnected).toBe(false);
  });
});
