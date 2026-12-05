import { assertEquals, assert } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { parseBody, triggerAlertSchema } from '../publicApiSchemas.ts';

Deno.test('trigger-alert: aceita camera_id + defaults', () => {
  const raw = { camera_id: '11111111-1111-1111-1111-111111111111', message: 'Intruso no portão' };
  const r = parseBody(triggerAlertSchema, raw);
  assert(!('error' in r));
  if ('error' in r) return;
  assertEquals(r.data.type, 'security');
  assertEquals(r.data.severity, 'medium');
  assertEquals(r.data.camera_id, raw.camera_id);
});

Deno.test('trigger-alert: aceita camera_name sem camera_id', () => {
  const r = parseBody(triggerAlertSchema, { camera_name: 'Portaria', message: 'Teste' });
  assert(!('error' in r));
});

Deno.test('trigger-alert: recusa sem camera_id nem camera_name', () => {
  const r = parseBody(triggerAlertSchema, { message: 'Teste' });
  assert('error' in r);
});

Deno.test('trigger-alert: recusa message vazio', () => {
  const r = parseBody(triggerAlertSchema, {
    camera_name: 'Portaria',
    message: '   ',
  });
  assert('error' in r);
});

Deno.test('trigger-alert: recusa type/severity fora do enum do banco', () => {
  const base = { camera_name: 'Portaria', message: 'Teste' };
  assert('error' in parseBody(triggerAlertSchema, { ...base, type: 'inventado' }));
  assert('error' in parseBody(triggerAlertSchema, { ...base, severity: 'urgentissimo' }));
});

Deno.test('trigger-alert: recusa campo desconhecido (strict)', () => {
  const r = parseBody(triggerAlertSchema, {
    camera_name: 'Portaria',
    message: 'Teste',
    payload_extra: 1,
  });
  assert('error' in r);
});
