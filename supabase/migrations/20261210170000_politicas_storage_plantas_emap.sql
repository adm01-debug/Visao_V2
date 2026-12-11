-- Devolve as 4 politicas de armazenamento das plantas do E-Map.
--
-- `20260727225328_beccd5e7-9c2f-427e-9153-5146125ee610.sql:128-140` cria as
-- quatro policies `site_plans_storage_*` em `storage.objects` (SELECT, INSERT,
-- UPDATE, DELETE para `authenticated`, exigindo `(storage.foldername(name))[1]
-- = auth.uid()`). Em producao (medido em 2026-12-10) essas quatro NAO existem:
--   select policyname from pg_policies
--    where schemaname='storage' and tablename='objects'
--      and policyname like 'site_plans_storage_%';  -- 0 linhas
-- O bucket `site-plans` existe e e privado (`public = f`), mas sem policy o
-- Storage nega upload/download: a tela de E-Map nao consegue guardar a planta.
-- O gate `db:check:emap` reprova exatamente por isso
-- ("armazenamento de plantas: esperava 4 políticas, encontrei 0") e as outras
-- verificacoes do mesmo gate (tabelas, indices, RLS, exercicio dinamico)
-- passam — ou seja, so o armazenamento ficou pela metade.
--
-- Mesma expressao de caminho da migration de origem: cada pessoa so enxerga e
-- grava dentro da propria pasta (`<uid>/arquivo`). Bucket continua privado.
--
-- rollback:
--   drop policy if exists "site_plans_storage_select_own" on storage.objects;
--   drop policy if exists "site_plans_storage_insert_own" on storage.objects;
--   drop policy if exists "site_plans_storage_update_own" on storage.objects;
--   drop policy if exists "site_plans_storage_delete_own" on storage.objects;

BEGIN;

insert into storage.buckets (id, name, public)
values ('site-plans', 'site-plans', false)
on conflict (id) do update set public = false;

drop policy if exists "site_plans_storage_select_own" on storage.objects;
drop policy if exists "site_plans_storage_insert_own" on storage.objects;
drop policy if exists "site_plans_storage_update_own" on storage.objects;
drop policy if exists "site_plans_storage_delete_own" on storage.objects;

create policy "site_plans_storage_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'site-plans' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "site_plans_storage_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-plans' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "site_plans_storage_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'site-plans' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'site-plans' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "site_plans_storage_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-plans' and (storage.foldername(name))[1] = auth.uid()::text);

COMMIT;
