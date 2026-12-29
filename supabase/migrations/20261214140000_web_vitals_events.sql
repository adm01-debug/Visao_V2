BEGIN;

-- 20261214140000_web_vitals_events.sql
-- Sink real das metricas de performance que o front coleta desde a N-331.
-- Ate aqui `src/lib/perfMetrics.ts` media CLS/LCP/INP/FCP/TTFB, chunks e
-- features, mas o unico destino era o localStorage do proprio navegador:
-- `VITE_PERF_METRICS_ENDPOINT` nunca foi definido e nao existia edge nem
-- tabela para receber. `navigator.sendBeacon` nao consegue mandar cabecalho,
-- entao a escrita entra por PostgREST com `apikey` na query string -- e por isso
-- a policy de INSERT e `TO authenticated` com `auth.uid() is not null`, nunca
-- `true` para `anon` (o gate `db:check:rls` proibe as duas coisas).

-- lint-ignore: R9 tabela anterior a R9: divida declarada em docs/estado/separacao-de-dados-e122.md
create table if not exists public.web_vitals_events (
  id bigserial primary key,
  kind text not null check (kind in ('web-vital', 'chunk', 'feature')),
  name text not null check (char_length(name) between 1 and 200),
  value double precision not null check (value between -1e12 and 1e12),
  detail jsonb check (detail is null or length(detail::text) <= 4000),
  ts timestamptz not null default now(),
  received_at timestamptz not null default now(),
  user_id uuid default auth.uid()
);

comment on table public.web_vitals_events is
  'Metricas de Web Vitals, chunks e features enviadas pelo navegador (N-331).';

create index if not exists web_vitals_events_received_at_idx
  on public.web_vitals_events (received_at desc);
create index if not exists web_vitals_events_kind_name_idx
  on public.web_vitals_events (kind, name, received_at desc);

alter table public.web_vitals_events enable row level security;

grant insert on public.web_vitals_events to authenticated;
grant usage, select on sequence public.web_vitals_events_id_seq to authenticated;
grant select on public.web_vitals_events to authenticated;

drop policy if exists "wve_insert_autenticado" on public.web_vitals_events;
create policy "wve_insert_autenticado" on public.web_vitals_events
  for insert to authenticated with check (auth.uid() is not null);

drop policy if exists "wve_select_admin" on public.web_vitals_events;
create policy "wve_select_admin" on public.web_vitals_events
  for select to authenticated using (public.has_role(auth.uid(), 'admin'::public.app_role));

-- ROLLBACK: apaga a tabela de metricas de tela e os indices/policies dela.
-- drop table if exists public.web_vitals_events;

COMMIT;
