const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const agora = Math.floor(Date.now() / 1000);
const sub = '11111111-1111-4111-8111-111111111111';
const jwt = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub, role: 'authenticated', aud: 'authenticated', exp: agora + 3600, iat: agora }) + '.c2ln';
(globalThis as any).__e115_handlers = [];
const { subirSemBanco, fixarRelogio } = await import('./apoio/servidorPostgrest.ts');
const svc = subirSemBanco({ papeis: { [sub]: ['operator'] } });
const buscar = globalThis.fetch;
globalThis.fetch = ((i: any, ini?: any) => { const u = String(i instanceof Request ? i.url : i); const h = (i instanceof Request ? i.headers.get('authorization') : ini?.headers?.Authorization); console.log('FETCH', u, h ? 'tk' : '-'); return buscar(i, ini); }) as any;
const { papeisDoUsuario } = await import('../auth.ts');
try { console.log('papeis', await papeisDoUsuario(sub)); } catch (e) { console.log('erro', String(e).slice(0, 200)); }
await svc.parar();
