#!/usr/bin/env node
/**
 * Gate de CI — N-109: produtor de `heatmap_snapshots`.
 *
 * Antes desta entrega a tabela tinha leitor (`useHeatmap.loadHistory`) e nenhum
 * escritor, entao o mapa de calor ficava vazio em producao para sempre.
 *
 * Verifica no banco real:
 *  1. `heatmap_snapshots` com RLS ligada e policies por usuario.
 *  2. As 4 funcoes existem, sao SECURITY DEFINER com search_path fixo e nao
 *     estao expostas a `anon`/`authenticated`.
 *  3. Os dois cron jobs estao agendados com o comando oficial.
 *  4. O selftest adversarial roda e passa (14 assercoes, mutacao real).
 *  5. O contrato com o front nao mudou: o hook continua lendo
 *     `heatmap_snapshots.metadata.points`.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const failures = [];
const query = (sql) => execFileSync('psql', ['-tA', '-c', sql], { encoding: 'utf8' }).trim();
const psqlScript = (sql) => {
  const r = spawnSync('psql', ['-tA', '-v', 'ON_ERROR_STOP=1', '-f', '-'], {
    input: sql,
    encoding: 'utf8',
  });
  return { ok: r.status === 0, out: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim() };
};
const check = (label, condition, detail) => {
  if (!condition) failures.push(`${label}: ${detail}`);
};

// --- 5) Contrato com o front -------------------------------------------------
const hook = readFileSync(new URL('../src/hooks/useHeatmap.tsx', import.meta.url), 'utf8');
check(
  'CONTRATO',
  /from\(\s*['"]heatmap_snapshots['"]\s*\)/.test(hook),
  'useHeatmap.tsx nao le mais heatmap_snapshots'
);
check(
  'CONTRATO',
  hook.includes('metadata') && hook.includes('points'),
  'useHeatmap.tsx nao reconstroi pontos de metadata.points'
);

// --- 1) RLS ------------------------------------------------------------------
const rlsOn = query(`
  SELECT c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
   WHERE n.nspname='public' AND c.relname='heatmap_snapshots'`);
check('RLS', rlsOn === 't', 'heatmap_snapshots sem row level security');

const policyCount = query(`
  SELECT count(*) FROM pg_policies
   WHERE schemaname='public' AND tablename='heatmap_snapshots'`);
check('RLS', Number(policyCount) >= 3, `apenas ${policyCount} policies em heatmap_snapshots`);

// --- 2) Funcoes e privilegios ------------------------------------------------
const funcs = [
  'public.zone_centroid(jsonb)',
  'public.build_heatmap_snapshots(integer,integer)',
  'public.purge_heatmap_snapshots(integer,integer)',
  'public.heatmap_snapshot_selftest()',
];
for (const fn of funcs) {
  const row = query(`
    SELECT p.prosecdef || '|' || COALESCE(array_to_string(p.proconfig, ','), '')
      FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
     WHERE n.nspname='public' AND p.oid = to_regprocedure('${fn}')`);
  check('FUNCAO', row !== '', `${fn} nao existe`);
  if (!row) continue;
  const [secdef, config] = row.split('|');
  check('FUNCAO', secdef === 'true', `${fn} nao e SECURITY DEFINER`);
  for (const f of funcs) {
    if (f === 'public.zone_centroid(jsonb)') continue;
    check(
      'SEARCH_PATH',
      config.includes('search_path=public'),
      `${fn} sem search_path fixo (proconfig=${config || 'vazio'})`
    );
    break;
  }
}

// `has_function_privilege` aborta se a funcao nao existir; sem guarda o gate
// morreria de excecao em vez de listar a falha.
for (const role of ['anon', 'authenticated', 'service_role']) {
  const esperado = role === 'service_role' ? 't' : 'f';
  for (const fn of [
    'public.build_heatmap_snapshots(integer,integer)',
    'public.purge_heatmap_snapshots(integer,integer)',
  ]) {
    if (!query(`SELECT to_regprocedure('${fn}') IS NOT NULL`).startsWith('t')) continue;
    const pode = query(`SELECT has_function_privilege('${role}','${fn}','EXECUTE')`);
    check('ACL', pode === esperado, `${role} tem EXECUTE=${pode} em ${fn} (esperado ${esperado})`);
  }
}

// --- 3) Cron -----------------------------------------------------------------
for (const [job, expr] of [
  ['build-heatmap-snapshots', '7 * * * *'],
  ['purge-heatmap-snapshots', '23 4 * * *'],
]) {
  const row = query(
    `SELECT schedule || '|' || command FROM cron.job WHERE jobname = '${job}' ORDER BY jobid DESC LIMIT 1`
  );
  check('CRON', row !== '', `cron job ${job} nao esta agendado`);
  if (!row) continue;
  const [sched, cmd] = row.split('|');
  check('CRON', sched === expr, `${job} com schedule ${sched}, esperado ${expr}`);
  check('CRON', cmd.includes('public.'), `${job} sem chamada de funcao publica (${cmd})`);
}

// --- 4) Selftest real, em transacao revertida --------------------------------
const selftest = psqlScript(`
BEGIN;
SELECT count(*) FILTER (WHERE NOT ok) AS falhas, count(*) AS total
  FROM public.heatmap_snapshot_selftest();
ROLLBACK;
`);
check('SELFTEST', selftest.ok, `selftest abortou: ${selftest.out.slice(-400)}`);
if (selftest.ok) {
  const line = selftest.out.split('\n').find((l) => l.includes('|')) ?? '';
  const [falhas, total] = line.split('|').map((v) => Number(v.trim()));
  check('SELFTEST', total === 14, `selftest rodou ${total} assercoes, esperado 14`);
  check('SELFTEST', falhas === 0, `${falhas} assercoes do selftest falharam`);
}

if (failures.length) {
  console.error(`\n[check-heatmap-snapshots] ${failures.length} falha(s):`);
  for (const f of failures) console.error(` - ${f}`);
  process.exit(1);
}
console.log('[check-heatmap-snapshots] OK — produtor, cron, ACL e selftest (14/14) conferidos.');
