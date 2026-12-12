/**
 * N-055 — a configuração do Telegram vivia só no `localStorage`.
 *
 * `telegram/useTelegramConfig.ts` gravava token e chat id no navegador de quem
 * abriu a tela; ao trocar de máquina a configuração sumia e o alerta parava de
 * sair. Estes testes fixam que salvar chega ao servidor e que uma recusa do
 * servidor NÃO vira sucesso na tela.
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

const invoke = vi.fn();
const getUser = vi.fn();
const maybeSingle = vi.fn();
const encadeavel: Record<string, unknown> = {};
Object.assign(encadeavel, {
  eq: () => encadeavel,
  contains: () => encadeavel,
  maybeSingle: () => maybeSingle(),
});
const select = vi.fn(() => encadeavel);
const from = vi.fn(() => ({ select }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: () => getUser() },
    from: (tabela: string) => from(tabela),
    functions: { invoke: (...args: unknown[]) => invoke(...args) },
  },
}));

const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock('sonner', () => ({
  toast: { success: (m: string) => toastSuccess(m), error: (m: string) => toastError(m) },
}));

import { useTelegramConfig } from '@/components/telegram/useTelegramConfig';

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  getUser.mockResolvedValue({ data: { user: { id: 'u-1' } } });
  maybeSingle.mockResolvedValue({ data: null });
  invoke.mockResolvedValue({ data: { ok: true, chatId: '-1001234567890' }, error: null });
});

describe('configuração do Telegram no servidor', () => {
  it('grava a config na edge telegram-config e confirma na tela', async () => {
    const { result } = renderHook(() => useTelegramConfig());

    act(() => {
      result.current.setConfig((atual) => ({
        ...atual,
        enabled: true,
        botToken: '123456789:AAHfake-token-para-teste-01',
        chatId: '-1001234567890',
      }));
    });

    await act(async () => {
      await result.current.saveConfig();
    });

    const chamada = invoke.mock.calls.find(([nome]) => nome === 'telegram-config');
    expect(chamada).toBeDefined();
    expect(chamada?.[1]).toMatchObject({
      method: 'POST',
      body: expect.objectContaining({
        chatId: '-1001234567890',
        enabled: true,
        botToken: '123456789:AAHfake-token-para-teste-01',
      }),
    });
    expect(chamada?.[1]).not.toHaveProperty('body.user_id');
    expect(toastSuccess).toHaveBeenCalledWith('Configuração do Telegram salva no servidor');
  });

  it('servidor recusando não vira sucesso silencioso', async () => {
    invoke.mockResolvedValue({ data: { ok: false, error: 'chat_id_invalido' }, error: null });
    const { result } = renderHook(() => useTelegramConfig());

    await act(async () => {
      await result.current.saveConfig();
    });

    expect(toastError).toHaveBeenCalledWith(
      'Salvo só neste navegador: o servidor não confirmou a gravação da configuração'
    );
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it('sem sessão, avisa em vez de fingir que salvou', async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    const { result } = renderHook(() => useTelegramConfig());

    await act(async () => {
      await result.current.saveConfig();
    });

    expect(toastError).toHaveBeenCalledWith(
      'Sessão expirada: entre novamente para salvar no servidor'
    );
    expect(invoke).not.toHaveBeenCalledWith('telegram-config', expect.anything());
  });

  it('ao abrir a tela, traz o chat id do servidor sem expor o token', async () => {
    maybeSingle.mockResolvedValue({
      data: { enabled: true, severity_filter: ['critical'] },
    });
    invoke.mockResolvedValue({ data: { ok: true, chatId: '-100999' }, error: null });

    const { result } = renderHook(() => useTelegramConfig());

    await waitFor(() => expect(result.current.config.chatId).toBe('-100999'));
    expect(result.current.config.enabled).toBe(true);
    expect(result.current.config.alertTypes).toEqual(['critical']);
    expect(result.current.config.botToken).toBe('');
    expect(invoke).toHaveBeenCalledWith('telegram-config', { method: 'GET' });
  });
});
