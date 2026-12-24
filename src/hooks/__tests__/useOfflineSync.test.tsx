import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

const actionsRef: { current: unknown[] } = { current: [] };
const getPendingActions = vi.fn(async () => actionsRef.current);
const removePendingAction = vi.fn(async () => {});
const updatePendingActionRetries = vi.fn(async () => {});
const initOfflineDB = vi.fn(async () => {});
const getStorageStats = vi.fn(async () => ({
  pendingActionsCount: actionsRef.current.length,
  cachedAlertsCount: 0,
  cachedCamerasCount: 0,
  cachedPersonsCount: 0,
}));

vi.mock('@/lib/offlineStorage', () => ({
  initOfflineDB: () => initOfflineDB(),
  getPendingActions: () => getPendingActions(),
  removePendingAction: (id: string) => removePendingAction(id),
  updatePendingActionRetries: (id: string) => updatePendingActionRetries(id),
  getStorageStats: () => getStorageStats(),
  addPendingAction: vi.fn(),
  cacheAlerts: vi.fn(),
  getCachedAlerts: vi.fn(async () => []),
  cacheCameras: vi.fn(),
  getCachedCameras: vi.fn(async () => []),
  cachePersons: vi.fn(),
  getCachedPersons: vi.fn(async () => []),
}));

const insert = vi.fn(async () => ({ error: null }));
const update = vi.fn(() => ({ eq: vi.fn(async () => ({ error: null })) }));
const del = vi.fn(() => ({ eq: vi.fn(async () => ({ error: null })) }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      insert,
      update,
      delete: del,
      select: () => ({
        order: () => ({ limit: () => Promise.resolve({ data: [], error: null }) }),
      }),
    }),
  },
}));

const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock('sonner', () => ({
  toast: {
    success: (...a: unknown[]) => toastSuccess(...a),
    error: (...a: unknown[]) => toastError(...a),
  },
}));

import { useOfflineSync } from '../useOfflineSync';

function action(over: Record<string, unknown> = {}) {
  return {
    id: 'a1',
    type: 'create',
    table: 'alerts',
    data: { message: 'teste' },
    timestamp: Date.now(),
    retries: 0,
    ...over,
  };
}

describe('useOfflineSync', () => {
  beforeEach(() => {
    actionsRef.current = [];
    getPendingActions.mockClear();
    removePendingAction.mockClear();
    updatePendingActionRetries.mockClear();
    insert.mockClear();
    toastSuccess.mockClear();
    toastError.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('cria a acao pendente no banco ao montar', async () => {
    renderHook(() => useOfflineSync());
    await waitFor(() => expect(initOfflineDB).toHaveBeenCalled());
  });

  it('sincroniza acao create, executa insert e remove da fila', async () => {
    actionsRef.current = [action()];
    const { result } = renderHook(() => useOfflineSync());
    await act(async () => {
      await result.current.syncNow();
    });
    expect(insert).toHaveBeenCalledWith({ message: 'teste' });
    expect(removePendingAction).toHaveBeenCalledWith('a1');
    expect(result.current.lastSyncAt).toBeInstanceOf(Date);
  });

  it('sincroniza acao update com o id removido do payload', async () => {
    actionsRef.current = [action({ type: 'update', data: { id: 'reg-1', message: 'x' } })];
    const { result } = renderHook(() => useOfflineSync());
    await act(async () => {
      await result.current.syncNow();
    });
    expect(update).toHaveBeenCalledWith({ message: 'x' });
    expect(removePendingAction).toHaveBeenCalledWith('a1');
  });

  it('sincroniza acao delete', async () => {
    actionsRef.current = [action({ type: 'delete', data: { id: 'reg-2' } })];
    const { result } = renderHook(() => useOfflineSync());
    await act(async () => {
      await result.current.syncNow();
    });
    expect(del).toHaveBeenCalled();
    expect(removePendingAction).toHaveBeenCalledWith('a1');
  });

  it('descarta acao que ja atingiu o limite de tentativas', async () => {
    actionsRef.current = [action({ retries: 3 })];
    const { result } = renderHook(() => useOfflineSync());
    await act(async () => {
      await result.current.syncNow();
    });
    expect(insert).not.toHaveBeenCalled();
    expect(removePendingAction).toHaveBeenCalledWith('a1');
  });

  it('incrementa retries quando o envio falha', async () => {
    insert.mockRejectedValueOnce(new Error('rede'));
    actionsRef.current = [action()];
    const { result } = renderHook(() => useOfflineSync());
    await act(async () => {
      await result.current.syncNow();
    });
    expect(updatePendingActionRetries).toHaveBeenCalledWith('a1');
    expect(removePendingAction).not.toHaveBeenCalled();
  });

  it('nao sincroniza quando o navegador esta offline', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    actionsRef.current = [action()];
    const { result } = renderHook(() => useOfflineSync());
    getPendingActions.mockClear();
    await act(async () => {
      await result.current.syncNow();
    });
    expect(getPendingActions).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it('expoe as acoes pendentes reais nos stats', async () => {
    actionsRef.current = [action(), action({ id: 'a2' })];
    const { result } = renderHook(() => useOfflineSync());
    const stats = await result.current.getStats();
    expect(stats.pendingActionsCount).toBe(2);
  });
});
