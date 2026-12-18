#!/usr/bin/env node
/**
 * check-migrations-from-scratch — aplica TODAS as migrations em ordem lexica num
 * Postgres descartavel e relata o que falha.
 *
 * Por que existe: migration no repo nao e schema aplicado. Em 2026-12-18 havia 466
 * arquivos em `supabase/migrations/` e 52 linhas em `supabase_migrations.schema_migrations`
 * na producao. Producao foi construida aos poucos; um ambiente novo (recuperacao de
 * desastre, preview do Supabase, onboarding) aplica os arquivos do zero e topa com
 * ordenacao e objetos duplicados que a producao nunca viu.
 *
 * Nao toca em producao: exige uma URL de Postgres descartavel.
 *
 *   PG_SCRATCH_URL=postgres://postgres@127.0.0.1:55432/postgres \
 *     node scripts/check-migrations-from-scratch.mjs
 *
 * Opcoes:
 *   --max-falhas=N   falha o processo se houver mais de N migrations com erro
 *                    (padrao: so relata, sai 0). Use para travar regressao.
 *   --json           imprime o relatorio em JSON.
 *
 * Sem `psql` no PATH ou sem PG_SCRATCH_URL, sai 0 com aviso: o gate nao pode
 * reprovar por falta de ambiente.
 */
import { execFileSync, execSync } from 'node:child_process';
import { readdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const DIR = 'supabase/migrations';
const args = process.argv.slice(2);
const comoJson = args.includes('--json');
const maxFalhas = (() => {
  const a = args.find((x) => x.startsWith('--max-falhas='));
  return a ? Number.parseInt(a.split('=')[1], 10) : null;
})();

const url = process.env.PG_SCRATCH_URL;
if (!url) {
  console.log('check-migrations-from-scratch: PG_SCRATCH_URL ausente — pulando (nao reprova).');
  process.exit(0);
}
try {
  execSync('command -v psql', { stdio: 'ignore' });
} catch {
  console.log(
    'check-migrations-from-scratch: psql nao encontrado no PATH — pulando (nao reprova).'
  );
  process.exit(0);
}

/** Ambiente que o Supabase Cloud ja oferece antes da 1a migration do projeto. */
const BOOTSTRAP = `
create schema if not exists extensions;
-- No Supabase Cloud pgcrypto e uuid-ossp moram em \`extensions\`, nao em \`public\`:
-- as migrations chamam \`extensions.digest(...)\` e \`extensions.gen_random_bytes(...)\`.
-- Criar a extensao antes em \`public\` tornava o segundo CREATE um no-op e as
-- funcoes ficavam so em \`public\`, quebrando o replay.
create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;
create extension if not exists pg_trgm with schema extensions;
do $$ begin create role anon nologin noinherit; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin noinherit; exception when duplicate_object then null; end $$;
do $$ begin create role service_role nologin noinherit bypassrls; exception when duplicate_object then null; end $$;
do $$ begin create role authenticator noinherit login password 'x'; exception when duplicate_object then null; end $$;
do $$ begin create role supabase_admin superuser login password 'x'; exception when duplicate_object then null; end $$;
do $$ begin create role supabase_auth_admin login password 'x'; exception when duplicate_object then null; end $$;
do $$ begin create role supabase_storage_admin login password 'x'; exception when duplicate_object then null; end $$;
do $$ begin create role dashboard_user; exception when duplicate_object then null; end $$;
grant anon, authenticated, service_role to authenticator;
create schema if not exists auth authorization supabase_auth_admin;
create schema if not exists storage authorization supabase_storage_admin;
create schema if not exists graphql_public;
create schema if not exists realtime;
create schema if not exists vault;
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);
do $$ begin create publication supabase_realtime; exception when duplicate_object then null; end $$;
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(), email text, encrypted_password text,
  raw_user_meta_data jsonb default '{}'::jsonb, raw_app_meta_data jsonb default '{}'::jsonb,
  created_at timestamptz default now(), updated_at timestamptz default now(), deleted_at timestamptz,
  last_sign_in_at timestamptz, email_confirmed_at timestamptz, phone text, confirmed_at timestamptz);
create table if not exists auth.identities (
  id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade,
  provider text, identity_data jsonb default '{}'::jsonb, created_at timestamptz default now());
create or replace function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create or replace function auth.role() returns text language sql stable as
  $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon') $$;
create or replace function auth.email() returns text language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.email', true), '') $$;
create or replace function auth.jwt() returns jsonb language sql stable as
  $$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb) $$;
create table if not exists storage.buckets (
  id text primary key, name text not null, owner uuid, public boolean default false,
  file_size_limit bigint, allowed_mime_types text[],
  created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id),
  name text, owner uuid, metadata jsonb, path_tokens text[], created_at timestamptz default now(),
  updated_at timestamptz default now(), last_accessed_at timestamptz default now());
create or replace function storage.foldername(name text) returns text[] language sql immutable as
  $$ select string_to_array(name, '/') $$;
grant usage on schema auth, storage, extensions, public to anon, authenticated, service_role;
-- pg_cron / pg_net nao existem num Postgres puro; dubles para a migration nao morrer por isso
create schema if not exists cron;
create table if not exists cron.job (
  jobid bigserial primary key, schedule text, command text, nodename text default 'localhost',
  nodeport int default 5432, database text, username text, active boolean default true, jobname text);
create table if not exists cron.job_run_details (
  jobid bigint, runid bigserial primary key, job_pid int, database text, username text,
  command text, status text, return_message text, start_time timestamptz, end_time timestamptz);
create or replace function cron.schedule(job_name text, schedule text, command text) returns bigint
  language sql as $$ insert into cron.job(jobname, schedule, command) values (job_name, schedule, command) returning jobid $$;
create or replace function cron.schedule(schedule text, command text) returns bigint
  language sql as $$ insert into cron.job(schedule, command) values (schedule, command) returning jobid $$;
create or replace function cron.unschedule(job_name text) returns boolean
  language sql as $$ delete from cron.job where jobname = job_name; select true $$;
create or replace function cron.unschedule(job_id bigint) returns boolean
  language sql as $$ delete from cron.job where jobid = job_id; select true $$;
create or replace function cron.alter_job(job_id bigint, schedule text default null, command text default null,
  database text default null, username text default null, active boolean default null) returns void
  language sql as $$ update cron.job set schedule = coalesce(alter_job.schedule, job.schedule),
    command = coalesce(alter_job.command, job.command) where jobid = job_id $$;
create or replace function cron.alter_job(job_id integer, schedule text default null, command text default null,
  database text default null, username text default null, active boolean default null) returns void
  language sql as $$ update cron.job set schedule = coalesce(alter_job.schedule, job.schedule),
    command = coalesce(alter_job.command, job.command) where jobid = job_id $$;
create schema if not exists net;
create or replace function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb,
  headers jsonb default '{}'::jsonb, timeout_milliseconds int default 5000) returns bigint
  language sql as $$ select 1::bigint $$;
create or replace function net.http_get(url text, params jsonb default '{}'::jsonb,
  headers jsonb default '{}'::jsonb, timeout_milliseconds int default 5000) returns bigint
  language sql as $$ select 1::bigint $$;
create table if not exists vault.decrypted_secrets (
  id uuid default gen_random_uuid(), name text, decrypted_secret text);
`;

/**
 * Erros que vem do Postgres descartavel, nao do repo. Contar como defeito do
 * repo mentiria: num Supabase Cloud de verdade estas migrations aplicam.
 * Contadas a parte e nunca somadas no `--max-falhas`.
 */
const LIMITES_DE_AMBIENTE = [
  {
    padrao:
      /extension "(pg_cron|pg_net|pg_graphql|pgjwt|pgsodium|supabase_vault|wrappers|vector|postgis)" is not available/,
    motivo: 'extensao so existe no Supabase Cloud (pg_cron/pg_net e afins)',
  },
  {
    padrao: /unrecognized privilege type "maintain"/,
    motivo: 'privilegio MAINTAIN e do Postgres 17+; este Postgres e mais antigo',
  },
  {
    padrao: /permission denied (for|to) (schema|create) (auth|storage|realtime|vault)/,
    motivo: 'schema gerenciado pela plataforma, nao gravavel aqui',
  },
];

const BANCO = `visao_scratch_${process.pid}`;
const base = url.replace(/\/[^/]*$/, '');
const alvo = `${base}/${BANCO}`;

const psql = (conn, extra) => {
  try {
    return {
      ok: true,
      saida: execFileSync('psql', [conn, '-v', 'ON_ERROR_STOP=1', '-q', ...extra], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }),
    };
  } catch (e) {
    const texto = `${e.stdout ?? ''}${e.stderr ?? ''}`;
    const linha = texto.split('\n').find((l) => l.includes('ERROR:')) ?? texto.split('\n')[0] ?? '';
    return {
      ok: false,
      erro: linha
        .replace(/.*ERROR:\s*/, '')
        .trim()
        .slice(0, 200),
    };
  }
};

const tmp = mkdtempSync(join(tmpdir(), 'migr-scratch-'));
const arqBootstrap = join(tmp, 'bootstrap.sql');
writeFileSync(arqBootstrap, BOOTSTRAP);

psql(url, ['-c', `drop database if exists ${BANCO}`]);
const criou = psql(url, ['-c', `create database ${BANCO}`]);
if (!criou.ok) {
  console.error(
    `check-migrations-from-scratch: nao consegui criar banco descartavel — ${criou.erro}`
  );
  process.exit(1);
}

// Supabase Cloud serve `public, extensions` no search_path: sem isso um indice
// `gin (col gin_trgm_ops)` nao acha o opclass, porque pg_trgm mora em `extensions`.
psql(url, ['-c', `alter database ${BANCO} set search_path to public, extensions`]);

try {
  const boot = psql(alvo, ['-f', arqBootstrap]);
  if (!boot.ok) {
    console.error(`check-migrations-from-scratch: bootstrap falhou — ${boot.erro}`);
    process.exit(1);
  }

  const arquivos = readdirSync(DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  const falhas = [];
  const limitacoes = [];
  for (const f of arquivos) {
    const r = psql(alvo, ['-f', join(DIR, f)]);
    if (!r.ok) {
      const ambiente = LIMITES_DE_AMBIENTE.find((l) => l.padrao.test(r.erro));
      if (ambiente) limitacoes.push({ arquivo: f, erro: r.erro, motivo: ambiente.motivo });
      else falhas.push({ arquivo: f, erro: r.erro });
    }
  }

  const conta = (sql) => {
    const r = psql(alvo, ['-tAc', sql]);
    return r.ok ? Number.parseInt(r.saida.trim(), 10) : -1;
  };
  const relatorio = {
    arquivos: arquivos.length,
    aplicadas: arquivos.length - falhas.length - limitacoes.length,
    falharam: falhas.length,
    limitadas: limitacoes.length,
    tabelas: conta(
      "select count(*) from information_schema.tables where table_schema='public' and table_type='BASE TABLE'"
    ),
    policies: conta("select count(*) from pg_policies where schemaname='public'"),
    falhas,
    limitacoes,
  };

  if (comoJson) {
    console.log(JSON.stringify(relatorio, null, 2));
  } else {
    console.log(
      `check-migrations-from-scratch: ${relatorio.aplicadas}/${relatorio.arquivos} aplicadas, ` +
        `${relatorio.falharam} com erro do repo e ${relatorio.limitadas} barradas pelo ambiente — ` +
        `${relatorio.tabelas} tabelas, ${relatorio.policies} policies.`
    );
    for (const { arquivo, erro } of falhas) console.log(`  ✗ ${arquivo} — ${erro}`);
    for (const { arquivo, motivo } of limitacoes) console.log(`  ~ ${arquivo} — ${motivo}`);
  }

  if (maxFalhas !== null && falhas.length > maxFalhas) {
    console.error(`\nFALHOU: ${falhas.length} migrations com erro, o limite e ${maxFalhas}.`);
    process.exit(1);
  }
} finally {
  psql(url, ['-c', `drop database if exists ${BANCO}`]);
}
