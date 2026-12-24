#!/usr/bin/env node
/**
 * Gate da ponte cron ? edge: toda funcao com codigo no repo tem de responder em
 * producao.
 *
 * O risco que este gate cobre: o pg_cron conta sucesso quando o `net.http_post`
 * e despachado, mesmo que a resposta seja 404. Um job pode apontar para uma
 * funcao que nunca foi publicada e `cron.job_run_details` continua mostrando
 * zero falhas. Medido em 2026-12-13: 126 respostas 404 por hora (3.024 por dia)
 * contra 1.969 respostas 200 na mesma janela, com 485 execucoes `succeeded` e
 * nenhuma falha registrada pelo pg_cron.
 *
 * Discriminador: funcao inexistente devolve 404 com `"code":"NOT_FOUND"` no
 * corpo; funcao publicada devolve 400/401/403/405/500 (chegou no handler e
 * recusou o payload). Por isso a classificacao olha o status E o corpo.
 *
 * Uso:
 *   npm run db:check:edge-deployed
 *   npm run db:check:edge-deployed -- --json
 *   SUPABASE_URL=... SUPABASE_ANON_KEY=... npm run db:check:edge-deployed
 *
 * Saida: exit 1 se alguma funcao do repo estiver ausente em producao; exit 2 se
 * nao houver como medir (sem URL/chave, erro de rede, timeout). Erro de medicao
 * nunca vira "ok".
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'supabase/functions';
const SKIP = new Set(['_shared']);
const TIMEOUT_MS = 15000;

function readEnvFile(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line.trim());
    if (!m) continue;
    out[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
  }
  return out;
}

const fileEnv = readEnvFile('.env.production');
const url = (process.env.SUPABASE_URL || fileEnv.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const key =
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  fileEnv.VITE_SUPABASE_PUBLISHABLE_KEY ||
  '';

const asJson = process.argv.includes('--json');

if (!url || !key) {
  console.error(
    '[edge-deployed] sem URL/chave do projeto: defina SUPABASE_URL e SUPABASE_ANON_KEY'
  );
  process.exit(2);
}

if (!existsSync(ROOT)) {
  console.error(`[edge-deployed] pasta ${ROOT} ausente`);
  process.exit(2);
}

const names = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !SKIP.has(d.name))
  .map((d) => d.name)
  .sort();

const results = [];
for (const name of names) {
  const probe = join(ROOT, name, 'index.ts');
  if (!existsSync(probe)) {
    results.push({ name, status: 'sem-index', detail: 'diretorio sem index.ts' });
    continue;
  }
  let res;
  try {
    res = await fetch(`${url}/functions/v1/${name}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    results.push({ name, status: 'medicao-falhou', detail: String(err?.message || err) });
    continue;
  }
  const body = await res.text().catch(() => '');
  const notFound = res.status === 404 && /"?code"?\s*:\s*"?NOT_FOUND"?/.test(body);
  results.push({
    name,
    status: notFound ? 'ausente' : 'publicada',
    detail: `${res.status}`,
  });
}

const ausentes = results.filter((r) => r.status === 'ausente' || r.status === 'sem-index');
const semMedida = results.filter((r) => r.status === 'medicao-falhou');

if (asJson) {
  console.log(JSON.stringify({ url, total: results.length, ausentes, semMedida }, null, 2));
} else {
  const bar = '-'.repeat(58);
  console.log(bar);
  console.log(` VIS\u00c3O \u00b7 ${results.length} funcoes no repo \u00b7 ${url}`);
  console.log(bar);
  for (const r of ausentes) console.log(` AUSENTE  ${r.name.padEnd(34)} ${r.detail}`);
  for (const r of semMedida) console.log(` ERRO     ${r.name.padEnd(34)} ${r.detail}`);
  console.log(bar);
  console.log(
    ` publicadas=${results.length - ausentes.length - semMedida.length} ausentes=${ausentes.length} erro=${semMedida.length}`
  );
}

if (semMedida.length) process.exit(2);
process.exit(ausentes.length ? 1 : 0);
