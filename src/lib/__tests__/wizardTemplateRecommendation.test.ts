import { describe, it, expect } from 'vitest';
import {
  TEMPLATE_CONDITION,
  recommendTemplates,
  suggestConditionsForZones,
} from '../wizardTemplateRecommendation';

describe('recommendTemplates', () => {
  it('sugere intrusão para zona restrita', () => {
    expect(recommendTemplates(['restricted'])).toContain('intrusion');
  });
  it('sugere ALPR para estacionamento', () => {
    expect(recommendTemplates(['parking'])).toContain('alpr_dwell');
  });
  it('sugere EPI para segurança', () => {
    expect(recommendTemplates(['safety'])).toContain('ppe_monitoring');
  });
  it('deduplica sugestões entre múltiplas zonas', () => {
    const r = recommendTemplates(['restricted', 'tripwire']);
    expect(new Set(r).size).toBe(r.length);
  });
});

describe('suggestConditionsForZones', () => {
  it('converte cada template em um tipo de condicao do formulario', () => {
    expect(suggestConditionsForZones(['restricted'])).toEqual([
      'restricted_area',
      'perimeter_breach',
    ]);
  });
  it('deduplica condicoes repetidas entre templates da mesma zona', () => {
    const r = suggestConditionsForZones(['restricted', 'tripwire']);
    expect(new Set(r).size).toBe(r.length);
  });
  it('devolve lista vazia para zona sem sugestao', () => {
    expect(suggestConditionsForZones([])).toEqual([]);
  });
  it('todo template tem condicao mapeada', () => {
    for (const tpl of Object.keys(TEMPLATE_CONDITION)) {
      expect(TEMPLATE_CONDITION[tpl as keyof typeof TEMPLATE_CONDITION]).toBeTruthy();
    }
  });
});
