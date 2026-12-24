/**
 * Rule evaluation engine for continuous analysis.
 * Extracts rule evaluation logic from useContinuousAnalysis.
 */
import { useCallback, useRef, useEffect } from 'react';
import { RuleEvaluation, ConditionEvaluation } from '@/types/continuousAnalysis';
import { AnalysisType, AnalysisResult, Detection, SafetyAnalysis } from '@/hooks/useImageAnalysis';
import { DbRule } from '@/types/rules';
import { matchesRuleZone, type ZoneLike } from '@/hooks/zone-detection/matchesRuleZone';

export function useRuleEvaluation(
  cameraId: string,
  rules: DbRule[],
  zonesById?: Map<string, ZoneLike> | null,
  /** Prova de movimento no frame atual (detector local). `null` = sem prova. */
  motionProbe?: () => { detected: boolean } | null
) {
  const rulesRef = useRef<DbRule[]>(rules);
  const zonesRef = useRef<Map<string, ZoneLike> | null | undefined>(zonesById);
  const motionProbeRef = useRef(motionProbe);

  useEffect(() => {
    rulesRef.current = rules;
  }, [rules]);

  useEffect(() => {
    zonesRef.current = zonesById;
  }, [zonesById]);

  useEffect(() => {
    motionProbeRef.current = motionProbe;
  }, [motionProbe]);

  const evaluateRules = useCallback(
    (analysis: AnalysisResult, _analysisType: AnalysisType): RuleEvaluation[] => {
      const evaluations: RuleEvaluation[] = [];
      const activeRules = rulesRef.current.filter(
        (r) => r.is_active && (r.cameras.length === 0 || r.cameras.includes(cameraId))
      );

      for (const rule of activeRules) {
        const conditions = Array.isArray(rule.conditions) ? rule.conditions : [];
        const conditionEvaluations: ConditionEvaluation[] = [];
        let allConditionsMet = true;

        const zoneId = rule.zone_id || undefined;
        // Contagem dentro da zona, provada pela caixa de cada deteccao. `null`
        // significa que o cliente nao consegue provar a posicao nesse frame.
        const inZoneCount =
          zoneId && conditionsHaveSpatialValue(conditions)
            ? countPersonsInZone(analysis, zoneId, zonesRef.current)
            : null;

        for (const conditionRaw of conditions) {
          const condition = conditionRaw as Record<string, unknown>;
          let actualValue = 0;
          let satisfied = false;

          const conditionType = condition?.type as string | undefined;
          switch (conditionType) {
            case 'people_count':
            case 'crowd_density':
              actualValue = inZoneCount !== null ? inZoneCount : analysis.people_count || 0;
              break;
            case 'no_ppe':
              if ('ppe_compliance' in analysis) {
                actualValue = (analysis as SafetyAnalysis).ppe_compliance?.non_compliant || 0;
              }
              break;
            case 'motion_detection': {
              // Detector local por diferenca de frames. Sem prova (frame nao
              // disponivel, canvas contaminado) o cliente nao afirma nada: 0.
              const probe = motionProbeRef.current?.();
              actualValue = probe?.detected ? 1 : 0;
              break;
            }
          }

          const expectedValue = (condition?.value as number) || 0;
          const operator = condition?.operator as string | undefined;
          switch (operator) {
            case 'greater_than':
              satisfied = actualValue > expectedValue;
              break;
            case 'less_than':
              satisfied = actualValue < expectedValue;
              break;
            case 'equals':
              satisfied = actualValue === expectedValue;
              break;
            case 'between': {
              const value2 = (condition?.value2 as number) || 0;
              satisfied = actualValue >= expectedValue && actualValue <= value2;
              break;
            }
          }

          conditionEvaluations.push({
            type: conditionType || 'unknown',
            operator: operator || 'equals',
            expectedValue,
            actualValue,
            satisfied,
          });

          if (!satisfied) allConditionsMet = false;
        }

        if (allConditionsMet && conditions.length > 0) {
          // Regra de zona: dispara aqui somente quando a contagem dentro da zona
          // foi provada pelas caixas do frame. Sem prova (zona fora do cache,
          // deteccao sem caixa, condicao que nao e de contagem) o servidor decide —
          // disparar sem prova seria alerta no frame inteiro.
          if (zoneId) {
            if (inZoneCount === null) {
              evaluations.push({
                ruleId: rule.id,
                ruleName: rule.name,
                violated: false,
                conditions: conditionEvaluations,
                actions: rule.actions || [],
                severity: rule.severity as 'high' | 'low' | 'medium' | 'critical',
                message: `Regra "${rule.name}" depende de zona: avaliada no servidor`,
                zoneId,
                deferredToServer: true,
              });
              continue;
            }

            evaluations.push({
              ruleId: rule.id,
              ruleName: rule.name,
              violated: true,
              conditions: conditionEvaluations,
              actions: rule.actions || [],
              severity: rule.severity as 'high' | 'low' | 'medium' | 'critical',
              message: `Regra "${rule.name}" violada dentro da zona: ${rule.description || 'Condições atendidas'}`,
              zoneId,
            });
            continue;
          }

          evaluations.push({
            ruleId: rule.id,
            ruleName: rule.name,
            violated: true,
            conditions: conditionEvaluations,
            actions: rule.actions || [],
            severity: rule.severity as 'high' | 'low' | 'medium' | 'critical',
            message: `Regra "${rule.name}" violada: ${rule.description || 'Condições atendidas'}`,
          });
        }
      }

      return evaluations;
    },
    [cameraId]
  );

  return { evaluateRules };
}

/**
 * So contagens de pessoas podem ser recalculadas dentro da zona. Condicoes de
 * outro tipo (EPI, por exemplo) vem agregadas do frame inteiro e continuam
 * sendo decididas no servidor.
 */
function conditionsHaveSpatialValue(conditions: unknown[]): boolean {
  return conditions.every((condition) => {
    const type = (condition as { type?: string } | null)?.type;
    return type === 'people_count' || type === 'crowd_density';
  });
}

/**
 * Conta pessoas cuja caixa (devolvida por `analyze-image`) cai na zona da regra.
 * Devolve `null` quando a posicao nao pode ser provada.
 */
export function countPersonsInZone(
  analysis: AnalysisResult,
  zoneId: string,
  zonesById?: Map<string, ZoneLike> | null
): number | null {
  if (!zonesById || zonesById.size === 0) return null;
  const detections = (analysis as { detections?: Detection[] }).detections;
  if (!Array.isArray(detections)) return null;

  const persons = detections.filter((detection) => detection?.type === 'person');
  const reported = (analysis as { people_count?: number }).people_count || 0;
  // Se o modelo contou mais gente do que devolveu deteccao, quem esta na zona e desconhecido.
  if (reported > persons.length) return null;
  if (persons.length === 0) return 0;
  if (persons.some((person) => !person.bounding_box)) return null;

  return persons.filter((person) => matchesRuleZone({ zone_id: zoneId }, person, zonesById)).length;
}
