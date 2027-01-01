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

function conexao(basePg: string): { host: string; port: string; user: string; db: string; password: string } {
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
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(Deno.env.toObject())) env[k] = v;
  if (conta) env.PGOPTIONS = `-c role=${conta}`;
  env.PGPASSWORD = c.password;
  const r = await new Deno.Command(
    'psql',
    {
      args: [
        '-X',
        '-qAt',
        '-v',
        'ON_ERROR_STOP=1',
        '-h',
        c.host,
        '-p',
        c.port,
        '-U',
        c.user,
        '-d',
        c.db,
        '-c',
        sql,
      ],
      stdin: 'null',
      stdout: 'piped',
      stderr: 'piped',
      env,
    }
  ).output();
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

  const preparo = await rodar(
    basePg,
    null,
    `create role ${conta} login nosuperuser nocreatedb nocreaterole noinherit; ` +
      `grant usage on schema public to ${conta}; ` +
      `create schema ${esquema} authorization ${conta}; ` +
      `alter role ${conta} set search_path = ${esquema}; ` +
      `grant create, usage on schema ${esquema} to ${conta}`
  );
  if (!preparo.ok) throw new Error(`preparo do banco de apoio falhou: ${preparo.saida}`);

  const docs = await rodar(
    basePg,
    conta,
    `create type ${esquema}.claim as (sub text); ` +
      `create table ${esquema}.user_roles (user_id text, role text); ` +
      `insert into ${esquema}.user_roles select e.key, r from jsonb_each(${dolar(JSON.stringify(controle.papeis))}::jsonb) e(key, value), jsonb_array_elements_text(e.value) r; ` +
      `create function ${esquema}.auth_get_claims(token text) returns setof ${esquema}.claim language sql stable security definer set search_path = ${esquema} as ${dolar("select value from jsonb_each_text(" + dolar(JSON.stringify(controle.tokens)) + "::jsonb) where key = token")}; ` +
      `create function ${esquema}.rpc_consume(p_chave text, p_limite integer, p_janela_segundos integer) returns boolean language sql set search_path = ${esquema} as ${dolar("select public.consume_rate_limit(p_chave, p_limite, p_janela_segundos, to_timestamp(" + Number(controle.relogio) + "::double precision))")}; ` +
      `grant execute on all functions in schema ${esquema} to ${conta}`
  );
  if (!docs.ok) {
    await limpar(basePg, conta, esquema);
    throw new Error(`objetos do banco de apoio falharam: ${docs.saida}`);
  }

  const rpc = async (corpo: Record<string, unknown>): Promise<Response> => {
    if (controle.limitador === 'sem-banco') {
      return new Response(
        JSON.stringify({ code: 'PGRST202', message: 'Could not find the function public.consume_rate_limit' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }
    const chave = String(corpo.p_chave ?? '').replace(/'/g, "''");
    const limite = Number(corpo.p_limite);
    const janela = Number(corpo.p_janela_segundos);
    // A funcao consume_rate_limit so e executavel por service_role; a chamada roda na transacao com SET LOCAL ROLE + relogio fixo.
    const r = await rodar(
      basePg,
      null,
      `begin; set local role service_role; select public.consume_rate_limit('${chave}', ${limite}, ${janela}, to_timestamp(${Number(controle.relogio)}::double precision)); rollback;`
    );
    if (!r.ok) {
      return new Response(
        JSON.stringify({ code: 'P0001', message: r.saida.slice(0, 200) }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(r.saida === 't' ? 'true' : 'false', {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  // A mesma conta e schema tambem respondem pela conexao do app: e o que o
  // PostgREST real faz (anon/authenticated/service_role usam o mesmo schema).
  const conteudo = async (q: string): Promise<Response> => {
    const r = await rodar(basePg, conta, q);
    if (!r.ok) return json({ message: r.saida.slice(0, 300) }, 500);
    const [cab, ...resto] = r.saida.split(/\r?\n/);
    const status = Number(cab) || 200;
    return new Response(resto.join('\n'), {
      status,
      headers: { 'Content-Type': 'application/json', 'Content-Range': '0-0/0' },
    });
  };
  const json = (corpo: unknown, status = 200) =>
    new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });
  const arvore = async (req: Request, corpo: Record<string, unknown>): Promise<Response> => {
    const alvo = u.pathname.slice('/rest/v1/'.length);
    const filtros = [...u.searchParams.entries()].filter(([k]) => k !== 'select' && k !== 'order');
    const campos = Array.from(
      new Set(
        (u.searchParams.get('select') ?? '*')
          .split(',')
          .map((c) => c.replace(/\.(count|order)$/, '').trim())
          .filter((c) => /^[a-z_][a-z0-9_]*$/.test(c))
      )
    );
    let filtroSql = '';
    for (const [coluna, valor] of filtros) {
      if (!/^[a-z_][a-z0-9_]*$/.test(coluna)) continue;
      const m = /^(eq|neq|gt|gte|lt|lte|in|is)\.(.*)$/s.exec(valor);
      if (!m) continue;
      const v = decodeURIComponent(m[2]);
      const op = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=', is: 'is' }[m[1]];
      if (v === 'null' && m[1] === 'is') filtroSql += ` and t.${coluna} is null`;
      else if (m[1] === 'in') {
        const itens = (v.startsWith('(') ? v.slice(1, -1) : v).split(',').map((x) => dolar(x.replace(/^"|"$/g, ''))).join(', ');
        filtroSql += ` and t.${coluna} in (${itens})`;
      } else {
        const limpo = v.replace(/^"|"$/g, '');
        if (/^-?[0-9]+(\.[0-9]+)?$/.test(limpo) && m[1] !== 'eq') filtroSql += ` and t.${coluna} ${op} ${limpo}`;
        else filtroSql += ` and t.${coluna}::text ${op} ${dolar(limpo)}`;
      }
    }
    // Filtro que o apoio nao soube traduzir: melhor negar do que devolver linha a mais.
    const conhecidos = new Set(['select', 'order', 'limit', 'offset']);
    for (const [k] of u.searchParams) {
      if (!conhecidos.has(k) && !/^[a-z_][a-z0-9_]*$/.test(k)) return json({ message: 'filtro nao suportado' }, 400);
    }
    const campoAtual = (op: string): string => {
      if (op === 'POST') return 'json_build_object(' + campos.flatMap((c) => [dolar(c), `q.${c}`]).join(', ') + ')';
      if (op === 'PATCH') return campos.map((c) => `${c} = q.${c}`).join(', ');
      return '*' + (campos.length === 1 && campos[0] !== '*' ? '--' : '');
    };
    void campoAtual;
    const colunas = campos.includes('*') ? Object.keys(Object.fromEntries(corpo ? [[0, 0]] : [])).length === 0 ? 't' : 't' : 't';
    void colunas;
    const jsonT = (lista: string) => `json_build_object('role', t.role)`; // so user_roles por ora
    void jsonT;
    if (alvo === 'user_roles') {
      if (req.method === 'GET') {
        return conteudo(
          `select '200' union all select coalesce(json_agg(json_build_object('role', t.role) order by t.role), '[]'::json)::text from ${esquema}.user_roles t where true${filtroSql.replace(/(\bt)\.role/g, '$1.role')};`
        );
      }
      const lista = Array.isArray(corpo) ? corpo : [corpo];
      if (req.method === 'POST' && lista.length) {
        const linhas = lista.map((l) => `(select ${dolar(String(l.user_id ?? ''))}, ${dolar(String(l.role ?? ''))})`).join(', ');
        return conteudo(`insert into ${esquema}.user_roles(user_id, role) values ${linhas};`);
      }
      if (req.method === 'DELETE') {
        return conteudo(`delete from ${esquema}.user_roles t where true${filtroSql};`);
      }
      if (req.method === 'PATCH') {
        const sets = Object.keys(corpo).filter((k) => /^[a-z_][a-z0-9_]*$/.test(k)).map((k) => `${k} = ${dolar(String(corpo[k]))}`);
        return conteudo(`update ${esquema}.user_roles t set ${sets.join(', ') || 'role = role'} where true${filtroSql};`);
      }
    }
    return json({ code: 'PGRST205', message: `relacao ${alvo} fora do apoio` }, 404);
  };
  const handler = async (req: Request): Promise<Response> => {
    const u = new URL(req.url);
    const autorizacao = req.headers.get('Authorization') ?? '';
    const token = autorizacao.startsWith('Bearer ') ? autorizacao.slice(7).trim() : '';
    if (u.pathname === '/auth/v1/claims') {
      const r = await rodar(
        basePg,
        conta,
        `select coalesce((select sub from ${esquema}.auth_get_claims('${token.replace(/'/g, "''")}')), '')`
      );
      const sub = r.saida.trim();
      if (!sub) {
        return new Response(JSON.stringify({ msg: 'invalid JWT' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ claims: { sub, role: 'authenticated', email: `${sub}@exemplo.test` } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (u.pathname.startsWith('/rest/v1/') && u.pathname !== '/rest/v1/rpc/consume_rate_limit' && u.pathname !== '/rest/v1/rpc/consume_rate_limit_codigo') {
      const corpo = req.method === 'GET' || req.method === 'HEAD' || req.method === 'DELETE' ? {} : await req.json().catch(() => ({}));
      return await arvore(req, corpo as Record<string, unknown>);
    }
    if (u.pathname === '/rest/v1/rpc/consume_rate_limit') {
      const corpo = await req.json();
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
        analise = { plate: 'ABC1D23', confidence: 0.95, vehicleType: 'car', vehicleColor: 'prata', notes: 'stub' };
      } else if (sistema.includes('face detection')) {
        analise = { faces: [{ boundingBox: { x: 0.1, y: 0.2, width: 0.3, height: 0.4 }, confidence: 0.9 }] };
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

  const servidor = Deno.serve({ port: 0, hostname: '127.0.0.1', onListen: () => {} }, handler);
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
      await limpar(basePg, conta, esquema);
    },
  };
}

async function limpar(basePg: string, conta: string, esquema: string): Promise<void> {
  const r = await rodar(
    basePg,
    null,
    `drop schema if exists ${esquema} cascade; drop owned by ${conta}; drop role if exists ${conta}; delete from public.rate_limit_hits where chave like '%${conta}%'`
  );
  if (!r.ok) console.warn('limpeza do apoio falhou:', r.saida.slice(0, 200));
}
