import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  CONTAGEM_INDISPONIVEL,
  contagemIndisponivel,
  destaquesDoRelatorio,
  normalizarJanela,
  resumirAlertas,
  resumirCameras,
  resumirEntregas,
  rotuloContagem,
  rotuloPeriodo,
  totalDasContagens,
  valorContagem,
} from '../reportAggregation.ts';
import { renderReportEmail } from '../emailTemplates.ts';

Deno.test('normalizarJanela usa 24h quando o valor nao existe', () => {
  assertEquals(normalizarJanela(undefined), 24);
  assertEquals(normalizarJanela(null), 24);
  assertEquals(normalizarJanela('abc'), 24);
});

Deno.test('normalizarJanela respeita os limites de 1h a um ano', () => {
  assertEquals(normalizarJanela(0), 1);
  assertEquals(normalizarJanela(-5), 1);
  assertEquals(normalizarJanela(48), 48);
  assertEquals(normalizarJanela(999), 999);
  assertEquals(normalizarJanela(999999), 8784);
  assertEquals(normalizarJanela('12'), 12);
});

// O mes de calendario precisa passar inteiro: o teto antigo de 168h cortava o
// pedido do relatorio mensal sem avisar.
Deno.test('normalizarJanela deixa passar o mes inteiro', () => {
  assertEquals(normalizarJanela(672), 672);
  assertEquals(normalizarJanela(720), 720);
  assertEquals(normalizarJanela(744), 744);
});

Deno.test('rotuloPeriodo fala em horas e em dias', () => {
  assertEquals(rotuloPeriodo(24), 'ultimas 24 horas');
  assertEquals(rotuloPeriodo(6), 'ultimas 6 horas');
  assertEquals(rotuloPeriodo(28 * 24), 'os ultimos 28 dias');
  assertEquals(rotuloPeriodo(30 * 24), 'os ultimos 30 dias');
  assertEquals(rotuloPeriodo(31 * 24), 'os ultimos 31 dias');
  assertEquals(rotuloPeriodo(48), 'ultimos 2 dias');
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
