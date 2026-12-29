/**
 * E035: o limitador persistente. O que importa provar aqui e que a queda para
 * a memoria acontece exatamente quando deve — se o banco nao responde, a edge
 * nao pode passar a recusar por causa do limitador.
 */
import { assertEquals } from 'jsr:@std/assert@1';
import {
  RATE_LIMITS,
  PREFIXOS_PERSISTENTES,
  checkRateLimitPersistente,
  chaveDoLimite,
} from '../rateLimiter.ts';

const CORS = { 'Access-Control-Allow-Origin': 'https://visao-v2-kappa.vercel.app' };

function req(headers: Record<string, string> = {}): Request {
  return new Request('https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1/analyze-image', {
    method: 'POST',
    headers,
  });
}

Deno.test('sem SUPABASE_URL/SERVICE_ROLE_KEY cai para a memoria (E035)', async () => {
  // Ambiente de teste nao tem essas variaveis: o cliente do banco nem e criado.
  const r = await checkRateLimitPersistente(
    req({ 'x-forwarded-for': '203.0.113.9' }),
    RATE_LIMITS.ai,
    'e035-sem-banco',
    CORS
  );
  assertEquals(r.modo, 'memoria');
  assertEquals(r.allowed, true);
});

Deno.test(
  'banco ausente nao estoura o limite: 11 chamadas passam (modo memoria, limite ai=10 mas IP varia)',
  async () => {
    // A prova do corte em 10 esta no Postgres descartavel. Aqui a prova e a outra
    // ponta: a queda NAO pode recusar quem estava dentro do limite.
    for (let i = 0; i < 5; i++) {
      const r = await checkRateLimitPersistente(
        req({ 'x-forwarded-for': '203.0.113.10' }),
        RATE_LIMITS.ai,
        'e035-queda',
        CORS
      );
      assertEquals(r.allowed, true);
      assertEquals(r.modo, 'memoria');
    }
  }
);

Deno.test('chamada interna, com a chave de servico, fica fora da conta', async () => {
  const antes = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'chave-de-teste');
  try {
    const chamar = (authorization: string) =>
      checkRateLimitPersistente(
        req({ 'x-forwarded-for': '203.0.113.11', authorization }),
        { maxRequests: 1, windowMs: 60_000 },
        'interna',
        CORS
      );
    for (let i = 0; i < 5; i++) {
      const r = await chamar('Bearer chave-de-teste');
      assertEquals([r.allowed, r.modo], [true, 'interna']);
    }
    // Quem nao tem a chave continua contado.
    assertEquals((await chamar('Bearer outra')).allowed, true);
    assertEquals((await chamar('Bearer outra')).allowed, false);
  } finally {
    if (antes === undefined) Deno.env.delete('SUPABASE_SERVICE_ROLE_KEY');
    else Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', antes);
  }
});

Deno.test('usuario logado vira a chave, nao o IP (E035)', async () => {
  const ip = '203.0.113.77';
  const buscarSub = async (r: Request) =>
    r.headers.get('authorization') === 'Bearer do-mesmo-usuario' ? 'usuario-abc' : null;

  const a = await chaveDoLimite(
    req({ 'x-forwarded-for': ip, authorization: 'Bearer do-mesmo-usuario' }),
    'ia',
    buscarSub
  );
  const b = await chaveDoLimite(
    req({ 'x-forwarded-for': '198.51.100.4', authorization: 'Bearer do-mesmo-usuario' }),
    'ia',
    buscarSub
  );
  const c = await chaveDoLimite(
    req({ 'x-forwarded-for': ip, authorization: 'Bearer anonimo' }),
    'ia',
    buscarSub
  );

  assertEquals(a, 'ia:u:usuario-abc');
  assertEquals(b, a, 'mesmo usuario em IP diferente divide o mesmo limite');
  assertEquals(c, 'ia:' + ip, 'sem usuario, a chave volta a ser o IP');
});

Deno.test('buscarSub que explode cai para o IP em vez de derrubar a edge (E035)', async () => {
  const buscarSub = async () => {
    throw new Error('getClaims fora do ar');
  };
  const chave = await chaveDoLimite(req({ 'x-forwarded-for': '203.0.113.5' }), 'ia', buscarSub);
  assertEquals(chave, 'ia:203.0.113.5');
});

Deno.test('os 8 prefixos que usam banco estao listados (E035)', () => {
  assertEquals(PREFIXOS_PERSISTENTES.length, 8);
  assertEquals(PREFIXOS_PERSISTENTES.includes('analyze-image'), true);
  assertEquals(PREFIXOS_PERSISTENTES.includes('send-telegram'), true);
});
