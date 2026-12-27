/**
 * N-220: pessoas passam a sobreviver a queda de conexao.
 *
 * Antes a fila offline cobria alerts, cameras e zonas. Cadastrar, editar ou
 * excluir pessoa sem sinal continuava indo para o erro de rede.
 *
 * E116: pessoa e registro — "excluir" virou arquivar (`is_active: false`), na
 * rede e na fila; nenhum caminho apaga a linha.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

const selectAll = vi.fn();
const updateChain = vi.fn();
const insertChain = vi.fn();
const deleteChain = vi.fn();
const addPendingAction = vi.fn(async (_acao: unknown) => 'acao-1');
const toastInfo = vi.fn();

const pessoas = [
  { id: 'p1', name: 'Ana', department: 'Operacoes', role: 'Operadora', is_active: true },
];

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: () => ({ then: (ok: (r: unknown) => void) => ok({ data: pessoas, error: null }) }),
        eq: () => ({
          order: () => ({
            then: (ok: (r: unknown) => void) => ok({ data: pessoas, error: null }),
          }),
        }),
      }),
      update: (row: unknown) => {
        updateChain(row);
        return { eq: () => Promise.resolve({ error: null }) };
      },
      insert: (row: unknown) => {
        insertChain(row);
        return Promise.resolve({ error: null });
      },
      delete: () => {
        deleteChain();
        return { eq: () => Promise.resolve({ error: null }) };
      },
    }),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1' } }),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: (m: unknown) => toastInfo(m) },
}));

vi.mock('@/lib/offlineStorage', () => ({
  addPendingAction: (acao: unknown) => addPendingAction(acao),
}));

vi.mock('@/hooks/useManagedFilters', () => ({
  useManagedFilters: () => ({
    filters: { search: '', activeOnly: false },
    setFilters: vi.fn(),
  }),
}));

import { usePeopleData } from '@/components/people/usePeopleData';

function fingirConexao(online: boolean) {
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => online });
}

describe('usePeopleData offline (N-220)', () => {
  beforeEach(() => {
    selectAll.mockClear();
    updateChain.mockClear();
    insertChain.mockClear();
    deleteChain.mockClear();
    addPendingAction.mockClear();
    toastInfo.mockClear();
  });

  afterEach(() => {
    fingirConexao(true);
  });

  it('sem sinal, cadastrar pessoa vai para a fila e aparece na lista sem tocar a rede', async () => {
    fingirConexao(false);
    const { result } = renderHook(() => usePeopleData());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.handleSavePerson({ name: 'Bruno' } as never);
    });

    expect(insertChain).not.toHaveBeenCalled();
    expect(addPendingAction).toHaveBeenCalledTimes(1);
    const acao = addPendingAction.mock.calls[0][0] as {
      type: string;
      table: string;
      data: { id: string; name: string; user_id: string };
    };
    expect(acao.type).toBe('create');
    expect(acao.table).toBe('registered_persons');
    expect(acao.data.name).toBe('Bruno');
    expect(acao.data.user_id).toBe('u1');
    expect(acao.data.id).toEqual(expect.any(String));
    expect(result.current.people.map((p) => p.id)).toContain(acao.data.id);
    expect(toastInfo).toHaveBeenCalledTimes(1);
  });

  it('sem sinal, editar pessoa enfileira update e reflete a mudanca na lista', async () => {
    fingirConexao(false);
    const { result } = renderHook(() => usePeopleData());
    await waitFor(() => expect(result.current.people).toHaveLength(1));

    await act(async () => {
      result.current.setEditingPerson(result.current.people[0]);
    });
    await act(async () => {
      await result.current.handleSavePerson({ name: 'Ana Maria' } as never);
    });

    expect(updateChain).not.toHaveBeenCalled();
    const acao = addPendingAction.mock.calls[0][0] as {
      type: string;
      table: string;
      data: { id: string; name: string };
    };
    expect(acao.type).toBe('update');
    expect(acao.data).toMatchObject({ id: 'p1', name: 'Ana Maria' });
    expect(result.current.people[0].name).toBe('Ana Maria');
    expect(result.current.editingPerson).toBeNull();
  });

  it('sem sinal, arquivar pessoa enfileira update e some da lista', async () => {
    fingirConexao(false);
    const { result } = renderHook(() => usePeopleData());
    await waitFor(() => expect(result.current.people).toHaveLength(1));

    await act(async () => {
      result.current.setDeleteConfirm(result.current.people[0]);
    });
    await act(async () => {
      await result.current.handleDeletePerson();
    });

    expect(deleteChain).not.toHaveBeenCalled();
    const acao = addPendingAction.mock.calls[0][0] as {
      type: string;
      data: { id: string; is_active?: boolean };
    };
    expect(acao.type).toBe('update');
    expect(acao.data).toMatchObject({ id: 'p1', is_active: false });
    expect(result.current.people).toHaveLength(0);
    expect(result.current.deleteConfirm).toBeNull();
  });

  it('com sinal, cadastrar pessoa segue pela rede e nao usa a fila', async () => {
    fingirConexao(true);
    const { result } = renderHook(() => usePeopleData());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.handleSavePerson({ name: 'Carla' } as never);
    });

    expect(addPendingAction).not.toHaveBeenCalled();
    expect(insertChain).toHaveBeenCalledTimes(1);
  });
});
