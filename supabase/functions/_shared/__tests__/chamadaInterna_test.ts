import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { assertChamadaInterna } from '../cronGuard.ts';

const SEGREDO = 'segredo-de-teste-da-rotina';
const SERVICO = 'chave-de-servico-de-teste';
const PUBLICA = 'chave-publica-de-teste';

function resposta(
  headers: Record<string, string>,
  env: Record<string, string> = {},
  metodo = 'POST'
) {
  const valores: Record<string, string> = {
    RETENTION_SECRET: SEGREDO,
    SUPABASE_SERVICE_ROLE_KEY: SERVICO,
    SUPABASE_ANON_KEY: PUBLICA,
    ...env,
  };
  for (const [nome, valor] of Object.entries(valores)) Deno.env.set(nome, valor);
  return (
    assertChamadaInterna(new Request('http://x', { method: metodo, headers }), {})?.status ?? null
  );
}

Deno.test('passa a rotina do banco e a outra edge', () => {
  assertEquals(resposta({ 'x-cron-secret': SEGREDO }), null);
  assertEquals(resposta({ Authorization: `Bearer ${PUBLICA}`, 'x-cron-secret': SEGREDO }), null);
  assertEquals(resposta({ Authorization: `Bearer ${SERVICO}` }), null);
});

Deno.test('recusa o resto, em qualquer método', () => {
  const casos: Record<string, string>[] = [
    {},
    { Authorization: `Bearer ${PUBLICA}`, apikey: PUBLICA },
    { Authorization: 'Bearer inventado' },
    { Authorization: SERVICO },
    { Authorization: 'Bearer ' },
    { apikey: SERVICO },
    { 'x-cron-secret': '' },
    { 'x-cron-secret': `${SEGREDO}x` },
    { 'x-cron-secret': SERVICO },
    { Authorization: `Bearer ${SEGREDO}` },
  ];
  for (const caso of casos) assertEquals(resposta(caso), 401, JSON.stringify(Object.keys(caso)));
  assertEquals(resposta({}, {}, 'GET'), 401);
});

Deno.test('segredo não configurado recusa, e a outra edge continua passando', () => {
  const sem = { RETENTION_SECRET: '' };
  assertEquals(resposta({}, sem), 401);
  assertEquals(resposta({ 'x-cron-secret': '' }, sem), 401);
  assertEquals(resposta({ 'x-cron-secret': SEGREDO }, sem), 401);
  assertEquals(resposta({ Authorization: `Bearer ${SERVICO}` }, sem), null);
  assertEquals(resposta({ Authorization: 'Bearer ' }, { SUPABASE_SERVICE_ROLE_KEY: '' }), 401);
});
