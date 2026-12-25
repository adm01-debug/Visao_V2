import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const { fromMock } = vi.hoisted(() => ({ fromMock: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: fromMock },
}));

const { useRuleActionLog } = await import('../useRuleActionLog');

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

const SELECT_FIELDS =
  'id, rule_id, alert_id, user_id, action, outcome, detail, is_test, created_at, rule:rules(name)';

type Result = { data: unknown; error: unknown };

/**
 * Cadeia do supabase-js: `select -> order -> limit -> (eq) -> await`.
 * Cada etapa devolve o proprio objeto, e o `await` resolve o resultado
 * pendente do teste. `limit` tambem e aguardavel, porque o hook faz
 * `await (ruleId ? builder.eq(...) : builder)`.
 */
function makeBuilder(limit: number) {
  const state: Result = { data: [], error: null };
  const builder = {} as Record<string, unknown>;
  builder.order = vi.fn(() => builder);
  builder.limit = vi.fn((value: number) => {
    limitCalls.push(value);
    return builder;
  });
  builder.eq = vi.fn((column: string, value: unknown) => {
    eqCalls.push([column, value]);
    return builder;
  });
  builder.then = (resolve: (v: Result) => unknown, reject?: (e: unknown) => unknown) =>
    Promise.resolve(state).then(resolve, reject);
  return { builder, state, limit };
}

const limitCalls: number[] = [];
const eqCalls: unknown[][] = [];
let outcome: Result = { data: [], error: null };

const selectMock = vi.fn((_fields: string) => {
  const { builder } = makeBuilder(0);
  (builder as Record<string, () => unknown>).order = vi.fn(() => {
    const chained: Record<string, unknown> = {};
    chained.limit = (value: number) => {
      limitCalls.push(value);
      return {
        eq: (column: string, val: unknown) => {
          eqCalls.push([column, val]);
          return Promise.resolve(outcome);
        },
        then: (resolve: (v: Result) => unknown, reject?: (e: unknown) => unknown) =>
          Promise.resolve(outcome).then(resolve, reject),
      };
    };
    return chained;
  });
  return builder;
});

describe('useRuleActionLog', () => {
  beforeEach(() => {
    selectMock.mockClear();
    limitCalls.length = 0;
    eqCalls.length = 0;
    outcome = { data: [], error: null };
    fromMock.mockReset();
    fromMock.mockReturnValue({ select: selectMock });
  });

  it('le a tabela rule_action_log com o join do nome da regra', async () => {
    const { result } = renderHook(() => useRuleActionLog(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fromMock).toHaveBeenCalledWith('rule_action_log');
    expect(selectMock).toHaveBeenCalledWith(SELECT_FIELDS);
    expect(limitCalls).toEqual([100]);
    expect(result.current.entries).toEqual([]);
  });

  it('filtra por regra quando o id e informado', async () => {
    const { result } = renderHook(() => useRuleActionLog('rule-9', 25), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(eqCalls).toEqual([['rule_id', 'rule-9']]);
    expect(limitCalls).toEqual([25]);
  });

  it('nao filtra quando o id da regra nao vem', async () => {
    const { result } = renderHook(() => useRuleActionLog(undefined, 10), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(eqCalls).toEqual([]);
  });

  it('achata o join da regra mantendo o nome acessivel', async () => {
    outcome = {
      data: [
        {
          id: 1,
          rule_id: 'r1',
          alert_id: 'a1',
          user_id: 'u1',
          action: 'notify',
          outcome: 'done',
          detail: null,
          is_test: false,
          created_at: '2026-12-25T10:00:00Z',
          rule: { name: 'Portao aberto' },
        },
      ],
      error: null,
    };
    const { result } = renderHook(() => useRuleActionLog(), { wrapper });
    await waitFor(() => expect(result.current.entries).toHaveLength(1));

    expect(result.current.entries[0].rule).toEqual({ name: 'Portao aberto' });
    expect(result.current.entries[0].action).toBe('notify');
  });

  it('conta os desfechos por tipo', async () => {
    const row = (kind: string) => ({
      id: 1,
      rule_id: 'r1',
      alert_id: 'a1',
      user_id: 'u1',
      action: 'x',
      outcome: kind,
      detail: null,
      is_test: false,
      created_at: '2026-12-25T10:00:00Z',
      rule: null,
    });
    outcome = {
      data: [
        row('done'),
        row('done'),
        row('rejected'),
        row('skipped'),
        row('failed'),
        row('failed'),
        row('failed'),
      ],
      error: null,
    };
    const { result } = renderHook(() => useRuleActionLog(), { wrapper });
    await waitFor(() => expect(result.current.entries).toHaveLength(7));

    expect(result.current.getStats()).toEqual({ done: 2, rejected: 1, skipped: 1, failed: 3 });
  });

  it('nao quebra o contador quando ainda nao ha dados', () => {
    const { result } = renderHook(() => useRuleActionLog(), { wrapper });
    expect(result.current.getStats()).toEqual({ done: 0, rejected: 0, skipped: 0, failed: 0 });
  });

  it('expoe o erro quando o banco recusa a leitura', async () => {
    outcome = { data: null, error: new Error('sem permissao') };
    const { result } = renderHook(() => useRuleActionLog(), { wrapper });
    await waitFor(() => expect(result.current.error).toBeTruthy());
    expect((result.current.error as Error).message).toBe('sem permissao');
  });
});
