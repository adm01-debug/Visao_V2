import { afterEach, describe, expect, it, vi } from 'vitest';

const addPendingAction = vi.fn(async () => 'acao-1');
vi.mock('@/lib/offlineStorage', () => ({
  addPendingAction: (...args: unknown[]) => addPendingAction(...(args as [])),
}));

import { enfileirarSeOffline } from '@/lib/offlineMutations';

function fingirConexao(online: boolean) {
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => online });
}

describe('enfileirarSeOffline (N-220)', () => {
  afterEach(() => {
    addPendingAction.mockClear();
    fingirConexao(true);
  });

  it('online nao enfileira nada', async () => {
    fingirConexao(true);
    await expect(
      enfileirarSeOffline({ type: 'update', table: 'alerts', data: { id: 'a1', is_read: true } })
    ).resolves.toBe(false);
    expect(addPendingAction).not.toHaveBeenCalled();
  });

  it('offline guarda a mutacao na fila', async () => {
    fingirConexao(false);
    await expect(
      enfileirarSeOffline({ type: 'update', table: 'alerts', data: { id: 'a1', is_read: true } })
    ).resolves.toBe(true);
    expect(addPendingAction).toHaveBeenCalledWith({
      type: 'update',
      table: 'alerts',
      data: { id: 'a1', is_read: true },
    });
  });
});
