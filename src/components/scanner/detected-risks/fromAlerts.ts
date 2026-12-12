/**
 * VISÃO — pontes entre dados operacionais e `DetectedRisk`.
 *
 * O card de riscos (`DetectedRisksCard`) nasceu isolado, sem tela que o
 * alimentasse. A tela de alertas já carrega `event_alerts` com severidade,
 * câmera e o `event_type` do evento; aqui traduzimos essa linha para o formato
 * do card, ignorando alertas que não descrevem risco de comportamento.
 */
import type { DetectedRisk, RiskSeverity, RiskType } from './types';

const RISK_TYPES: ReadonlySet<string> = new Set<RiskType>([
  'off_duty_presence',
  'loitering',
  'break_in_indicator',
  'perimeter_breach',
  'unknown_face',
]);

const SEVERITIES: ReadonlySet<string> = new Set<RiskSeverity>([
  'critical',
  'high',
  'medium',
  'low',
]);

export interface AlertRiskSource {
  id: string;
  title: string;
  description: string | null;
  severity: string;
  triggered_at: string;
  camera?: { name: string } | null;
  event?: { event_type: string } | null;
}

export function detectedRisksFromAlerts(alerts: readonly AlertRiskSource[]): DetectedRisk[] {
  const risks: DetectedRisk[] = [];
  for (const alerta of alerts) {
    const tipo = alerta.event?.event_type;
    if (!tipo || !RISK_TYPES.has(tipo)) continue;
    risks.push({
      id: alerta.id,
      type: tipo as RiskType,
      severity: (SEVERITIES.has(alerta.severity) ? alerta.severity : 'medium') as RiskSeverity,
      title: alerta.title,
      description: alerta.description ?? '',
      timestamp: alerta.triggered_at,
      cameraName: alerta.camera?.name ?? 'Câmera desconhecida',
    });
  }
  return risks;
}
