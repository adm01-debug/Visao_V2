(globalThis as any).__e115_handlers = [];
const buscar = globalThis.fetch;
const vistos: string[] = [];
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  vistos.push(String(input instanceof Request ? input.url : input));
  return buscar(input, init);
}) as typeof fetch;
const { subir } = await import('./apoio/servidorPostgrest.ts');
const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const agora = Math.floor(Date.now() / 1000);
const jwt = (sub: string) => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub, role: 'authenticated', aud: 'authenticated', exp: agora + 3600, iat: agora }) + '.c2lnbmF0dXJh';
const TOK_OP = jwt('11111111-1111-4111-8111-111111111111');
const TOK_VIEW = jwt('22222222-2222-4222-8222-222222222222');
const svc = await subir(Deno.env.get('E115_PG')!, { papeis: { '11111111-1111-4111-8111-111111111111': ['operator'], '22222222-2222-4222-8222-222222222222': ['viewer'] }, tokens: {} });
console.log('apoio', svc.url);
const jpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/';
const corpos: Record<string, unknown> = {
  'analyze-image': { imageBase64: jpeg },
  'analyze-license-plate': { image: jpeg },
  'detect-faces': { imageBase64: jpeg },
  'compare-faces': { sourceImage: jpeg, targetImage: jpeg },
};
try {
  for (const nome of Object.keys(corpos)) {
    const antes = (globalThis as any).__e115_handlers.length;
    await import(`../../${nome}/index.ts`);
    const tratar = (globalThis as any).__e115_handlers[antes];
    console.log(nome, 'handler?', typeof tratar);
    const chamar = (headers: Record<string, string>, body: string) =>
      tratar(new Request('http://local/', { method: 'POST', headers, body }));
    const s = await chamar({}, '{}'); console.log('  sem token', s.status, (await s.text()).slice(0, 90));
    const v = await chamar({ Authorization: `Bearer ${TOK_VIEW}` }, JSON.stringify(corpos[nome])); console.log('  viewer', v.status, (await v.text()).slice(0, 90));
    const e = await chamar({ Authorization: `Bearer ${TOK_OP}` }, ''); console.log('  operador corpo vazio', e.status, (await e.text()).slice(0, 110));
    const ok = await chamar({ Authorization: `Bearer ${TOK_OP}` }, JSON.stringify(corpos[nome]));
    console.log('  operador ok', ok.status, ok.headers.get('x-ratelimit-modo'), (await ok.text()).slice(0, 170));
  }
  console.log('fetch vistos', vistos.length, vistos.slice(0, 12));
} catch (err) { console.error('ERRO', err); }
await svc.parar();
