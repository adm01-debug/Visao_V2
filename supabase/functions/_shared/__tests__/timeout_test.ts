import { assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { fetchWithTimeout, TimeoutError } from '../timeout.ts';

Deno.test('tempo esgotado e queda não levam o caminho da chamada na mensagem', async () => {
  const servidor = Deno.serve({ port: 0, hostname: '127.0.0.1', onListen() {} }, async () => {
    await new Promise((r) => setTimeout(r, 300));
    return new Response('tarde');
  });
  const base = `http://127.0.0.1:${servidor.addr.port}`;
  const endereco = `${base}/bot123456:chave-do-bot/sendMessage?token=x`;
  for (const entrada of [endereco, new URL(endereco), new Request(endereco)]) {
    const erro = await assertRejects(() => fetchWithTimeout(entrada, {}, 30), TimeoutError);
    assertEquals(erro.message, `fetch ${base} aborted after 30ms`);
  }
  await new Promise((r) => setTimeout(r, 350));
  await servidor.shutdown();

  const queda = await assertRejects(() => fetchWithTimeout(endereco, {}, 2000), Error);
  assertEquals(/chave-do-bot|token=x|sendMessage/.test(queda.message), false, queda.message);
});
