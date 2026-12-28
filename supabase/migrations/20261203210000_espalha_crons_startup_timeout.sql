-- N-xxx — crons disputavam o mesmo minuto e ~10% das execucoes falhavam com
-- `job startup timeout`.
--
-- Medido em 2026-12-03 (`cron.job_run_details`, 7 dias): dez jobs perderam
-- entre 282 e 531 execucoes cada, todas em `job startup timeout`. Causa: nove
-- jobs em `* * * * *` e sete em `*/15 * * * *` disparando no mesmo segundo,
-- com `max_connections = 60`. O job nao falha a tarefa: nao chega a iniciar.
--
-- Correcao: cada job mantem a FREQUENCIA e so muda a fase em relacao ao minuto
-- zero. Nenhuma linha de dado e lida, escrita ou apagada, e nenhuma funcao e
-- alterada — so o `schedule` do agendamento.
--
-- POR QUE NAO USAR `cron.alter_job(<numero>)` DIRETO, E NEM `UPDATE cron.job`:
--   1. O `jobid` e sequencial por banco. O mesmo numero aponta para jobs
--      diferentes em producao, no preview e em banco novo.
--   2. Com id inexistente, `alter_job` aborta a migration inteira:
--      `ERROR: Job <n> does not exist or you don't own it (SQLSTATE XX000)`.
--      Era exatamente isso que derrubava o Supabase Preview.
--   3. Com o id vindo de subconsulta vazia, falha com
--      `ERROR: job_id can not be NULL`.
--   4. `UPDATE cron.job` direto falha no Supabase: a tabela pertence a
--      `supabase_admin` e a migration roda como `postgres`
--      (`permission denied for table job`). So `cron.alter_job` escreve.
--
-- O formato abaixo resolve os quatro: o job e achado pelo `jobname`, e o
-- `command` vem junto porque a assinatura de tres argumentos e a unica que
-- aceita `NULL` para banco sem o job. O `FROM (SELECT ...) AS alvo` faz a
-- funcao nao ser chamada nenhuma vez quando o job nao existe — sem `NULL` e
-- sem erro. Onde o job existe, so o `schedule` muda e o `command` fica igual.
--
-- Idempotente: rodar de novo reescreve os mesmos horarios.

BEGIN;

SELECT cron.alter_job(alvo.jobid, '0 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'camera-schedules-tick') AS alvo;
SELECT cron.alter_job(alvo.jobid, '1 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'close-expired-test-sessions') AS alvo;
SELECT cron.alter_job(alvo.jobid, '2 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'close-stale-dwell-sessions') AS alvo;
SELECT cron.alter_job(alvo.jobid, '3 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'evaluate-dwell-alerts') AS alvo;
SELECT cron.alter_job(alvo.jobid, '4 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'relay-lease-reaper') AS alvo;
SELECT cron.alter_job(alvo.jobid, '5 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'timelapse-capture-tick') AS alvo;
SELECT cron.alter_job(alvo.jobid, '6 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'onvif-event-puller-minutely') AS alvo;
SELECT cron.alter_job(alvo.jobid, '7 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'rtsp-revalidate-scheduler-every-minute') AS alvo;
SELECT cron.alter_job(alvo.jobid, '8 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'monitoring-center-dispatch-every-minute') AS alvo;
SELECT cron.alter_job(alvo.jobid, '0-59/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'escalate-stale-maintenance-alerts') AS alvo;
SELECT cron.alter_job(alvo.jobid, '1-59/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'relay-reliability-check') AS alvo;
SELECT cron.alter_job(alvo.jobid, '2-59/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'visao-csp-anomaly-check') AS alvo;
SELECT cron.alter_job(alvo.jobid, '3-59/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'preview-telemetry-alert-15min') AS alvo;
SELECT cron.alter_job(alvo.jobid, '4-59/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'glacier-stuck-monitor-15min') AS alvo;
SELECT cron.alter_job(alvo.jobid, '5-59/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'storage-tiering-orchestrator-15min') AS alvo;
SELECT cron.alter_job(alvo.jobid, '6-59/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'vault-coverage-watchdog') AS alvo;
SELECT cron.alter_job(alvo.jobid, '2 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'prune-preview-telemetry-daily') AS alvo;
SELECT cron.alter_job(alvo.jobid, '4 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'timelapse-purge-daily') AS alvo;
SELECT cron.alter_job(alvo.jobid, '9 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'purge-bandwidth-samples-daily') AS alvo;
SELECT cron.alter_job(alvo.jobid, '11 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'purge-agent-relay-tasks') AS alvo;
SELECT cron.alter_job(alvo.jobid, '13 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'prune_edge_function_error_audit_daily') AS alvo;
SELECT cron.alter_job(alvo.jobid, '19 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'prune-cron-watchdog-escalations-daily') AS alvo;
SELECT cron.alter_job(alvo.jobid, '21 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'prune-cron-watchdog-runs-daily') AS alvo;
SELECT cron.alter_job(alvo.jobid, '23 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'cleanup-old-test-events') AS alvo;
SELECT cron.alter_job(alvo.jobid, '25 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'ensure-future-partitions') AS alvo;

-- ROLLBACK: devolve a fase do minuto zero a cada job. A frequencia nunca foi
-- alterada, entao basta reancorar; os horarios sao os anteriores a esta
-- migration.
-- SELECT cron.alter_job(alvo.jobid, '* * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'camera-schedules-tick') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '* * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'close-expired-test-sessions') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '* * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'close-stale-dwell-sessions') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '* * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'evaluate-dwell-alerts') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '* * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'relay-lease-reaper') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '* * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'timelapse-capture-tick') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '* * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'onvif-event-puller-minutely') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '* * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'rtsp-revalidate-scheduler-every-minute') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '* * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'monitoring-center-dispatch-every-minute') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '*/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'escalate-stale-maintenance-alerts') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '*/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'relay-reliability-check') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '*/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'visao-csp-anomaly-check') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '*/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'preview-telemetry-alert-15min') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '*/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'glacier-stuck-monitor-15min') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '*/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'storage-tiering-orchestrator-15min') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '*/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'vault-coverage-watchdog') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '15 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'prune-preview-telemetry-daily') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '15 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'timelapse-purge-daily') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '15 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'purge-bandwidth-samples-daily') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '15 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'purge-agent-relay-tasks') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '15 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'prune_edge_function_error_audit_daily') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '15 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'prune-cron-watchdog-escalations-daily') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '17 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'prune-cron-watchdog-runs-daily') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '17 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'cleanup-old-test-events') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '17 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'ensure-future-partitions') AS alvo;

COMMIT;
