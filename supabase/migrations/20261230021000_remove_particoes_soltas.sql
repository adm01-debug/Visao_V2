-- 20261230021000_remove_particoes_soltas.sql
-- Remove as tabelas mensais soltas de deteccao de placa e de reconhecimento.
--
-- Medido em producao em 30/12/2026 com count(*) exato, nao estimativa:
--   plate_detections_m2026_05 .. m2027_01  (9 tabelas) -> 0 linhas cada
--   recognition_logs_m2026_05 .. m2027_01  (9 tabelas) -> 0 linhas cada
--   18 no total, nenhuma com pg_inherits (nao sao filhas de tabela particionada)
--   plate_detections e recognition_logs sao tabelas simples (relkind='r'), nao
--   particionadas: tem 100 e 250 linhas e NAO sao tocadas aqui.
--
-- O inventario antigo falava em 108 tabelas. Eram 18 -- as outras 90 nunca
-- existiram no banco, so no types.ts gerado.
--
-- Esta migration NAO apaga "o que achar": reconfere a lista e ABORTA inteira se
-- qualquer uma tiver linha ou estiver ligada a um pai. DROP sem CASCADE de
-- proposito -- se alguma coisa depender delas, o banco recusa em vez de arrastar.

do $$
declare
  v_nomes text[] := array[]::text[];
  v_nome  text;
  v_rel   regclass;
  v_linhas bigint;
  v_total  bigint := 0;
begin
  -- 1. Monta a lista das tabelas mensais que existem hoje.
  select coalesce(array_agg(c.relname::text order by c.relname), array[]::text[])
    into v_nomes
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relkind = 'r'
     and (c.relname like 'plate\_detections\_m%' or c.relname like 'recognition\_logs\_m%');

  if array_length(v_nomes, 1) is null then
    raise notice 'E120: nenhuma tabela mensal encontrada, nada a fazer.';
    return;
  end if;

  -- 2. Guarda: aborta se qualquer uma estiver ligada a um pai particionado.
  select count(*) into v_total
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relname = any (v_nomes)
     and exists (select 1 from pg_inherits i where i.inhrelid = c.oid);

  if v_total > 0 then
    raise exception 'E120 abortada: % tabela(s) mensal(is) estao ligadas a um pai particionado. Nada foi apagado.', v_total;
  end if;

  -- 3. Guarda: aborta se qualquer uma tiver linha.
  foreach v_nome in array v_nomes loop
    v_rel := format('public.%I', v_nome)::regclass;
    execute format('select count(*) from %s', v_rel) into v_linhas;
    if v_linhas > 0 then
      raise exception 'E120 abortada: a tabela % tem % linha(s). Nada foi apagado.', v_nome, v_linhas;
    end if;
  end loop;

  -- 4. Todas vazias e soltas: apaga, uma a uma, sem CASCADE.
  foreach v_nome in array v_nomes loop
    execute format('drop table if exists public.%I', v_nome);
    raise notice 'E120: apagada public.%', v_nome;
  end loop;

  raise notice 'E120: % tabela(s) mensal(is) vazia(s) removida(s).', array_length(v_nomes, 1);
end
$$;

-- 5. Os dois jobs que cuidavam do particionamento de tables que nao existem mais.
--    alter_job com active=false em vez de cron.unschedule: assim a pausa pode ser
--    desfeita sem recriar o job.
do $$
declare
  v_job bigint;
begin
  for v_job in select jobid from cron.job where jobname in ('drain-default-partitions-daily', 'partition-backlog-sampler')
  loop
    perform cron.alter_job(v_job, active => false);
    raise notice 'E120: job % pausado (active=false).', v_job;
  end loop;
end
$$;

-- ROLLBACK (as tabelas voltam vazias; o que existia nelas era zero linha):
--   -- recriar a partir do types.ts / migration original de particionamento, e
--   -- religar os jobs:
--   select cron.alter_job(jobid, active => true) from cron.job
--    where jobname in ('drain-default-partitions-daily', 'partition-backlog-sampler');