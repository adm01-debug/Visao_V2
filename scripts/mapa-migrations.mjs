#!/usr/bin/env node
/**
 * Mapa de migrations: compara o que cada arquivo de supabase/migrations/ cria
 * com o que existe de fato no banco de producao.
 *
 * Somente leitura: faz apenas SELECT no catalogo (pg_class, pg_proc, pg_policies,
 * cron.job). Nunca grava em schema_migrations.
 *
 * Uso:
 *   node scripts/mapa-migrations.mjs           # resumo legivel
 *   node scripts/mapa-migrations.mjs --json    # saida JSON completa
 *   node scripts/mapa-migrations.mjs --md      # documento docs/estado/17-MAPA-MIGRATIONS.md
 *
 * Variaveis: SUPABASE_ACCESS_TOKEN (ou ~/.supabase/access-token), VISAO_PROJECT_REF
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MIGRATIONS_DIR = join(ROOT, 'supabase', 'migrations');
const PROJECT_REF = process.env.VISAO_PROJECT_REF || 'pmzxbffnbenkmzpnbehb';
const JSON_ONLY = process.argv.includes('--json');
const MD = process.argv.includes('--md');

function token() {
  if (process.env.SUPABASE_ACCESS_TOKEN) return process.env.SUPABASE_ACCESS_TOKEN.trim();
  return readFileSync(join(homedir(), '.supabase', 'access-token'), 'utf8').trim();
}

async function sql(query) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`SQL falhou (${res.status}): ${JSON.stringify(body).slice(0, 300)}`);
  return body;
}

// Palavras que aparecem depois de CREATE ... mas nao sao nome de objeto
// (EXECUTE FUNCTION, POLICY ... TO public, etc.).
const NOT_A_NAME = new Set([
  'to',
  'for',
  'on',
  'using',
  'with',
  'as',
  'or',
  'and',
  'not',
  'if',
  'exists',
  'concurrently',
  'public',
  'authenticated',
  'anon',
  'service_role',
  'all',
  'select',
  'insert',
  'update',
  'delete',
]);

/** Objetos que um arquivo declara criar. */
function objectsOf(text) {
  const tables = new Set();
  const functions = new Set();
  const policies = new Map(); // policy -> tabela
  const jobs = new Set();
  const clean = (v) =>
    v
      .replace(/^public\./, '')
      .replace(/^"(.*)"$/, '$1')
      .replace(/"/g, '')
      .trim()
      .toLowerCase();

  let m;
  const tableRe =
    /\bcreate\s+(?:or\s+replace\s+)?(?:table|view|materialized\s+view)\s+(?:if\s+not\s+exists\s+)?([a-zA-Z0-9_."]+)/gi;
  while ((m = tableRe.exec(text)) !== null) {
    const n = clean(m[1]);
    if (!NOT_A_NAME.has(n)) tables.add(n);
  }
  const fnRe =
    /\bcreate\s+(?:or\s+replace\s+)?function\s+(?:[a-zA-Z0-9_."]+\.)?([a-zA-Z0-9_"]+)\s*\(/gi;
  while ((m = fnRe.exec(text)) !== null) {
    const n = clean(m[1]);
    if (!NOT_A_NAME.has(n)) functions.add(n);
  }
  // `on <schema>.<tabela>` — o schema faz parte da chave em pg_policies.
  // Formas vistas: `on users`, `on public.users`, `on storage.objects`.
  const polRe =
    /\bcreate\s+policy\s+(?:"([^"]+)"|([a-zA-Z0-9_]+))\s+on\s+((?:[a-zA-Z0-9_]+\.)?(?:"[^"]+"|[a-zA-Z0-9_]+))/gi;
  while ((m = polRe.exec(text)) !== null) {
    const pol = (m[1] ?? m[2]).toLowerCase();
    const target = m[3].replace(/"/g, '').toLowerCase();
    const parts = target.split('.');
    // Sem qualificacao o schema e `public`. Com duas partes ja esta qualificado;
    // tres partes (`public.public.users`) sao reduzidas ao par final.
    const schema = parts.length >= 2 ? parts[parts.length - 2] : 'public';
    const tbl = parts[parts.length - 1];
    policies.set(pol, `${schema}.${tbl}`);
  }
  // So `cron.schedule(` cria job; `cron.unschedule` e `cron.alter_job` mexem no que ja existe.
  const jobRe = /\bcron\.schedule\s*\(\s*'([^']+)'/gi;
  while ((m = jobRe.exec(text)) !== null) {
    const before = text.slice(Math.max(0, m.index - 12), m.index).toLowerCase();
    if (before.includes('unschedule')) continue;
    // `cron.schedule` dentro de comentario (`--` ate o fim da linha) nao conta.
    const lineStart = text.lastIndexOf('\n', m.index) + 1;
    if (text.slice(lineStart, m.index).includes('--')) continue;
    jobs.add(m[1].toLowerCase());
  }

  return { tables, functions, policies, jobs };
}

async function catalog() {
  const [tables, funcs, policies, jobs] = await Promise.all([
    sql(
      `select c.relname as name from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','v','m','p','f');`
    ),
    sql(
      `select p.proname as name from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','storage');`
    ),
    sql(`select schemaname||'.'||tablename||'.'||policyname as name from pg_policies;`),
    sql(`select jobname as name from cron.job;`).catch(() => []),
  ]);
  const low = (rows) => new Set(rows.map((r) => String(r.name).toLowerCase()));
  return { tables: low(tables), functions: low(funcs), policies: low(policies), jobs: low(jobs) };
}

function classify(decl, have) {
  const total = decl.tables.size + decl.functions.size + decl.policies.size + decl.jobs.size;
  if (total === 0) return { status: 'sem-objeto', total: 0, missing: 0, details: [] };
  const details = [];
  for (const [kind, set, bucket] of [
    ['tabela', decl.tables, have.tables],
    ['funcao', decl.functions, have.functions],
    ['job', decl.jobs, have.jobs],
  ]) {
    for (const name of set) if (!bucket.has(name)) details.push(`${kind}:${name}`);
  }
  for (const [pol, tbl] of decl.policies) {
    if (!have.policies.has(`${tbl}.${pol}`)) details.push(`policy:${tbl}.${pol}`);
  }
  const missing = details.length;
  const status = missing === 0 ? 'aplicado' : missing === total ? 'ausente' : 'parcial';
  return { status, total, missing, details };
}

async function main() {
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  const have = await catalog();

  const byVersion = new Map();
  for (const f of files) {
    const v = f.split('_')[0];
    if (!byVersion.has(v)) byVersion.set(v, []);
    byVersion.get(v).push(f);
  }
  const duplicates = [...byVersion].filter(([, list]) => list.length > 1);
  const superseded = new Set();
  for (const [, list] of duplicates) list.slice(0, -1).forEach((f) => superseded.add(f));

  const rows = [];
  for (const f of files) {
    const decl = objectsOf(readFileSync(join(MIGRATIONS_DIR, f), 'utf8'));
    const r = classify(decl, have);
    const version = f.split('_')[0];
    const status = superseded.has(f) && r.status === 'aplicado' ? 'substituido' : r.status;
    rows.push({
      file: f,
      version,
      status,
      objects: r.total,
      missing: r.missing,
      details: r.details.slice(0, 6),
      duplicate_count: byVersion.get(version).length,
      superseded: superseded.has(f),
    });
  }

  const summary = {};
  for (const r of rows) summary[r.status] = (summary[r.status] ?? 0) + 1;
  const out = {
    total: rows.length,
    project: PROJECT_REF,
    generated_at: new Date().toISOString().slice(0, 10),
    summary,
    duplicates: duplicates.map(([v, list]) => ({ version: v, files: list })),
    rows,
  };

  if (JSON_ONLY) {
    console.log(JSON.stringify(out, null, 2));
    return;
  }
  if (MD) {
    writeFileSync(join(ROOT, 'docs', 'estado', '17-MAPA-MIGRATIONS.md'), renderMd(out), 'utf8');
    console.log(`docs/estado/17-MAPA-MIGRATIONS.md gravado (${rows.length} arquivos)`);
    return;
  }
  console.log(`migrations: ${rows.length} | projeto: ${PROJECT_REF}`);
  console.log(
    Object.entries(summary)
      .map(([k, v]) => `${k}=${v}`)
      .join('  ')
  );
  console.log(`versoes repetidas: ${duplicates.length}`);
  for (const [v, list] of duplicates) console.log(`  ${v}: ${list.length} arquivos`);
}

function renderMd(d) {
  const pct = (n) => ((n / d.total) * 100).toFixed(1) + '%';
  const L = [];
  L.push('# 17 — Mapa de migrations: repositorio x producao');
  L.push('');
  L.push(
    `Gerado por \`node scripts/mapa-migrations.mjs --md\` em **${d.generated_at}** contra o projeto \`${d.project}\`.`
  );
  L.push('');
  L.push(
    'O criterio **nao** e a linha em `schema_migrations`: e o objeto existir no catalogo do banco.'
  );
  L.push(
    'Cada arquivo e classificado pelo que ele cria (tabela, view, funcao, policy, job de cron) e pela'
  );
  L.push('resposta do catalogo de producao (`pg_class`, `pg_proc`, `pg_policies`, `cron.job`).');
  L.push('');
  L.push('## Resumo');
  L.push('');
  L.push('| Classificacao | Arquivos | % | O que significa |');
  L.push('| ------------- | -------- | - | --------------- |');
  const meaning = {
    aplicado: 'tudo o que o arquivo cria existe no banco',
    substituido: 'versao repetida, superada por outro arquivo da mesma versao',
    parcial: 'parte dos objetos existe — o arquivo foi aplicado pela metade ou por outro caminho',
    ausente: 'nenhum objeto do arquivo existe no banco',
    'sem-objeto':
      'o arquivo nao cria tabela, funcao, policy nem job (so ALTER, GRANT, COMMENT, INSERT)',
  };
  for (const [k, v] of Object.entries(d.summary).sort((a, b) => b[1] - a[1])) {
    L.push(`| **${k}** | ${v} | ${pct(v)} | ${meaning[k] ?? ''} |`);
  }
  L.push(`| **total** | **${d.total}** | 100% | |`);
  L.push('');
  L.push('## Versoes repetidas');
  L.push('');
  L.push(
    'O Supabase usa a versao (prefixo numerico) como chave; dois arquivos com a mesma versao sao um'
  );
  L.push(
    'problema de `db push`. A proposta e renomear os arquivos abaixo, mantendo o conteudo, para que a'
  );
  L.push('versao volte a ser unica.');
  L.push('');
  L.push('| Versao | Arquivos | Proposta |');
  L.push('| ------ | -------- | -------- |');
  for (const { version, files } of d.duplicates) {
    const prop = files
      .map((f, i) => (i === 0 ? f : `${f.replace(version, version + '01')}`))
      .join('<br>');
    L.push(`| \`${version}\` | ${files.map((f) => '`' + f + '`').join('<br>')} | ${prop} |`);
  }
  L.push('');
  const section = (title, status, note) => {
    const list = d.rows.filter((r) => r.status === status);
    if (!list.length) return;
    L.push(`## ${title} (${list.length})`);
    L.push('');
    if (note) {
      L.push(note);
      L.push('');
    }
    L.push('| Arquivo | Objetos | Faltando | Exemplos do que falta |');
    L.push('| ------- | ------- | -------- | --------------------- |');
    for (const r of list) {
      L.push(
        `| \`${r.file}\` | ${r.objects} | ${r.missing} | ${r.details.map((x) => '`' + x + '`').join(', ') || '—'} |`
      );
    }
    L.push('');
  };
  section(
    'Ausentes — nenhum objeto existe',
    'ausente',
    'Estes arquivos **nao** valem em producao. Cada um precisa de decisao propria antes de qualquer repair:'
  );
  section(
    'Parciais — parte dos objetos existe',
    'parcial',
    'Aplicados pela metade. **Nao** entram no repair: o repair aqui esconderia tabela ou funcao faltando.'
  );
  section(
    'Sem objeto comparavel',
    'sem-objeto',
    'Nao criam tabela, funcao, policy nem job. Para estes, a unica comparacao possivel e a linha em'
  );
  section('Aplicados', 'aplicado', 'Tudo o que o arquivo cria ja existe no banco.');
  section('Substituidos', 'substituido', 'Versao repetida superada.');
  L.push('## Lista de repair proposta');
  L.push('');
  const okRepair = d.rows.filter((r) => r.status === 'aplicado' || r.status === 'substituido');
  L.push(
    `Podem ser marcados como aplicados (${okRepair.length} arquivos) — o objeto existe, so o registro falta.`
  );
  L.push('Comando, **somente depois de aprovado**:');
  L.push('');
  L.push('```bash');
  L.push(`# conferir o que sobra antes`);
  L.push('supabase db push --dry-run');
  L.push('```');
  L.push('');
  L.push('**Nao entram no repair:** os `parcial` e os `ausente` acima.');
  L.push('');
  return L.join('\n');
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
