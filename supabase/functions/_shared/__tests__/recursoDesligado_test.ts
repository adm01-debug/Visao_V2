import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';

Deno.test('export-my-data responde 410 e não lê nada, com ou sem login', async () => {
  const servir = Deno.serve;
  const buscar = globalThis.fetch;
  let tratar: ((req: Request) => Response | Promise<Response>) | undefined;
  let saidas = 0;
  // deno-lint-ignore no-explicit-any
  (Deno as any).serve = (h: typeof tratar) => {
    tratar = h;
  };
  globalThis.fetch = (() => {
    saidas++;
    return Promise.reject(new Error('sem rede'));
  }) as typeof fetch;
  try {
    await import('../../export-my-data/index.ts');
    for (const headers of [{}, { Authorization: 'Bearer x.y.z' }] as HeadersInit[]) {
      const r = await tratar!(new Request('http://local/', { method: 'POST', headers }));
      assertEquals(r.status, 410);
      assertEquals(((await r.json()) as { code: string }).code, 'recurso_desligado');
    }
    assertEquals((await tratar!(new Request('http://local/', { method: 'OPTIONS' }))).status, 200);
    assertEquals(saidas, 0);
  } finally {
    // deno-lint-ignore no-explicit-any
    (Deno as any).serve = servir;
    globalThis.fetch = buscar;
  }
});
