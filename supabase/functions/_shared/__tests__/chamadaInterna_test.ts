import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { assertChamadaInterna, trazChaveDeServico } from '../cronGuard.ts';

const SEGREDO = 'segredo-de-teste-da-rotina';
const SERVICO = 'chave-de-servico-de-teste';
const PUBLICA = 'chave-publica-de-teste';

function resposta(
  headers: Record<string, string>,
  env: Record<string, string | undefined> = {},
  metodo = 'POST'
) {
  const valores: Record<string, string | undefined> = {
    RETENTION_SECRET: SEGREDO,
    SUPABASE_SERVICE_ROLE_KEY: SERVICO,
    SUPABASE_ANON_KEY: PUBLICA,
    ...env,
  };
  // `undefined` significa "não configurado": a variável precisa sumir do ambiente.
  for (const [nome, valor] of Object.entries(valores)) {
    if (valor === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, valor);
  }
  return (
    assertChamadaInterna(new Request('http://x', { method: metodo, headers }), {})?.status ?? null
  );
}

Deno.test('passa a rotina do banco e a outra edge', () => {
  assertEquals(resposta({ 'x-cron-secret': SEGREDO }), null);
  assertEquals(resposta({ Authorization: `Bearer ${PUBLICA}`, 'x-cron-secret': SEGREDO }), null);
  assertEquals(resposta({ Authorization: `Bearer ${SERVICO}` }), null);
  assertEquals(resposta({ apikey: SERVICO }), null);
});

Deno.test('passa o que o supabase-js manda de verdade, nos dois formatos de chave', async () => {
  for (const chave of [
    'sb_secret_de_teste',
    'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.x',
  ]) {
    let recebido: Headers | undefined;
    const cliente = createClient('http://x.invalido', chave, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (alvo: RequestInfo | URL, init?: RequestInit) => {
          recebido = new Request(alvo, init).headers;
          return Promise.resolve(new Response('{}'));
        },
      },
    });
    await cliente.functions.invoke('process-automation-rules', { body: {} });
    const enviados = Object.fromEntries(recebido!.entries());
    assertEquals(resposta(enviados, { SUPABASE_SERVICE_ROLE_KEY: chave }), null, chave.slice(0, 9));
  }
});

Deno.test('recusa o resto, em qualquer método', () => {
  const casos: Record<string, string>[] = [
    {},
    { Authorization: `Bearer ${PUBLICA}`, apikey: PUBLICA },
    { Authorization: 'Bearer inventado' },
    { Authorization: SERVICO },
    { Authorization: 'Bearer ' },
    { apikey: PUBLICA },
    { apikey: SEGREDO },
    { apikey: '' },
    { 'x-cron-secret': '' },
    { 'x-cron-secret': `${SEGREDO}x` },
    { 'x-cron-secret': SERVICO },
    { Authorization: `Bearer ${SEGREDO}` },
  ];
  for (const caso of casos) assertEquals(resposta(caso), 401, JSON.stringify(Object.keys(caso)));
  assertEquals(resposta({}, {}, 'GET'), 401);
});

Deno.test('segredo não configurado recusa, e a outra edge continua passando', () => {
  const sem = { RETENTION_SECRET: undefined };
  // E063: sem o segredo configurado o chamador certo recebe 503, não 401 — falta
  // configuração, não é segredo errado.
  assertEquals(resposta({}, sem), 503);
  assertEquals(resposta({ 'x-cron-secret': '' }, sem), 503);
  assertEquals(resposta({ 'x-cron-secret': SEGREDO }, sem), 503);
  assertEquals(resposta({ Authorization: `Bearer ${SERVICO}` }, sem), null);
  const semServico = { SUPABASE_SERVICE_ROLE_KEY: undefined };
  assertEquals(resposta({ Authorization: 'Bearer ', apikey: '' }, semServico), 401);
});

Deno.test(
  'trazChaveDeServico: so a service_role, nunca o segredo da rotina nem a chave publica',
  () => {
    Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', SERVICO);
    Deno.env.set('RETENTION_SECRET', SEGREDO);
    const traz = (headers: Record<string, string>) =>
      trazChaveDeServico(new Request('http://x', { headers }));
    assertEquals(traz({ apikey: SERVICO }), true);
    assertEquals(traz({ Authorization: `Bearer ${SERVICO}` }), true);
    assertEquals(traz({ Authorization: 'Bearer jwt.de.usuario', apikey: PUBLICA }), false);
    assertEquals(traz({ apikey: PUBLICA }), false);
    assertEquals(traz({ 'x-cron-secret': SEGREDO }), false);
    assertEquals(traz({}), false);
  }
);
