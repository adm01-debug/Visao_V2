/* eslint-disable visao/no-hardcoded-colors -- Cores literais para renderização SVG/Canvas do mapa de fluxo. */
/**
 * VISÃO - CollaboratorFlowMap Types & Helpers
 */

/**
 * `ZoneData`, `FlowEdge` e `DEMO_ZONES` foram removidos em 2026-12-02.
 *
 * `DEMO_ZONES` eram 8 zonas fictícias com ocupação e permanência fixas
 * ("Linha de Produção A", 12 pessoas de 15, 120min): sem zona cadastrada, o
 * mapa desenhava uma fábrica inteira que não existe. `ZoneData` e `FlowEdge`
 * tipavam os números que a página inventava por hash. A métrica real, com
 * `null` no que não tem fonte, está em `./flowMetrics.ts` (tipo
 * `MetricaDeZona`), com teste em `__tests__/flowMetrics.test.ts`.
 */

export interface Bottleneck {
  zoneName: string;
  reason: string;
  severity: 'warning' | 'critical';
  metric: string;
}

export function getOccupancyColor(current: number, capacity: number) {
  const rate = current / capacity;
  if (rate > 1) return 'text-destructive';
  if (rate > 0.8) return 'text-warning';
  return 'text-success';
}

export function getOccupancyBg(current: number, capacity: number) {
  const rate = current / capacity;
  if (rate > 1) return 'bg-destructive/20 border-destructive/30';
  if (rate > 0.8) return 'bg-warning/20 border-warning/30';
  return 'bg-success/10 border-success/20';
}
