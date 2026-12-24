/**
 * Regressao de useAuditLogs.
 *
 * Comportamento observavel: a pagina de seguranca recebe logs com nivel e
 * categoria normalizados (valor desconhecido nunca quebra o filtro), detalhes
 * sempre legiveis e origem Sistema x Usuario correta.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

const { orderMock, limitMock, selectMock, fromMock, loggerError } = vi.hoisted(() => ({
  orderMock: vi.fn(),
  limitMock: vi.fn(),
  selectMock: vi.fn(),
  fromMock: vi.fn(),
  loggerError: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (t: string) => fromMock(t) },
}));

vi.mock('@/lib/logger', () => ({
  logger: { error: loggerError },
}));

import { useAuditLogs } from '../useAuditLogs';

function mockQuery(data: unknown[] | null, error: unknown = null) {
  const p = Promise.resolve({ data, error });
  const q = {
    select: selectMock,
    order: orderMock,
    limit: limitMock,
    then: (res: never, rej: never) => p.then(res, rej),
  };
  selectMock.mockReturnValue(q);
  orderMock.mockReturnValue(q);
  limitMock.mockReturnValue(q);
  fromMock.mockReturnValue(q);
}

const linha = (over: Record<string, unknown> = {}) => ({
  id: 'l1',
  created_at: '2026-12-01T10:00:00Z',
  severity: 'warning',
  entity_type: 'camera',
  action: 'camera.arm',
  details: 'armada manualmente',
  user_id: 'u1',
  ip_address: '10.0.0.1',
  ...over,
});

describe('useAuditLogs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('consulta audit_logs ordenando por created_at e limitando a 100', async () => {
    mockQuery([]);
    const { result } = renderHook(() => useAuditLogs());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fromMock).toHaveBeenCalledWith('audit_logs');
    expect(orderMock).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(limitMock).toHaveBeenCalledWith(100);
  });

  it('mapeia severity e entity_type para nivel e categoria', async () => {
    mockQuery([linha()]);
    const { result } = renderHook(() => useAuditLogs());

    await waitFor(() => expect(result.current.logs).toHaveLength(1));

    expect(result.current.logs[0]).toMatchObject({
      id: 'l1',
      timestamp: '2026-12-01T10:00:00Z',
      level: 'warning',
      category: 'camera',
      action: 'camera.arm',
    });
  });

  it('nivel e categoria desconhecidos caem em info e system', async () => {
    mockQuery([linha({ severity: 'DESCONHECIDO', entity_type: 'alienigena' })]);
    const { result } = renderHook(() => useAuditLogs());

    await waitFor(() => expect(result.current.logs).toHaveLength(1));

    expect(result.current.logs[0].level).toBe('info');
    expect(result.current.logs[0].category).toBe('system');
  });

  it('normaliza maiusculas antes de validar', async () => {
    mockQuery([linha({ severity: 'CRITICAL', entity_type: 'AUTH' })]);
    const { result } = renderHook(() => useAuditLogs());

    await waitFor(() => expect(result.current.logs).toHaveLength(1));

    expect(result.current.logs[0].level).toBe('critical');
    expect(result.current.logs[0].category).toBe('auth');
  });

  it('details string passa direto, objeto vira JSON e ausente vira placeholder', async () => {
    mockQuery([
      linha({ id: 'a', details: 'texto' }),
      linha({ id: 'b', details: { a: 1 } }),
      linha({ id: 'c', details: null }),
    ]);
    const { result } = renderHook(() => useAuditLogs());

    await waitFor(() => expect(result.current.logs).toHaveLength(3));

    const [a, b, c] = result.current.logs;
    expect(a.description).toBe('texto');
    expect(b.description).toBe('{"a":1}');
    expect(c.description).toBe('Sem detalhes');
  });

  it('sem user_id a origem e Sistema e a data sai undefined', async () => {
    mockQuery([linha({ user_id: null })]);
    const { result } = renderHook(() => useAuditLogs());

    await waitFor(() => expect(result.current.logs).toHaveLength(1));

    expect(result.current.logs[0].userName).toBe('Sistema');
    expect(result.current.logs[0].userId).toBeUndefined();
  });

  it('com user_id a origem e Usuario', async () => {
    mockQuery([linha()]);
    const { result } = renderHook(() => useAuditLogs());

    await waitFor(() => expect(result.current.logs).toHaveLength(1));

    expect(result.current.logs[0].userName).toContain('Usu');
    expect(result.current.logs[0].userId).toBe('u1');
  });

  it('erro do Supabase e registrado no logger sem quebrar a tela', async () => {
    mockQuery(null, { message: 'rls' });
    const { result } = renderHook(() => useAuditLogs());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(loggerError).toHaveBeenCalled();
    expect(result.current.logs).toEqual([]);
  });

  it('refetch recarrega a lista', async () => {
    mockQuery([linha()]);
    const { result } = renderHook(() => useAuditLogs());
    await waitFor(() => expect(result.current.logs).toHaveLength(1));

    mockQuery([linha({ id: 'a' }), linha({ id: 'b' })]);
    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.logs).toHaveLength(2);
  });

  it('data nula vira lista vazia', async () => {
    mockQuery(null);
    const { result } = renderHook(() => useAuditLogs());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.logs).toEqual([]);
  });
});
