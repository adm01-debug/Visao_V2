/**
 * Regressao de useRuleExecutions.
 *
 * Comportamento observavel: consulta as 100 execucoes mais recentes (com filtro
 * opcional por regra), alimenta RuleExecutionHistory e calcula as estatisticas
 * de sucesso/erro e tempo medio exibidas no painel.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import React from 'react';

const orderMock = vi.fn();
const limitMock = vi.fn();
const eqMock = vi.fn();
const selectMock = vi.fn();
const fromMock = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (table: string) => fromMock(table) },
}));

import { useRuleExecutions } from '../useRuleExecutions';

let client: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
  return React.createElement(QueryClientProvider, { client }, children);
}

function chain(result: { data: unknown; error: unknown } = { data: [], error: null }) {
  const p = Promise.resolve(result);
  const q = {
    select: selectMock,
    order: orderMock,
    limit: limitMock,
    eq: eqMock,
    then: (res: never, rej: never) => p.then(res, rej),
  };
  selectMock.mockReturnValue(q);
  orderMock.mockReturnValue(q);
  limitMock.mockReturnValue(q);
  eqMock.mockReturnValue(q);
  fromMock.mockReturnValue(q);
  return q;
}

const exec = (over: Record<string, unknown> = {}) => ({
  id: 'e1',
  rule_id: 'r1',
  user_id: 'u1',
  alert_id: null,
  triggered_at: '2026-12-01T10:00:00Z',
  actions_executed: [],
  status: 'success',
  error_message: null,
  execution_time_ms: 100,
  created_at: '2026-12-01T10:00:00Z',
  ...over,
});

describe('useRuleExecutions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  it('consulta rule_executions ordenando por triggered_at e limitando a 100', async () => {
    chain();
    const { result } = renderHook(() => useRuleExecutions(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fromMock).toHaveBeenCalledWith('rule_executions');
    expect(orderMock).toHaveBeenCalledWith('triggered_at', { ascending: false });
    expect(limitMock).toHaveBeenCalledWith(100);
    expect(eqMock).not.toHaveBeenCalled();
    expect(result.current.executions).toEqual([]);
  });

  it('filtra por regra quando ruleId e informado', async () => {
    chain();
    const { result } = renderHook(() => useRuleExecutions('r42'), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(eqMock).toHaveBeenCalledWith('rule_id', 'r42');
  });

  it('propaga o erro do Supabase', async () => {
    chain({ data: null, error: { message: 'boom' } });
    const { result } = renderHook(() => useRuleExecutions(), { wrapper });

    await waitFor(() => expect(result.current.error).toBeTruthy());
    expect((result.current.error as { message: string }).message).toBe('boom');
  });

  it('getStats conta total, sucesso, erro e tempo medio arredondado', async () => {
    chain({
      data: [
        exec({ id: 'a', status: 'success', execution_time_ms: 100 }),
        exec({ id: 'b', status: 'success', execution_time_ms: 200 }),
        exec({ id: 'c', status: 'error', execution_time_ms: null }),
        exec({ id: 'd', status: 'partial', execution_time_ms: 100 }),
      ],
      error: null,
    });
    const { result } = renderHook(() => useRuleExecutions(), { wrapper });

    await waitFor(() => expect(result.current.executions).toHaveLength(4));

    expect(result.current.getStats()).toEqual({
      total: 4,
      success: 2,
      errors: 1,
      avgTime: 100,
    });
  });

  it('getStats sem execucoes zera tudo sem dividir por zero', async () => {
    chain();
    const { result } = renderHook(() => useRuleExecutions(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.getStats()).toEqual({
      total: 0,
      success: 0,
      errors: 0,
      avgTime: 0,
    });
  });

  it('getExecutionsByRule filtra apenas a regra pedida', async () => {
    chain({
      data: [
        exec({ id: 'a', rule_id: 'r1' }),
        exec({ id: 'b', rule_id: 'r2' }),
        exec({ id: 'c', rule_id: 'r1' }),
      ],
      error: null,
    });
    const { result } = renderHook(() => useRuleExecutions(), { wrapper });

    await waitFor(() => expect(result.current.executions).toHaveLength(3));

    const daRegra = result.current.getExecutionsByRule('r1');
    expect(daRegra.map((e) => e.id)).toEqual(['a', 'c']);
  });

  it('getRecentExecutions respeita o limite pedido', async () => {
    chain({
      data: ['a', 'b', 'c', 'd', 'e'].map((id) => exec({ id })),
      error: null,
    });
    const { result } = renderHook(() => useRuleExecutions(), { wrapper });

    await waitFor(() => expect(result.current.executions).toHaveLength(5));

    expect(result.current.getRecentExecutions(2).map((e) => e.id)).toEqual(['a', 'b']);
    expect(result.current.getRecentExecutions().map((e) => e.id)).toEqual([
      'a',
      'b',
      'c',
      'd',
      'e',
    ]);
  });
});
