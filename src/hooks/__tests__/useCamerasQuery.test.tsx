/**
 * N-268: `useCameras` passou a usar React Query.
 *
 * O dashboard monta varios widgets que chamam o hook ao mesmo tempo; antes cada
 * um disparava seu proprio `select *` em `cameras`. Com o cache compartilhado a
 * tabela e lida uma vez por janela de `staleTime`, e as mutacoes invalidam a
 * mesma chave para o resto da tela ver a camera nova na hora.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ReactNode } from 'react';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const cameras = [{ id: 'c1', name: 'Entrada' }];
const selectAll = vi.fn();
const insertSingle = vi.fn();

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

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { useCameras, camerasQueryKey } from '@/hooks/useCameras';

function wrapper(client: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

function novoClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

describe('useCameras', () => {
  beforeEach(() => {
    selectAll.mockClear();
    insertSingle.mockReset();
  });

  it('dois consumidores simultaneos leem a tabela uma vez so', async () => {
    const client = novoClient();
    const a = renderHook(() => useCameras(), { wrapper: wrapper(client) });
    const b = renderHook(() => useCameras(), { wrapper: wrapper(client) });
    await waitFor(() => expect(a.result.current.loading).toBe(false));
    await waitFor(() => expect(b.result.current.loading).toBe(false));
    expect(a.result.current.cameras).toEqual(cameras);
    expect(b.result.current.cameras).toEqual(cameras);
    expect(selectAll).toHaveBeenCalledTimes(1);
    expect(client.getQueryData(camerasQueryKey('u1'))).toEqual(cameras);
  });

  it('criar camera invalida a lista para todos os consumidores', async () => {
    const client = novoClient();
    insertSingle.mockResolvedValue({ data: { id: 'c2', name: 'Nova' }, error: null });
    const { result } = renderHook(() => useCameras(), { wrapper: wrapper(client) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.createCamera({ name: 'Nova' } as never);
    });
    expect(insertSingle).toHaveBeenCalledWith({ name: 'Nova', user_id: 'u1' });
    // A invalidacao e seguida do refetch imediato (consumidor montado), entao a
    // prova e a releitura da tabela, nao o flag `isInvalidated`.
    await waitFor(() => expect(selectAll).toHaveBeenCalledTimes(2));
  });
});
