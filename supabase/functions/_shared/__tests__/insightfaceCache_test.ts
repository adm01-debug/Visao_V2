/**
 * Contrato real do cache do InsightFace.
 *
 * Este teste importa o modulo de producao (`_shared/insightface-cache.ts`). As copias
 * do `cacheKey` e do `NAMESPACE_TTL` que existiam em `src/lib/insightface/__tests__/`
 * nao enxergavam o codigo real: mudar a implementacao deixava os testes verdes.
 *
 * O modulo de topo importa `@supabase/supabase-js` e le variaveis de ambiente, mas
 * apenas dentro de `admin()`, que nao e chamada por `cacheKey` nem por `NAMESPACE_TTL`.
 */
import { assertEquals, assertNotEquals, assert } from 'jsr:@std/assert@1';
import { NAMESPACE_TTL, cacheKey } from '../insightface-cache.ts';

Deno.test('cacheKey separa operacoes', () => {
  assertNotEquals(cacheKey('encode', 'v1', 'abc'), cacheKey('detect', 'v1', 'abc'));
});

Deno.test('cacheKey invalida quando a versao do modelo muda', () => {
  assertNotEquals(cacheKey('encode', 'v1', 'abc'), cacheKey('encode', 'v2', 'abc'));
});

Deno.test('cacheKey colide so com namespace, versao e hash iguais', () => {
  assertEquals(cacheKey('encode', 'v1', 'abc'), cacheKey('encode', 'v1', 'abc'));
  assertNotEquals(cacheKey('encode', 'v1', 'abc'), cacheKey('encode', 'v1', 'abd'));
});

Deno.test('cacheKey mantem o prefixo de observabilidade', () => {
  assert(cacheKey('encode', 'v1', 'abc').startsWith('if-enc:'));
});

Deno.test('encode tem o maior TTL - embeddings sao estaveis por identidade', () => {
  assert(NAMESPACE_TTL.encode > NAMESPACE_TTL.detect);
  assert(NAMESPACE_TTL.encode > NAMESPACE_TTL.analyze);
});

Deno.test('liveness tem o menor TTL - evita repeticao de prova', () => {
  assert(NAMESPACE_TTL.liveness <= 15 * 60);
  for (const k of ['encode', 'detect', 'analyze']) {
    assert(NAMESPACE_TTL.liveness < NAMESPACE_TTL[k]);
  }
});

Deno.test('todo namespace tem TTL positivo (0 desliga o cache)', () => {
  for (const ttl of Object.values(NAMESPACE_TTL)) {
    assert(ttl > 0);
  }
});

Deno.test('nenhum TTL passa de um dia - dado biometrico nao fica em cache (LGPD)', () => {
  for (const ttl of Object.values(NAMESPACE_TTL)) {
    assert(ttl <= 24 * 3600);
  }
});
