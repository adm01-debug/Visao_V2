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
  /** Respostas do provedor de visao ainda por chamar (fila; vazia = padrao). */
  provedor: number;
  chamadasAoProvedor: number;
  /** Modo do limite: banco real (descartavel) ou memoria (RPC indisponivel). */
  limitador?: 'banco' | 'sem-banco';
}

export interface Servico {
  url: string;
  controle: Controle;
  parar(): Promise<void>;
}

const RESPOSTA_PADRAO = {
  choices: [{ message: { content: JSON.stringify({ summary: 'stub', people_count: 1 }) } }],
};

function conexao(basePg: string): { host: string; port: string; user: string; db: string } {
  const u = new URL(basePg);
  return {
    host: u.hostname,
    port: u.port || '5432',
    user: decodeURIComponent(u.username),
    db: decodeURIComponent(u.pathname.replace(/^\//, '')) || 'postgres',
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
    provedor: 0,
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
      `grant create, usage on schema ${esquema} to ${conta}; ` +
      `grant select on public.user_roles to ${conta}`
  );
  if (!preparo.ok) throw new Error(`preparo do banco de apoio falhou: ${preparo.saida}`);

  const docs = await rodar(
    basePg,
    conta,
    `create type ${esquema}.claim as (sub text); ` +
      `create table ${esquema}.user_roles (user_id text, role text); ` +
      `insert into ${esquema}.user_roles select u, r from jsonb_each_text($${JSON.stringify(controle.papeis)}$$::jsonb) e(u, arr), jsonb_array_elements_text(e.arr::jsonb) r; ` +
      `create function ${esquema}.auth_get_claims(token text) returns setof ${esquema}.claim language sql stable security definer set search_path = ${esquema} as $$ select c.sub from jsonb_each_text($${JSON.stringify(controle.tokens)}$$::jsonb) e(tok, sub), lateral (select e.sub as sub) c where e.tok = token $$; ` +
      `create function ${esquema}.rpc_consume(p_chave text, p_limite integer, p_janela_segundos integer) returns boolean language sql security definer set search_path = ${esquema} as $$ select public.consume_rate_limit(p_chave, p_limite, p_janela_segundos, to_timestamp(${Number(controle.relogio)}::double precision)) $$; ` +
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
    const r = await rodar(basePg, conta, `select ${esquema}.rpc_consume('${chave}', ${limite}, ${janela})`);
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
    if (u.pathname === '/rest/v1/user_roles') {
      const pedido = u.searchParams.get('user_id') ?? '';
      const filtro = pedido.startsWith('eq.') ? pedido.slice(3) : pedido;
      const sub = decodeURIComponent(filtro).replace(/'/g, "''");
      const r = await rodar(
        basePg,
        conta,
        `select coalesce(json_agg(json_build_object('role', role)), '[]'::json) from ${esquema}.user_roles where user_id = '${sub}'`
      );
      if (!r.ok) {
        return new Response(JSON.stringify({ message: r.saida.slice(0, 200) }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(r.saida, { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (u.pathname === '/rest/v1/rpc/consume_rate_limit') {
      const corpo = await req.json();
      return rpc(corpo as Record<string, unknown>);
    }
    if (u.pathname === '/visao/chat/completions') {
      controle.chamadasAoProvedor++;
      if (controle.provedor > 0) {
        controle.provedor--;
        return new Response(JSON.stringify(RESPOSTA_PADRAO), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(
        JSON.stringify({ choices: [{ message: { content: JSON.stringify({ summary: 'stub', faces: [], matched: true, similarity: 0.9, confidence: 90 }) } }] }),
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
