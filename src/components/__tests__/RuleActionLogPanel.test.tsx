import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RuleActionLogPanel } from '@/components/RuleActionLogPanel';

const entries = [
  {
    id: 1,
    rule_id: 'r1',
    alert_id: 'a1',
    user_id: 'u1',
    action: 'notify',
    outcome: 'rejected' as const,
    detail: 'Sem configuração de notificação',
    is_test: false,
    created_at: new Date().toISOString(),
    rule: { name: 'Camera offline' },
  },
  {
    id: 2,
    rule_id: 'r1',
    alert_id: 'a1',
    user_id: 'u1',
    action: 'alert',
    outcome: 'done' as const,
    detail: 'Regra anotada no alerta que a disparou',
    is_test: false,
    created_at: new Date().toISOString(),
    rule: { name: 'Camera offline' },
  },
];

vi.mock('@/hooks/useRuleActionLog', () => ({
  useRuleActionLog: () => ({
    entries,
    loading: false,
    error: null,
    refetch: vi.fn(),
    getStats: () => ({ done: 1, rejected: 1, skipped: 0, failed: 0 }),
  }),
}));

vi.mock('@/hooks/useRules', () => ({
  useRules: () => ({ rules: [{ id: 'r1', name: 'Camera offline' }] }),
}));

describe('RuleActionLogPanel', () => {
  it('mostra o motivo da recusa, que é o que rule_executions não conta', () => {
    render(<RuleActionLogPanel />);
    expect(screen.getByText('Sem configuração de notificação')).toBeInTheDocument();
  });

  it('rotula cada etapa com o resultado', () => {
    render(<RuleActionLogPanel />);
    expect(screen.getByText('Recusada')).toBeInTheDocument();
    expect(screen.getByText('Executada')).toBeInTheDocument();
    expect(screen.getByText('Notificação')).toBeInTheDocument();
  });

  it('mostra o nome da regra que gerou a ação', () => {
    render(<RuleActionLogPanel />);
    expect(screen.getAllByText('Camera offline').length).toBeGreaterThan(0);
  });
});
