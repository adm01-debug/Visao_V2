import { assert, assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { RATE_LIMITS } from '../rateLimiter.ts';

const RAIZ = new URL('../../', import.meta.url);

/** Todos os `index.ts` de edge function do projeto. */
async function indexDasEdges(): Promise<string[]> {
  const arquivos: string[] = [];
  for await (const entrada of Deno.readDir(RAIZ)) {
    if (!entrada.isDirectory || entrada.name.startsWith('_')) continue;
    try {
      const stat = await Deno.stat(new URL(`${entrada.name}/index.ts`, RAIZ));
      if (stat.isFile) arquivos.push(entrada.name);
    } catch {
      /* diretorio sem index.ts */
    }
  }
  return arquivos.sort();
}

Deno.test('nenhuma edge usa nivel de limite inexistente em RATE_LIMITS', async () => {
  const niveis = Object.keys(RATE_LIMITS);
  assert(niveis.length > 0);
  const edges = await indexDasEdges();
  assert(edges.length > 10, `esperava varias edges, achei ${edges.length}`);
  const infratores: string[] = [];
  for (const edge of edges) {
    const fonte = await Deno.readTextFile(new URL(`${edge}/index.ts`, RAIZ));
    for (const [, nivel] of fonte.matchAll(/RATE_LIMITS\.([A-Za-z_][A-Za-z0-9_]*)/g)) {
      if (!niveis.includes(nivel)) infratores.push(`${edge}: RATE_LIMITS.${nivel}`);
    }
  }
  assertEquals(infratores, [], 'niveis invalidos encontrados');
});

Deno.test('checkRateLimit recebe a requisicao e devolve response quando bloqueia', async () => {
  // Assinatura: (req, config, prefix, cors). Chamada com usuario no lugar da
  // requisicao lancava TypeError e a edge respondia 500 em vez de 429.
  const { checkRateLimit } = await import('../rateLimiter.ts');
  assertEquals(checkRateLimit.length, 4);
  const req = new Request('https://exemplo.test/', {
    headers: { 'x-forwarded-for': '203.0.113.9' },
  });
  const config = { maxRequests: 1, windowMs: 60_000 };
  const primeiro = checkRateLimit(req, config, 'teste-unidade', {});
  assertEquals(primeiro.allowed, true);
  const segundo = checkRateLimit(req, config, 'teste-unidade', {});
  assertEquals(segundo.allowed, false);
  if (!segundo.allowed) assertEquals(segundo.response.status, 429);
});
