/**
 * `signWebhook` estava escrito em `_shared/webhookHmac.ts`, documentado em
 * `docs/api/RELEASE_NOTES_v1.0.0.md:100-106` como entregue na Onda 49 — e com
 * ZERO importadores e zero testes. Nenhum webhook do sistema saía assinado.
 *
 * Estes testes fixam o contrato que a doc promete: header
 * `X-VISAO-Signature: t=<unix>,v1=<hex>`, assinatura sobre `${timestamp}.${body}`,
 * tolerância de 300s contra replay.
 */
import { assert, assertEquals, assertNotEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { signWebhook, verifyWebhook } from '../webhookHmac.ts';

const SEGREDO = 'segredo-de-teste-nao-usar-em-producao';
const CORPO = JSON.stringify({ event: 'alert.created', alertId: 'a1', severity: 'critical' });

Deno.test('assinatura sai no formato que a doc da API promete', async () => {
  const header = await signWebhook(SEGREDO, CORPO, 1764000000);
  assert(
    /^t=\d+,v1=[0-9a-f]{64}$/.test(header),
    `header fora do contrato t=<unix>,v1=<hex>: ${header}`
  );
  assertEquals(header.split(',')[0], 't=1764000000');
});

Deno.test('o verificador aceita a assinatura que o assinador produz', async () => {
  const header = await signWebhook(SEGREDO, CORPO);
  assertEquals(await verifyWebhook(SEGREDO, CORPO, header), { valid: true });
});

Deno.test('corpo alterado em um byte invalida a assinatura', async () => {
  const header = await signWebhook(SEGREDO, CORPO);
  const adulterado = CORPO.replace('critical', 'criticaL');
  const r = await verifyWebhook(SEGREDO, adulterado, header);
  assertEquals(r.valid, false);
  assertEquals(r.reason, 'signature_mismatch');
});

Deno.test('segredo errado invalida a assinatura', async () => {
  const header = await signWebhook(SEGREDO, CORPO);
  const r = await verifyWebhook('outro-segredo', CORPO, header);
  assertEquals(r.valid, false);
  assertEquals(r.reason, 'signature_mismatch');
});

Deno.test('replay fora da tolerancia de 300s e recusado', async () => {
  const agora = Math.floor(Date.now() / 1000);
  const velho = await signWebhook(SEGREDO, CORPO, agora - 301);
  const r = await verifyWebhook(SEGREDO, CORPO, velho);
  assertEquals(r.valid, false);
  assertEquals(r.reason, 'timestamp_out_of_tolerance');
});

Deno.test('dentro da tolerancia ainda e aceito', async () => {
  const agora = Math.floor(Date.now() / 1000);
  const recente = await signWebhook(SEGREDO, CORPO, agora - 299);
  assertEquals(await verifyWebhook(SEGREDO, CORPO, recente), { valid: true });
});

Deno.test('header malformado nao passa', async () => {
  for (const ruim of ['', 'v1=abc', 't=abc,v1=def', 't=1764000000', 'lixo']) {
    const r = await verifyWebhook(SEGREDO, CORPO, ruim);
    assertEquals(r.valid, false, `aceitou header malformado: ${ruim}`);
  }
});

Deno.test('o timestamp entra na assinatura, nao so no header', async () => {
  // Se o timestamp nao fosse assinado, trocar o t do header e manter o v1
  // passaria pelo verificador — e o replay voltaria a ser possivel.
  const a = await signWebhook(SEGREDO, CORPO, 1764000000);
  const b = await signWebhook(SEGREDO, CORPO, 1764000001);
  assertNotEquals(a.split('v1=')[1], b.split('v1=')[1]);

  const agora = Math.floor(Date.now() / 1000);
  const v1Antigo = (await signWebhook(SEGREDO, CORPO, agora - 3600)).split('v1=')[1];
  const r = await verifyWebhook(SEGREDO, CORPO, `t=${agora},v1=${v1Antigo}`);
  assertEquals(r.valid, false);
  assertEquals(r.reason, 'signature_mismatch');
});
