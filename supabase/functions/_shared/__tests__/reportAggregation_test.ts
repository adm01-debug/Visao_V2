import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  CONTAGEM_INDISPONIVEL,
  contagemIndisponivel,
  destaquesDoRelatorio,
  normalizarJanela,
  pedePeriodoMensal,
  periodoMensalAnterior,
  resumirAlertas,
  resumirCameras,
  resumirEntregas,
  rotuloContagem,
  rotuloPeriodo,
  totalDasContagens,
  valorContagem,
  variacaoPercentual,
} from '../reportAggregation.ts';
import { renderReportEmail } from '../emailTemplates.ts';

Deno.test('normalizarJanela usa 24h quando o valor nao existe', () => {
  assertEquals(normalizarJanela(undefined), 24);
  assertEquals(normalizarJanela(null), 24);
  assertEquals(normalizarJanela('abc'), 24);
});

Deno.test('normalizarJanela respeita os limites de 1h a 168h', () => {
  assertEquals(normalizarJanela(0), 1);
  assertEquals(normalizarJanela(-5), 1);
  assertEquals(normalizarJanela(48), 48);
  assertEquals(normalizarJanela(999), 168);
  assertEquals(normalizarJanela('12'), 12);
});

Deno.test('rotuloPeriodo fala em horas', () => {
  assertEquals(rotuloPeriodo(24), 'ultimas 24 horas');
  assertEquals(rotuloPeriodo(6), 'ultimas 6 horas');
});

Deno.test('resumirCameras conta online e trata estado desconhecido como fora', () => {
  assertEquals(resumirCameras(['online', 'online', 'offline', 'unknown']), {
    total: 4,
    online: 2,
    offline: 2,
  });
  assertEquals(resumirCameras([]), { total: 0, online: 0, offline: 0 });
});

Deno.test('resumirEntregas separa enviado, falha e fila', () => {
  assertEquals(resumirEntregas(['delivered', 'delivered', 'failed', 'pending', 'claimed']), {
    sent: 2,
    failed: 1,
    pending: 2,
  });
});

Deno.test('resumirAlertas agrupa por severidade e trata nulo como medium', () => {
  assertEquals(resumirAlertas(['critical', 'critical', null, 'LOW']), {
    total: 4,
    bySeverity: { critical: 2, medium: 1, low: 1 },
  });
});

Deno.test('destaquesDoRelatorio so lista o que esta fora do normal', () => {
  assertEquals(
    destaquesDoRelatorio({ cameras: resumirCameras([]), entregas: resumirEntregas([]) }),
    []
  );
  assertEquals(
    destaquesDoRelatorio({
      cameras: resumirCameras(['online', 'offline']),
      entregas: resumirEntregas(['failed', 'pending']),
    }),
    [
      '1 camera(s) fora do ar neste momento',
      '1 entrega(s) de central falharam na janela',
      '1 evento(s) de central ainda na fila',
    ]
  );
});

Deno.test('contagem com erro fica indisponivel e nunca vira zero', () => {
  const falha = contagemIndisponivel('timeout');
  assertEquals(falha.disponivel, false);
  assertEquals(valorContagem(falha), null);
  assertEquals(rotuloContagem(falha), CONTAGEM_INDISPONIVEL);
  assertEquals(rotuloContagem({ disponivel: true, valor: 0 }), '0');
});

Deno.test('total exato acima de 1000 aparece inteiro', () => {
  const total = totalDasContagens([
    { disponivel: true, valor: 4800 },
    { disponivel: true, valor: 1250 },
  ]);
  assertEquals(total, { disponivel: true, valor: 6050 });
  assertEquals(rotuloContagem(total), '6050');
});

Deno.test('total com qualquer grupo falho fica indisponivel', () => {
  const total = totalDasContagens([
    { disponivel: true, valor: 10 },
    contagemIndisponivel('permission denied'),
  ]);
  assertEquals(total.disponivel, false);
  if (!total.disponivel) assertEquals(total.erro, 'permission denied');
});

Deno.test(
  'e-mail escreve "nao foi possivel ler" no lugar do numero quando a contagem falha',
  () => {
    const email = renderReportEmail({
      periodLabel: 'ultimas 24 horas',
      generatedAt: '2026-12-25T11:00:00.000Z',
      camerasTotal: null,
      camerasOnline: 3,
      camerasOffline: null,
      alertsTotal: null,
      alertsBySeverity: { critical: null, high: 2 },
      deliveries: { sent: null, failed: 1, pending: null },
    });
    assertEquals(email.html.includes('nao foi possivel ler'), true);
    assertEquals(email.text.includes('Alertas: nao foi possivel ler'), true);
    // o que abriu continua com o numero real
    assertEquals(email.text.includes('ALTA: 2'), true);
    assertEquals(email.text.includes('camerasOnline: 0'), false);
  }
);

Deno.test('e-mail soma exata acima de 1000 aparece inteira', () => {
  const email = renderReportEmail({
    periodLabel: 'ultimas 24 horas',
    generatedAt: '2026-12-25T11:00:00.000Z',
    camerasTotal: 120,
    camerasOnline: 118,
    camerasOffline: 2,
    alertsTotal: 6050,
    alertsBySeverity: { critical: 50 },
    deliveries: { sent: 900, failed: 0, pending: 0 },
  });
  assertEquals(email.text.includes('Alertas: 6050'), true);
  assertEquals(email.html.includes('<strong>6050</strong>'), true);
});

// E061 — fechamento mensal do relatorio por e-mail.
Deno.test('periodoMensalAnterior fecha dezembro quando estamos em janeiro (virada de ano)', () => {
  // 2027-01-05 10:00 em Brasilia = 13:00 UTC.
  const p = periodoMensalAnterior(new Date('2027-01-05T13:00:00.000Z'));
  assertEquals(p.referencia, '2026-12');
  assertEquals(p.rotulo, 'dezembro de 2026');
  // 01/12/2026 00:00 BRT = 03:00 UTC.
  assertEquals(p.desdeIso, '2026-12-01T03:00:00.000Z');
  // 31/12/2026 23:59:59.999 BRT = 01/01/2027 02:59:59.999 UTC.
  assertEquals(p.ateIso, '2027-01-01T02:59:59.999Z');
  assertEquals(p.comparacaoDesdeIso, '2026-11-01T03:00:00.000Z');
  assertEquals(p.comparacaoAteIso, '2026-12-01T02:59:59.999Z');
});

Deno.test('periodoMensalAnterior na virada de marco para abril (mes de 31 dias)', () => {
  const p = periodoMensalAnterior(new Date('2026-04-02T02:00:00.000Z')); // 01/04 23:00 BRT
  assertEquals(p.referencia, '2026-03');
  assertEquals(p.rotulo, 'marco de 2026');
  assertEquals(p.desdeIso, '2026-03-01T03:00:00.000Z');
  assertEquals(p.ateIso, '2026-04-01T02:59:59.999Z');
});

Deno.test('periodoMensalAnterior usa o calendario de Brasilia, nao o do banco', () => {
  // 01/07/2026 01:00 UTC ainda e 30/06 em Brasilia: "mes anterior" e maio.
  const p = periodoMensalAnterior(new Date('2026-07-01T01:00:00.000Z'));
  assertEquals(p.referencia, '2026-05');
  assertEquals(p.rotulo, 'maio de 2026');
  // Ja 01/07 03:00 UTC e 01/07 em Brasilia: agora "mes anterior" e junho.
  const q = periodoMensalAnterior(new Date('2026-07-01T03:00:00.000Z'));
  assertEquals(q.referencia, '2026-06');
  assertEquals(q.rotulo, 'junho de 2026');
});

Deno.test('periodoMensalAnterior cobre fevereiro de ano bissexto inteiro', () => {
  const p = periodoMensalAnterior(new Date('2028-03-10T12:00:00.000Z'));
  assertEquals(p.referencia, '2028-02');
  assertEquals(p.desdeIso, '2028-02-01T03:00:00.000Z');
  assertEquals(p.ateIso, '2028-03-01T02:59:59.999Z');
});

Deno.test('pedePeriodoMensal so aceita "mensal", sem quebrar o resto', () => {
  assertEquals(pedePeriodoMensal('mensal'), true);
  assertEquals(pedePeriodoMensal(' MENSAL '), true);
  assertEquals(pedePeriodoMensal('diario'), false);
  assertEquals(pedePeriodoMensal(undefined), false);
  assertEquals(pedePeriodoMensal(null), false);
  assertEquals(pedePeriodoMensal(24), false);
});

Deno.test('variacaoPercentual nao inventa numero quando o mes anterior e zero', () => {
  assertEquals(variacaoPercentual(150, 100), 50);
  assertEquals(variacaoPercentual(50, 100), -50);
  assertEquals(variacaoPercentual(100, 0), null);
  assertEquals(variacaoPercentual(0, 0), null);
});

Deno.test('renderReportEmail inclui a comparacao mensal no HTML e no texto', () => {
  const email = renderReportEmail({
    periodLabel: 'novembro de 2026',
    generatedAt: '2026-12-01T11:00:00.000Z',
    camerasTotal: 2,
    camerasOnline: 2,
    camerasOffline: 0,
    alertsTotal: 150,
    alertsBySeverity: { critical: 10 },
    deliveries: { sent: 5, failed: 0, pending: 0 },
    comparison: { periodLabel: 'outubro de 2026', alertsTotal: 100, alertsVariationPct: 50 },
  });
  assertEquals(email.subject, 'Relatorio VISAO - novembro de 2026');
  assertEquals(email.html.includes('Comparacao com outubro de 2026'), true);
  assertEquals(email.html.includes('+50%'), true);
  assertEquals(email.text.includes('Comparacao com outubro de 2026: 100 alertas (+50%)'), true);
});

Deno.test('renderReportEmail sem comparacao continua igual ao relatorio de 24 horas', () => {
  const email = renderReportEmail({
    periodLabel: 'ultimas 24 horas',
    generatedAt: '2026-12-01T11:00:00.000Z',
    camerasTotal: 2,
    camerasOnline: 2,
    camerasOffline: 0,
    alertsTotal: 7,
    alertsBySeverity: {},
    deliveries: { sent: 0, failed: 0, pending: 0 },
  });
  assertEquals(email.html.includes('Comparacao'), false);
  assertEquals(email.subject, 'Relatorio VISAO - ultimas 24 horas');
});
