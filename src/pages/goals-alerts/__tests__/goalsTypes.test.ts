import { describe, it, expect } from 'vitest';
import { generateKPIs, DEFAULT_GOALS, type KPIGoal } from '../goalsTypes';

const METAS: KPIGoal[] = [
  {
    id: 'm1',
    name: 'Produtividade',
    metric: 'x',
    target: 10,
    unit: '',
    direction: 'higher',
    alertThreshold: 20,
    enabled: true,
  },
  {
    id: 'm2',
    name: 'Pausas',
    metric: 'y',
    target: 2,
    unit: '',
    direction: 'lower',
    alertThreshold: 20,
    enabled: true,
  },
];

describe('generateKPIs sem medicao real', () => {
  it('nao atribui valor nem nota ao colaborador', () => {
    const kpi = generateKPIs('p1', 'Joao', 'Operacoes', METAS);
    expect(kpi.overallScore).toBeNull();
    expect(kpi.kpis.every((k) => k.current === null)).toBe(true);
    expect(kpi.kpis.every((k) => k.deviation === null)).toBe(true);
  });

  it('nao marca meta como critica nem como cumprida', () => {
    const statuses = generateKPIs('p2', 'Maria', null, METAS).kpis.map((k) => k.status);
    expect(statuses).not.toContain('critical');
    expect(statuses).not.toContain('on_track');
    expect(statuses).not.toContain('warning');
    expect(statuses.every((s) => s === 'sem_medicao')).toBe(true);
  });

  it('mantem alvo e unidade de cada meta para o gestor saber o que sera medido', () => {
    const kpi = generateKPIs('p3', 'Ana', null, DEFAULT_GOALS);
    expect(kpi.kpis).toHaveLength(DEFAULT_GOALS.filter((g) => g.enabled).length);
    expect(kpi.kpis[0]?.target).toBe(DEFAULT_GOALS[0]?.target);
    expect(kpi.kpis[0]?.unit).toBe(DEFAULT_GOALS[0]?.unit);
  });

  it('meta desativada nao aparece', () => {
    const kpi = generateKPIs('p4', 'Bia', null, [
      ...METAS,
      { ...METAS[0]!, id: 'off', enabled: false },
    ]);
    expect(kpi.kpis.map((k) => k.goalId)).toEqual(['m1', 'm2']);
  });
});
