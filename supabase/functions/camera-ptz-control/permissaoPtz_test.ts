import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { decidirPermissaoPtz } from './index.ts';

// E038 — os três cenários da spec, mais o erro de RPC.

Deno.test('viewer com concessão de cameras.ptz.control passa', () => {
  const r = decidirPermissaoPtz(true, null);
  assertEquals(r.status, 200);
  assertEquals(r.erro, null);
});

Deno.test('operator com negação explícita é barrado com 403', () => {
  const r = decidirPermissaoPtz(false, null);
  assertEquals(r.status, 403);
  assertEquals(r.erro, 'papel_insuficiente');
});

Deno.test('operator comum (sem a permissão concedida) é barrado com 403', () => {
  assertEquals(decidirPermissaoPtz(false, null).status, 403);
});

Deno.test('resposta nula ou inesperada da RPC não libera', () => {
  assertEquals(decidirPermissaoPtz(null, null).status, 403);
  assertEquals(decidirPermissaoPtz(undefined, null).status, 403);
  assertEquals(decidirPermissaoPtz('true', null).status, 403);
});

Deno.test('erro na RPC vira 503, não liberação', () => {
  const r = decidirPermissaoPtz(null, 'timeout');
  assertEquals(r.status, 503);
  assertEquals(r.erro?.startsWith('autorizacao_indisponivel'), true);
});
