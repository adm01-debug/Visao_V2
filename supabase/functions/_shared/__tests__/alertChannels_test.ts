import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  canalNaoImplementado,
  resumoDoEnvio,
  vereditoTelegram,
  vereditoWhatsApp,
} from '../alertChannels.ts';

Deno.test('whatsapp: 200 conta como entregue', () => {
  const r = vereditoWhatsApp([{ telefone: '5511999999999', status: 200 }]);
  assertEquals(r.success, true);
  assertEquals(r.entregues, 1);
});

Deno.test('whatsapp: 400 nao conta como entregue', () => {
  const r = vereditoWhatsApp([{ telefone: '5511999999999', status: 400 }]);
  assertEquals(r.success, false);
  assertEquals(r.recusados, 1);
  assertEquals(r.error, '5511999999999: HTTP 400');
});

Deno.test('whatsapp: 500 nao conta como entregue', () => {
  const r = vereditoWhatsApp([{ telefone: '5511999999999', status: 500 }]);
  assertEquals(r.success, false);
});

Deno.test('whatsapp: tempo esgotado vira motivo legivel, nao sucesso', () => {
  const r = vereditoWhatsApp([{ telefone: '5511999999999', erro: 'timeout apos 10000ms' }]);
  assertEquals(r.success, false);
  assertEquals(r.error, '5511999999999: timeout apos 10000ms');
});

Deno.test('whatsapp: um entregue e um recusado = sucesso com contagem', () => {
  const r = vereditoWhatsApp([
    { telefone: '5511900000000', status: 200 },
    { telefone: '5511911111111', status: 400 },
  ]);
  assertEquals(r.success, true);
  assertEquals(r.entregues, 1);
  assertEquals(r.recusados, 1);
});

Deno.test('whatsapp: lista vazia nao e sucesso', () => {
  const r = vereditoWhatsApp([]);
  assertEquals(r.success, false);
});

Deno.test('telegram: 200 com ok=false e recusa', () => {
  const r = vereditoTelegram({
    status: 200,
    corpo: { ok: false, description: 'chat not found' },
  });
  assertEquals(r.success, false);
  assertEquals(r.error, 'chat not found');
});

Deno.test('telegram: 401 e recusa', () => {
  const r = vereditoTelegram({ status: 401, corpo: { description: 'Unauthorized' } });
  assertEquals(r.success, false);
});

Deno.test('telegram: 200 com ok=true e entrega', () => {
  assertEquals(vereditoTelegram({ status: 200, corpo: { ok: true } }).success, true);
});

Deno.test('canal push devolve success:false com motivo', () => {
  const r = canalNaoImplementado('push');
  assertEquals(r.success, false);
  assertEquals(typeof r.error, 'string');
});

Deno.test('canal desconhecido devolve success:false', () => {
  const r = canalNaoImplementado('fax');
  assertEquals(r.success, false);
  assertEquals(r.error, 'Canal desconhecido: fax');
});

Deno.test('resumo: so push nao vira sucesso', () => {
  const r = resumoDoEnvio({ push: canalNaoImplementado('push') });
  assertEquals(r.allSuccessful, false);
  assertEquals(r.semEntrega, ['push']);
});

Deno.test('resumo: objeto vazio nao vira sucesso', () => {
  assertEquals(resumoDoEnvio({}).allSuccessful, false);
});

Deno.test('resumo: todos entregues = sucesso', () => {
  const r = resumoDoEnvio({ email: { success: true }, whatsapp: { success: true } });
  assertEquals(r.allSuccessful, true);
  assertEquals(r.entreguesEm, ['email', 'whatsapp']);
});

Deno.test('resumo: um falhando derruba o total', () => {
  const r = resumoDoEnvio({ email: { success: true }, whatsapp: { success: false, error: 'x' } });
  assertEquals(r.allSuccessful, false);
});
