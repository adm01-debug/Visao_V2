import { assert, assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  EMAIL_TEMPLATE_IDS,
  escapeHtml,
  renderAlertEmail,
  renderReportEmail,
  safeUrl,
} from '../emailTemplates.ts';

const ALERTA = {
  severity: 'critical',
  cameraName: 'Portaria <principal>',
  type: 'intrusion',
  message: 'Movimento & presenca detectados',
  timestamp: '2026-12-08T01:00:00Z',
  snapshotUrl: 'https://cdn.exemplo.com/snap.jpg',
};

Deno.test('escapeHtml neutraliza markup e aspas', () => {
  assertEquals(escapeHtml('<b>"x"</b>'), '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
  assertEquals(escapeHtml(null), '');
});

Deno.test('safeUrl aceita apenas http(s) absoluto', () => {
  assertEquals(safeUrl('https://cdn/x.jpg'), 'https://cdn/x.jpg');
  assert(safeUrl('javascript:alert(1)') === null);
  assert(safeUrl('data:image/png;base64,AAA') === null);
  assert(safeUrl('') === null);
  assert(safeUrl(undefined) === null);
});

Deno.test('renderAlertEmail usa tmpl_alert_v1 e escapa o conteudo', () => {
  const email = renderAlertEmail(ALERTA);
  assertEquals(email.templateId, EMAIL_TEMPLATE_IDS.alert);
  assertEquals(email.templateId, 'tmpl_alert_v1');
  assert(email.html.includes('Portaria &lt;principal&gt;'));
  assert(email.html.includes('Movimento &amp; presenca'));
  assert(!email.html.includes('<principal>'));
  assert(email.subject.includes('CRITICA'));
  assert(email.subject.includes('Portaria <principal>'));
  assert(email.text.includes('Camera: Portaria <principal>'));
});

Deno.test('renderAlertEmail sem snapshot valido nao injeta img', () => {
  const semUrl = renderAlertEmail({ ...ALERTA, snapshotUrl: 'javascript:alert(1)' });
  assert(!semUrl.html.includes('<img'));
});

Deno.test('renderAlertEmail cai em severidade media quando desconhecida', () => {
  const email = renderAlertEmail({ ...ALERTA, severity: 'bizarra' });
  assert(email.subject.includes('MEDIA'));
});

Deno.test('renderReportEmail usa tmpl_report_v1 com os totais', () => {
  const email = renderReportEmail({
    periodLabel: 'ultimas 24h',
    generatedAt: '2026-12-08T12:00:00Z',
    camerasTotal: 10,
    camerasOnline: 7,
    camerasOffline: 3,
    alertsTotal: 42,
    alertsBySeverity: { critical: 2, high: 0, low: 5 },
    deliveries: { sent: 30, failed: 1, pending: 4 },
    highlights: ['Camera <loja> sem heartbeat'],
  });
  assertEquals(email.templateId, EMAIL_TEMPLATE_IDS.report);
  assertEquals(email.templateId, 'tmpl_report_v1');
  assert(email.html.includes('<strong>42</strong>'));
  assert(email.html.includes('Enviadas: <strong>30</strong>'));
  assert(email.html.includes('Camera &lt;loja&gt; sem heartbeat'));
  assert(!email.html.includes('MEDIA'));
  assert(email.text.includes('Centrais: 30 enviadas, 1 falhas, 4 na fila'));
});
