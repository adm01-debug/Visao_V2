/**
 * N-220: zonas desenhadas sem sinal vao para a fila em vez de morrer no catch.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const addPendingAction = vi.fn(async (_acao: unknown) => 'acao-1');
const insert = vi.fn(async () => ({ error: null }));
const update = vi.fn(() => ({ eq: async () => ({ error: null }) }));
const remove = vi.fn(() => ({ eq: async () => ({ error: null }) }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    from: () => ({ insert, update, delete: remove }),
  },
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

vi.mock('@/lib/offlineStorage', () => ({
  addPendingAction: (acao: unknown) => addPendingAction(acao),
}));

import { useZoneCRUD } from '@/hooks/zone-detection/useZoneCRUD';
import type { Zone, ZoneStats } from '@/types/zones';

function fingirConexao(online: boolean) {
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => online });
}

const zonaDesenhada = {
  name: 'Perimetro',
  type: 'intrusion',
  color: '#fff',
  enabled: true,
  geometry: { points: [{ x: 1, y: 2 }] },
} as unknown as Omit<Zone, 'id' | 'createdAt' | 'updatedAt' | 'stats'>;

function montar() {
  const setZones = vi.fn();
  const setStats = vi.fn();
  const zoneObjectsRef = { current: new Map<string, Set<string>>() };
  const initializeStats = () => ({}) as ZoneStats;
  const { result } = renderHook(() =>
    useZoneCRUD('cam1', initializeStats, setZones, setStats, zoneObjectsRef as never)
  );
  return { result, setZones };
}

describe('useZoneCRUD offline (N-220)', () => {
  beforeEach(() => {
    addPendingAction.mockClear();
    insert.mockClear();
    update.mockClear();
    remove.mockClear();
  });

  afterEach(() => {
    fingirConexao(true);
  });

  it('sem sinal, criar zona enfileira com id estavel e nao toca a rede', async () => {
    fingirConexao(false);
    const { result } = montar();

    await act(async () => {
      await result.current.addZone(zonaDesenhada);
    });

    expect(insert).not.toHaveBeenCalled();
    expect(addPendingAction).toHaveBeenCalledTimes(1);
    const acao = addPendingAction.mock.calls[0][0] as {
      type: string;
      table: string;
      data: { id: string; camera_id: string; user_id: string };
    };
    expect(acao.type).toBe('create');
    expect(acao.table).toBe('zones');
    expect(acao.data.camera_id).toBe('cam1');
    expect(acao.data.user_id).toBe('u1');
    expect(acao.data.id).toBeTruthy();
  });

  it('sem sinal, atualizar zona enfileira a mudanca', async () => {
    fingirConexao(false);
    const { result } = montar();

    await act(async () => {
      await result.current.updateZone('z1', { name: 'Novo nome' });
    });

    expect(addPendingAction).toHaveBeenCalledWith({
      type: 'update',
      table: 'zones',
      data: expect.objectContaining({ id: 'z1', name: 'Novo nome' }),
    });
    expect(update).not.toHaveBeenCalled();
  });

  it('sem sinal, remover zona enfileira a exclusao', async () => {
    fingirConexao(false);
    const { result } = montar();

    await act(async () => {
      await result.current.removeZone('z1');
    });

    expect(addPendingAction).toHaveBeenCalledWith({
      type: 'delete',
      table: 'zones',
      data: { id: 'z1' },
    });
    expect(remove).not.toHaveBeenCalled();
  });

  it('com sinal, vai direto para a rede sem enfileirar', async () => {
    fingirConexao(true);
    const { result } = montar();

    await act(async () => {
      await result.current.addZone(zonaDesenhada);
    });

    expect(insert).toHaveBeenCalledTimes(1);
    expect(addPendingAction).not.toHaveBeenCalled();
  });
});
