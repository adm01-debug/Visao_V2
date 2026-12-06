import { describe, it, expect } from 'vitest';
import {
  calcularVariacao,
  diasDoIntervalo,
  periodoAnterior,
  rotuloVariacao,
} from '@/lib/analytics/periodComparison';
import { montarComparacao } from '@/components/analytics/AnalyticsComparison';
import type { ChartDataPoint } from '@/components/analytics/SimpleBarChart';

const ponto = (
  label: string,
  alerts: number,
  analyses: number,
  detections: number
): ChartDataPoint => ({
  date: '2026-12-01',
  label,
  alerts,
  analyses,
  detections,
});

describe('periodComparison', () => {
  it('conta os dias cobertos pela janela', () => {
    const inicio = new Date('2026-12-01T00:00:00Z');
    expect(diasDoIntervalo(inicio, new Date('2026-12-08T00:00:00Z'))).toBe(7);
  });

  it('garante duracao minima de 1 dia', () => {
    const instante = new Date('2026-12-01T12:00:00Z');
    expect(diasDoIntervalo(instante, instante)).toBe(1);
  });

  it('devolve a janela imediatamente anterior com a mesma duracao', () => {
    const inicio = new Date('2026-12-08T00:00:00Z');
    const fim = new Date('2026-12-15T00:00:00Z');
    const anterior = periodoAnterior(inicio, fim);
    expect(anterior.end.getTime()).toBe(inicio.getTime() - 1);
    expect(anterior.start.toISOString()).toBe('2026-12-01T00:00:00.000Z');
  });

  it('nao sobrepoe as duas janelas', () => {
    const inicio = new Date('2026-12-08T00:00:00Z');
    const anterior = periodoAnterior(inicio, new Date('2026-12-09T00:00:00Z'));
    expect(anterior.end.getTime()).toBeLessThan(inicio.getTime());
  });

  it('marca alta, baixa e estabilidade', () => {
    expect(calcularVariacao(15, 10)).toEqual({ percent: 50, direction: 'up', delta: 5 });
    expect(calcularVariacao(5, 10)).toEqual({ percent: -50, direction: 'down', delta: -5 });
    expect(calcularVariacao(10, 10)).toEqual({ percent: 0, direction: 'stable', delta: 0 });
  });

  it('nao inventa percentual quando o periodo anterior e zero', () => {
    expect(calcularVariacao(7, 0).percent).toBeNull();
    expect(calcularVariacao(0, 0)).toEqual({ percent: null, direction: 'stable', delta: 0 });
  });

  it('formata o selo em pt-BR', () => {
    expect(rotuloVariacao(calcularVariacao(11, 10))).toBe('+10,0%');
    expect(rotuloVariacao(calcularVariacao(7, 10))).toBe('-30,0%');
    expect(rotuloVariacao(calcularVariacao(10, 10))).toBe('0%');
    expect(rotuloVariacao(calcularVariacao(3, 0))).toBe('novo');
    expect(rotuloVariacao(calcularVariacao(0, 0))).toBe('0%');
  });
});

describe('montarComparacao', () => {
  it('soma a serie de cada metrica nos dois periodos', () => {
    const atual = [ponto('01/12', 3, 1, 0), ponto('02/12', 2, 2, 4)];
    const anterior = [ponto('24/11', 1, 0, 0), ponto('25/11', 1, 2, 2)];
    const comparacao = montarComparacao(atual, anterior);
    expect(comparacao.map((c) => [c.label, c.atual, c.anterior])).toEqual([
      ['Alertas', 5, 2],
      ['Analises de IA', 3, 2],
      ['Placas lidas', 4, 2],
    ]);
    expect(comparacao[0].variacao.percent).toBe(150);
    expect(comparacao[0].variacao.direction).toBe('up');
  });

  it('zera as metricas quando as series vem vazias', () => {
    const comparacao = montarComparacao([], []);
    expect(comparacao).toHaveLength(3);
    comparacao.forEach((c) => {
      expect(c.atual).toBe(0);
      expect(c.anterior).toBe(0);
      expect(c.variacao.percent).toBeNull();
    });
  });
});
