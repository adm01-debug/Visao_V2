/**
 * VISÃO - GoalsAlerts KPI Types & Constants
 */

export interface KPIGoal {
  id: string;
  name: string;
  metric: string;
  target: number;
  unit: string;
  direction: 'higher' | 'lower';
  alertThreshold: number;
  enabled: boolean;
}

export interface CollaboratorKPI {
  personId: string;
  personName: string;
  department: string | null;
  kpis: {
    goalId: string;
    goalName: string;
    /** null = nada medido para esta meta; nunca inventar zero. */
    current: number | null;
    target: number;
    unit: string;
    direction: 'higher' | 'lower';
    status: 'on_track' | 'warning' | 'critical' | 'sem_medicao';
    /** null quando nao ha medicao. */
    deviation: number | null;
  }[];
  /** null quando nenhuma meta tem medicao. */
  overallScore: number | null;
}

export const DEFAULT_GOALS: KPIGoal[] = [
  {
    id: 'g1',
    name: 'Tempo Produtivo Mínimo',
    metric: 'productive_hours',
    target: 6,
    unit: 'h',
    direction: 'higher',
    alertThreshold: 20,
    enabled: true,
  },
  {
    id: 'g2',
    name: 'Máx. Pausas por Turno',
    metric: 'break_count',
    target: 4,
    unit: 'pausas',
    direction: 'lower',
    alertThreshold: 25,
    enabled: true,
  },
  {
    id: 'g3',
    name: 'Pontualidade',
    metric: 'punctuality_rate',
    target: 95,
    unit: '%',
    direction: 'higher',
    alertThreshold: 10,
    enabled: true,
  },
  {
    id: 'g4',
    name: 'Tempo Ocioso Máximo',
    metric: 'idle_minutes',
    target: 60,
    unit: 'min',
    direction: 'lower',
    alertThreshold: 30,
    enabled: true,
  },
  {
    id: 'g5',
    name: 'Permanência em Zona Produtiva',
    metric: 'zone_productive_pct',
    target: 70,
    unit: '%',
    direction: 'higher',
    alertThreshold: 15,
    enabled: true,
  },
  {
    id: 'g6',
    name: 'Detecções Comportamentais',
    metric: 'behavior_incidents',
    target: 0,
    unit: 'inc.',
    direction: 'lower',
    alertThreshold: 50,
    enabled: true,
  },
];

export function generateKPIs(
  id: string,
  name: string,
  dept: string | null,
  goals: KPIGoal[]
): CollaboratorKPI {
  // Sem fonte real de medicao (activity_logs, pausas, deteccoes): nenhuma meta
  // recebe nota. Antes `current = 0` virava "critico" nas metas "quanto maior,
  // melhor" e "cumprido" nas "quanto menor, melhor", avaliando a pessoa por
  // numero inventado.
  const kpis = goals
    .filter((g) => g.enabled)
    .map((g) => ({
      goalId: g.id,
      goalName: g.name,
      current: null,
      target: g.target,
      unit: g.unit,
      direction: g.direction,
      status: 'sem_medicao' as const,
      deviation: null,
    }));
  const overallScore = null;
  return { personId: id, personName: name, department: dept, kpis, overallScore };
}

export function getScoreColor(score: number) {
  if (score >= 80) return 'text-success';
  if (score >= 60) return 'text-warning';
  return 'text-destructive';
}

export function getScoreBg(score: number) {
  if (score >= 80) return 'bg-success';
  if (score >= 60) return 'bg-warning';
  return 'bg-destructive';
}
