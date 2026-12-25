import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SESSION_IDLE_MINUTES,
  IDLE_ACTIVITY_EVENTS,
  formatIdleCountdown,
  idleMinutesLeft,
  parseIdleTimeoutMinutes,
  shouldWarnIdle,
} from '@/lib/auth/sessionIdle';

const MIN = 60_000;

describe('parseIdleTimeoutMinutes', () => {
  it('trata ausente, vazio e nao numerico como regra desligada', () => {
    expect(parseIdleTimeoutMinutes(undefined)).toBe(0);
    expect(parseIdleTimeoutMinutes(null)).toBe(0);
    expect(parseIdleTimeoutMinutes('')).toBe(0);
    expect(parseIdleTimeoutMinutes('   ')).toBe(0);
    expect(parseIdleTimeoutMinutes('abc')).toBe(0);
    expect(parseIdleTimeoutMinutes('NaN')).toBe(0);
    expect(parseIdleTimeoutMinutes('Infinity')).toBe(0);
  });

  it('desliga em vez de derrubar a sessao quando o valor nao faz sentido', () => {
    expect(parseIdleTimeoutMinutes('0')).toBe(0);
    expect(parseIdleTimeoutMinutes('-5')).toBe(0);
    expect(parseIdleTimeoutMinutes('-1.5')).toBe(0);
  });

  it('arredonda e respeita o piso de 1 minuto', () => {
    expect(parseIdleTimeoutMinutes('0.4')).toBe(1);
    expect(parseIdleTimeoutMinutes('29.6')).toBe(30);
    expect(parseIdleTimeoutMinutes('30')).toBe(30);
  });

  it('limita o teto a 24 horas', () => {
    expect(parseIdleTimeoutMinutes('1440')).toBe(1440);
    expect(parseIdleTimeoutMinutes('1441')).toBe(1440);
    expect(parseIdleTimeoutMinutes('99999')).toBe(1440);
  });

  it('expoe o padrao de 30 minutos', () => {
    expect(DEFAULT_SESSION_IDLE_MINUTES).toBe(30);
  });
});

describe('idleMinutesLeft', () => {
  const t0 = 1_000_000_000_000;

  it('devolve Infinity quando a regra esta desligada', () => {
    expect(idleMinutesLeft(t0, t0 + 999 * MIN, 0)).toBe(Infinity);
    expect(idleMinutesLeft(t0, t0, -1)).toBe(Infinity);
    expect(idleMinutesLeft(t0, t0, Number.NaN)).toBe(Infinity);
  });

  it('conta o tempo restante e fica negativo depois do prazo', () => {
    expect(idleMinutesLeft(t0, t0, 30)).toBe(30);
    expect(idleMinutesLeft(t0, t0 + 10 * MIN, 30)).toBe(20);
    expect(idleMinutesLeft(t0, t0 + 30 * MIN, 30)).toBe(0);
    expect(idleMinutesLeft(t0, t0 + 31 * MIN, 30)).toBeLessThan(0);
  });
});

describe('shouldWarnIdle', () => {
  const t0 = 5_000_000;

  it('nao avisa antes da janela de aviso', () => {
    expect(shouldWarnIdle(t0, t0 + 27 * MIN, 30, 2)).toBe(false);
  });

  it('avisa na janela e ate o instante da expiracao', () => {
    expect(shouldWarnIdle(t0, t0 + 28 * MIN, 30, 2)).toBe(true);
    expect(shouldWarnIdle(t0, t0 + 29.5 * MIN, 30, 2)).toBe(true);
  });

  it('nao avisa depois de expirado (o evento de expiracao e outro)', () => {
    expect(shouldWarnIdle(t0, t0 + 31 * MIN, 30, 2)).toBe(false);
  });

  it('nao avisa quando a regra esta desligada', () => {
    expect(shouldWarnIdle(t0, t0, 0, 2)).toBe(false);
  });

  it('nunca avisa antes do primeiro minuto util', () => {
    expect(shouldWarnIdle(t0, t0, 1, 5)).toBe(true);
    expect(shouldWarnIdle(t0, t0, 2, 5)).toBe(true);
    expect(shouldWarnIdle(t0, t0 + 0.5 * MIN, 1, 5)).toBe(true);
  });
});

describe('formatIdleCountdown', () => {
  it('formata com dois digitos nos segundos', () => {
    expect(formatIdleCountdown(272)).toBe('4:32');
    expect(formatIdleCountdown(9)).toBe('0:09');
    expect(formatIdleCountdown(12)).toBe('0:12');
    expect(formatIdleCountdown(60)).toBe('1:00');
  });

  it('nunca mostra contagem negativa', () => {
    expect(formatIdleCountdown(-5)).toBe('0:00');
    expect(formatIdleCountdown(0)).toBe('0:00');
  });
});

describe('IDLE_ACTIVITY_EVENTS', () => {
  it('cobre teclado, mouse, toque, rolagem e pointer', () => {
    expect(IDLE_ACTIVITY_EVENTS).toContain('keydown');
    expect(IDLE_ACTIVITY_EVENTS).toContain('mousedown');
    expect(IDLE_ACTIVITY_EVENTS).toContain('touchstart');
    expect(IDLE_ACTIVITY_EVENTS).toContain('scroll');
    expect(IDLE_ACTIVITY_EVENTS).toContain('pointerdown');
  });
});
