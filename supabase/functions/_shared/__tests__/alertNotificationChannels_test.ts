import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { sendAlertNotificationSchema } from '../validation.ts';

const base = {
  alertId: 'a1b2c3d4-0000-0000-0000-000000000000',
  type: 'intrusion',
  severity: 'critical' as const,
  message: 'Pessoa detectada na zona restrita',
  cameraName: 'Cam 1',
  timestamp: '2026-12-09T18:00:00Z',
};

Deno.test("schema aceita 'sms' — valor gravado pela UI no rótulo SMS/WhatsApp", () => {
  const r = sendAlertNotificationSchema.safeParse({ ...base, channels: ['sms'] });
  assertEquals(r.success, true);
});

Deno.test("schema aceita 'whatsapp' — valor legado do backend", () => {
  const r = sendAlertNotificationSchema.safeParse({ ...base, channels: ['whatsapp'] });
  assertEquals(r.success, true);
});

Deno.test('schema rejeita canal desconhecido', () => {
  const r = sendAlertNotificationSchema.safeParse({ ...base, channels: ['fax'] });
  assertEquals(r.success, false);
});
