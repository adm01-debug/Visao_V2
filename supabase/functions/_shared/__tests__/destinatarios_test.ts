import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { veioDoServidor, usuarioDoToken, destinatariosDoUsuario } from '../destinatarios.ts';

const CHAVE = 'chave-de-servico-de-teste-1234567890';

function req(token: string | null): Request {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h['Authorization'] = 'Bearer ' + token;
  return new Request('http://x/', { method: 'POST', headers: h, body: '{}' });
}

Deno.test('sem chave de servico no ambiente, nada e tratado como servidor', () => {
  Deno.env.delete('SUPABASE_SERVICE_ROLE_KEY');
  assertEquals(veioDoServidor(req(CHAVE)), false);
});

Deno.test('chave de servico no ambiente e no Bearer = chamada do servidor', () => {
  Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', CHAVE);
  assertEquals(veioDoServidor(req(CHAVE)), true);
});

Deno.test('JWT de usuario NUNCA e tratado como chamada do servidor', () => {
  Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', CHAVE);
  assertEquals(veioDoServidor(req('eyJhbGciOiJIUzI1NiJ9.fake.fake')), false);
});

Deno.test('Bearer parecido com a chave de servico nao passa', () => {
  Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', CHAVE);
  assertEquals(veioDoServidor(req(CHAVE + 'x')), false);
  assertEquals(veioDoServidor(req(CHAVE.slice(0, -1))), false);
});

Deno.test('requisicao sem Authorization nao e servidor', () => {
  Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', CHAVE);
  assertEquals(veioDoServidor(req(null)), false);
});

Deno.test('sem Authorization nao ha usuario', async () => {
  assertEquals(await usuarioDoToken(req(null)), null);
});

Deno.test('sem SUPABASE_URL nao ha como ler config: lista vazia, nunca "todos"', async () => {
  Deno.env.delete('SUPABASE_URL');
  Deno.env.delete('SUPABASE_SERVICE_ROLE_KEY');
  const d = await destinatariosDoUsuario('00000000-0000-0000-0000-000000000000');
  assertEquals(d.emails, []);
  assertEquals(d.phones, []);
  assertEquals(d.webhookUrls, []);
  assertEquals(d.telegram, null);
  assertEquals(d.semConfiguracao, true);
});
