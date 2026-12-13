import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SESSION_IDLE_MINUTES,
  formatIdleCountdown,
  idleMinutesLeft,
  parseIdleTimeoutMinutes,
  shouldWarnIdle,
} from '@/lib/auth/sessionIdle';

const MIN = 60_000;
const NOW = 1_700_000_000_000;

describe('parseIdleTimeoutMinutes', () => {
  it('lê o valor em minutos', () => {
    expect(parseIdleTimeoutMinutes('30')).toBe(30);
    expect(parseIdleTimeoutMinutes(' 15 ')).toBe(15);
  });

  it('desliga a regra quando falta valor ou o valor não serve', () => {
    expect(parseIdleTimeoutMinutes(undefined)).toBe(0);
    expect(parseIdleTimeoutMinutes(null)).toBe(0);
    expect(parseIdleTimeoutMinutes('')).toBe(0);
    expect(parseIdleTimeoutMinutes('abc')).toBe(0);
    expect(parseIdleTimeoutMinutes('0')).toBe(0);
    expect(parseIdleTimeoutMinutes('-5')).toBe(0);
  });

  it('limita a 24h e arredonda', () => {
    expect(parseIdleTimeoutMinutes('99999')).toBe(24 * 60);
    expect(parseIdleTimeoutMinutes('29.6')).toBe(30);
  });

  it('o padrão documentado é positivo, para a regra valer por omissão', () => {
    expect(DEFAULT_SESSION_IDLE_MINUTES).toBeGreaterThan(0);
  });
});

describe('idleMinutesLeft', () => {
  it('conta o tempo parado', () => {
    expect(idleMinutesLeft(NOW, NOW + 10 * MIN, 30)).toBe(20);
  });

  it('fica negativo depois do prazo', () => {
    expect(idleMinutesLeft(NOW, NOW + 31 * MIN, 30)).toBeLessThan(0);
  });

  it('é infinito quando a regra está desligada', () => {
    expect(idleMinutesLeft(NOW, NOW + 999 * MIN, 0)).toBe(Infinity);
  });
});

describe('shouldWarnIdle', () => {
  it('avisa dentro da janela de aviso', () => {
    expect(shouldWarnIdle(NOW, NOW + 28 * MIN, 30, 2)).toBe(true);
    expect(shouldWarnIdle(NOW, NOW + 29.9 * MIN, 30, 2)).toBe(true);
  });

  it('não avisa antes da janela', () => {
    expect(shouldWarnIdle(NOW, NOW + 20 * MIN, 30, 2)).toBe(false);
  });

  it('não avisa depois de expirar, nem com a regra desligada', () => {
    expect(shouldWarnIdle(NOW, NOW + 40 * MIN, 30, 2)).toBe(false);
    expect(shouldWarnIdle(NOW, NOW + 1 * MIN, 0, 2)).toBe(false);
  });

  it('prazo mais curto que o aviso não avisa o tempo todo', () => {
    expect(shouldWarnIdle(NOW, NOW, 1, 5)).toBe(true);
    expect(shouldWarnIdle(NOW, NOW + 2 * MIN, 1, 5)).toBe(false);
  });
});

describe('formatIdleCountdown', () => {
  it('formata minutos e segundos', () => {
    expect(formatIdleCountdown(272)).toBe('4:32');
    expect(formatIdleCountdown(9)).toBe('0:09');
    expect(formatIdleCountdown(0)).toBe('0:00');
    expect(formatIdleCountdown(-5)).toBe('0:00');
  });
});
