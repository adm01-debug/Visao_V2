/**
 * E143 / N-042 — o preview RTSP precisa abrir e fechar o caminho no servidor de
 * video. O `rtsp-preview` devolvia a URL HLS de um caminho `prev_<id>` que
 * ninguem nunca criou no MediaMTX, entao o video nunca existia.
 */
import { assert, assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { adicionarCaminho, lerConfigMediamtx, removerCaminho } from '../mediamtxClient.ts';

const cfg = { url: 'http://mtx.interno:9997', user: 'api', pass: 'segredo' };

type Capturada = { url: string; init: RequestInit };
const chamadas: Capturada[] = [];

function stubFetch(resposta: () => Response) {
  chamadas.length = 0;
  globalThis.fetch = ((url: string, init: RequestInit = {}) => {
    chamadas.push({ url: String(url), init });
    return Promise.resolve(resposta());
  }) as typeof fetch;
}

Deno.test('lerConfigMediamtx devolve null quando falta qualquer peca', () => {
  assertEquals(
    lerConfigMediamtx(() => ''),
    null
  );
  assertEquals(
    lerConfigMediamtx((c) => (c === 'MEDIAMTX_API_URL' ? 'http://x' : '')),
    null
  );
  assertEquals(
    lerConfigMediamtx((c) =>
      c === 'MEDIAMTX_API_URL' ? 'http://mtx:9997' : c === 'MEDIAMTX_API_PASS' ? 'p' : 'u'
    ),
    { url: 'http://mtx:9997', user: 'u', pass: 'p' }
  );
});

Deno.test('lerConfigMediamtx tira a barra final do endereco', () => {
  const lido = lerConfigMediamtx((c) => (c === 'MEDIAMTX_API_URL' ? 'http://mtx:9997//' : 'x'));
  assert(lido);
  assertEquals(lido.url, 'http://mtx:9997');
});

Deno.test('adicionarCaminho cria prev_ com sourceOnDemand e Basic auth', async () => {
  stubFetch(() => new Response('{}', { status: 200 }));
  const r = await adicionarCaminho(cfg, 'prev_abc', 'rtsp://cam/live');
  assert(r.ok);
  assertEquals(chamadas.length, 1);
  assertEquals(chamadas[0].url, 'http://mtx.interno:9997/v3/config/paths/add/prev_abc');
  assertEquals(chamadas[0].init.method, 'POST');
  const corpo = JSON.parse(String(chamadas[0].init.body));
  assertEquals(corpo.source, 'rtsp://cam/live');
  assertEquals(corpo.sourceOnDemand, true);
  assertEquals(corpo.sourceOnDemandCloseAfter, '30s');
  const cabecalhos = chamadas[0].init.headers as Record<string, string>;
  assertEquals(cabecalhos.Authorization, 'Basic ' + btoa('api:segredo'));
});

Deno.test('adicionarCaminho devolve motivo quando o servidor recusa', async () => {
  stubFetch(() => new Response('path já existe', { status: 400 }));
  const r = await adicionarCaminho(cfg, 'prev_abc', 'rtsp://cam/live');
  assertEquals(r.ok, false);
  assertEquals(r.status, 400);
  assert(r.motivo && r.motivo.length > 0);
});

Deno.test('removerCaminho trata 404 como sucesso: o estado ja e o desejado', async () => {
  stubFetch(() => new Response('', { status: 404 }));
  const r = await removerCaminho(cfg, 'prev_abc');
  assert(r.ok);
  assertEquals(chamadas[0].url, 'http://mtx.interno:9997/v3/config/paths/delete/prev_abc');
  assertEquals(chamadas[0].init.method, 'DELETE');
});

Deno.test('removerCaminho reporta falha real do servidor de video', async () => {
  stubFetch(() => new Response('', { status: 500 }));
  const r = await removerCaminho(cfg, 'prev_abc');
  assertEquals(r.ok, false);
  assertEquals(r.status, 500);
});
