-- Ordem: `profiles` e `query_telemetry` precisam existir ANTES de quem as usa.
--
-- As duas tabelas so ganharam `CREATE TABLE` no repo em
-- `20261208180000_baseline_profiles_telemetria_behavior.sql` (N-281). Essa
-- linha de base esta correta e esta aplicada em producao
-- (`supabase_migrations.schema_migrations` tem a versao `20261208180000`,
-- medido em 2026-12-18), por isso ela nao e renomeada aqui. O problema e que
-- seis migracoes anteriores ja contam com as tabelas e, numa reconstrucao do
-- zero, abortam antes de 2026-12-08:
--
--   * `profiles`        -> 20260404164717, 20260712200158
--   * `query_telemetry` -> 20260712200455, 20260712213046,
--                          20260716181723, 20260716183645
--
-- Em producao esta migracao nao muda nada (as tabelas ja existem e tudo aqui e
-- `IF NOT EXISTS`). Em ambiente novo ela cria a estrutura no ponto certo da
-- linha do tempo; as policies continuam sendo definidas por `20261208180000`,
-- que segue sendo a fonte unica delas. Ate la as tabelas ficam com RLS ligada e
-- sem policy, ou seja, fechadas - que e o default seguro.
--
-- O DDL abaixo e copia do que foi medido no banco de producao
-- (`pmzxbffnbenkmzpnbehb`) e e identico ao de `20261208180000`.
--
-- ROLLBACK: nao executar em producao (apagaria dado real). Em ambiente novo:
--   drop table if exists public.query_telemetry;
--   drop table if exists public.profiles;

BEGIN;

-- ===== profiles =====
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_user_id_key unique (user_id)
);

create index if not exists idx_profiles_user_id on public.profiles (user_id);

alter table public.profiles enable row level security;

-- As tres policies de producao, iguais as de `20261208180000`. Precisam existir
-- aqui porque `20260712200158` faz `ALTER POLICY ... ON public.profiles` e
-- aborta se a policy ainda nao nasceu.
drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;

-- ===== query_telemetry =====
create table if not exists public.query_telemetry (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  operation text not null default 'select',
  table_name text,
  rpc_name text,
  duration_ms integer not null default 0,
  record_count integer,
  query_limit integer,
  query_offset integer,
  count_mode text,
  severity text not null default 'normal',
  error_message text,
  created_at timestamptz not null default now(),
  query_type text,
  metadata jsonb
);

create index if not exists idx_query_telemetry_created_at
  on public.query_telemetry (created_at desc);
create index if not exists idx_query_telemetry_severity
  on public.query_telemetry (severity);
create index if not exists idx_query_telemetry_table
  on public.query_telemetry (table_name);
create index if not exists idx_query_telemetry_user_created
  on public.query_telemetry (user_id, created_at desc);
create index if not exists idx_query_telemetry_circuit_recent
  on public.query_telemetry (created_at desc)
  where operation = 'circuit_transition';
create index if not exists idx_query_telemetry_edge_cache_recent
  on public.query_telemetry (created_at desc, query_type)
  where table_name = 'edge_cache' and metadata is not null;

alter table public.query_telemetry enable row level security;

grant select, insert, update, delete on public.query_telemetry to authenticated;
grant all on public.query_telemetry to service_role;

-- ===== cadastro automatico de usuario novo =====
-- `handle_new_user` e `handle_new_user_role`, com os gatilhos em `auth.users`,
-- existem em producao (medido em 2026-12-18) e **nao tinham CREATE em nenhuma
-- migracao** - so REVOKE/GRANT em `20260513172507`, `20260711153254`,
-- `20260711154024` e `20261204220000`, que por isso abortavam do zero. Sem elas
-- um ambiente novo cria usuario sem linha em `profiles` e sem papel `viewer`:
-- o login funciona e a tela de perfil e as permissoes ficam vazias.
-- Corpo copiado de `pg_get_functiondef` na producao.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $fn$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$fn$;

create or replace function public.handle_new_user_role()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $fn$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'viewer')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$fn$;

revoke execute on function public.handle_new_user() from public;
revoke execute on function public.handle_new_user_role() from public;

-- Os gatilhos ficam em `auth.users`, que nem todo ambiente deixa alterar. Falha
-- de permissao aqui nao pode derrubar a migracao: em producao eles ja existem.
do $trg$
begin
  if not exists (select 1 from pg_trigger where tgname = 'on_auth_user_created_profile') then
    create trigger on_auth_user_created_profile
      after insert on auth.users
      for each row execute function public.handle_new_user();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'on_auth_user_created_assign_role') then
    create trigger on_auth_user_created_assign_role
      after insert on auth.users
      for each row execute function public.handle_new_user_role();
  end if;
exception
  when insufficient_privilege or undefined_table then
    raise notice 'gatilhos de auth.users nao criados nesta conexao (%): confira no painel', sqlerrm;
end
$trg$;

COMMIT;
