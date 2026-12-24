/**
 * VISÃO - piso de confiança configurável
 *
 * `model_thresholds` guarda, por usuário, a confiança mínima que ele aceita em
 * cada tipo de risco. A aba `/evaluation` promete que os pipelines de detecção
 * consultam esses valores para filtrar resultados de baixa confiança.
 *
 * Este módulo é o consumidor dessa promessa: aplica o piso sobre a lista de
 * detecções **apenas para avaliação de regras e limiares**. O resultado
 * original continua sendo o que a tela mostra, o histórico guarda e as
 * estatísticas somam — sem piso configurado (0), nada muda.
 */
import type { AnalysisResult } from '@/hooks/useImageAnalysis';

type DetectionWithConfidence = {
  type?: string;
  confidence?: number;
};

export function applyConfidenceFloor(result: AnalysisResult, floor: number): AnalysisResult {
  if (!(floor > 0)) return result;

  const detections = (result as { detections?: DetectionWithConfidence[] }).detections;
  if (!Array.isArray(detections) || detections.length === 0) return result;

  // Detecção sem confiança informada é tratada como confiável: o piso não pode
  // descartar o que o modelo não quantificou.
  const kept = detections.filter((detection) =>
    typeof detection?.confidence === 'number' ? detection.confidence >= floor : true
  );
  if (kept.length === detections.length) return result;

  const originalPeople = detections.filter((detection) => detection?.type === 'person').length;
  const keptPeople = kept.filter((detection) => detection?.type === 'person').length;
  const reportedPeople = (result as { people_count?: number }).people_count;

  // Só corrige a contagem quando ela era exatamente o número de detecções de
  // pessoa; se o modelo contou mais gente do que devolveu, a contagem segue
  // "desconhecida" como veio do servidor.
  const people_count =
    typeof reportedPeople === 'number' && reportedPeople === originalPeople
      ? keptPeople
      : reportedPeople;

  return { ...result, detections: kept, people_count } as AnalysisResult;
}
