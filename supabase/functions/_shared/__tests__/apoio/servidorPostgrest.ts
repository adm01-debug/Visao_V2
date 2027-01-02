/**
 * Apoio dos testes das edges de analise: repete em HTTP a parte do PostgREST e
 * do provedor de visao que as edges chamam, para o handler real sair do inicio
 * ao fim sem sair da maquina.
 *
 * O limite roda contra o banco descartavel indicado em `E115_PG` (psql), num
 * schema proprio cuja funcao `rpc_consume` chama a `public.consume_rate_limit`
 * real. O provedor devolve a analise enlatada e conta chamadas.
 */
export interface Controle {
  /** Papel de negocio por `sub` do JWT. `null` = leitura dos papeis falha. */
  papeis: Record<string, string[] | null>;
  /** Token -> sub aceito por `auth.getClaims`. */
  tokens: Record<string, string>;
  /** Segundos; fixa o relogio do banco para a janela do limite. */
  relogio?: number;
  chamadasAoProvedor: number;
  /** Ultimo corpo recebido pelo provedor simulado. */
  corpoDaUltimaChamada?: Record<string, unknown>;
  /** Modo do limite: banco real (descartavel) ou memoria (RPC indisponivel). */
  limitador?: 'banco' | 'sem-banco';
}

/** Muda o relogio do banco (janela do limite) sem recriar o apoio. */
export function fixarRelogio(svc: Servico, agora: number): void {
  svc.controle.relogio = agora;
}

export interface Servico {
  url: string;
  controle: Controle;
  parar(): Promise<void>;
}

/** Literal SQL de texto simples (aspas dobradas). */
function dolar(txt: string): string {
  return `'${txt.replace(/'/g, "''")}'`;
}
function dolarIn(txt: string): string {
  return `$${txt}$$`;
}

function conexao(basePg: string): {
  host: string;
  port: string;
  user: string;
  db: string;
  password: string;
} {
  const u = new URL(basePg);
  return {
    host: u.hostname,
    port: u.port || '5432',
    user: decodeURIComponent(u.username),
    db: decodeURIComponent(u.pathname.replace(/^\//, '')) || 'postgres',
    password: decodeURIComponent(u.password),
  };
}

async function rodar(
  basePg: string,
  conta: string | null,
  sql: string
): Promise<{ ok: boolean; saida: string }> {
  const c = conexao(basePg);
  // No Supabase o `postgres` nao e superusuario e nao faz SET ROLE; `supabase_admin` faz.
  const admin = Deno.env.get('E115_PG_ADMIN');
  const cAdmin = admin ? conexao(admin) : c;
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(Deno.env.toObject())) env[k] = v;
  if (conta) {
    env.PGOPTIONS = `-c role=${conta}`;
    env.PGHOST = cAdmin.host;
    env.PGPORT = cAdmin.port;
    env.PGUSER = cAdmin.user;
    env.PGPASSWORD = cAdmin.password;
    env.PGDATABASE = cAdmin.db;
  } else if (admin) {
    env.PGHOST = cAdmin.host;
    env.PGPORT = cAdmin.port;
    env.PGUSER = cAdmin.user;
    env.PGPASSWORD = cAdmin.password;
    env.PGDATABASE = cAdmin.db;
  } else {
    env.PGPASSWORD = c.password;
  }
  const r = await new Deno.Command('psql', {
    args: [
      '-X',
      '-qAt',
      '-v',
      'ON_ERROR_STOP=1',
      '-h',
      cAdmin.host,
      '-p',
      cAdmin.port,
      '-U',
      cAdmin.user,
      '-d',
      cAdmin.db,
      '-c',
      sql,
    ],
    stdin: 'null',
    stdout: 'piped',
    stderr: 'piped',
    env,
  }).output();
  const saida = (new TextDecoder().decode(r.stderr) + new TextDecoder().decode(r.stdout)).trim();
  return { ok: r.success, saida };
}

/** Monta, sobe o servidor de apoio e aponta o ambiente das edges para ele. */
export async function subir(basePg: string, cenario: Partial<Controle> = {}): Promise<Servico> {
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 10);
  const conta = `apoio_e115_${id}`;
  const esquema = `apoio_e115_${id}`;
  const controle: Controle = {
    papeis: cenario.papeis ?? {},
    tokens: cenario.tokens ?? {},
    relogio: cenario.relogio ?? 1798775600,
    chamadasAoProvedor: 0,
    limitador: cenario.limitador ?? 'banco',
  };

  const criar = await rodar(
    basePg,
    null,
    `create role ${conta} login nosuperuser nocreatedb nocreaterole noinherit`
  );
  if (!criar.ok) throw new Error(`criacao da conta de apoio falhou: ${criar.saida}`);

  const preparo = await rodar(basePg, null, `create schema ${esquema} authorization ${conta}`);
  if (!preparo.ok) throw new Error(`preparo do banco de apoio falhou: ${preparo.saida}`);

  const docs = await rodar(
    basePg,
    conta,
    `create type ${esquema}.claim as (sub text); ` +
      // search_path da propria conta de apoio.
      `select set_config('search_path', '${esquema}', false); ` +
      `create table ${esquema}.user_roles (user_id text, role text); ` +
      `insert into ${esquema}.user_roles select e.key, r from jsonb_each(${dolar(JSON.stringify(controle.papeis))}::jsonb) e(key, value), jsonb_array_elements_text(e.value) r; ` +
      `create function ${esquema}.auth_get_claims(token text) returns setof ${esquema}.claim language sql stable security definer set search_path = ${esquema} as ${dolar('select value from jsonb_each_text(' + dolar(JSON.stringify(controle.tokens)) + '::jsonb) where key = token')}; ` +
      `create table ${esquema}.sessoes (token text primary key, sub text); ` +
      `insert into ${esquema}.sessoes select e.key, e.value from jsonb_each_text(${dolar(JSON.stringify(controle.tokens))}::jsonb) e; ` +
      `create function ${esquema}.rpc_consume(p_chave text, p_limite integer, p_janela_segundos integer) returns boolean language sql set search_path = ${esquema} as ${dolar('select public.consume_rate_limit(p_chave, p_limite, p_janela_segundos, to_timestamp(' + Number(controle.relogio) + '::double precision))')}; ` +
      `grant execute on all functions in schema ${esquema} to ${conta}`
  );
  if (!docs.ok) {
    await limpar(basePg, conta, esquema);
    throw new Error(`objetos do banco de apoio falharam: ${docs.saida}`);
  }

  const rpc = async (corpo: Record<string, unknown>): Promise<Response> => {
    if (controle.limitador === 'sem-banco') {
      return new Response(
        JSON.stringify({
          code: 'PGRST202',
          message: 'Could not find the function public.consume_rate_limit',
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }
    const chave = String(corpo.p_chave ?? '').replace(/'/g, "''");
    const limite = Number(corpo.p_limite);
    const janela = Number(corpo.p_janela_segundos);
    // A funcao consume_rate_limit so e executavel por service_role; a chamada roda na transacao com SET LOCAL ROLE + relogio fixo e COMMIT, porque e o contador que precisa persistir.
    const r = await rodar(
      basePg,
      null,
      `begin; set local role service_role; select public.consume_rate_limit('${chave}', ${limite}, ${janela}, to_timestamp(${Number(controle.relogio)}::double precision))::text; commit;`
    );
    if (!r.ok) {
      return new Response(JSON.stringify({ code: 'P0001', message: r.saida.slice(0, 200) }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const permitido = ['t', 'true'].includes(r.saida.trim().toLowerCase());
    return new Response(permitido ? 'true' : 'false', {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const json = (corpo: unknown, status = 200) =>
    new Response(JSON.stringify(corpo), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });

  /**
   * Tabela comum do PostgREST (hoje `user_roles`): select com filtros eq/in,
   * insert, update e delete. O psql devolve na primeira linha o status HTTP e
   * nas seguintes o JSON, para o supabase-js ler como leria do PostgREST.
   */
  const tabela = async (req: Request, url: URL, corpo: unknown): Promise<Response> => {
    const alvo = url.pathname.slice('/rest/v1/'.length);
    if (alvo !== 'user_roles')
      return json({ code: 'PGRST205', message: `relacao ${alvo} fora do apoio` }, 404);
    const t = `${esquema}.user_roles`;
    const pedido = url.searchParams.get('select') ?? 'role';
    const campos = pedido
      .split(',')
      .map((c) => c.trim())
      .filter((c) => /^[a-z_][a-z0-9_]*$/.test(c));
    if (!campos.length) return json({ message: 'select invalido' }, 400);
    const filtro = (coluna: string, valor: string): string | null => {
      if (!/^[a-z_][a-z0-9_]*$/.test(coluna)) return null;
      const m = /^(eq|neq|in)\.(.*)$/s.exec(valor);
      if (!m) return null;
      const v = decodeURIComponent(m[2]).replace(/^"|"$/g, '');
      if (m[1] === 'eq') return `${coluna}::text = ${dolar(v)}`;
      if (m[1] === 'neq') return `${coluna}::text <> ${dolar(v)}`;
      const itens = v
        .replace(/^\(|\)$/g, '')
        .split(',')
        .map((x) => dolar(x.replace(/^"|"$/g, '')))
        .join(', ');
      return `${coluna}::text in (${itens})`;
    };
    const condicoes: string[] = [];
    for (const [k, v] of url.searchParams.entries()) {
      if (k === 'select' || k === 'on_conflict') continue;
      const c = filtro(k, v);
      if (!c) return json({ message: `filtro nao suportado: ${k}` }, 400);
      condicoes.push(c);
    }
    const onde = condicoes.length ? `where ${condicoes.join(' and ')}` : '';
    const objeto = (prefixo: string) =>
      `json_build_object(${campos.map((c) => `${dolar(c)}, ${prefixo}.${c}`).join(', ')})`;
    let sql: string;
    if (req.method === 'GET' || req.method === 'HEAD') {
      sql = `select '200' union all select coalesce(json_agg(${objeto('t')} order by t.role), '[]'::json)::text from ${t} t ${onde}`;
    } else if (req.method === 'POST') {
      const linhas = (Array.isArray(corpo) ? corpo : [corpo]) as Record<string, unknown>[];
      if (!linhas.length) return json({ message: 'corpo vazio' }, 400);
      const colunas = Object.keys(linhas[0]).filter((k) => /^[a-z_][a-z0-9_]*$/.test(k));
      const valores = linhas
        .map((l) => `(${colunas.map((c) => dolar(String(l[c] ?? ''))).join(', ')})`)
        .join(', ');
      sql = `insert into ${t} (${colunas.join(', ')}) values ${valores};`;
    } else if (req.method === 'DELETE') {
      sql = `delete from ${t} t ${onde};`;
    } else if (req.method === 'PATCH') {
      const sets = Object.keys(corpo as Record<string, unknown>)
        .filter((k) => /^[a-z_][a-z0-9_]*$/.test(k))
        .map((k) => `${k} = ${dolar(String((corpo as Record<string, unknown>)[k] ?? ''))}`);
      sql = `update ${t} t set ${sets.join(', ') || 'role = role'} ${onde};`;
    } else {
      return json({ message: 'metodo nao suportado' }, 405);
    }
    const r = await rodar(basePg, conta, sql);
    if (!r.ok) return json({ message: r.saida.slice(0, 300) }, 500);
    const linhas = r.saida.split(/\r?\n/);
    return new Response(linhas.slice(1).join('\n'), {
      status: Number(linhas[0]) || 200,
      headers: { 'Content-Type': 'application/json', 'Content-Range': '0-0/0' },
    });
  };

  const handler = async (req: Request): Promise<Response> => {
    const u = new URL(req.url);
    const autorizacao = req.headers.get('Authorization') ?? '';
    const token = autorizacao.startsWith('Bearer ') ? autorizacao.slice(7).trim() : '';
    if (u.pathname === '/auth/v1/user' || u.pathname === '/auth/v1/claims') {
      const decodificado = (() => {
        try {
          const pedaco = token.split('.')[1] ?? '';
          const b64 = pedaco.replace(/-/g, '+').replace(/_/g, '/');
          const bytes = Uint8Array.from(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)), (ch) =>
            ch.charCodeAt(0)
          );
          return JSON.parse(new TextDecoder().decode(bytes));
        } catch {
          return null;
        }
      })() as { sub?: string; exp?: number } | null;
      const agora = Math.floor(Date.now() / 1000);
      const r = await rodar(
        basePg,
        conta,
        `select coalesce((select s.sub from ${esquema}.sessoes s where s.token = ${dolar(token)}), '')`
      );
      const doJwt =
        decodificado?.sub && decodificado?.exp && decodificado.exp > agora ? decodificado.sub : '';
      const sub = r.saida.trim() || doJwt || '';
      if (!sub) {
        return new Response(JSON.stringify({ msg: 'invalid JWT' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (u.pathname === '/auth/v1/user') {
        return json({
          id: sub,
          sub,
          role: 'authenticated',
          email: sub + '@exemplo.test',
          aud: 'authenticated',
        });
      }
      return json({ claims: { sub, role: 'authenticated', email: sub + '@exemplo.test' } });
    }
    if (
      u.pathname.startsWith('/rest/v1/') &&
      u.pathname !== '/rest/v1/rpc/consume_rate_limit' &&
      u.pathname !== '/rest/v1/rpc/consume_rate_limit_codigo'
    ) {
      const corpo =
        req.method === 'GET' || req.method === 'HEAD' || req.method === 'DELETE'
          ? undefined
          : await req.json().catch(() => undefined);
      return await tabela(req, u, corpo);
    }
    if (u.pathname === '/rest/v1/rpc/consume_rate_limit') {
      const corpo = await req.json();
      // `p_agora` e o 4o argumento opcional: o PostgREST casa pelo nome; aqui so os 3 obrigatorios sao usados.
      return rpc(corpo as Record<string, unknown>);
    }
    if (u.pathname === '/visao/chat/completions') {
      const pedido = await req.json();
      controle.corpoDaUltimaChamada = pedido;
      controle.chamadasAoProvedor++;
      // A analise enlatada muda pelo que a edge pediu (placa, rosto ou cena).
      const sistema = JSON.stringify(pedido?.messages?.[0]?.content ?? '');
      let analise: Record<string, unknown> = { summary: 'stub', people_count: 1, detections: [] };
      if (sistema.includes('placas de ve')) {
        analise = {
          plate: 'ABC1D23',
          confidence: 0.95,
          vehicleType: 'car',
          vehicleColor: 'prata',
          notes: 'stub',
        };
      } else if (sistema.includes('face detection')) {
        analise = {
          faces: [{ boundingBox: { x: 0.1, y: 0.2, width: 0.3, height: 0.4 }, confidence: 0.9 }],
        };
      } else if (sistema.includes('Compare the two provided faces')) {
        analise = { matched: true, similarity: 0.9, confidence: 90, details: 'stub' };
      }
      return new Response(
        JSON.stringify({ choices: [{ message: { content: JSON.stringify(analise) } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ erro: 'rota de apoio desconhecida', path: u.pathname }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const servidor =
    (
      globalThis as unknown as { __e115_deno_serve_original?: typeof Deno.serve }
    ).__e115_deno_serve_original?.(
      { port: 0, hostname: '127.0.0.1', onListen: () => {} },
      handler
    ) ?? Deno.serve({ port: 0, hostname: '127.0.0.1', onListen: () => {} }, handler);
  const porta = servidor.addr.port;
  const url = `http://127.0.0.1:${porta}`;

  const base = `pgtst_${id}`;
  Deno.env.set('SUPABASE_URL', url);
  Deno.env.set('SUPABASE_ANON_KEY', `anon-${base}`);
  Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', `servico-${base}`);
  Deno.env.set('SILICONFLOW_API_KEY', 'chave-de-teste');
  Deno.env.set('SILICONFLOW_BASE_URL', `${url}/visao`);

  return {
    url,
    controle,
    async parar() {
      await servidor.shutdown();
      await limpar(basePg, conta, esquema, Object.keys(controle.papeis), controle.papeis);
    },
  };
}

async function limpar(
  basePg: string,
  conta: string,
  esquema: string,
  subs: string[] = [],
  papeis: Record<string, string[] | null> = {}
): Promise<void> {
  const chaves: string[] = [];
  for (const sub of subs) {
    if (!/^[\w-]+$/.test(sub)) continue;
    for (const prefixo of ['analyze-image', 'license-plate', 'detect-faces', 'compare-faces']) {
      chaves.push(`chave = '${prefixo}:u:${sub}'`);
    }
  }
  const porUsuario = chaves.length ? ` or ${chaves.join(' or ')}` : '';
  const r = await rodar(
    basePg,
    null,
    `do $d$ begin alter role ${conta} reset all; exception when others then null; end $d$; ` +
      `do $d$ begin drop schema if exists ${esquema} cascade; exception when others then null; end $d$; ` +
      `do $d$ begin drop owned by ${conta}; exception when others then null; end $d$; ` +
      `do $d$ begin drop role if exists ${conta}; exception when others then null; end $d$; ` +
      `delete from public.rate_limit_hits where chave like '%${conta}%'${porUsuario}; ` +
      // Depois de uma queda do teste o papel pode ficar sem o schema (o drop
      // owned falha junto): por isso a varredura pelos orfaos deste projeto.
      `do $$ declare x record; begin ` +
      `for x in select rolname from pg_roles where rolname like 'apoio_e115_%' loop ` +
      `begin execute format('drop owned by %I', x.rolname); exception when others then null; end; ` +
      `begin execute format('drop role if exists %I', x.rolname); exception when others then null; end; ` +
      `end loop; end $$`
  );
  if (!r.ok) console.warn('limpeza do apoio falhou:', r.saida.slice(0, 200));
}
/**
 * Servidor de apoio com a funcao do limite "nao instalada" (PGRST202): e o que
 * se espera quando a migration ainda nao foi aplicada. Nao usa o banco e sobe
 * na hora, independente de haver Postgres a mao.
 */
export function subirSemBanco(cenario: Partial<Controle> = {}): Servico {
  const controle: Controle = {
    papeis: cenario.papeis ?? {},
    tokens: cenario.tokens ?? {},
    relogio: cenario.relogio ?? 1798775600,
    chamadasAoProvedor: 0,
    limitador: 'sem-banco',
  };
  const json = (corpo: unknown, status = 200) =>
    new Response(JSON.stringify(corpo), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  const subDoToken = (req: Request, tokenDoQuery = false): string => {
    const autorizacao = req.headers.get('Authorization') ?? '';
    const token = autorizacao.startsWith('Bearer ') ? autorizacao.slice(7).trim() : '';
    const entrada = controle.tokens[token];
    if (entrada) return entrada;
    try {
      const pedaco = token.split('.')[1] ?? '';
      const b64 = pedaco.replace(/-/g, '+').replace(/_/g, '/');
      const bytes = Uint8Array.from(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)), (ch) =>
        ch.charCodeAt(0)
      );
      const doJwt = JSON.parse(new TextDecoder().decode(bytes)) as { sub?: string; exp?: number };
      const agora = Math.floor(Date.now() / 1000);
      return doJwt.sub && Number(doJwt.exp ?? 0) > agora ? doJwt.sub : '';
    } catch {
      return '';
    }
  };
  const handler = async (req: Request): Promise<Response> => {
    const u = new URL(req.url);
    if (u.pathname === '/auth/v1/user' || u.pathname === '/auth/v1/claims') {
      const sub = subDoToken(req);
      if (!sub) return json({ msg: 'invalid JWT' }, 401);
      if (u.pathname === '/auth/v1/user') {
        return json({
          id: sub,
          sub,
          role: 'authenticated',
          email: sub + '@exemplo.test',
          aud: 'authenticated',
        });
      }
      return json({ claims: { sub, role: 'authenticated', email: sub + '@exemplo.test' } });
    }
    if (u.pathname === '/rest/v1/rpc/consume_rate_limit') {
      return json(
        { code: 'PGRST202', message: 'Could not find the function public.consume_rate_limit' },
        404
      );
    }
    if (u.pathname === '/rest/v1/user_roles') {
      // Sem `E115_PG` nao existe papel de servico no banco: o apoio sem banco usa o
      // proprio `user_id` pedido, que e o que a edge acabou de ler das claims.
      const alvo = u.searchParams.get('user_id') ?? '';
      const pedido = /eq\.(.*)$/.exec(alvo)?.[1] ?? '';
      const sub = pedido || subDoToken(req);
      const papel = sub ? (controle.papeis[sub] ?? []) : [];
      const select = u.searchParams.get('select') ?? 'role';
      const campos = select
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      return json(
        papel.map((r) => Object.fromEntries(campos.map((c) => [c, c === 'role' ? r : sub])))
      );
    }
    if (u.pathname.startsWith('/rest/v1/')) {
      return json({ code: 'PGRST205', message: 'relacao fora do apoio sem banco' }, 404);
    }
    if (u.pathname === '/visao/chat/completions') {
      controle.chamadasAoProvedor++;
      return json({ choices: [{ message: { content: JSON.stringify({ ok: true }) } }] });
    }
    return json({ erro: 'rota de apoio desconhecida', path: u.pathname }, 404);
  };
  const servidor =
    (
      globalThis as unknown as { __e115_deno_serve_original?: typeof Deno.serve }
    ).__e115_deno_serve_original?.(
      { port: 0, hostname: '127.0.0.1', onListen: () => {} },
      handler
    ) ?? Deno.serve({ port: 0, hostname: '127.0.0.1', onListen: () => {} }, handler);
  const url = `http://127.0.0.1:${servidor.addr.port}`;
  Deno.env.set('SUPABASE_URL', url);
  Deno.env.set('SUPABASE_ANON_KEY', 'anon-sem-banco');
  Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'servico-sem-banco');
  Deno.env.set('SILICONFLOW_API_KEY', 'chave-de-teste');
  Deno.env.set('SILICONFLOW_BASE_URL', `${url}/visao`);
  return {
    url,
    controle,
    async parar() {
      await servidor.shutdown();
    },
  };
}
