#!/usr/bin/env node
/**
 * Mapa das migrations do repositorio contra o catalogo real do banco oficial (E094 / N-280).
 *
 * Cada arquivo de `supabase/migrations` e lido, os objetos que ele cria (tabelas, funcoes,
 * policies e jobs) sao extraidos e conferidos no catalogo de producao. O arquivo entra em uma
 * destas categorias:
 *
 *   aplicado    - todos os objetos existem e a versao esta em schema_migrations
 *   substituido - todos os objetos existem, mas a versao NAO esta registrada
 *                 (o schema veio por outro caminho; basta `migration repair`)
 *   parcial     - so parte dos objetos existe
 *   ausente     - nenhum objeto existe
 *   so-ddl      - o arquivo nao cria tabela/funcao/policy/job (grants, comentarios, dados)
 *                 e nao da para decidir por objeto: fica com o registro da versao
 *
 * Somente leitura: usa /database/query/read-only e nunca grava em schema_migrations.
 *
 *   SUPABASE_ACCESS_TOKEN=... node scripts/mapa-migrations.mjs
 *   SUPABASE_ACCESS_TOKEN=... node scripts/mapa-migrations.mjs --json
 *   node scripts/mapa-migrations.mjs --entrada resposta.json   (offline, sem token)
 *
 * Exit: 0 = mapa gerado; 2 = entrada invalida, consulta falhou ou nenhuma migration encontrada.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PASTA = path.join(RAIZ, 'supabase/migrations');
export const PROJETO_OFICIAL = 'pmzxbffnbenkmzpnbehb';

function API() {
  return `${(process.env.SUPABASE_API_URL || 'https://api.supabase.com').replace(/\/$/, '')}/v1/projects`;
}

const RE_TABELA =
  /\bcreate\s+(?:or\s+replace\s+)?(?:unlogged\s+)?table\s+(?:if\s+not\s+exists\s+)?([\w."]+)/gi;
const RE_FUNCAO = /\bcreate\s+(?:or\s+replace\s+)?function\s+([\w."]+)/gi;
const RE_POLICY = /\bcreate\s+policy\s+"?([\w ]+?)"?\s+on\s+([\w."]+)/gi;
const RE_CRON = /\bcron\.schedule\s*\([^)]*?'([\w-]+)'/gi;

const limpar = (nome) =>
  nome
    .replace(/"/g, '')
    .replace(/^public\./, '')
    .trim();

/** Extrai os objetos que um SQL de migration cria. */
export function extrairObjetos(sql) {
  const semComentario = sql.replace(/--[^\n]*/g, '');
  const tabelas = new Set();
  const funcoes = new Set();
  const policies = new Set();
  const jobs = new Set();
  for (const m of semComentario.matchAll(RE_TABELA)) tabelas.add(limpar(m[1]));
  for (const m of semComentario.matchAll(RE_FUNCAO)) funcoes.add(limpar(m[1]));
  for (const m of semComentario.matchAll(RE_POLICY))
    policies.add(`${limpar(m[2])}.${limpar(m[1])}`);
  for (const m of semComentario.matchAll(RE_CRON)) jobs.add(m[1]);
  return {
    tabelas: [...tabelas],
    funcoes: [...funcoes],
    policies: [...policies],
    jobs: [...jobs],
  };
}

/** Objetos de um arquivo divididos entre existentes e faltando. */
export function classificar(objetos, catalogo, versaoRegistrada, versao) {
  const faltando = {
    tabelas: objetos.tabelas.filter((t) => !catalogo.tabelas.has(t)),
    funcoes: objetos.funcoes.filter((f) => !catalogo.funcoes.has(f)),
    policies: objetos.policies.filter((p) => !catalogo.policies.has(p)),
    jobs: objetos.jobs.filter((j) => !catalogo.jobs.has(j)),
  };
  const total = Object.values(objetos).reduce((n, l) => n + l.length, 0);
  const ausentes = Object.values(faltando).reduce((n, l) => n + l.length, 0);

  let situacao;
  if (total === 0) situacao = 'so-ddl';
  else if (ausentes === 0) situacao = versaoRegistrada ? 'aplicado' : 'substituido';
  else if (ausentes === total) situacao = 'ausente';
  else situacao = 'parcial';

  return { versao, situacao, total_objetos: total, faltando };
}

async function consultar(sql, token) {
  const resp = await fetch(`${API()}/${PROJETO_OFICIAL}/database/query/read-only`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  if (!resp.ok) {
    throw new Error(`consulta falhou (${resp.status}): ${(await resp.text()).slice(0, 300)}`);
  }
  return resp.json();
}

const SQL_CATALOGO = `
  select 'tabela' as tipo, table_name as nome, null::text as extra
    from information_schema.tables
   where table_schema = 'public' and table_type = 'BASE TABLE'
  union all
  select 'funcao', p.proname, n.nspname
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
  union all
  select 'policy', pol.polname, c.relname
    from pg_policy pol join pg_class c on c.oid = pol.polrelid
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
  union all
  select 'job', jobname::text, null::text from cron.job
`;

export function montarCatalogo(linhas) {
  const catalogo = { tabelas: new Set(), funcoes: new Set(), policies: new Set(), jobs: new Set() };
  for (const l of linhas) {
    if (l.tipo === 'tabela') catalogo.tabelas.add(l.nome);
    else if (l.tipo === 'funcao') catalogo.funcoes.add(l.nome);
    else if (l.tipo === 'policy') catalogo.policies.add(`${l.extra}.${l.nome}`);
    else if (l.tipo === 'job') catalogo.jobs.add(l.nome);
  }
  return catalogo;
}

async function lerVersoes(token, entrada) {
  if (entrada) {
    const bruto = JSON.parse(fs.readFileSync(entrada, 'utf8'));
    const linhas = Array.isArray(bruto) ? bruto : (bruto.rows ?? bruto.result ?? []);
    return new Set(linhas.map((l) => String(l.version ?? l)));
  }
  const linhas = await consultar(
    'select version from supabase_migrations.schema_migrations order by version',
    token
  );
  return new Set(linhas.map((l) => String(l.version)));
}

function versaoDoArquivo(arquivo) {
  return arquivo.split('_')[0];
}

export async function gerarMapa({
  raiz = RAIZ,
  token = process.env.SUPABASE_ACCESS_TOKEN,
  entrada = null,
} = {}) {
  const pasta = path.join(raiz, 'supabase/migrations');
  const arquivos = fs
    .readdirSync(pasta)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  if (arquivos.length === 0) throw new Error('nenhuma migration encontrada');

  let catalogo;
  let versoes;
  if (entrada) {
    versoes = await lerVersoes(token, entrada);
    catalogo = montarCatalogo([]);
  } else {
    if (!token) throw new Error('SUPABASE_ACCESS_TOKEN ausente (ou use --entrada)');
    catalogo = montarCatalogo(await consultar(SQL_CATALOGO, token));
    versoes = await lerVersoes(token, null);
  }

  const mapa = arquivos.map((arquivo) => {
    const sql = fs.readFileSync(path.join(pasta, arquivo), 'utf8');
    const objetos = entrada
      ? { tabelas: [], funcoes: [], policies: [], jobs: [] }
      : extrairObjetos(sql);
    const versao = versaoDoArquivo(arquivo);
    return { arquivo, ...classificar(objetos, catalogo, versoes.has(versao), versao) };
  });

  const semClassificacao = mapa.filter((m) => !m.situacao).length;
  const versoesNoRepo = new Set(arquivos.map(versaoDoArquivo));
  const repetidas = arquivos
    .map(versaoDoArquivo)
    .filter((v, i, lista) => lista.indexOf(v) !== i)
    .filter((v, i, lista) => lista.indexOf(v) === i);
  const semArquivo = [...versoes].filter((v) => !versoesNoRepo.has(v)).sort();

  const resumo = mapa.reduce((acc, m) => {
    acc[m.situacao] = (acc[m.situacao] ?? 0) + 1;
    return acc;
  }, {});

  return {
    total_repo: arquivos.length,
    total_producao: versoes.size,
    sem_classificacao: semClassificacao,
    resumo,
    versoes_repetidas: repetidas,
    versoes_em_producao_sem_arquivo: semArquivo,
    repair_proposto: mapa.filter((m) => m.situacao === 'substituido').map((m) => m.versao),
    arquivos: mapa,
  };
}

const ePrincipal =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ePrincipal) {
  const args = process.argv.slice(2);
  const entradaIdx = args.indexOf('--entrada');
  const entrada = entradaIdx >= 0 ? args[entradaIdx + 1] : null;
  try {
    const mapa = await gerarMapa({ entrada });
    if (args.includes('--json')) {
      process.stdout.write(`${JSON.stringify(mapa, null, 2)}\n`);
    } else {
      console.log(`arquivos no repositorio: ${mapa.total_repo}`);
      console.log(`versoes em producao:     ${mapa.total_producao}`);
      console.log(`sem classificacao:       ${mapa.sem_classificacao}`);
      for (const [sit, n] of Object.entries(mapa.resumo)) console.log(`  ${sit.padEnd(12)} ${n}`);
      if (mapa.versoes_repetidas.length)
        console.log(`versoes repetidas: ${mapa.versoes_repetidas.join(', ')}`);
      if (mapa.versoes_em_producao_sem_arquivo.length)
        console.log(`em producao sem arquivo: ${mapa.versoes_em_producao_sem_arquivo.join(', ')}`);
      const parciais = mapa.arquivos.filter((a) => a.situacao === 'parcial');
      if (parciais.length) {
        console.log(`\nparciais (${parciais.length}):`);
        for (const p of parciais.slice(0, 15)) console.log(`  ${p.arquivo}`);
      }
    }
    process.exit(mapa.sem_classificacao === 0 ? 0 : 2);
  } catch (err) {
    console.error(`erro: ${err.message}`);
    process.exit(2);
  }
}
