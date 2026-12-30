import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  ESPERAS_RETRY_MINUTOS,
  justificaRetry,
  MAX_TENTATIVAS,
  proximaTentativaEm,
  statusJustificaRetry,
} from '../webhookRetry.ts';
import { cabecalhosDeRetry, montarItensDeRetry } from '../webhookRetryFila.ts';
import { assertSafeWebhookUrl, urlPermitida } from '../webhookUrlGuard.ts';
import type { RegistroDeEntrega } from '../webhookDeliveryLog.ts';

function registro(over: Partial<RegistroDeEntrega>): RegistroDeEntrega {
  return {
    webhook_url: 'https://hooks.example.com/abc',
    event: 'alert.created',
    status: 'error',
    http_status: null,
    motivo: null,
    assinado: true,
    alert_id: null,
    trace_id: null,
    duracao_ms: null,
    latencia_alerta_s: null,
    ...over,
  };
}

Deno.test('esperas do documento: 1m, 5m, 15m, 1h', () => {
  assertEquals([...ESPERAS_RETRY_MINUTOS], [1, 5, 15, 60]);
  assertEquals(MAX_TENTATIVAS, 5);
});

Deno.test('proximaTentativaEm respeita a tabela e satura na ultima espera', () => {
  const base = new Date('2026-01-01T00:00:00Z');
  assertEquals(proximaTentativaEm(1, base).toISOString(), '2026-01-01T00:01:00.000Z');
  assertEquals(proximaTentativaEm(2, base).toISOString(), '2026-01-01T00:05:00.000Z');
  assertEquals(proximaTentativaEm(3, base).toISOString(), '2026-01-01T00:15:00.000Z');
  assertEquals(proximaTentativaEm(4, base).toISOString(), '2026-01-01T01:00:00.000Z');
  assertEquals(proximaTentativaEm(9, base).toISOString(), '2026-01-01T01:00:00.000Z');
});

Deno.test('statusJustificaRetry so repete 5xx, 408 e 429', () => {
  assertEquals(statusJustificaRetry(500), true);
  assertEquals(statusJustificaRetry(503), true);
  assertEquals(statusJustificaRetry(408), true);
  assertEquals(statusJustificaRetry(429), true);
  assertEquals(statusJustificaRetry(400), false);
  assertEquals(statusJustificaRetry(404), false);
  assertEquals(statusJustificaRetry(401), false);
  assertEquals(statusJustificaRetry(200), false);
});

Deno.test('justificaRetry: erro de rede sim, 4xx nao, esgotado nao, refused nao', () => {
  assertEquals(justificaRetry({ status: 'error', tentativa: 1 }), true);
  assertEquals(
    justificaRetry({ status: 'rejected_by_target', httpStatus: 502, tentativa: 1 }),
    true
  );
  assertEquals(
    justificaRetry({ status: 'rejected_by_target', httpStatus: 422, tentativa: 1 }),
    false
  );
  assertEquals(justificaRetry({ status: 'refused', tentativa: 1 }), false);
  assertEquals(justificaRetry({ status: 'delivered', tentativa: 1 }), false);
  assertEquals(justificaRetry({ status: 'error', tentativa: MAX_TENTATIVAS }), false);
});

Deno.test('montarItensDeRetry enfileira so o que vale repetir, com payload e assinatura', () => {
  const agora = new Date('2026-01-01T00:00:00Z');
  const itens = montarItensDeRetry({
    payload: '{"event":"alert.created"}',
    assinatura: 'sha256=abc',
    agora,
    registros: [
      registro({ status: 'delivered', http_status: 200 }),
      registro({ status: 'refused', motivo: 'host_privado' }),
      registro({ status: 'rejected_by_target', http_status: 404, motivo: 'http_404' }),
      registro({ status: 'rejected_by_target', http_status: 503, motivo: 'http_503' }),
      registro({ status: 'error', motivo: 'timeout' }),
    ],
  });

  assertEquals(itens.length, 2);
  assertEquals(
    itens.map((i) => i.ultimo_status),
    [503, null]
  );
  assertEquals(itens[0]?.payload, '{"event":"alert.created"}');
  assertEquals(itens[0]?.assinatura, 'sha256=abc');
  assertEquals(itens[0]?.proxima_tentativa_em, '2026-01-01T00:01:00.000Z');
  assertEquals(itens[0]?.tentativa, 1);
  assertEquals(itens[1]?.ultimo_erro, 'timeout');
});

Deno.test('cabecalhosDeRetry mantem assinatura e informa a tentativa', () => {
  const comAssinatura = cabecalhosDeRetry('sha256=abc', 3);
  assertEquals(comAssinatura['X-VISAO-Signature'], 'sha256=abc');
  assertEquals(comAssinatura['X-Visao-Delivery-Attempt'], '3');
  const semAssinatura = cabecalhosDeRetry(null, 2);
  assertEquals(semAssinatura['X-VISAO-Signature'], undefined);
});

Deno.test('urlPermitida barra loopback, metadata e faixa privada', () => {
  assertEquals(urlPermitida(new URL('https://hooks.example.com/x')).ok, true);
  assertEquals(urlPermitida(new URL('http://localhost:8080/x')).ok, false);
  assertEquals(urlPermitida(new URL('http://169.254.169.254/latest')).ok, false);
  assertEquals(urlPermitida(new URL('http://10.0.0.5/x')).ok, false);
  assertEquals(urlPermitida(new URL('http://192.168.1.10/x')).ok, false);
  assertEquals(urlPermitida(new URL('ftp://example.com/x')).ok, false);
});

Deno.test('assertSafeWebhookUrl devolve o motivo da recusa', () => {
  assertEquals(assertSafeWebhookUrl('https://hooks.example.com/x'), null);
  assertEquals(assertSafeWebhookUrl('nao-e-url'), 'url_invalida');
  assertEquals(assertSafeWebhookUrl('http://127.0.0.1/x'), 'host_privado');
  assertEquals(assertSafeWebhookUrl('http://localhost/x'), 'host_local');
});
