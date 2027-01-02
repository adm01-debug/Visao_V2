#!/usr/bin/env node
/**
 * check-migrations-ci (E220) — aplica TODAS as migrations do repo, do zero, num
 * Postgres temporario e reprova qualquer migration que falhe.
 *
 * Diferente de `check-migrations-from-scratch.mjs` (relatorio, tolera limite de
 * ambiente e ambiente ausente): aqui zero arquivo e falha, e nao existe
 * "pulado" — qualquer erro reprova.
 *
 * Ambiente (preparado por este script, nunca por migration):
 * - o alvo e o banco `postgres` de um container descartavel. O Supabase Cloud
 *   tambem e um banco `postgres` com pg_cron/pg_net/supabase_vault instalados
 *   pela plataforma ANTES da primeira migration.
 * - pg_cron/pg_net/supabase_vault existem no banco `postgres`, mas pertencem ao
 *   schema `cron`/`net`/`vault`; a migration 20260712213501 tenta move-los para
 *   `extensions` e falha no banco de origem. Por isso as extensoes do banco sao
 *   removidas e regravadas com o schema real (o que producao tem).
 * - nenhuma migration e editada; o banco e recriado do zero a cada execucao.
 *
 *   PG_SCRATCH_URL=postgresql://supabase_admin:postgres@127.0.0.1:33927/postgres \
 *     node scripts/check-migrations-ci.mjs
 *
 * Saida: total de arquivos, total aplicado, e para cada falha o arquivo e o erro
 * (em ::error:: para aparecer no resumo do Actions). Exit 1 em qualquer falha.
 */
import { existsSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BOOTSTRAP_SQL, DIR_MIGRATIONS, psql, recusaAlvo, temPsql } from './lib-scratch-db.mjs';

const URL = process.env.PG_SCRATCH_URL;
const recusa = recusaAlvo(URL);
if (recusa) {
  console.error('::error::check-migrations-ci: ' + recusa);
  process.exit(1);
}
if (!temPsql()) {
  console.error(
    '::error::check-migrations-ci: psql nao encontrado no PATH — sem ele nao ha medicao.'
  );
  process.exit(1);
}
if (!/\/postgres(\?|$)/.test(URL)) {
  console.error(
    '::error::check-migrations-ci: PG_SCRATCH_URL precisa apontar para o banco postgres do container temporario (ex.: postgresql://supabase_admin:postgres@127.0.0.1:5432/postgres).'
  );
  process.exit(1);
}

if (!existsSync(DIR_MIGRATIONS)) {
  console.error(
    '::error::check-migrations-ci: pasta ' +
      DIR_MIGRATIONS +
      ' nao existe — zero migrations nao e sucesso.'
  );
  process.exit(1);
}
const arquivos = readdirSync(DIR_MIGRATIONS)
  .filter((f) => f.endsWith('.sql'))
  .sort();
if (arquivos.length === 0) {
  console.error(
    '::error::check-migrations-ci: nenhum .sql em ' +
      DIR_MIGRATIONS +
      ' — zero migrations nao e sucesso.'
  );
  process.exit(1);
}

const tmp = mkdtempSync(join(tmpdir(), 'migr-ci-'));
const artefatos = join(tmp, 'artefatos.sql');
const bootstrap = join(tmp, 'bootstrap.sql');

// 1) O banco postgres da imagem vem limpo: public sem tabela de projeto. So
// confere public (cron/net/vault sao da extensao da plataforma e morrem no
// passo 2). Se ja houver tabela de projeto, o alvo nao e um container novo:
// recusa em vez de rodar em banco sujo.
const sujeira = psql(URL, [
  '-tAc',
  "select count(*) from information_schema.tables where table_schema = 'public'",
]);
if (!sujeira.ok) {
  console.error('::error::check-migrations-ci: nao consegui ler o alvo — ' + sujeira.erro);
  process.exit(1);
}
if (Number.parseInt(sujeira.saida.trim(), 10) > 0) {
  console.error(
    '::error::check-migrations-ci: o alvo ja tem tabelas de projeto em public — ele nao e um container novo; rode contra um Postgres temporario recem-criado.'
  );
  process.exit(1);
}

// 2) Ambiente da plataforma: remover as extensoes do banco postgres e reinstalar
// como producao as serve (pg_cron em cron, pg_net em net, supabase_vault em
// vault; pgcrypto/uuid-ossp/pg_trgm em extensions; pg_stat_statements).
const extensoes = psql(URL, [
  '-tAc',
  "select extname from pg_extension where extname not in ('plpgsql') order by 1",
]);
if (!extensoes.ok) {
  console.error('::error::check-migrations-ci: nao consegui listar extensoes — ' + extensoes.erro);
  process.exit(1);
}
const removidas = extensoes.saida
  .trim()
  .split('\n')
  .filter(Boolean)
  .map((e) => e.trim());
const extensoesSql = [
  ...removidas.map((e) => 'drop extension if exists "' + e + '" cascade;'),
  'create extension if not exists pgcrypto with schema extensions;',
  'create extension if not exists "uuid-ossp" with schema extensions;',
  'create extension if not exists pg_trgm with schema extensions;',
  // pg_cron/pg_net sao non-relocatable: o CREATE EXTENSION recusa schema
  // explicito quando o schema ja existe. Sem 'with schema', a extensao cai no
  // schema de instalacao dela (pg_catalog para pg_cron, public para pg_net) e
  // as tabelas/funcoes vao para cron/net — igual ao banco postgres da imagem.
  'create extension if not exists pg_cron;',
  'create extension if not exists pg_net;',
  'create extension if not exists supabase_vault with schema vault;',
  'create extension if not exists pg_stat_statements with schema extensions;',
].join('\n');
writeFileSync(artefatos, extensoesSql + '\n');

const enxuga = psql(URL, ['-v', 'ON_ERROR_STOP=1', '-f', artefatos]);
if (!enxuga.ok) {
  console.error('::error::check-migrations-ci: preparo do ambiente falhou — ' + enxuga.erro);
  process.exit(1);
}

// 3) BOOTSTRAP da plataforma (schemas, roles, auth.users/storage, tabelas de
// supabase_migrations) sem os dubles de cron/net — aqui sao reais.
writeFileSync(bootstrap, BOOTSTRAP_SQL(false));
const boot = psql(URL, ['-f', bootstrap]);
if (!boot.ok) {
  console.error('::error::check-migrations-ci: bootstrap falhou — ' + boot.erro);
  process.exit(1);
}

// 4) Migrations em ordem lexica, parando na primeira que falhar.
const falhas = [];
let aplicadas = 0;
for (const f of arquivos) {
  const r = psql(URL, ['-f', join(DIR_MIGRATIONS, f)]);
  if (r.ok) {
    aplicadas += 1;
    continue;
  }
  falhas.push({ arquivo: f, erro: r.erro });
  break;
}

const total = arquivos.length;
console.log(
  'Migrations aplicadas: ' + aplicadas + ' de ' + total + ' arquivos (Postgres temporario).'
);
for (const f of falhas) {
  console.error(
    '::error file=' +
      DIR_MIGRATIONS +
      '/' +
      f.arquivo +
      '::migration falhou: ' +
      f.arquivo +
      ' — ' +
      f.erro
  );
}
if (falhas.length > 0) {
  console.error('FALHOU: ' + falhas[0].arquivo + ' — ' + falhas[0].erro);
  process.exit(1);
}
if (aplicadas !== total) {
  console.error('FALHOU: aplicadas ' + aplicadas + ' diferem de ' + total + ' arquivos.');
  process.exit(1);
}
console.log('OK: ' + aplicadas + ' de ' + total + ' migrations aplicadas do zero.');
