import { assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { claimsDoToken, requireAuth, hasRole, isAdmin, verifyJwt } from '../auth.ts';

const semToken = (h?: Record<string, string>) => new Request('http://x', { headers: h });

Deno.test('claimsDoToken: sem header -> null', async () => {
  assertEquals(await claimsDoToken(null), null);
});

Deno.test('claimsDoToken: esquema errado -> null', async () => {
  assertEquals(await claimsDoToken('Basic abc'), null);
});

Deno.test('claimsDoToken: Bearer vazio -> null', async () => {
  assertEquals(await claimsDoToken('Bearer    '), null);
});

Deno.test('claimsDoToken: token malformado -> null (nao decodifica na mao)', async () => {
  Deno.env.set('SUPABASE_URL', 'https://exemplo.invalido');
  Deno.env.set('SUPABASE_ANON_KEY', 'anon-de-teste');
  assertEquals(await claimsDoToken('Bearer a.b.c'), null);
});

Deno.test('requireAuth: token invalido lanca', async () => {
  await assertRejects(() => requireAuth(semToken({ Authorization: 'Bearer a.b.c' })));
});

Deno.test('verifyJwt: token invalido -> null', async () => {
  assertEquals(await verifyJwt(semToken({ Authorization: 'Bearer a.b.c' })), null);
});

Deno.test('hasRole: usuario sem papel em user_roles -> false', async () => {
  // Sem SUPABASE_SERVICE_ROLE_KEY a consulta falha e o resultado seguro e false.
  const ok = await hasRole(
    { id: 'u-sem-papel', email: 'x@y.z', role: 'authenticated', metadata: {} },
    ['admin', 'manager']
  );
  assertEquals(ok, false);
});

Deno.test('hasRole: service_role do JWT passa (chamada interna)', async () => {
  const ok = await hasRole({ id: 'svc', email: '', role: 'service_role', metadata: {} }, [
    'admin',
    'manager',
  ]);
  assertEquals(ok, true);
});

Deno.test('isAdmin: reflete o papel de negocio', async () => {
  assertEquals(await isAdmin({ id: 'u1', email: '', role: 'authenticated', metadata: {} }), false);
  assertEquals(await isAdmin({ id: 'svc', email: '', role: 'service_role', metadata: {} }), true);
});

Deno.test('auth.ts nao decodifica o JWT na mao', () => {
  const fonte = Deno.readTextFileSync(new URL('../auth.ts', import.meta.url));
  assertEquals(fonte.toLowerCase().includes('atob'), false);
});
