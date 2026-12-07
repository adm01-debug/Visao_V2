import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { countPersonsInZone, useRuleEvaluation } from '../useRuleEvaluation';
import type { ZoneLike } from '@/hooks/zone-detection/matchesRuleZone';
import type { DbRule } from '@/types/rules';
import type { AnalysisResult, Detection } from '@/hooks/useImageAnalysis';

// Formato real gravado por `components/zones/ZoneEditorSheet.tsx:118`.
const quadrado = {
  shape: 'polygon' as const,
  coordinates: [
    { x: 0.1, y: 0.1 },
    { x: 0.5, y: 0.1 },
    { x: 0.5, y: 0.5 },
    { x: 0.1, y: 0.5 },
  ],
  opacity: 0.3,
};

function mapaDeZonas(): Map<string, ZoneLike> {
  return new Map([['z1', { id: 'z1', is_active: true, points: quadrado }]]);
}

function pessoa(box: { x: number; y: number; width: number; height: number } | null): Detection {
  return {
    type: 'person',
    label: 'person',
    confidence: 0.9,
    severity: 'low',
    description: 'pessoa',
    ...(box ? { bounding_box: box } : {}),
  } as Detection;
}

const dentro = { x: 0.15, y: 0.15, width: 0.1, height: 0.1 };
const fora = { x: 0.7, y: 0.7, width: 0.1, height: 0.1 };

function analise(deteccoes: Detection[], people_count?: number): AnalysisResult {
  return {
    people_count: people_count ?? deteccoes.length,
    detections: deteccoes,
    alerts: [],
    summary: '',
  } as unknown as AnalysisResult;
}

function regra(over: Record<string, unknown>): DbRule {
  return {
    id: 'r1',
    name: 'Permanencia',
    description: 'desc',
    is_active: true,
    cameras: [],
    conditions: [{ type: 'people_count', operator: 'greater_than', value: 0 }],
    actions: ['notify'],
    severity: 'high',
    zone_id: 'z1',
    ...over,
  } as unknown as DbRule;
}

describe('countPersonsInZone', () => {
  it('conta so quem esta dentro da zona', () => {
    expect(countPersonsInZone(analise([pessoa(dentro), pessoa(fora)]), 'z1', mapaDeZonas())).toBe(
      1
    );
  });

  it('sem mapa de zonas nao prova nada', () => {
    expect(countPersonsInZone(analise([pessoa(dentro)]), 'z1', null)).toBeNull();
    expect(countPersonsInZone(analise([pessoa(dentro)]), 'z1', new Map())).toBeNull();
  });

  it('deteccao sem caixa impede a prova', () => {
    expect(
      countPersonsInZone(analise([pessoa(dentro), pessoa(null)]), 'z1', mapaDeZonas())
    ).toBeNull();
  });

  it('analise sem deteccoes (safety) nao prova nada', () => {
    const safety = {
      people_count: 2,
      ppe_compliance: { compliant: 1, non_compliant: 1, missing_items: [] },
    };
    expect(countPersonsInZone(safety as unknown as AnalysisResult, 'z1', mapaDeZonas())).toBeNull();
  });

  it('contagem do modelo divergente das deteccoes impede a prova', () => {
    expect(countPersonsInZone(analise([pessoa(dentro)], 3), 'z1', mapaDeZonas())).toBeNull();
  });
});

describe('useRuleEvaluation com prova de zona (N-442)', () => {
  it('regra de zona dispara quando a contagem dentro da zona e provada', () => {
    const { result } = renderHook(() => useRuleEvaluation('cam-1', [regra({})], mapaDeZonas()));
    const evals = result.current.evaluateRules(analise([pessoa(dentro), pessoa(fora)]), 'security');
    expect(evals).toHaveLength(1);
    expect(evals[0].violated).toBe(true);
    expect(evals[0].zoneId).toBe('z1');
    expect(evals[0].deferredToServer).toBeUndefined();
    expect(evals[0].conditions[0].actualValue).toBe(1);
    expect(evals[0].message).toContain('dentro da zona');
  });

  it('ninguem dentro da zona nao viola, mesmo com gente no frame', () => {
    const { result } = renderHook(() => useRuleEvaluation('cam-1', [regra({})], mapaDeZonas()));
    expect(result.current.evaluateRules(analise([pessoa(fora)]), 'security')).toHaveLength(0);
  });

  it('sem mapa de zonas continua deferindo para o servidor', () => {
    const { result } = renderHook(() => useRuleEvaluation('cam-1', [regra({})]));
    const evals = result.current.evaluateRules(analise([pessoa(dentro)]), 'security');
    expect(evals[0].violated).toBe(false);
    expect(evals[0].deferredToServer).toBe(true);
  });

  it('deteccao sem caixa continua deferindo para o servidor', () => {
    const { result } = renderHook(() => useRuleEvaluation('cam-1', [regra({})], mapaDeZonas()));
    const evals = result.current.evaluateRules(
      analise([pessoa(dentro), pessoa(null)], 2),
      'security'
    );
    expect(evals[0].deferredToServer).toBe(true);
  });

  it('condicao de EPI com zona nao usa contagem espacial e fica para o servidor', () => {
    const { result } = renderHook(() =>
      useRuleEvaluation(
        'cam-1',
        [
          regra({
            conditions: [{ type: 'no_ppe', operator: 'greater_than', value: 0 }],
          }),
        ],
        mapaDeZonas()
      )
    );
    const safety = {
      people_count: 2,
      ppe_compliance: { compliant: 1, non_compliant: 1, missing_items: ['capacete'] },
      hazards: [],
      summary: '',
    } as unknown as AnalysisResult;
    const evals = result.current.evaluateRules(safety, 'safety');
    expect(evals[0].deferredToServer).toBe(true);
  });

  it('regra sem zona segue usando a contagem do frame', () => {
    const { result } = renderHook(() =>
      useRuleEvaluation('cam-1', [regra({ zone_id: null })], mapaDeZonas())
    );
    const evals = result.current.evaluateRules(analise([pessoa(fora)], 4), 'security');
    expect(evals[0].violated).toBe(true);
    expect(evals[0].conditions[0].actualValue).toBe(4);
    expect(evals[0].zoneId).toBeUndefined();
  });
});
