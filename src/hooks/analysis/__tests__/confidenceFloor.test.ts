import { describe, expect, it } from 'vitest';
import { applyConfidenceFloor } from '@/hooks/analysis/confidenceFloor';
import type { AnalysisResult } from '@/hooks/useImageAnalysis';

function resultado(detections: Array<{ type: string; confidence?: number }>, people_count: number) {
  return { summary: 'teste', people_count, detections } as unknown as AnalysisResult;
}

describe('applyConfidenceFloor', () => {
  it('nao altera o resultado quando nao ha piso configurado', () => {
    const original = resultado([{ type: 'person', confidence: 0.2 }], 1);
    expect(applyConfidenceFloor(original, 0)).toBe(original);
  });

  it('descarta deteccoes abaixo do piso e ajusta a contagem de pessoas', () => {
    const original = resultado(
      [
        { type: 'person', confidence: 0.9 },
        { type: 'person', confidence: 0.4 },
      ],
      2
    );
    const filtrado = applyConfidenceFloor(original, 0.7) as unknown as {
      detections: unknown[];
      people_count: number;
    };
    expect(filtrado.detections).toHaveLength(1);
    expect(filtrado.people_count).toBe(1);
  });

  it('preserva contagem desconhecida quando o modelo contou mais gente do que devolveu', () => {
    const original = resultado([{ type: 'person', confidence: 0.4 }], 3);
    const filtrado = applyConfidenceFloor(original, 0.7) as unknown as {
      detections: unknown[];
      people_count: number;
    };
    expect(filtrado.detections).toHaveLength(0);
    expect(filtrado.people_count).toBe(3);
  });

  it('mantem deteccao sem confianca informada', () => {
    const original = resultado([{ type: 'vehicle' }], 0);
    expect(applyConfidenceFloor(original, 0.99)).toBe(original);
  });
});
