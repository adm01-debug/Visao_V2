-- O `storage-tiering-orchestrator` autenticava a chamada do pg_cron apenas pelo
-- cabecalho `x-orchestrator: 1`. Qualquer cliente na internet podia envia-lo e
-- disparar a promocao/arquivamento de midia. A edge passou a exigir tambem o
-- `x-cron-secret` (shared/cronGuard.ts), entao o job precisa levar o segredo.
--
-- O segredo e resolvido em tempo de execucao dentro do helper: nao fica em
-- texto claro em cron.job.

BEGIN;

CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT case
    -- O orquestrador de tiering recusa a chamada sem `x-orchestrator: 1` e,
    -- desde a guarda, tambem sem o segredo compartilhado.
    when _function = 'storage-tiering-orchestrator' then
      '{"x-orchestrator":"1"}'::jsonb || coalesce(
        (select jsonb_build_object('x-cron-secret', secret)
           from public.internal_cron_secrets where name = 'retention_secret'),
        '{}'::jsonb
      )
    -- Functions que chamam `assertCronSecret`: sem o header e o segredo
    -- cadastrado, o job sai sem o header e a edge responde 401. A lista tem
    -- que acompanhar todo `grep -rl assertCronSecret supabase/functions`:
    -- em 2026-12-05 sete edges estavam protegidas e fora daqui, ou seja,
    -- recebiam 401 em todo disparo (health probe a cada 2 min entre elas).
    when _function in (
      'csp-anomaly-notify',
      'cron-watchdog',
      'cron-watchdog-escalate',
      'connectivity-resolution-alert',
      'glacier-stuck-monitor',
      'maintenance-alerts-dispatch',
      'monitoring-center-dispatch',
      'preview-telemetry-alert',
      'stream-health-probe',
      'vault-coverage-watchdog',
      'watchdog-ack-sla-alert'
    ) then coalesce(
      (select jsonb_build_object('x-cron-secret', secret)
         from public.internal_cron_secrets where name = 'retention_secret'),
      '{}'::jsonb
    )
    else '{}'::jsonb
  end
$function$;

revoke all on function public.edge_function_cron_extra_headers(text) from PUBLIC, anon, authenticated;

-- Reagenda todo job que chama uma das functions acima e ainda nao pede os
-- headers extras, preservando nome e expressao cron.
do $jobs$
declare
  r record;
begin
  for r in
    select jobid, jobname, schedule, command
      from cron.job
     where command like '%edge_function_cron_headers()%'
       and command not like '%edge_function_cron_extra_headers%'
  loop
    perform cron.unschedule(r.jobid);
    perform cron.schedule(
      r.jobname,
      r.schedule,
      replace(
        r.command,
        'public.edge_function_cron_headers()',
        'public.edge_function_cron_headers() || public.edge_function_cron_extra_headers('
          || format('%L', regexp_replace(r.command, '.*edge_function_url\(''([^'']+)''\).*', '\1'))
          || ')'
      )
    );
    raise notice 'job reagendado: %', r.jobname;
  end loop;
end
$jobs$;

do $check$
declare
  n_ok int;
  n_bad int;
begin
  select count(*) filter (where command like '%edge_function_cron_extra_headers%'),
         count(*) filter (where command not like '%edge_function_cron_extra_headers%')
    into n_ok, n_bad
    from cron.job
   where command like '%edge_function_cron_headers()%';
  raise notice 'jobs com headers extras: % / sem: %', n_ok, n_bad;
end
$check$;

COMMIT;

-- ROLLBACK:
-- restore a versao anterior de public.edge_function_cron_extra_headers
-- (20261205130000_cron_guard_nas_tres_edges_abertas.sql) e reagende o job
-- storage-tiering-orchestrator-15min para o comando anterior.
