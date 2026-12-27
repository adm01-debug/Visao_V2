import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';

const { fromMock, insertMock, updateMock, orderLimitMock, invalidateQueries, toastMock } =
  vi.hoisted(() => ({
    insertMock: vi.fn(),
    updateEqMock: undefined as unknown,
    fromMock: vi.fn(),
    updateMock: vi.fn(),
    orderLimitMock: vi.fn(),
    invalidateQueries: vi.fn(),
    toastMock: vi.fn(),
  }));

const updateEq = vi.fn();
const update = vi.fn((_payload: Record<string, unknown>) => ({ eq: updateEq }));
const order = vi.fn(() => ({ limit: orderLimitMock }));
const select = vi.fn(() => ({ order }));
fromMock.mockImplementation(() => ({ select, insert: insertMock, update }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (...a: unknown[]) => fromMock(...a) },
}));

const authRef: { user: { id: string; email: string | null } | null } = {
  user: { id: 'u-1', email: 'op@visao.test' },
};
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: authRef.user }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: toastMock }) }));

import { usePanicButton } from '@/hooks/usePanicButton';

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  client.invalidateQueries = invalidateQueries;
  return createElement(QueryClientProvider, { client }, children);
}

const renderPanic = () => renderHook(() => usePanicButton(), { wrapper });

/** jsdom nao implementa geolocation: instala um stub antes de cada teste. */
function stubGeolocation(impl: (ok: PositionCallback, fail: PositionErrorCallback) => void) {
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition: vi.fn(impl) },
  });
}

describe('usePanicButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authRef.user = { id: 'u-1', email: 'op@visao.test' };
    orderLimitMock.mockResolvedValue({ data: [], error: null });
    insertMock.mockResolvedValue({ error: null });
    updateEq.mockResolvedValue({ error: null });
  });

  it('nao consulta o banco sem usuario logado', async () => {
    authRef.user = null;
    renderPanic();
    await new Promise((r) => setTimeout(r, 20));
    expect(fromMock).not.toHaveBeenCalled();
  });

  it('lista os 50 eventos mais recentes', async () => {
    orderLimitMock.mockResolvedValue({
      data: [{ id: 'e1', resolved: false, created_at: '2026-12-25T00:00:00Z' }],
      error: null,
    });
    const { result } = renderPanic();
    await waitFor(() => expect(result.current.events).toHaveLength(1));
    expect(fromMock).toHaveBeenCalledWith('panic_events');
    expect(order).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(orderLimitMock).toHaveBeenCalledWith(50);
  });

  it('dispara o alerta mesmo sem GPS disponivel', async () => {
    stubGeolocation((_ok, fail) => {
      fail({ message: 'permissao negada' } as GeolocationPositionError);
    });

    const { result } = renderPanic();
    await act(async () => {
      await result.current.triggerPanic.mutateAsync();
    });

    expect(insertMock).toHaveBeenCalledWith({
      user_id: 'u-1',
      user_name: 'op@visao.test',
      user_email: 'op@visao.test',
      latitude: null,
      longitude: null,
      location_address: null,
    });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['panic-events'] });
  });

  it('envia latitude e longitude quando o GPS responde', async () => {
    stubGeolocation((ok) => {
      ok({ coords: { latitude: -23.55, longitude: -46.63 } } as GeolocationPosition);
    });

    const { result } = renderPanic();
    await act(async () => {
      await result.current.triggerPanic.mutateAsync();
    });

    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({ latitude: -23.55, longitude: -46.63 })
    );
  });

  it('avisa o operador quando o alerta falha ao ser gravado', async () => {
    stubGeolocation((_ok, fail) => {
      fail({ message: 'sem gps' } as GeolocationPositionError);
    });
    insertMock.mockResolvedValue({ error: { message: 'rls' } });

    const { result } = renderPanic();
    await act(async () => {
      await expect(result.current.triggerPanic.mutateAsync()).rejects.toBeTruthy();
    });

    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Erro', variant: 'destructive' })
    );
    expect(invalidateQueries).not.toHaveBeenCalled();
  });

  it('resolver marca o evento como resolvido com autor e instante', async () => {
    const { result } = renderPanic();
    await act(async () => {
      await result.current.resolvePanic.mutateAsync({ eventId: 'e1' });
    });

    expect(fromMock).toHaveBeenCalledWith('panic_events');
    const payload = update.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.resolved).toBe(true);
    expect(payload.resolved_by).toBe('op@visao.test');
    expect(typeof payload.resolved_at).toBe('string');
    expect(Number.isNaN(Date.parse(payload.resolved_at as string))).toBe(false);
    expect(payload.notes).toBeUndefined();
    expect(updateEq).toHaveBeenCalledWith('id', 'e1');
  });

  it('nota em branco nao sobrescreve a nota existente', async () => {
    const { result } = renderPanic();
    await act(async () => {
      await result.current.resolvePanic.mutateAsync({ eventId: 'e1', notes: '   ' });
    });
    expect((update.mock.calls[0][0] as Record<string, unknown>).notes).toBeUndefined();
  });

  it('nota preenchida e gravada sem espacos nas pontas', async () => {
    const { result } = renderPanic();
    await act(async () => {
      await result.current.resolvePanic.mutateAsync({ eventId: 'e1', notes: '  falso alarme  ' });
    });
    expect((update.mock.calls[0][0] as Record<string, unknown>).notes).toBe('falso alarme');
  });

  it('conta apenas os alertas ainda nao resolvidos', async () => {
    orderLimitMock.mockResolvedValue({
      data: [
        { id: 'e1', resolved: false },
        { id: 'e2', resolved: true },
        { id: 'e3', resolved: false },
      ],
      error: null,
    });
    const { result } = renderPanic();
    await waitFor(() => expect(result.current.events).toHaveLength(3));
    expect(result.current.unresolvedCount).toBe(2);
  });

  it('erro ao resolver avisa e nao invalida a lista', async () => {
    updateEq.mockResolvedValue({ error: { message: 'rls' } });
    const { result } = renderPanic();
    await act(async () => {
      await expect(result.current.resolvePanic.mutateAsync({ eventId: 'e1' })).rejects.toBeTruthy();
    });
    expect(toastMock).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Erro ao resolver', variant: 'destructive' })
    );
    expect(invalidateQueries).not.toHaveBeenCalled();
  });
});
