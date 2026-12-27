import { assertEquals, assertNotEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { exigirUsuarioOuServico } from '../auth.ts';

const cors = { 'Access-Control-Allow-Origin': '*' };

Deno.test('sem header Authorization -> 401', async () => {
  const res = await exigirUsuarioOuServico(new Request('http://x', { method: 'POST' }), cors);
  assertNotEquals(res, null);
  assertEquals(res!.status, 401);
  const body = await res!.json();
  assertEquals(body.code, 'UNAUTHORIZED');
});

Deno.test('esquema diferente de Bearer -> 401', async () => {
  const res = await exigirUsuarioOuServico(
    new Request('http://x', { headers: { Authorization: 'Basic abc' } }),
    cors
  );
  assertNotEquals(res, null);
  assertEquals(res!.status, 401);
});

Deno.test('Bearer vazio -> 401', async () => {
  const res = await exigirUsuarioOuServico(
    new Request('http://x', { headers: { Authorization: 'Bearer   ' } }),
    cors
  );
  assertNotEquals(res, null);
  assertEquals(res!.status, 401);
});

Deno.test('token invalido -> 401', async () => {
  Deno.env.set('SUPABASE_URL', 'https://exemplo.invalido');
  Deno.env.set('SUPABASE_ANON_KEY', 'anon-de-teste');
  const res = await exigirUsuarioOuServico(
    new Request('http://x', { headers: { Authorization: 'Bearer token.qualquer.coisa' } }),
    cors
  );
  assertNotEquals(res, null);
  assertEquals(res!.status, 401);
});

Deno.test('chave de servico correta -> libera', async () => {
  Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'chave-servico-de-teste');
  const res = await exigirUsuarioOuServico(
    new Request('http://x', { headers: { Authorization: 'Bearer chave-servico-de-teste' } }),
    cors
  );
  assertEquals(res, null);
});

Deno.test('anon key -> 401, com ou sem service_role configurada', async () => {
  Deno.env.set('SUPABASE_URL', 'https://exemplo.invalido');
  Deno.env.set('SUPABASE_ANON_KEY', 'anon-de-teste');
  for (const servico of ['chave-servico-de-teste', '']) {
    Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', servico);
    const res = await exigirUsuarioOuServico(
      new Request('http://x', {
        headers: { Authorization: 'Bearer anon-de-teste', apikey: 'anon-de-teste' },
      }),
      cors
    );
    assertEquals(res?.status, 401);
  }
});
