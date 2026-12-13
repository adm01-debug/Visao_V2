/**
 * N-220: cameras e zonas passam a sobreviver a queda de conexao.
 *
 * Antes so `alerts` usava a fila. Cadastrar camera ou desenhar zona sem sinal
 * ia para o erro de rede (ou, nas zonas, era engolido pelo catch e o dado
 * existia apenas na memoria da tela).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { ReactNode } from 'react';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const cameras = [{ id: 'c1', name: 'Entrada' }];
const selectAll = vi.fn();
const insertSingle = vi.fn();
const addPendingAction = vi.fn(async (_acao: unknown) => 'acao-1');

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: () => ({
          abortSignal: () => {
            selectAll();
            return Promise.resolve({ data: cameras, error: null });
          },
        }),
      }),
      insert: (row: unknown) => ({
        select: () => ({ single: () => insertSingle(row) }),
      }),
    }),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1' } }),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

vi.mock('@/lib/offlineStorage', () => ({
  addPendingAction: (acao: unknown) => addPendingAction(acao),
}));

import { useCameras, camerasQueryKey } from '@/hooks/useCameras';

function wrapper(client: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

function novoClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

function fingirConexao(online: boolean) {
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => online });
}

describe('useCameras offline (N-220)', () => {
  beforeEach(() => {
    selectAll.mockClear();
    insertSingle.mockReset();
    addPendingAction.mockClear();
  });

  afterEach(() => {
    fingirConexao(true);
  });

  it('sem sinal, criar camera vai para a fila e aparece no cache sem tocar a rede', async () => {
    fingirConexao(false);
    const client = novoClient();
    const { result } = renderHook(() => useCameras(), { wrapper: wrapper(client) });
    await waitFor(() => expect(result.current.loading).toBe(false));

    let criada: unknown;
    await act(async () => {
      criada = await result.current.createCamera({ name: 'Nova' } as never);
    });

    expect(insertSingle).not.toHaveBeenCalled();
    expect(addPendingAction).toHaveBeenCalledTimes(1);
    const acao = addPendingAction.mock.calls[0][0] as {
      type: string;
      table: string;
      data: { id: string; name: string; user_id: string };
    };
    expect(acao.type).toBe('create');
    expect(acao.table).toBe('cameras');
    expect(acao.data.name).toBe('Nova');
    expect(acao.data.user_id).toBe('u1');
    expect(acao.data.id).toBeTruthy();
    expect((criada as { id: string }).id).toBe(acao.data.id);
    expect(client.getQueryData(camerasQueryKey('u1'))).toEqual([cameras[0], acao.data]);
  });

  it('sem sinal, atualizar camera enfileira e reflete no cache', async () => {
    fingirConexao(false);
    const client = novoClient();
    client.setQueryData(camerasQueryKey('u1'), cameras);
    const { result } = renderHook(() => useCameras(), { wrapper: wrapper(client) });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.updateCamera('c1', { name: 'Portao' } as never);
    });

    expect(addPendingAction).toHaveBeenCalledWith({
      type: 'update',
      table: 'cameras',
      data: { id: 'c1', name: 'Portao' },
    });
    expect(client.getQueryData(camerasQueryKey('u1'))).toEqual([{ id: 'c1', name: 'Portao' }]);
  });

  it('sem sinal, excluir camera enfileira e tira do cache', async () => {
    fingirConexao(false);
    const client = novoClient();
    client.setQueryData(camerasQueryKey('u1'), cameras);
    const { result } = renderHook(() => useCameras(), { wrapper: wrapper(client) });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.deleteCamera('c1');
    });

    expect(addPendingAction).toHaveBeenCalledWith({
      type: 'delete',
      table: 'cameras',
      data: { id: 'c1' },
    });
    expect(client.getQueryData(camerasQueryKey('u1'))).toEqual([]);
  });
});
