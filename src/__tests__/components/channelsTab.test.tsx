import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChannelsTab } from '@/components/notification-settings/ChannelsTab';
import type { NotificationConfig } from '@/components/notification-settings/types';

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() },
}));

const base: NotificationConfig = {
  id: 'cfg-1',
  name: 'Principal',
  enabled: true,
  channels: ['email', 'sms', 'webhook'],
  email_recipients: ['op@visao.app'],
  phone_recipients: ['+55 11 98888-7777'],
  webhook_urls: ['https://api.exemplo.com/hook'],
  severity_filter: ['high'],
  schedule_enabled: false,
  schedule_start_time: null,
  schedule_end_time: null,
  schedule_days: null,
  cooldown_minutes: 5,
};

function setup(overrides: Partial<NotificationConfig> = {}) {
  const onUpdate = vi.fn();
  const onToggleChannel = vi.fn();
  const onTest = vi.fn();
  render(
    <ChannelsTab
      config={{ ...base, ...overrides }}
      onUpdate={onUpdate}
      onToggleChannel={onToggleChannel}
      onTest={onTest}
    />
  );
  return { onUpdate, onToggleChannel, onTest };
}

describe('ChannelsTab', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mostra os quatro canais e marca os ativos', () => {
    setup();
    for (const label of ['Push Browser', 'Email', 'SMS/WhatsApp', 'Webhook']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it('cada canal testavel tem botao proprio com o canal certo', async () => {
    const { onTest } = setup();
    const botoes = screen.getAllByRole('button', { name: /testar/i });
    expect(botoes).toHaveLength(3);

    await userEvent.click(botoes[0]!);
    await userEvent.click(botoes[1]!);
    await userEvent.click(botoes[2]!);
    expect(onTest.mock.calls.map((c) => c[0])).toEqual(['email', 'whatsapp', 'webhook']);
  });

  it('so mostra as listas dos canais ativos', () => {
    setup({ channels: ['email'] });
    expect(screen.getByText('Destinatários de Email')).toBeInTheDocument();
    expect(screen.queryByText('Números de Telefone')).not.toBeInTheDocument();
    expect(screen.queryByText('URLs de Webhook')).not.toBeInTheDocument();
  });

  it('adiciona telefone novo sem duplicar', async () => {
    const { onUpdate } = setup();
    const campo = screen.getByPlaceholderText('+55 11 99999-9999');
    await userEvent.type(campo, '+55 11 97777-6666');
    await userEvent.click(campo.parentElement!.querySelector('button')!);
    expect(onUpdate).toHaveBeenCalledWith({
      phone_recipients: ['+55 11 98888-7777', '+55 11 97777-6666'],
    });
  });

  it('recusa telefone repetido e campo vazio', async () => {
    const { onUpdate } = setup();
    const campo = screen.getByPlaceholderText('+55 11 99999-9999');
    await userEvent.type(campo, '+55 11 98888-7777');
    await userEvent.click(campo.parentElement!.querySelector('button')!);
    expect(onUpdate).not.toHaveBeenCalled();

    const vazio = screen.getByPlaceholderText('email@exemplo.com');
    await userEvent.click(vazio.parentElement!.querySelector('button')!);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('remove destinatario pelo badge', async () => {
    const { onUpdate } = setup();
    const badge = screen.getByText('+55 11 98888-7777');
    const remover = badge.querySelector('button') ?? badge.parentElement!.querySelector('button')!;
    await userEvent.click(remover);
    expect(onUpdate).toHaveBeenCalledWith({ phone_recipients: [] });
  });

  it('Enter no campo tambem adiciona', async () => {
    const { onUpdate } = setup();
    const campo = screen.getByPlaceholderText('https://api.exemplo.com/webhook');
    await userEvent.type(campo, 'https://outro.exemplo.com/x{Enter}');
    expect(onUpdate).toHaveBeenCalledWith({
      webhook_urls: ['https://api.exemplo.com/hook', 'https://outro.exemplo.com/x'],
    });
  });
});
