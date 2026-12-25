import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const { orderMock, limitMock, fromMock } = vi.hoisted(() => {
  const limitMock = vi.fn();
  const orderMock = vi.fn(() => ({ limit: limitMock }));
  return { orderMock, limitMock, fromMock: vi.fn() };
});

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

// O hook monta `.select().order().limit()` e, so quando ha ruleId, aplica
// `.eq` antes do `await`. Cada etapa devolve o proprio builder para aceitar
// os dois caminhos.
const eqMock = vi.fn();
const builder: Record<string, unknown> = {};
let pending: { data: unknown; error: unknown } = { data: [], error: null };
const settle = () => Promise.resolve(pending);

orderMock.mockImplementation(() => builder);
eqMock.mockImplementation(() => builder);
limitMock.mockImplementation(settle);
Object.assign(builder, {
  eq: eqMock,
  order: orderMock,
  limit: limitMock,
  then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
    settle().then(resolve, reject),
});

const selectMock = vi.fn(() => builder);

describe('useRuleActionLog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pending = { data: [], error: null };
    fromMock.mockReturnValue({ select: selectMock });
    // `clearAllMocks` apaga tambem as implementacoes: restabelece a cadeia.
    orderMock.mockImplementation(() => builder);
    eqMock.mockImplementation(() => builder);
    limitMock.mockImplementation(settle);
  });

  it('le a tabela rule_action_log com o join do nome da regra', async () => {
    pending = { data: [], error: null };
    const { result } = renderHook(() => useRuleActionLog(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fromMock).toHaveBeenCalledWith('rule_action_log');
    expect(selectMock).toHaveBeenCalledWith(SELECT_FIELDS);
    expect(orderMock).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(limitMock).toHaveBeenCalledWith(100);
    expect(result.current.entries).toEqual([]);
  });

  it('filtra por regra quando o id e informado', async () => {
    pending = { data: [], error: null };
    const { result } = renderHook(() => useRuleActionLog('rule-9', 25), { wrapper });
    console.log('SELS', JSON.stringify(selectMock.mock.calls), 'FROMRET', fromMock.mock.results.map((r) => Object.keys(r.value as object)));
    await waitFor(() => expect(eqMock).toHaveBeenCalledWith('rule_id', 'rule-9'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(eqMock).toHaveBeenCalledTimes(1);
    expect(limitMock).toHaveBeenCalledWith(25);
  });

  it('nao filtra quando o id da regra nao vem', async () => {
    pending = { data: [], error: null };
    const { result } = renderHook(() => useRuleActionLog(undefined, 10), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(eqMock).not.toHaveBeenCalled();
  });

  it('achata o join da regra mantendo o nome acessivel', async () => {
    pending = {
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
    const row = (outcome: string) => ({
      id: 1,
      rule_id: 'r1',
      alert_id: 'a1',
      user_id: 'u1',
      action: 'x',
      outcome,
      detail: null,
      is_test: false,
      created_at: '2026-12-25T10:00:00Z',
      rule: null,
    });
    pending = {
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
    pending = { data: null, error: null };
    const { result } = renderHook(() => useRuleActionLog(), { wrapper });
    expect(result.current.getStats()).toEqual({ done: 0, rejected: 0, skipped: 0, failed: 0 });
  });

  it('expoe o erro quando o banco recusa a leitura', async () => {
    pending = { data: null, error: new Error('sem permissao') };
    const { result } = renderHook(() => useRuleActionLog(), { wrapper });
    await waitFor(() => expect(result.current.error).toBeTruthy());
    expect((result.current.error as Error).message).toBe('sem permissao');
  });
});