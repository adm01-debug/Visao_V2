/**
 * O lote do cron vem de `claim_pending_rule_alerts`, que devolve `alert_id`
 * (não `id`). Se `parseBatch` não reconhecer o lote, o corpo cai na validação
 * unitária do zod e a edge responde 400 "alert: Required" para o cron.
 */
import { assertEquals, assertExists } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { parseBatch } from './index.ts';

const alertaDaFila = {
  alert_id: '1ac940bf-65ed-4ead-8f7d-b76bbe0ef79b',
  type: 'camera_offline',
  severity: 'high',
  message: 'Câmera Área de Carga está offline',
  camera_id: '009238de-a977-4bd3-a893-de6fa640d37a',
  camera_name: 'Área de Carga',
  alert_ts: '2026-12-03T18:36:01.031+00:00',
  user_id: '320f72f4-debc-4092-a4cf-bd4b42dbf3e5',
  is_test: false,
};

Deno.test('parseBatch reconhece o formato da fila (alert_id/alert_ts)', () => {
  const parsed = parseBatch({ alerts: [alertaDaFila] });
  assertExists(parsed);
  assertEquals(parsed.alerts.length, 1);
  assertEquals(parsed.alerts[0].id, alertaDaFila.alert_id);
  assertEquals(parsed.alerts[0].camera_id, alertaDaFila.camera_id);
  assertEquals(parsed.alerts[0].user_id, alertaDaFila.user_id);
});

Deno.test('parseBatch devolve null para corpo unitário', () => {
  assertEquals(parseBatch({ alert: { id: 'x', user_id: 'y' } }), null);
});
