import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useRuleEvaluation } from '../useRuleEvaluation';
import type { DbRule } from '@/types/rules';
import type { AnalysisResult } from '@/hooks/useImageAnalysis';

function rule(over: Record<string, unknown>): DbRule {
  return {
    id: 'r1',
    name: 'Regra',
    description: 'desc',
    is_active: true,
    cameras: [],
    conditions: [{ type: 'people_count', operator: 'greater_than', value: 1 }],
    actions: ['notify'],
    severity: 'high',
    zone_id: null,
    ...over,
  } as unknown as DbRule;
}

const analysis = { people_count: 5, detections: [], alerts: [] } as unknown as AnalysisResult;

describe('useRuleEvaluation com zona (N-442)', () => {
  it('regra sem zona continua disparando no cliente', () => {
    const { result } = renderHook(() => useRuleEvaluation('cam-1', [rule({})]));
    const evals = result.current.evaluateRules(analysis, 'security');
    expect(evals).toHaveLength(1);
    expect(evals[0].violated).toBe(true);
    expect(evals[0].deferredToServer).toBeUndefined();
  });

  it('regra com zona nao dispara no cliente: a zona so e aplicada no servidor', () => {
    const { result } = renderHook(() => useRuleEvaluation('cam-1', [rule({ zone_id: 'z-9' })]));
    const evals = result.current.evaluateRules(analysis, 'security');
    expect(evals).toHaveLength(1);
    expect(evals[0].violated).toBe(false);
    expect(evals[0].deferredToServer).toBe(true);
    expect(evals[0].zoneId).toBe('z-9');
  });

  it('regra com zona e condicao nao atendida nao gera avaliacao', () => {
    const { result } = renderHook(() =>
      useRuleEvaluation('cam-1', [
        rule({
          zone_id: 'z-9',
          conditions: [{ type: 'people_count', operator: 'greater_than', value: 99 }],
        }),
      ])
    );
    expect(result.current.evaluateRules(analysis, 'security')).toHaveLength(0);
  });

  it('regra inativa ou de outra camera fica de fora', () => {
    const { result } = renderHook(() =>
      useRuleEvaluation('cam-1', [
        rule({ id: 'off', is_active: false }),
        rule({ id: 'outra', cameras: ['cam-2'] }),
        rule({ id: 'ok' }),
      ])
    );
    const evals = result.current.evaluateRules(analysis, 'security');
    expect(evals.map((e) => e.ruleId)).toEqual(['ok']);
  });
});
