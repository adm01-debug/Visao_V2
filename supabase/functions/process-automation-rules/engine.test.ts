import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  compareValues,
  evaluateCondition,
  evaluateRule,
  isWithinSchedule,
  normalizeConditions,
  type AlertLike,
  type RuleLike,
} from './engine.ts';

const alert = (over: Partial<AlertLike> = {}): AlertLike => ({
  id: 'a1',
  type: 'security',
  severity: 'high',
  message: 'Movimento detectado em área restrita',
  camera_id: 'c1',
  camera_name: 'Portão',
  timestamp: '2026-12-03T12:00:00Z',
  user_id: 'u1',
  ...over,
});

const rule = (over: Partial<RuleLike> = {}): RuleLike => ({
  id: 'r1',
  name: 'Regra',
  severity: 'medium',
  conditions: [{ type: 'motion_detection', operator: 'equals', value: 1 }],
  actions: ['alert'],
  cameras: [],
  schedule: null,
  is_active: true,
  user_id: 'u1',
  ...over,
});

// ─── compareValues ───────────────────────────────────────────────────────────
Deno.test('compareValues: greater_than respeita o valor medido', () => {
  assertEquals(compareValues(81, 'greater_than', 80), true);
  assertEquals(compareValues(80, 'greater_than', 80), false);
  assertEquals(compareValues(79, 'greater_than', 80), false);
});

Deno.test('compareValues: less_than, not_equals e equals', () => {
  assertEquals(compareValues(10, 'less_than', 50), true);
  assertEquals(compareValues(50, 'less_than', 50), false);
  assertEquals(compareValues('offline', 'not_equals', 'online'), true);
  assertEquals(compareValues('online', 'equals', 'online'), true);
  assertEquals(compareValues('5', 'equals', 5), true);
});

Deno.test('compareValues: operador desconhecido cai em equals', () => {
  assertEquals(compareValues(3, 'sei_la', 3), true);
  assertEquals(compareValues(3, undefined, 3), true);
});

// ─── evaluateCondition ───────────────────────────────────────────────────────
Deno.test('evaluateCondition: condição desconhecida não casa', () => {
  assertEquals(evaluateCondition({ type: 'condicao_inventada', value: 1 }, alert()), false);
});

Deno.test('evaluateCondition: people_count NÃO casa por padrão (era true fixo)', () => {
  const cond = { type: 'people_count', operator: 'greater_than', value: 50 };
  assertEquals(evaluateCondition(cond, alert()), false);
});

Deno.test('evaluateCondition: people_count casa com evento de contagem acima do limite', () => {
  const cond = { type: 'people_count', operator: 'greater_than', value: 50 };
  assertEquals(evaluateCondition(cond, alert(), { event: { type: 'count_in', value: 51 } }), true);
  assertEquals(evaluateCondition(cond, alert(), { event: { type: 'count_in', value: 50 } }), false);
});

Deno.test('evaluateCondition: crowd_density casa com medida de densidade', () => {
  const cond = { type: 'crowd_density', operator: 'greater_than', value: 80 };
  assertEquals(
    evaluateCondition(cond, alert(), { event: { type: 'crowd_density', value: 91 } }),
    true
  );
  assertEquals(
    evaluateCondition(cond, alert(), { event: { type: 'crowd_density', value: 40 } }),
    false
  );
});

Deno.test('evaluateCondition: loitering compara segundos de permanência', () => {
  const cond = { type: 'loitering', operator: 'greater_than', value: 300 };
  assertEquals(
    evaluateCondition(cond, alert(), { event: { type: 'dwell_time', value: 301 } }),
    true
  );
  assertEquals(
    evaluateCondition(cond, alert(), { event: { type: 'dwell_time', value: 299 } }),
    false
  );
});

Deno.test('evaluateCondition: no_ppe casa por tipo de alerta safety', () => {
  const cond = { type: 'no_ppe', operator: 'equals', value: 1 };
  assertEquals(evaluateCondition(cond, alert({ type: 'safety' })), true);
  assertEquals(evaluateCondition(cond, alert({ type: 'security' })), false);
});

Deno.test('evaluateCondition: face_recognition 0 exige evento com medida zero', () => {
  const cond = { type: 'face_recognition', operator: 'equals', value: 0 };
  assertEquals(evaluateCondition(cond, alert({ type: 'access' })), false);
  assertEquals(
    evaluateCondition(cond, alert({ type: 'access' }), {
      event: { type: 'face_detected', value: 0 },
    }),
    true
  );
  assertEquals(
    evaluateCondition(cond, alert({ type: 'access' }), {
      event: { type: 'face_detected', value: 1 },
    }),
    false
  );
});

Deno.test('evaluateCondition: restricted_area aceita evento de saída de área permitida', () => {
  const cond = { type: 'restricted_area', operator: 'equals', value: 1 };
  assertEquals(
    evaluateCondition(cond, alert(), { event: { type: 'person_out_of_allowed_area' } }),
    true
  );
});

Deno.test('evaluateCondition: event_type específico precisa ser igual', () => {
  const cond = { type: 'perimeter_breach', operator: 'equals', value: 1, event_type: 'cross_line' };
  assertEquals(evaluateCondition(cond, alert(), { event: { type: 'cross_line' } }), true);
  assertEquals(evaluateCondition(cond, alert(), { event: { type: 'enter' } }), false);
});

// ─── evaluateRule ────────────────────────────────────────────────────────────
Deno.test('evaluateRule: regra sem condição NÃO casa (antes casava tudo)', () => {
  assertEquals(evaluateRule(rule({ conditions: [] }), alert()).reason, 'conditions_empty');
  assertEquals(evaluateRule(rule({ conditions: null }), alert()).matched, false);
});

Deno.test('evaluateRule: todas as condições precisam ser verdadeiras (AND)', () => {
  const r = rule({
    conditions: [
      { type: 'motion_detection', operator: 'equals', value: 1 },
      { type: 'perimeter_breach', operator: 'equals', value: 1, event_type: 'cross_line' },
    ],
  });
  // evento de movimento não prova a violação de perímetro
  assertEquals(
    evaluateRule(r, alert({ type: 'security' }), { event: { type: 'motion' } }).matched,
    false
  );
  // travessia de linha prova as duas condições
  assertEquals(
    evaluateRule(r, alert({ type: 'security' }), { event: { type: 'cross_line' } }).matched,
    true
  );
  // sem evento, o tipo de alerta só prova a condição genérica
  assertEquals(evaluateRule(r, alert({ type: 'security' })).matched, false);
});

Deno.test('evaluateRule: severidade do alerta abaixo do piso da regra não casa', () => {
  const r = rule({ severity: 'critical' });
  assertEquals(evaluateRule(r, alert({ severity: 'high' })).reason, 'severity_below_floor');
  assertEquals(evaluateRule(r, alert({ severity: 'critical' })).matched, true);
});

Deno.test('evaluateRule: severidade fora da lista não descarta a regra (bug do indexOf -1)', () => {
  const r = rule({ severity: 'critical' });
  assertEquals(evaluateRule(r, alert({ severity: 'unknown' as string })).matched, true);
});

Deno.test('evaluateRule: filtro de câmeras da regra', () => {
  const r = rule({ cameras: ['c9'] });
  assertEquals(evaluateRule(r, alert()).reason, 'camera_not_in_rule');
  assertEquals(evaluateRule(r, alert({ camera_id: 'c9' })).matched, true);
  assertEquals(
    evaluateRule(rule({ cameras: ['c9'] }), alert({ camera_id: null })).reason,
    'camera_not_in_rule'
  );
});

Deno.test('evaluateRule: regra inativa nunca casa', () => {
  assertEquals(evaluateRule(rule({ is_active: false }), alert()).reason, 'inactive');
});

Deno.test('evaluateRule: janela de horário fora do dia não casa', () => {
  const r = rule({ schedule: { days: [1] } }); // segunda
  const terca = new Date('2026-12-08T15:00:00Z'); // terça
  assertEquals(evaluateRule(r, alert(), { now: terca }).reason, 'outside_schedule');
});

// ─── isWithinSchedule ────────────────────────────────────────────────────────
Deno.test('isWithinSchedule: sem agenda sempre dentro', () => {
  assertEquals(isWithinSchedule(null), true);
});

Deno.test('isWithinSchedule: janela de horário dentro e fora', () => {
  const at = (iso: string) => new Date(iso);
  const s = { start_time: '08:00', end_time: '18:00' };
  // 12:00 em São Paulo (UTC-3) = 15:00Z
  assertEquals(isWithinSchedule(s, at('2026-12-08T15:00:00Z')), true);
  // 20:00 em São Paulo = 23:00Z
  assertEquals(isWithinSchedule(s, at('2026-12-08T23:00:00Z')), false);
});

Deno.test('isWithinSchedule: janela que cruza a meia-noite', () => {
  const s = { start_time: '22:00', end_time: '06:00' };
  // 23:00 BRT
  assertEquals(isWithinSchedule(s, new Date('2026-12-09T02:00:00Z')), true);
  // 03:00 BRT
  assertEquals(isWithinSchedule(s, new Date('2026-12-09T06:00:00Z')), true);
  // 12:00 BRT
  assertEquals(isWithinSchedule(s, new Date('2026-12-09T15:00:00Z')), false);
});

// ─── normalizeConditions ─────────────────────────────────────────────────────
Deno.test('normalizeConditions: descarta lixo e mantém tipo', () => {
  const out = normalizeConditions([{ type: 'motion_detection' }, null, 'x', { value: 1 }]);
  assertEquals(out.length, 1);
  assertEquals(out[0]!.type, 'motion_detection');
});

// ─── Condicoes de alerta sem evento de video ────────────────────────────────
Deno.test('evaluateCondition: camera_offline casa com alerta sem evento', () => {
  const offline = alert({ type: 'camera_offline', message: 'Camera Almoxarifado offline' });
  assertEquals(
    evaluateCondition({ type: 'camera_offline', operator: 'equals', value: 1 }, offline, {}),
    true
  );
});

Deno.test('evaluateCondition: camera_offline nao casa com alerta de outro tipo', () => {
  assertEquals(
    evaluateCondition({ type: 'camera_offline', operator: 'equals', value: 1 }, alert(), {}),
    false
  );
});

Deno.test('evaluateCondition: camera_online casa com o tipo online', () => {
  const online = alert({ type: 'camera_online' });
  assertEquals(
    evaluateCondition({ type: 'camera_online', operator: 'equals', value: 1 }, online, {}),
    true
  );
});

Deno.test('evaluateCondition: operations casa com alerta operations', () => {
  assertEquals(
    evaluateCondition(
      { type: 'operations', operator: 'equals', value: 1 },
      alert({ type: 'operations' }),
      {}
    ),
    true
  );
});
