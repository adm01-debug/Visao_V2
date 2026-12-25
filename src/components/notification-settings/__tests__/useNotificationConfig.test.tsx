import { renderHook, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();
const toastInfo = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke: (...args: unknown[]) => invoke(...args) },
    from: () => ({
      select: () => ({
        eq: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }) }),
      }),
      insert: async () => ({ data: null, error: new Error('sem sessão real no teste') }),
    }),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

vi.mock('sonner', () => ({
  toast: {
    info: (...a: unknown[]) => toastInfo(...a),
    success: (...a: unknown[]) => toastSuccess(...a),
    error: (...a: unknown[]) => toastError(...a),
  },
}));

import { describeTestFailure, useNotificationConfig } from '../useNotificationConfig';

async function testar(recusa: unknown) {
  invoke.mockResolvedValueOnce(recusa);
  const { result } = renderHook(() => useNotificationConfig());
  await act(async () => {
    await result.current.testNotification('email');
  });
}

describe('testNotification (N-053 / N-372)', () => {
  beforeEach(() => {
    invoke.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
    toastInfo.mockReset();
  });

  it('envia recipients no formato que a edge valida', async () => {
    invoke.mockResolvedValueOnce({
      data: { success: true, results: { email: { success: true } } },
      error: null,
    });
    const { result } = renderHook(() => useNotificationConfig());
    await act(async () => {
      await result.current.testNotification('email');
    });

    const body = invoke.mock.calls[0][1].body;
    expect(body.recipients).toEqual({ emails: [], phones: [], webhookUrls: [] });
    expect(body).not.toHaveProperty('emailRecipients');
    expect(body).not.toHaveProperty('phoneRecipients');
    expect(toastSuccess).toHaveBeenCalled();
    expect(toastError).not.toHaveBeenCalled();
  });

  it('trata HTTP 200 com success:false como falha, nao como enviada', async () => {
    await testar({
      data: {
        success: false,
        results: { email: { success: false, error: 'No API key or recipients' } },
      },
      error: null,
    });

    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(
      expect.stringContaining('sem destinatário configurado ou sem chave do provedor de e-mail')
    );
  });

  it('trata erro HTTP como falha e expoe o motivo devolvido', async () => {
    await testar({ data: null, error: new Error('Failed to fetch') });

    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(expect.stringContaining('recusou a conexão'));
  });

  it('canal sem destinatario informa o motivo em vez de "enviada"', async () => {
    await testar({ data: { success: false, results: {} }, error: null });

    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(expect.stringContaining('não confirmou a entrega'));
  });
});

describe('describeTestFailure', () => {
  it('traduz os motivos conhecidos e preserva os desconhecidos', () => {
    expect(
      describeTestFailure({ success: false, error: 'No Telegram bot token or chat ID configured' })
    ).toContain('Telegram');
    expect(describeTestFailure({ success: false, error: 'No webhook URLs configured' })).toContain(
      'URL de webhook'
    );
    expect(describeTestFailure({ success: false, error: 'boom inesperado' })).toBe(
      'boom inesperado'
    );
    expect(describeTestFailure(undefined)).toBe('o canal não confirmou a entrega');
  });
});
