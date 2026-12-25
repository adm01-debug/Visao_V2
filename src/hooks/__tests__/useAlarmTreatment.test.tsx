import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const { treatmentsMock, rpcMock, invalidateQueries, toastMock } = vi.hoisted(() => ({
  treatmentsMock: vi.fn(),
  rpcMock: vi.fn(),
  invalidateQueries: vi.fn(),
  toastMock: { success: vi.fn(), error: vi.fn() },
}));

const orderMock = vi.fn();
const eqMock = vi.fn(() => ({ order: orderMock }));
const selectMock = vi.fn(() => ({ eq: eqMock }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({ select: selectMock }),
    rpc: rpcMock,
  },
}));

vi.mock('sonner', () => ({ toast: toastMock }));

// O modulo de regra e puro: usa o real, nunca um mock (mock aqui esconderia
// justamente a barreira que o teste precisa exercitar).
vi.mock('@/lib/alarms/alarmTreatment', async (orig) => {
  return await orig<typeof import('@/lib/alarms/alarmTreatment')>();
});

const { useAlarmTreatments, useTreatAlarm } = await import('../useAlarmTreatment');

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.invalidateQueries = invalidateQueries as never;
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

const openSnapshot = { status: 'open' as const };
const now = Date.now();
const ackSnapshot = {
  status: 'acknowledged' as const,
  acknowledgedAt: now - 60_000,
  acknowledgedBy: 'a1',
  updatedAt: now - 60_000,
};

const baseArgs = {
  alertId: 'alert-1',
  note: 'portao arrombado',
  code: 'incident_confirmed' as const,
  snapshot: ackSnapshot,
  actorId: 'op@visao.test',
};

describe('useAlarmTreatments', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    treatmentsMock.mockResolvedValue({ data: [], error: null });
  });

  it('nao consulta nada sem alerta selecionado', () => {
    const { result } = renderHook(() => useAlarmTreatments(null), { wrapper });
    expect(result.current.fetchStatus).toBe('idle');
    expect(selectMock).not.toHaveBeenCalled();
  });

  it('le a trilha em ordem decrescente de tratativa', async () => {
    orderMock.mockResolvedValue({
      data: [{ id: 't1', action: 'acknowledge', to_status: 'acknowledged' }],
      error: null,
    });
    const { result } = renderHook(() => useAlarmTreatments('alert-1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(selectMock).toHaveBeenCalledWith(
      'id,action,from_status,to_status,note,resolution_code,actor_id,acted_at'
    );
    expect(eqMock).toHaveBeenCalledWith('alert_id', 'alert-1');
    expect(orderMock).toHaveBeenCalledWith('acted_at', { ascending: false });
    expect(result.current.data).toHaveLength(1);
  });

  it('propaga o erro do banco em vez de mostrar trilha vazia', async () => {
    orderMock.mockResolvedValue({ data: null, error: new Error('rls') });
    const { result } = renderHook(() => useAlarmTreatments('alert-1'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toBe('rls');
  });

  it('trata resposta sem linhas como trilha vazia', async () => {
    orderMock.mockResolvedValue({ data: null, error: null });
    const { result } = renderHook(() => useAlarmTreatments('alert-1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
  });
});

describe('useTreatAlarm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rpcMock.mockResolvedValue({ data: { ok: true }, error: null });
  });

  it('chama a RPC com os parametros da tratativa e invalida as duas listas', async () => {
    const { result } = renderHook(() => useTreatAlarm(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(baseArgs);
    });

    expect(rpcMock).toHaveBeenCalledWith('treat_event_alert', {
      p_alert_id: 'alert-1',
      p_action: 'resolve',
      p_note: 'portao arrombado',
      p_code: 'incident_confirmed',
    });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['event-alerts-dashboard'] });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['alarm-treatments', 'alert-1'] });
    expect(toastMock.success).toHaveBeenCalledWith('Tratativa registrada');
  });

  it('recusa localmente resolver um alarme ainda aberto sem ir ao servidor', async () => {
    const { result } = renderHook(() => useTreatAlarm(), { wrapper });
    await act(async () => {
      await expect(
        result.current.mutateAsync({ ...baseArgs, snapshot: openSnapshot })
      ).rejects.toThrow(/Transi/);
    });

    expect(rpcMock).not.toHaveBeenCalled();
    expect(invalidateQueries).not.toHaveBeenCalled();
  });

  it('recusa encerrar sem nota util antes de chamar o banco', async () => {
    const { result } = renderHook(() => useTreatAlarm(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync({ ...baseArgs, note: '  a ' })).rejects.toThrow();
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it('recusa tratativa sem autor', async () => {
    const { result } = renderHook(() => useTreatAlarm(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync({ ...baseArgs, actorId: '   ' })).rejects.toThrow();
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it('recusa codigo de desfecho que nao combina com a acao', async () => {
    const { result } = renderHook(() => useTreatAlarm(), { wrapper });
    await act(async () => {
      await expect(
        result.current.mutateAsync({ ...baseArgs, action: 'dismiss', code: 'incident_confirmed' })
      ).rejects.toThrow();
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it('reconhecer nao exige nota nem codigo', async () => {
    const { result } = renderHook(() => useTreatAlarm(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        alertId: 'alert-1',
        action: 'acknowledge',
        snapshot: openSnapshot,
        actorId: 'op@visao.test',
      });
    });

    expect(rpcMock).toHaveBeenCalledWith('treat_event_alert', {
      p_alert_id: 'alert-1',
      p_action: 'acknowledge',
      p_note: undefined,
      p_code: undefined,
    });
  });

  it('mostra a mensagem do servidor quando a RPC recusa', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'tratativa ja registrada' } });
    const { result } = renderHook(() => useTreatAlarm(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync(baseArgs)).rejects.toThrow('tratativa ja registrada');
    });

    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith('tratativa ja registrada')
    );
    expect(toastMock.success).not.toHaveBeenCalled();
    expect(invalidateQueries).not.toHaveBeenCalled();
  });

  it('avisa com texto padrao quando a falha vem sem mensagem', async () => {
    rpcMock.mockResolvedValue({ data: null, error: {} });
    const { result } = renderHook(() => useTreatAlarm(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync(baseArgs)).rejects.toThrow();
    });
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith(expect.stringMatching(/registrar a tratativa/))
    );
  });
});