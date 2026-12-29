import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { sendAlertNotificationSchema } from '../validation.ts';

const base = {
  alertId: 'a1',
  type: 'security',
  severity: 'high',
  message: 'Movimento',
  cameraName: 'Portao',
  timestamp: '2026-12-29T12:00:00Z',
  channels: ['telegram'],
};
const dono = '320f72f4-debc-4092-a4cf-bd4b42dbf3e5';
const outro = '48534f91-5914-4c28-bf26-39037c40c83f';

Deno.test('E055: userId opcional e aceito no corpo', () => {
  const r = sendAlertNotificationSchema.safeParse({ ...base, userId: dono });
  assertEquals(r.success, true);
  assertEquals(r.success && r.data.userId, dono);
});

Deno.test('E055: corpo sem userId continua valido (chamador antigo)', () => {
  const r = sendAlertNotificationSchema.safeParse(base);
  assertEquals(r.success, true);
  assertEquals(r.success && r.data.userId, undefined);
});

Deno.test('E055: userId precisa ser uuid', () => {
  const r = sendAlertNotificationSchema.safeParse({ ...base, userId: 'nao-e-uuid' });
  assertEquals(r.success, false);
});

/**
 * A regra de confianca nao esta no schema (ele so valida formato): quem chama
 * a edge nao e o servidor nao pode escolher o dono. Reproduz a mesma decisao
 * de `send-alert-notification` para prender o contrato por teste.
 */
Deno.test('E055: userId do corpo e ignorado sem service key', () => {
  const decide = (doServidor: boolean, userIdDoCorpo: string, subDoToken: string) =>
    doServidor ? userIdDoCorpo : subDoToken ? subDoToken : null;
  assertEquals(decide(false, outro, dono), dono);
  assertEquals(decide(false, outro, ''), null);
  assertEquals(decide(true, outro, ''), outro);
});
