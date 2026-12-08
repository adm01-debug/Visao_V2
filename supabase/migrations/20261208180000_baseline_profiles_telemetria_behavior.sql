-- N-281 — tabelas que o front usa e que nunca tiveram CREATE TABLE no repo.
--
-- Medido em 2026-12-08 no banco de producao (`pmzxbffnbenkmzpnbehb`): 176 tabelas
-- em `public`, das quais 5 nao tem `CREATE TABLE` em nenhuma migracao. Duas sao
-- particoes declarativas (`_default`) e nascem com a tabela-mae; as outras tres
-- sustentam funcionalidade real:
--   * `profiles`          — perfil do usuario (ProfilePage) e alvo do DELETE do
--                           `delete_user_data`; sem ela um ambiente novo quebra o
--                           delete de conta e a tela de perfil;
--   * `query_telemetry`   — destino do `errorReporter.ts:102` (erros de producao);
--   * `behavior_analyses` — historico de analise comportamental (useBehaviorAnalysis).
--
-- Esta migracao e de linha de base: o DDL abaixo e o que ja existe no ar, com
-- `IF NOT EXISTS` em tudo. Em producao ela nao altera nada; em ambiente novo ela
-- cria as tabelas com RLS e as policies exatas do ambiente atual.
--
-- ROLLBACK: nao executar em producao (apagaria dado real). Em ambiente novo:
--   drop table if exists public.query_telemetry;
--   drop table if exists public.profiles;
--   drop table if exists public.behavior_analyses;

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

do $trg$
begin
  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'update_updated_at_column'
  ) and not exists (
    select 1 from pg_trigger where tgname = 'update_profiles_updated_at'
  ) then
    create trigger update_profiles_updated_at
      before update on public.profiles
      for each row execute function public.update_updated_at_column();
  end if;
end
$trg$;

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

drop policy if exists "Users can view their own telemetry" on public.query_telemetry;
create policy "Users can view their own telemetry"
  on public.query_telemetry for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own telemetry" on public.query_telemetry;
create policy "Users can insert their own telemetry"
  on public.query_telemetry for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own telemetry" on public.query_telemetry;
create policy "Users can delete their own telemetry"
  on public.query_telemetry for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.query_telemetry to authenticated;
grant all on public.query_telemetry to service_role;

-- ===== behavior_analyses =====
create table if not exists public.behavior_analyses (
  id uuid primary key default gen_random_uuid(),
  camera_id uuid references public.cameras (id) on delete set null,
  camera_name text not null,
  user_id uuid references auth.users (id) on delete cascade,
  people_count integer not null default 0,
  productivity_score integer not null default 0,
  behavioral_patterns jsonb not null default '[]'::jsonb,
  zone_analysis jsonb not null default '{}'::jsonb,
  alerts jsonb not null default '[]'::jsonb,
  summary text,
  recommendations jsonb not null default '[]'::jsonb,
  image_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_behavior_analyses_camera
  on public.behavior_analyses (camera_id);
create index if not exists idx_behavior_analyses_user
  on public.behavior_analyses (user_id, created_at desc);

alter table public.behavior_analyses enable row level security;

drop policy if exists "Users can view own behavior_analyses" on public.behavior_analyses;
create policy "Users can view own behavior_analyses"
  on public.behavior_analyses for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own behavior_analyses" on public.behavior_analyses;
create policy "Users can insert own behavior_analyses"
  on public.behavior_analyses for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own behavior_analyses" on public.behavior_analyses;
create policy "Users can update own behavior_analyses"
  on public.behavior_analyses for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Users can delete own behavior_analyses" on public.behavior_analyses;
create policy "Users can delete own behavior_analyses"
  on public.behavior_analyses for delete
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.behavior_analyses to authenticated;
grant all on public.behavior_analyses to service_role;

COMMIT;