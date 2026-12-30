/**
 * Painel de notificações — o comportamento que não existia.
 *
 * `NotificationBell` era um `<Button>` sem `onClick`. O hook já expunha
 * `markAsRead`, `markAllAsRead` e `deleteNotification`, e nada na UI chamava as
 * três. Estes testes fixam que clicar no sino abre a lista e que as três ações
 * chegam ao hook.
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { Notification } from '@/hooks/useNotifications';

// O ScrollArea do Radix usa ResizeObserver, que o jsdom nao tem. Polyfill local
// em vez de mexer no setup compartilhado, que vale para os 182 arquivos de teste.
class ResizeObserverFake {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = ResizeObserverFake;

const markAsRead = vi.fn();
const markAllAsRead = vi.fn();
const deleteNotification = vi.fn();
let estado: {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
};

vi.mock('@/hooks/useNotifications', () => ({
  useNotifications: () => ({ ...estado, markAsRead, markAllAsRead, deleteNotification }),
}));

const { NotificationsPanel } = await import('@/components/NotificationsPanel');

function notificacao(over: Partial<Notification> = {}): Notification {
  return {
    id: 'n-1',
    type: 'alert',
    severity: 'critical',
    title: 'Intrusão detectada',
    message: 'Movimento em área restrita fora do horário',
    channels: ['email'],
    status: 'sent',
    createdAt: new Date('2026-12-02T02:00:00Z').toISOString(),
    ...over,
  };
}

function montar() {
  return render(
    <MemoryRouter>
      <NotificationsPanel />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  estado = { notifications: [], unreadCount: 0, loading: false };
});

describe('NotificationsPanel', () => {
  it('o sino abre a lista ao ser clicado — antes nao fazia nada', async () => {
    estado = { notifications: [notificacao()], unreadCount: 1, loading: false };
    montar();
    expect(screen.queryByText('Intrusão detectada')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: /Notificações não lidas/i }));
    expect(screen.getByText('Intrusão detectada')).toBeTruthy();
  });

  it('mostra o contador de nao lidas no sino, com 9+ acima de nove', async () => {
    estado = { notifications: [], unreadCount: 12, loading: false };
    montar();
    expect(screen.getByText('9+')).toBeTruthy();
  });

  it('marcar como lida chega ao hook com o id certo', async () => {
    estado = { notifications: [notificacao({ id: 'n-42' })], unreadCount: 1, loading: false };
    montar();
    await userEvent.click(screen.getByRole('button', { name: /Notificações não lidas/i }));
    await userEvent.click(screen.getByRole('button', { name: /Marcar como lida/i }));
    expect(markAsRead).toHaveBeenCalledWith('n-42');
  });

  it('marcar todas chega ao hook', async () => {
    estado = { notifications: [notificacao()], unreadCount: 1, loading: false };
    montar();
    await userEvent.click(screen.getByRole('button', { name: /Notificações não lidas/i }));
    await userEvent.click(screen.getByRole('button', { name: /Marcar todas/i }));
    expect(markAllAsRead).toHaveBeenCalledTimes(1);
  });

  it('nao oferece excluir: o aviso fica no historico (E116)', async () => {
    estado = { notifications: [notificacao({ id: 'n-7' })], unreadCount: 1, loading: false };
    montar();
    await userEvent.click(screen.getByRole('button', { name: /Notificações não lidas/i }));
    expect(screen.queryByRole('button', { name: /Excluir notificação/i })).toBeNull();
    expect(deleteNotification).not.toHaveBeenCalled();
  });

  it('nao oferece marcar como lida no que ja foi lido', async () => {
    estado = {
      notifications: [notificacao({ readAt: new Date().toISOString() })],
      unreadCount: 0,
      loading: false,
    };
    montar();
    await userEvent.click(screen.getByRole('button', { name: /^Notificações$/i }));
    expect(screen.queryByRole('button', { name: /Marcar como lida/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Marcar todas/i })).toBeNull();
  });

  it('estado vazio explica o que apareceria ali', async () => {
    montar();
    await userEvent.click(screen.getByRole('button', { name: /^Notificações$/i }));
    expect(screen.getByText('Nenhuma notificação')).toBeTruthy();
  });

  it('nao lida vem antes de lida, e critica antes de baixa', async () => {
    estado = {
      notifications: [
        notificacao({ id: 'lida', title: 'Ja lida', readAt: new Date().toISOString() }),
        notificacao({ id: 'baixa', title: 'Baixa nao lida', severity: 'low' }),
        notificacao({ id: 'critica', title: 'Critica nao lida', severity: 'critical' }),
      ],
      unreadCount: 2,
      loading: false,
    };
    montar();
    await userEvent.click(screen.getByRole('button', { name: /Notificações não lidas/i }));
    const titulos = screen
      .getAllByText(/Critica nao lida|Baixa nao lida|Ja lida/)
      .map((e) => e.textContent);
    expect(titulos).toEqual(['Critica nao lida', 'Baixa nao lida', 'Ja lida']);
  });
});
