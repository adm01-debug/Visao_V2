/**
 * Regra de negocio da persistencia de metas: as linhas gravadas em
 * `public.kpi_goals` sao aplicadas SOBRE o catalogo do codigo, e metrica
 * desconhecida no banco e ignorada em vez de virar meta fantasma na tela.
 */
import { describe, it, expect } from 'vitest';
import { mergeGoals } from '../useKpiGoals';
import { DEFAULT_GOALS } from '@/pages/goals-alerts/goalsTypes';

describe('mergeGoals', () => {
  it('sem nada gravado, devolve o catalogo intacto', () => {
    expect(mergeGoals(DEFAULT_GOALS, [])).toEqual(DEFAULT_GOALS);
  });

  it('aplica alvo, limiar e liga/desliga da linha gravada', () => {
    const resultado = mergeGoals(DEFAULT_GOALS, [
      { metric: 'productive_hours', target: 8, alert_threshold: 5, enabled: false },
    ]);

    const alterada = resultado.find((g) => g.metric === 'productive_hours');
    expect(alterada).toMatchObject({ target: 8, alertThreshold: 5, enabled: false });
    // nome, unidade e direcao sao da metrica, nao do titular: nao mudam
    expect(alterada?.name).toBe('Tempo Produtivo Mínimo');
    expect(alterada?.unit).toBe('h');
    expect(alterada?.direction).toBe('higher');
  });

  it('nao mexe nas metas sem linha gravada', () => {
    const resultado = mergeGoals(DEFAULT_GOALS, [
      { metric: 'productive_hours', target: 8, alert_threshold: 5, enabled: false },
    ]);

    const intacta = resultado.find((g) => g.metric === 'punctuality_rate');
    const original = DEFAULT_GOALS.find((g) => g.metric === 'punctuality_rate');
    expect(intacta).toEqual(original);
  });

  it('ignora metrica que nao existe no catalogo, sem criar meta fantasma', () => {
    const resultado = mergeGoals(DEFAULT_GOALS, [
      { metric: 'metrica_que_nao_existe', target: 1, alert_threshold: 1, enabled: true },
    ]);

    expect(resultado).toHaveLength(DEFAULT_GOALS.length);
    expect(resultado.some((g) => g.metric === 'metrica_que_nao_existe')).toBe(false);
  });

  it('aceita numero vindo como texto do Postgres (numeric vira string)', () => {
    const resultado = mergeGoals(DEFAULT_GOALS, [
      {
        metric: 'punctuality_rate',
        target: '97' as unknown as number,
        alert_threshold: '12' as unknown as number,
        enabled: true,
      },
    ]);

    const alterada = resultado.find((g) => g.metric === 'punctuality_rate');
    expect(alterada?.target).toBe(97);
    expect(alterada?.alertThreshold).toBe(12);
  });
});
