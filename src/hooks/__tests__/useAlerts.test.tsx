import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

const alertsRef: { current: unknown[] } = { current: [] };
const insertSingle = vi.fn();
const updateSingle = vi.fn();
const deleteEq = vi.fn(async () => ({ error: null }));
const deleteIn = vi.fn(async (): Promise<{ error: Error | null }> => ({ error: null }));
let updateBuilder: { eq: ReturnType<typeof vi.fn> };

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: () => ({
          abortSignal: async () => ({ data: alertsRef.current, error: null }),
        }),
      }),
      insert: () => ({ select: () => ({ single: () => insertSingle() }) }),
      update: () => {
        const b = {
          eq: vi.fn(() =>
            Object.assign(Promise.resolve({ error: null }), {
              select: () => ({ single: () => updateSingle() }),
            })
          ),
        };
        updateBuilder = b;
        return b;
      },
      delete: () => ({ eq: deleteEq, in: deleteIn }),
    }),
  },
}));

// A mesma pessoa a cada desenho, como no app: objeto novo faria a lista recarregar sem parar.
const pessoa = vi.hoisted(() => ({ id: 'user-1' }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: pessoa }) }));

const toastSuccess = vi.fn();
const toastError = vi.fn();
const toastInfo = vi.fn();
vi.mock('sonner', () => ({
  toast: {
    success: (...a: unknown[]) => toastSuccess(...a),
    error: (...a: unknown[]) => toastError(...a),
    info: (...a: unknown[]) => toastInfo(...a),
  },
}));

const enfileirarSeOffline = vi.fn(async () => false);
vi.mock('@/lib/offlineMutations', () => ({
  enfileirarSeOffline: (a: unknown) => enfileirarSeOffline(a),
  MENSAGEM_NA_FILA: 'na fila',
}));

vi.mock('@/lib/queryTimeout', () => ({ querySignal: () => undefined }));

const realtimeHandlers: Record<string, unknown> = {};
const useRealtimeAlerts = vi.fn((opts: Record<string, unknown>) => {
  Object.assign(realtimeHandlers, opts);
});
vi.mock('../useRealtimeAlerts', () => ({ useRealtimeAlerts: (o: never) => useRealtimeAlerts(o) }));

import { useAlerts } from '../useAlerts';

function alert(id: string, is_read = false) {
  return { id, is_read, message: `alerta ${id}`, timestamp: '2026-01-01T00:00:00Z' };
}

describe('useAlerts', () => {
  beforeEach(() => {
    alertsRef.current = [];
    enfileirarSeOffline.mockReset();
    enfileirarSeOffline.mockResolvedValue(false);
    insertSingle.mockReset();
    updateSingle.mockReset();
    deleteEq.mockClear();
    deleteIn.mockClear();
    toastSuccess.mockClear();
    toastError.mockClear();
    toastInfo.mockClear();
    useRealtimeAlerts.mockClear();
  });

  it('carrega os alertas do banco e calcula nao lidos', async () => {
    alertsRef.current = [alert('a1'), alert('a2', true)];
    const { result } = renderHook(() => useAlerts());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.alerts).toHaveLength(2);
    expect(result.current.unreadCount).toBe(1);
  });

  it('liga o useRealtimeAlerts para receber novos alertas', async () => {
    const { result } = renderHook(() => useAlerts());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(useRealtimeAlerts).toHaveBeenCalledWith(expect.objectContaining({ enabled: true }));

    act(() => {
      (realtimeHandlers.onNewAlert as (a: unknown) => void)(alert('novo'));
    });
    expect(result.current.alerts[0]).toMatchObject({ id: 'novo' });
  });

  it('nao duplica alerta recebido pelo realtime', async () => {
    alertsRef.current = [alert('a1')];
    const { result } = renderHook(() => useAlerts());
    await waitFor(() => expect(result.current.alerts).toHaveLength(1));

    act(() => {
      (realtimeHandlers.onNewAlert as (a: unknown) => void)(alert('a1'));
    });
    expect(result.current.alerts).toHaveLength(1);
  });

  it('aplica update e delete do realtime na lista', async () => {
    alertsRef.current = [alert('a1'), alert('a2')];
    const { result } = renderHook(() => useAlerts());
    await waitFor(() => expect(result.current.alerts).toHaveLength(2));

    act(() => {
      (realtimeHandlers.onAlertUpdated as (a: unknown) => void)(alert('a1', true));
    });
    expect(result.current.alerts.find((a) => a.id === 'a1')?.is_read).toBe(true);

    act(() => {
      (realtimeHandlers.onAlertDeleted as (id: string) => void)('a2');
    });
    expect(result.current.alerts).toHaveLength(1);
  });

  it('online: markAsRead chama o banco', async () => {
    alertsRef.current = [alert('a1')];
    updateSingle.mockResolvedValueOnce({ data: alert('a1', true), error: null });
    const { result } = renderHook(() => useAlerts());
    await waitFor(() => expect(result.current.alerts).toHaveLength(1));

    await act(async () => {
      await result.current.markAsRead('a1');
    });

    expect(updateBuilder.eq).toHaveBeenCalledWith('id', 'a1');
    expect(toastError).not.toHaveBeenCalled();
  });

  it('markAllAsRead nao faz nada quando nao ha nao lidos', async () => {
    alertsRef.current = [alert('a1', true)];
    const { result } = renderHook(() => useAlerts());
    await waitFor(() => expect(result.current.alerts).toHaveLength(1));

    await act(async () => {
      await result.current.markAllAsRead();
    });
    expect(enfileirarSeOffline).not.toHaveBeenCalled();
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it('deleteAlert chama o banco quando online e tira da lista sem esperar evento', async () => {
    alertsRef.current = [alert('a1'), alert('a2')];
    const { result } = renderHook(() => useAlerts());
    await waitFor(() => expect(result.current.alerts).toHaveLength(2));

    await act(async () => {
      await result.current.deleteAlert('a1');
    });

    expect(deleteEq).toHaveBeenCalledWith('id', 'a1');
    expect(result.current.alerts.map((a) => a.id)).toEqual(['a2']);
  });

  it('archiveAlerts manda todos num comando só e tira da lista', async () => {
    alertsRef.current = [alert('a1'), alert('a2'), alert('a3')];
    const { result } = renderHook(() => useAlerts());
    await waitFor(() => expect(result.current.alerts).toHaveLength(3));

    await act(async () => {
      await result.current.archiveAlerts(['a1', 'a3']);
    });

    expect(deleteIn).toHaveBeenCalledTimes(1);
    expect(deleteIn).toHaveBeenCalledWith('id', ['a1', 'a3']);
    expect(toastSuccess).toHaveBeenCalledWith('2 alertas arquivados');
    expect(result.current.alerts.map((a) => a.id)).toEqual(['a2']);
  });

  it('archiveAlerts com erro no banco mantém a lista', async () => {
    alertsRef.current = [alert('a1')];
    deleteIn.mockResolvedValueOnce({ error: new Error('sem permissão') });
    const { result } = renderHook(() => useAlerts());
    await waitFor(() => expect(result.current.alerts).toHaveLength(1));

    await act(async () => {
      await expect(result.current.archiveAlerts(['a1'])).rejects.toThrow();
    });
    expect(toastError).toHaveBeenCalled();
    expect(result.current.alerts).toHaveLength(1);
  });

  it('archiveAlerts sem sinal guarda cada um na fila', async () => {
    alertsRef.current = [alert('a1'), alert('a2')];
    const { result } = renderHook(() => useAlerts());
    await waitFor(() => expect(result.current.alerts).toHaveLength(2));
    enfileirarSeOffline.mockResolvedValue(true);

    await act(async () => {
      await result.current.archiveAlerts(['a1', 'a2']);
    });
    expect(enfileirarSeOffline).toHaveBeenCalledTimes(2);
    expect(deleteIn).not.toHaveBeenCalled();
    expect(toastInfo).toHaveBeenCalledWith('na fila');
    expect(result.current.alerts).toHaveLength(0);
  });
});
