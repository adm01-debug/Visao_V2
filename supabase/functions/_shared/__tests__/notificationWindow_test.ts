import { assertEquals } from 'https://deno.land/std@0.190.0/testing/asserts.ts';
import {
  cooldownMinutesEfetivo,
  dentroDaJanela,
  minutosDoDia,
  NOTIFICATION_TIMEZONE,
} from '../notificationWindow.ts';

/** 2026-12-09 15:00 em Sao Paulo (UTC-3) => 18:00Z. Quarta-feira. */
const QUARTA_15H = new Date('2026-12-09T18:00:00.000Z');
/** 2026-12-13 10:00 em Sao Paulo => 13:00Z. Domingo. */
const DOMINGO_10H = new Date('2026-12-13T13:00:00.000Z');

Deno.test('minutosDoDia aceita HH:MM e HH:MM:SS e rejeita invalido', () => {
  assertEquals(minutosDoDia('08:00'), 480);
  assertEquals(minutosDoDia('22:30:00'), 1350);
  assertEquals(minutosDoDia('24:00'), null);
  assertEquals(minutosDoDia('08:70'), null);
  assertEquals(minutosDoDia('abacaxi'), null);
  assertEquals(minutosDoDia(null), null);
});

Deno.test('cooldownMinutesEfetivo respeita piso e teto', () => {
  assertEquals(cooldownMinutesEfetivo({ cooldown_minutes: 15 }), 15);
  assertEquals(cooldownMinutesEfetivo({ cooldown_minutes: 0 }), 1);
  assertEquals(cooldownMinutesEfetivo({ cooldown_minutes: 99999 }), 1440);
  assertEquals(cooldownMinutesEfetivo({ cooldown_minutes: null }, 7), 7);
  assertEquals(cooldownMinutesEfetivo(null, 3), 3);
});

Deno.test('janela desligada nao bloqueia', () => {
  assertEquals(dentroDaJanela({ schedule_enabled: false }, QUARTA_15H), true);
  assertEquals(dentroDaJanela(null, DOMINGO_10H), true);
});

Deno.test('janela 08:00-22:00 em dia util', () => {
  const cfg = {
    schedule_enabled: true,
    schedule_start_time: '08:00',
    schedule_end_time: '22:00',
    schedule_days: [1, 2, 3, 4, 5],
  };
  assertEquals(dentroDaJanela(cfg, QUARTA_15H), true);
  // 07:00 local de quarta => 10:00Z, antes da janela
  assertEquals(dentroDaJanela(cfg, new Date('2026-12-09T10:00:00.000Z')), false);
  // 23:00 local de quarta => 02:00Z do dia 10, depois da janela
  assertEquals(dentroDaJanela(cfg, new Date('2026-12-10T02:00:00.000Z')), false);
});

Deno.test('dia fora da lista bloqueia mesmo dentro do horario', () => {
  const cfg = {
    schedule_enabled: true,
    schedule_start_time: '08:00',
    schedule_end_time: '22:00',
    schedule_days: [1, 2, 3, 4, 5],
  };
  assertEquals(dentroDaJanela(cfg, DOMINGO_10H), false);
});

Deno.test('janela que cruza a meia-noite', () => {
  const cfg = {
    schedule_enabled: true,
    schedule_start_time: '22:00',
    schedule_end_time: '06:00',
    schedule_days: [],
  };
  // 23:00 local => 02:00Z do dia seguinte
  assertEquals(dentroDaJanela(cfg, new Date('2026-12-10T02:00:00.000Z')), true);
  // 03:00 local => 06:00Z
  assertEquals(dentroDaJanela(cfg, new Date('2026-12-09T06:00:00.000Z')), true);
  // 12:00 local => 15:00Z
  assertEquals(dentroDaJanela(cfg, new Date('2026-12-09T15:00:00.000Z')), false);
});

Deno.test('configuracao pela metade nao silencia alerta', () => {
  assertEquals(
    dentroDaJanela({ schedule_enabled: true, schedule_start_time: '08:00' }, QUARTA_15H),
    true
  );
  assertEquals(
    dentroDaJanela(
      { schedule_enabled: true, schedule_start_time: 'x', schedule_end_time: 'y' },
      QUARTA_15H
    ),
    true
  );
});

Deno.test('fuso diferente muda o resultado', () => {
  const cfg = {
    schedule_enabled: true,
    schedule_start_time: '08:00',
    schedule_end_time: '22:00',
    schedule_days: [],
  };
  // 20:00 em Sao Paulo (23:00Z) esta dentro; em UTC nao estaria (23:00 > 22:00)
  assertEquals(dentroDaJanela(cfg, new Date('2026-12-09T23:00:00.000Z')), true);
  assertEquals(dentroDaJanela(cfg, new Date('2026-12-09T23:00:00.000Z'), 'UTC'), false);
  assertEquals(NOTIFICATION_TIMEZONE, 'America/Sao_Paulo');
});
