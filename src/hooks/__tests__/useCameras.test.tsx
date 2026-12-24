import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';

const camerasRef: { current: unknown[] } = { current: [] };
const insertSingle = vi.fn();
const updateSingle = vi.fn();
const deleteEq = vi.fn(async () => ({ error: null }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: () => ({
          abortSignal: async () => ({ data: camerasRef.current, error: null }),
        }),
      }),
      insert: () => ({
        select: () => ({ single: () => insertSingle() }),
      }),
      update: () => ({
        eq: () => ({ select: () => ({ single: () => updateSingle() }) }),
      }),
      delete: () => ({ eq: deleteEq }),
    }),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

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

const estaOffline = vi.fn(() => false);
const enfileirarSeOffline = vi.fn(async () => {});
vi.mock('@/lib/offlineMutations', () => ({
  estaOffline: () => estaOffline(),
  enfileirarSeOffline: (a: unknown) => enfileirarSeOffline(a),
  MENSAGEM_NA_FILA: 'Salvo localmente, sera enviado quando a conexao voltar',
}));

vi.mock('@/lib/queryTimeout', () => ({ querySignal: () => undefined }));

import { useCameras, camerasQueryKey } from '../useCameras';

let testClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={testClient}>{children}</QueryClientProvider>;
}

function renderCameras() {
  return renderHook(() => useCameras(), { wrapper });
}

describe('useCameras', () => {
  beforeEach(() => {
    testClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    camerasRef.current = [];
    estaOffline.mockReturnValue(false);
    insertSingle.mockReset();
    updateSingle.mockReset();
    enfileirarSeOffline.mockClear();
    toastSuccess.mockClear();
    toastError.mockClear();
    toastInfo.mockClear();
  });

  it('carrega as cameras do banco', async () => {
    camerasRef.current = [{ id: 'c1', name: 'Portaria' }];
    const { result } = renderCameras();
    await waitFor(() => expect(result.current.cameras).toHaveLength(1));
    expect(result.current.cameras[0]).toMatchObject({ id: 'c1' });
  });

  it('online: cria a camera no banco e avisa sucesso', async () => {
    insertSingle.mockResolvedValueOnce({ data: { id: 'c2', name: 'Nova' }, error: null });
    const { result } = renderCameras();
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createCamera({ name: 'Nova' } as never);
    });

    expect(toastSuccess).toHaveBeenCalled();
    expect(enfileirarSeOffline).not.toHaveBeenCalled();
  });

  it('offline: enfileira e aplica otimismo sem chamar o banco', async () => {
    estaOffline.mockReturnValue(true);
    const { result } = renderCameras();
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createCamera({ name: 'Offline Cam' } as never);
    });

    expect(enfileirarSeOffline).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'create', table: 'cameras' })
    );
    expect(insertSingle).not.toHaveBeenCalled();
    expect(toastInfo).toHaveBeenCalled();
    const cached = testClient.getQueryData<{ name: string }[]>(camerasQueryKey('user-1'));
    expect(cached?.some((c) => c.name === 'Offline Cam')).toBe(true);
  });

  it('offline: update otimista altera o item no cache', async () => {
    estaOffline.mockReturnValue(true);
    camerasRef.current = [{ id: 'c1', name: 'Antiga' }];
    const { result } = renderCameras();
    await waitFor(() => expect(result.current.cameras).toHaveLength(1));

    await act(async () => {
      await result.current.updateCamera('c1', { name: 'Nova' } as never);
    });

    const cached = testClient.getQueryData<{ name: string }[]>(camerasQueryKey('user-1'));
    expect(cached?.[0]).toMatchObject({ name: 'Nova' });
    expect(updateSingle).not.toHaveBeenCalled();
  });

  it('offline: delete otimista remove o item do cache', async () => {
    estaOffline.mockReturnValue(true);
    camerasRef.current = [{ id: 'c1', name: 'Excluir' }];
    const { result } = renderCameras();
    await waitFor(() => expect(result.current.cameras).toHaveLength(1));

    await act(async () => {
      await result.current.deleteCamera('c1');
    });

    const cached = testClient.getQueryData<unknown[]>(camerasQueryKey('user-1'));
    expect(cached).toHaveLength(0);
    expect(deleteEq).not.toHaveBeenCalled();
  });

  it('online: delete chama o banco e avisa sucesso', async () => {
    camerasRef.current = [{ id: 'c1', name: 'Excluir' }];
    const { result } = renderCameras();
    await waitFor(() => expect(result.current.cameras).toHaveLength(1));

    await act(async () => {
      await result.current.deleteCamera('c1');
    });

    expect(deleteEq).toHaveBeenCalledWith('id', 'c1');
    expect(toastSuccess).toHaveBeenCalled();
  });

  it('online: erro do banco vira toast e propaga a excecao', async () => {
    insertSingle.mockResolvedValueOnce({ data: null, error: new Error('duplicada') });
    const { result } = renderCameras();
    await waitFor(() => expect(result.current.loading).toBe(false));

    await expect(
      act(async () => {
        await result.current.createCamera({ name: 'X' } as never);
      })
    ).rejects.toThrow('duplicada');
    expect(toastError).toHaveBeenCalledWith('duplicada');
  });
});
