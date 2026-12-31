import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

/**
 * E052 (N-367) — quando o banco recusa, a lista não pode mudar e o operador
 * precisa ver o erro. `supabase.from()` não lança: devolve `{ error }`, então
 * sem checar o retorno a tela mentia.
 */
const banco = vi.hoisted(() => ({
  erroNasMutacoes: false,
  linhas: [] as Record<string, unknown>[],
}));

const toastErro = vi.hoisted(() => vi.fn());
const toastOk = vi.hoisted(() => vi.fn());
vi.mock('sonner', () => ({
  toast: { error: toastErro, success: toastOk, info: vi.fn(), warning: vi.fn() },
}));

vi.mock('@/integrations/supabase/client', () => {
  const resultado = () =>
    banco.erroNasMutacoes
      ? { data: null, error: { message: 'recusado' } }
      : { data: null, error: null };
  const query = {
    select: () => query,
    order: () => query,
    limit: async () => ({ data: banco.linhas, error: null }),
    update: () => query,
    delete: () => query,
    eq: async () => resultado(),
    in: async () => resultado(),
  };
  return {
    supabase: {
      from: () => query,
      channel: () => ({
        on: function () {
          return this;
        },
        subscribe: function () {
          return this;
        },
      }),
      removeChannel: vi.fn(),
    },
  };
});

import { useNotifications } from '@/hooks/useNotifications';

const linha = (id: string, isRead = false) => ({
  id,
  type: 'alert',
  severity: 'high',
  camera_name: 'Portaria',
  message: 'Movimento',
  is_read: isRead,
  timestamp: '2026-12-27T10:00:00Z',
  created_at: '2026-12-27T10:00:00Z',
});

beforeEach(() => {
  banco.erroNasMutacoes = false;
  banco.linhas = [linha('a1'), linha('a2')];
  toastErro.mockReset();
  toastOk.mockReset();
});

describe('useNotifications', () => {
  it('marca como lida quando o banco aceita', async () => {
    const { result } = renderHook(() => useNotifications({ autoLoad: true }));
    await waitFor(() => expect(result.current.notifications).toHaveLength(2));

    await act(async () => {
      await result.current.markAsRead('a1');
    });

    expect(result.current.notifications.find((n) => n.id === 'a1')?.status).toBe('read');
    expect(toastErro).not.toHaveBeenCalled();
  });

  it('mantém a notificação não lida e avisa quando o banco recusa', async () => {
    const { result } = renderHook(() => useNotifications({ autoLoad: true }));
    await waitFor(() => expect(result.current.notifications).toHaveLength(2));
    banco.erroNasMutacoes = true;

    await act(async () => {
      await result.current.markAsRead('a1');
    });

    expect(result.current.notifications.find((n) => n.id === 'a1')?.status).not.toBe('read');
    expect(toastErro).toHaveBeenCalledWith('Não foi possível marcar como lida');
  });

  it('não apaga da tela quando a exclusão falha', async () => {
    const { result } = renderHook(() => useNotifications({ autoLoad: true }));
    await waitFor(() => expect(result.current.notifications).toHaveLength(2));
    banco.erroNasMutacoes = true;

    await act(async () => {
      await result.current.deleteNotification('a1');
    });

    expect(result.current.notifications).toHaveLength(2);
    expect(toastErro).toHaveBeenCalledWith('Não foi possível excluir a notificação');
  });

  it('não limpa a lista quando "limpar tudo" falha', async () => {
    const { result } = renderHook(() => useNotifications({ autoLoad: true }));
    await waitFor(() => expect(result.current.notifications).toHaveLength(2));
    banco.erroNasMutacoes = true;

    await act(async () => {
      await result.current.clearAll();
    });

    expect(result.current.notifications).toHaveLength(2);
    expect(toastOk).not.toHaveBeenCalledWith('Notificações limpas');
  });

  it('não marca tudo como lido quando o banco recusa', async () => {
    const { result } = renderHook(() => useNotifications({ autoLoad: true }));
    await waitFor(() => expect(result.current.notifications).toHaveLength(2));
    banco.erroNasMutacoes = true;

    await act(async () => {
      await result.current.markAllAsRead();
    });

    expect(result.current.stats.unread).toBe(2);
    expect(toastOk).not.toHaveBeenCalledWith('Todas notificações marcadas como lidas');
  });
});
