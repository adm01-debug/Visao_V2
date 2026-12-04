/**
 * O veredito do webhook era `success: true` sempre que nenhuma exceção
 * estourava. Como `fetchWithTimeout` resolve em 4xx/5xx, um 500 da receptora
 * e uma lista inteira de URLs descartadas pelo filtro anti-SSRF contavam como
 * sucesso. Estes testes fixam o contrário.
 */
import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { vereditoDeWebhook } from '../webhookOutcome.ts';

Deno.test('entrega aceita por todas as receptoras é sucesso', () => {
  assertEquals(vereditoDeWebhook({ entregues: 2, naoAceitas: [], recusadas: [] }), {
    success: true,
    delivered: 2,
    rejected: 0,
  });
});

Deno.test('500 da receptora não é sucesso', () => {
  assertEquals(vereditoDeWebhook({ entregues: 0, naoAceitas: ['http_500'], recusadas: [] }), {
    success: false,
    delivered: 0,
    rejected: 0,
    error: 'http_500',
  });
});

Deno.test('uma receptora aceita e outra devolve 503: não é sucesso parcial silencioso', () => {
  assertEquals(vereditoDeWebhook({ entregues: 1, naoAceitas: ['http_503'], recusadas: [] }), {
    success: false,
    delivered: 1,
    rejected: 0,
    error: 'http_503',
  });
});

Deno.test('lista inteira descartada pelo filtro de destino não é sucesso', () => {
  assertEquals(
    vereditoDeWebhook({
      entregues: 0,
      naoAceitas: [],
      recusadas: ['host_privado', 'url_invalida'],
    }),
    {
      success: false,
      delivered: 0,
      rejected: 2,
      error: 'host_privado,url_invalida',
    }
  );
});

Deno.test('uma URL descartada e outra entregue continua sucesso, com a recusa visível', () => {
  assertEquals(vereditoDeWebhook({ entregues: 1, naoAceitas: [], recusadas: ['host_local'] }), {
    success: true,
    delivered: 1,
    rejected: 1,
    error: 'host_local',
  });
});
