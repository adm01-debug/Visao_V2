/**
 * O mapa de fluxo inventava ocupação, permanência e fluxo entre zonas a partir
 * de um hash do id da zona, e levantava "Superlotação" em cima disso. Estes
 * testes fixam a regra nova: só sai número que vem de evento de verdade, e
 * silêncio de sensor é `null`, nunca zero.
 */
import { describe, it, expect } from 'vitest';
import {
  ocupacaoPorZona,
  metricasDeZona,
  totalDePessoas,
  TIPOS_DE_ENTRADA,
  TIPOS_DE_SAIDA,
} from '../flowMetrics';

const ZONAS = [
  { id: 'z1', name: 'Linha A', type: 'productive', color: 'hsl(1, 1%, 1%)' },
  { id: 'z2', name: 'Refeitório', type: 'idle', color: null },
];

describe('ocupacaoPorZona', () => {
  it('sem evento nenhum, ocupação é null — não é "zona vazia"', () => {
    const r = ocupacaoPorZona(ZONAS, []);
    expect(r.get('z1')).toEqual({ pessoas: null, eventos: 0 });
    expect(r.get('z2')).toEqual({ pessoas: null, eventos: 0 });
  });

  it('entradas menos saídas', () => {
    const r = ocupacaoPorZona(ZONAS, [
      { zone_id: 'z1', event_type: 'enter' },
      { zone_id: 'z1', event_type: 'enter' },
      { zone_id: 'z1', event_type: 'enter' },
      { zone_id: 'z1', event_type: 'exit' },
    ]);
    expect(r.get('z1')).toEqual({ pessoas: 2, eventos: 4 });
  });

  it('nunca devolve saldo negativo: a janela pode pegar a saída de quem entrou antes', () => {
    const r = ocupacaoPorZona(ZONAS, [
      { zone_id: 'z1', event_type: 'exit' },
      { zone_id: 'z1', event_type: 'exit' },
    ]);
    expect(r.get('z1')).toEqual({ pessoas: 0, eventos: 2 });
  });

  it('zero medido é diferente de não medido', () => {
    const r = ocupacaoPorZona(ZONAS, [
      { zone_id: 'z1', event_type: 'enter' },
      { zone_id: 'z1', event_type: 'exit' },
    ]);
    expect(r.get('z1')?.pessoas).toBe(0);
    expect(r.get('z2')?.pessoas).toBeNull();
  });

  it('aceita os sinônimos de entrada e saída que o sistema emite', () => {
    for (const tipo of TIPOS_DE_ENTRADA) {
      const r = ocupacaoPorZona(ZONAS, [{ zone_id: 'z1', event_type: tipo }]);
      expect(r.get('z1')?.pessoas, `entrada "${tipo}" não contada`).toBe(1);
    }
    for (const tipo of TIPOS_DE_SAIDA) {
      const r = ocupacaoPorZona(ZONAS, [
        { zone_id: 'z1', event_type: 'enter' },
        { zone_id: 'z1', event_type: tipo },
      ]);
      expect(r.get('z1')?.pessoas, `saída "${tipo}" não contada`).toBe(0);
    }
  });

  it('evento de outro tipo não conta como presença', () => {
    const r = ocupacaoPorZona(ZONAS, [
      { zone_id: 'z1', event_type: 'ppe_violation' },
      { zone_id: 'z1', event_type: 'person_out_of_allowed_area' },
    ]);
    expect(r.get('z1')).toEqual({ pessoas: null, eventos: 0 });
  });

  it('evento sem zona ou de zona desconhecida é ignorado sem quebrar', () => {
    const r = ocupacaoPorZona(ZONAS, [
      { zone_id: null, event_type: 'enter' },
      { zone_id: 'z-inexistente', event_type: 'enter' },
      { event_type: 'enter' },
      { zone_id: 'z1' },
    ]);
    expect(r.get('z1')?.pessoas).toBeNull();
    expect(r.size).toBe(2);
  });
});

describe('metricasDeZona', () => {
  it('capacidade e permanência são null: não há fonte no banco', () => {
    const m = metricasDeZona(ZONAS, [{ zone_id: 'z1', event_type: 'enter' }]);
    expect(m[0]?.capacity).toBeNull();
    expect(m[0]?.avgDwell).toBeNull();
    expect(m[1]?.capacity).toBeNull();
    expect(m[1]?.avgDwell).toBeNull();
  });

  it('preserva nome, tipo e cor da zona, com fallback de cor', () => {
    const m = metricasDeZona(ZONAS, []);
    expect(m[0]?.name).toBe('Linha A');
    expect(m[0]?.color).toBe('hsl(1, 1%, 1%)');
    expect(m[1]?.color).toBe('hsl(var(--primary))');
  });

  it('expõe quantos eventos sustentam o número', () => {
    const m = metricasDeZona(ZONAS, [
      { zone_id: 'z1', event_type: 'enter' },
      { zone_id: 'z1', event_type: 'exit' },
    ]);
    expect(m[0]?.eventosConsiderados).toBe(2);
    expect(m[1]?.eventosConsiderados).toBe(0);
  });
});

describe('totalDePessoas', () => {
  it('null quando nenhuma zona foi medida', () => {
    expect(totalDePessoas(metricasDeZona(ZONAS, []))).toBeNull();
  });

  it('soma só o que foi medido, ignorando zona sem evento', () => {
    const m = metricasDeZona(ZONAS, [
      { zone_id: 'z1', event_type: 'enter' },
      { zone_id: 'z1', event_type: 'enter' },
    ]);
    expect(totalDePessoas(m)).toBe(2);
  });
});
