/**
 * E185 — `notification_recipients` deixou de ter SELECT para authenticated
 * (`20261231100000_e185_email_e_whatsapp_mascarados.sql:83`). A tela le pela
 * visao `notification_recipients_seguro` (mascarada) e grava na tabela base
 * SEM pedir retorno; senao o PostgREST recusa o INSERT/UPDATE/DELETE com
 * "new row violates row-level security" ou erro de leitura, e a tela para
 * para todos.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const fromSpy = vi.fn();
const toastError = vi.fn();
const toastSuccess = vi.fn();

vi.mock('sonner', () => ({
  toast: {
    error: (...a: unknown[]) => toastError(...a),
    success: (...a: unknown[]) => toastSuccess(...a),
  },
}));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1' }, loading: false }),
}));
vi.mock('@/components/layout/MainLayout', () => ({
  PageContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/PageMeta', () => ({ PageMeta: () => null }));

vi.mock('@/integrations/supabase/client', () => {
  const make = (table: string) => {
    const chain: Record<string, unknown> = {};
    const resolve = () =>
      table === 'notification_recipients_seguro'
        ? Promise.resolve({
            data: [
              {
                id: 'r1',
                name: 'João Segurança',
                email_mascarado: 'jo**********@empresa.com',
                whatsapp_mascarado: '+5511****',
                tem_email: true,
                tem_whatsapp: true,
                min_severity: 'critical',
                channels: ['email'],
                active: true,
              },
            ],
            error: null,
          })
        : table === 'notification_dispatches'
          ? Promise.resolve({ data: [], error: null })
          : Promise.resolve({ data: null, error: null });
    for (const m of ['select', 'order', 'limit', 'eq', 'insert', 'update', 'delete']) {
      chain[m] = (...args: unknown[]) => {
        fromSpy(table, m, args);
        return chain;
      };
    }
    chain.then = (onOk: (v: unknown) => unknown) => resolve().then(onOk);
    return chain;
  };
  return {
    supabase: {
      from: (t: string) => make(t),
      channel: () => {
        const ch: Record<string, unknown> = {};
        ch.on = () => ch;
        ch.subscribe = () => ch;
        ch.unsubscribe = () => Promise.resolve('ok');
        return ch;
      },
      removeChannel: () => Promise.resolve('ok'),
    },
  };
});

import IncidentNotificationsPage from '../IncidentNotificationsPage';

describe('IncidentNotificationsPage — E185 leitura mascarada e escrita sem retorno', () => {
  beforeEach(() => {
    fromSpy.mockClear();
    toastError.mockClear();
    toastSuccess.mockClear();
  });

  it('le da visao mascarada e nunca le a tabela base', async () => {
    render(<IncidentNotificationsPage />);
    await waitFor(() => expect(screen.getByText('Destinatários (1)')).toBeTruthy());
    expect(screen.queryByText(/jo@empresa|joao@empresa/)).toBeNull();
    const selectNaBase = fromSpy.mock.calls.filter(
      ([t, m]) => t === 'notification_recipients' && m === 'select'
    );
    expect(selectNaBase).toHaveLength(0);
  });

  it('alterna ativo e remove destinatario sem pedir retorno da tabela base', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('confirm', () => true);
    render(<IncidentNotificationsPage />);
    await waitFor(() => expect(screen.getByText('Destinatários (1)')).toBeTruthy());
    await user.click(screen.getByRole('tab', { name: /Destinat/ }));
    expect(await screen.findByText('João Segurança')).toBeTruthy();

    const del = screen.getAllByRole('button').find((b) => b.querySelector('.text-destructive'));
    expect(del).toBeTruthy();
    await user.click(del as HTMLElement);
    await waitFor(() => {
      expect(
        fromSpy.mock.calls.some(([t, m]) => t === 'notification_recipients' && m === 'delete')
      ).toBe(true);
    });
    const idxDel = fromSpy.mock.calls.findIndex(
      ([t, m]) => t === 'notification_recipients' && m === 'delete'
    );
    expect(
      fromSpy.mock.calls
        .slice(idxDel + 1)
        .some(([t, m]) => t === 'notification_recipients' && m === 'select')
    ).toBe(false);
    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith('Destinatário removido'));

    const sw = screen
      .getAllByRole('switch')
      .find((s) => s.getAttribute('data-state') === 'checked');
    expect(sw).toBeTruthy();
    await user.click(sw as HTMLElement);
    await waitFor(() => {
      expect(
        fromSpy.mock.calls.some(([t, m]) => t === 'notification_recipients' && m === 'update')
      ).toBe(true);
    });
    vi.unstubAllGlobals();
  });

  it('salva destinatario sem pedir retorno da tabela base', async () => {
    const user = userEvent.setup();
    render(<IncidentNotificationsPage />);
    await waitFor(() => expect(screen.getByText('Destinatários (1)')).toBeTruthy());
    await user.click(screen.getByRole('tab', { name: /Destinat/ }));
    const nome = screen.getByPlaceholderText('Ex: João Segurança');
    await user.type(nome, 'Maria Alerta');
    const email = screen.getByPlaceholderText('joao@empresa.com');
    await user.type(email, 'maria@empresa.com');
    const salvar = screen.getByRole('button', { name: /Salvar destinat/i });
    await user.click(salvar);
    await waitFor(() => {
      const ins = fromSpy.mock.calls.find(
        ([t, m]) => t === 'notification_recipients' && m === 'insert'
      );
      expect(ins).toBeTruthy();
    });
    // nao pode chamar .select() depois do insert
    const idx = fromSpy.mock.calls.findIndex(
      ([t, m]) => t === 'notification_recipients' && m === 'insert'
    );
    const depois = fromSpy.mock.calls.slice(idx + 1);
    expect(depois.some(([t, m]) => t === 'notification_recipients' && m === 'select')).toBe(false);
    await waitFor(() => expect(toastSuccess).toHaveBeenCalled());
    expect(toastError).not.toHaveBeenCalled();
  });
});
