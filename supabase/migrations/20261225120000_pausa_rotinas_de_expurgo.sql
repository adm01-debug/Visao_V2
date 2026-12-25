-- Pausa rotinas de expurgo: os registros passam a ser guardados (ordem do dono, 25/12/2026).
-- Idempotente; nao apaga nada e nao muda tabela. Onde o job ou a extensao nao existem, nao faz nada.
--
-- Como religar um agendamento:
--   select cron.alter_job(jobid, active := true) from cron.job where jobname = '<nome>';
-- Como religar o trecho removido de uma rotina (ela continua rodando, so deixou de apagar):
--   reaplicar o CREATE OR REPLACE FUNCTION mais recente dela nas migrations anteriores a esta.

-- ROLLBACK:
--   select cron.alter_job(jobid, active := true) from cron.job where jobname = '<nome>';
--   e reaplicar o CREATE OR REPLACE FUNCTION anterior de cada rotina listada abaixo.

BEGIN;

do $pausa$
declare
  nome text;
  alvo record;
begin
  if to_regclass('cron.job') is null
     or to_regprocedure('cron.alter_job(bigint,text,text,text,text,boolean)') is null then
    return;
  end if;
  foreach nome in array array[
    'cleanup-old-test-events',
    'collab-purge-entries',
    'collab-purge-notifications',
    'daily-retention-cleanup',
    'visao-daily-retention',
    'prune_edge_function_error_audit_daily',
    'prune-cron-watchdog-escalations-daily',
    'prune-cron-watchdog-runs-daily',
    'prune-preview-telemetry-daily',
    'purge-admission-ledger',
    'purge-admission-reconcile-snapshots',
    'purge-agent-discoveries',
    'purge-agent-relay-tasks',
    'purge-alarm-recurrence-episodes',
    'purge-bandwidth-samples-daily',
    'purge-dispatch-suppressions',
    'purge-heatmap-snapshots',
    'timelapse-purge-daily',
    'video-retention-cleanup',
    'storage-purge-dispatch',
    'relay-purge-watchdog',
    'evaluate-retention-alerts'
  ] loop
    for alvo in execute 'select jobid from cron.job where jobname = $1' using nome loop
      perform cron.alter_job(alvo.jobid, active := false);
    end loop;
  end loop;
end
$pausa$;

-- Rotinas que fazem trabalho do sistema e tambem apagavam: troca somente o comando que apaga,
-- preservando o restante da definicao em vigor (dono, permissoes e search_path inclusos).
do $rotinas$
declare
  r record;
  alvo regprocedure;
  def text;
begin
  for r in
    select * from (values
      ('public.detect_camera_clock_skew(integer,integer,integer,integer)',
       'delete\s+?from\s+?(?:public\.|internal\.)?(?:camera_clock_skew_runs)\M.*?;',
       'PERFORM 1 WHERE false;',
       'delete\s+from\s+(public\.|internal\.)?(camera_clock_skew_runs)\M'),
      ('public.correlate_backlog_root_cause(integer)',
       'delete\s+?from\s+?(?:public\.|internal\.)?(?:root_cause_correlation_runs)\M.*?;',
       'PERFORM 1 WHERE false;',
       'delete\s+from\s+(public\.|internal\.)?(root_cause_correlation_runs)\M'),
      ('public.evaluate_and_restart_streams()',
       'delete\s+?from\s+?(?:public\.|internal\.)?(?:stream_health_checks)\M.*?;',
       'PERFORM 1 WHERE false;',
       'delete\s+from\s+(public\.|internal\.)?(stream_health_checks)\M'),
      ('public.evaluate_maintenance_alerts()',
       'delete\s+?from\s+?(?:public\.|internal\.)?(?:maintenance_alert_events)\M.*?;',
       'PERFORM 1 WHERE false;',
       'delete\s+from\s+(public\.|internal\.)?(maintenance_alert_events)\M'),
      ('public.heal_local_agents()',
       'delete\s+?from\s+?(?:public\.|internal\.)?(?:agent_healing_runs|agent_healing_actions)\M.*?;',
       'PERFORM 1 WHERE false;',
       'delete\s+from\s+(public\.|internal\.)?(agent_healing_runs|agent_healing_actions)\M'),
      ('public.sample_partition_backlog(integer)',
       'delete\s+?from\s+?(?:public\.|internal\.)?(?:partition_backlog_samples)\M.*?;',
       'PERFORM 1 WHERE false;',
       'delete\s+from\s+(public\.|internal\.)?(partition_backlog_samples)\M'),
      ('public.capture_db_health_snapshot()',
       'delete\s+?from\s+?(?:public\.|internal\.)?(?:db_health_snapshots)\M.*?;',
       'PERFORM 1 WHERE false;',
       'delete\s+from\s+(public\.|internal\.)?(db_health_snapshots)\M')
    ) as t(assinatura, comando, troca, conferencia)
  loop
    alvo := to_regprocedure(r.assinatura);
    continue when alvo is null;
    def := pg_get_functiondef(alvo);
    if def ~* r.comando then
      execute regexp_replace(def, r.comando, r.troca, 'gi');
    end if;
    if pg_get_functiondef(alvo) ~* r.conferencia then
      raise exception 'pausa de expurgo nao aplicada em %', r.assinatura;
    end if;
  end loop;
end
$rotinas$;

COMMIT;
