-- N-284 — cron jobs que existem em producao e nunca foram versionados.
--
-- Medido em 2026-12-08 em `pmzxbffnbenkmzpnbehb`: **77 jobs ativos** em `cron.job`
-- e apenas **60** com `cron.schedule` em alguma migracao. Os 22 restantes viviam
-- so no banco: um ambiente novo subiria sem retencao diaria, sem os alertas de
-- permanencia e de recorrencia de veiculo, sem o probe de saude de stream, sem o
-- `cron-watchdog` e sem o dispatcher de centrais de monitoramento.
--
-- Todos os alvos (`public.run_retention_cleanup`, `public.evaluate_dwell_alerts`,
-- `public.edge_function_url`, ...) ja existem no historico do repo — o que faltava
-- era so o registro do agendamento. Nomes, agendas e comandos foram copiados de
-- `cron.job` (so os comandos de varias linhas viraram uma linha).
--
-- `daily-retention-cleanup` (0 3 * * *) fica de fora de proposito: chama a mesma
-- `public.run_retention_cleanup()` que `visao-daily-retention` (30 3 * * *), que
-- esta declarada abaixo. Registrar as duas agendaria a retencao duas vezes por dia.
--
-- Idempotente: cada job e removido pelo nome antes de ser agendado, entao rodar de
-- novo nao duplica nem altera o que ja esta no ar.
--
-- ROLLBACK:
--   select cron.unschedule('close-stale-dwell-sessions');
--   select cron.unschedule('connectivity-resolution-alert-hourly');
--   select cron.unschedule('cron-watchdog-30m');
--   select cron.unschedule('cron-watchdog-escalate-30m');
--   select cron.unschedule('deliverability-alerts-hourly');
--   select cron.unschedule('detect-stale-ingest-publishers');
--   select cron.unschedule('escalate-stale-maintenance-alerts');
--   select cron.unschedule('evaluate-dwell-alerts');
--   select cron.unschedule('evaluate-vehicle-recurrence');
--   select cron.unschedule('glacier-stuck-monitor-15min');
--   select cron.unschedule('monitoring-center-dispatch-every-minute');
--   select cron.unschedule('purge-dispatch-suppressions');
--   select cron.unschedule('relay-lease-reaper');
--   select cron.unschedule('storage-tiering-orchestrator-15min');
--   select cron.unschedule('stream_health_probe_every_2m');
--   select cron.unschedule('vault-coverage-watchdog');
--   select cron.unschedule('visao-csp-anomaly-notify');
--   select cron.unschedule('visao-daily-retention');
--   select cron.unschedule('visao-db-health-snapshot');
--   select cron.unschedule('visao-monthly-index-maintenance');
--   select cron.unschedule('watchdog-ack-sla-alert-hourly');

BEGIN;

DO $cron$
DECLARE
  v_id bigint;
BEGIN
  -- close-stale-dwell-sessions
  BEGIN
    PERFORM cron.unschedule('close-stale-dwell-sessions');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('close-stale-dwell-sessions', '2 * * * *', $cmd$select public.close_stale_dwell_sessions();$cmd$) INTO v_id;
  -- connectivity-resolution-alert-hourly
  BEGIN
    PERFORM cron.unschedule('connectivity-resolution-alert-hourly');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('connectivity-resolution-alert-hourly', '15 * * * *', $cmd$SELECT net.http_post(url := public.edge_function_url('connectivity-resolution-alert'), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers('connectivity-resolution-alert'), body := '{}'::jsonb, timeout_milliseconds := 20000)$cmd$) INTO v_id;
  -- cron-watchdog-30m
  BEGIN
    PERFORM cron.unschedule('cron-watchdog-30m');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('cron-watchdog-30m', '*/30 * * * *', $cmd$SELECT net.http_post(url := public.edge_function_url('cron-watchdog'), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers('cron-watchdog'), body := '{}'::jsonb, timeout_milliseconds := 20000)$cmd$) INTO v_id;
  -- cron-watchdog-escalate-30m
  BEGIN
    PERFORM cron.unschedule('cron-watchdog-escalate-30m');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('cron-watchdog-escalate-30m', '*/30 * * * *', $cmd$SELECT net.http_post(url := public.edge_function_url('cron-watchdog-escalate'), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers('cron-watchdog-escalate'), body := '{}'::jsonb, timeout_milliseconds := 20000)$cmd$) INTO v_id;
  -- deliverability-alerts-hourly
  BEGIN
    PERFORM cron.unschedule('deliverability-alerts-hourly');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('deliverability-alerts-hourly', '37 * * * *', $cmd$SELECT public.evaluate_deliverability_alerts();$cmd$) INTO v_id;
  -- detect-stale-ingest-publishers
  BEGIN
    PERFORM cron.unschedule('detect-stale-ingest-publishers');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('detect-stale-ingest-publishers', '1-59/5 * * * *', $cmd$select public.detect_stale_ingest_publishers();$cmd$) INTO v_id;
  -- escalate-stale-maintenance-alerts
  BEGIN
    PERFORM cron.unschedule('escalate-stale-maintenance-alerts');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('escalate-stale-maintenance-alerts', '0-59/15 * * * *', $cmd$SELECT public.escalate_stale_maintenance_alerts();$cmd$) INTO v_id;
  -- evaluate-dwell-alerts
  BEGIN
    PERFORM cron.unschedule('evaluate-dwell-alerts');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('evaluate-dwell-alerts', '3 * * * *', $cmd$select public.evaluate_dwell_alerts();$cmd$) INTO v_id;
  -- evaluate-vehicle-recurrence
  BEGIN
    PERFORM cron.unschedule('evaluate-vehicle-recurrence');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('evaluate-vehicle-recurrence', '2-59/5 * * * *', $cmd$select public.evaluate_vehicle_recurrence();$cmd$) INTO v_id;
  -- glacier-stuck-monitor-15min
  BEGIN
    PERFORM cron.unschedule('glacier-stuck-monitor-15min');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('glacier-stuck-monitor-15min', '4-59/15 * * * *', $cmd$SELECT net.http_post(url := public.edge_function_url('glacier-stuck-monitor'), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers('glacier-stuck-monitor'), body := '{}'::jsonb, timeout_milliseconds := 20000)$cmd$) INTO v_id;
  -- monitoring-center-dispatch-every-minute
  BEGIN
    PERFORM cron.unschedule('monitoring-center-dispatch-every-minute');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('monitoring-center-dispatch-every-minute', '8 * * * *', $cmd$SELECT net.http_post(url := public.edge_function_url('monitoring-center-dispatch'), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers('monitoring-center-dispatch'), body := '{}'::jsonb, timeout_milliseconds := 20000)$cmd$) INTO v_id;
  -- purge-dispatch-suppressions
  BEGIN
    PERFORM cron.unschedule('purge-dispatch-suppressions');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('purge-dispatch-suppressions', '37 3 * * *', $cmd$SELECT public.purge_dispatch_suppressions();$cmd$) INTO v_id;
  -- relay-lease-reaper
  BEGIN
    PERFORM cron.unschedule('relay-lease-reaper');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('relay-lease-reaper', '4 * * * *', $cmd$select public.expire_agent_relay_tasks();$cmd$) INTO v_id;
  -- storage-tiering-orchestrator-15min
  BEGIN
    PERFORM cron.unschedule('storage-tiering-orchestrator-15min');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('storage-tiering-orchestrator-15min', '5-59/15 * * * *', $cmd$SELECT net.http_post(url := public.edge_function_url('storage-tiering-orchestrator'), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers('storage-tiering-orchestrator') || jsonb_build_object('x-orchestrator','1'), body := '{}'::jsonb, timeout_milliseconds := 20000)$cmd$) INTO v_id;
  -- stream_health_probe_every_2m
  BEGIN
    PERFORM cron.unschedule('stream_health_probe_every_2m');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('stream_health_probe_every_2m', '1-59/2 * * * *', $cmd$SELECT net.http_post(url := public.edge_function_url('stream-health-probe'), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers('stream-health-probe'), body := '{}'::jsonb, timeout_milliseconds := 20000)$cmd$) INTO v_id;
  -- vault-coverage-watchdog
  BEGIN
    PERFORM cron.unschedule('vault-coverage-watchdog');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('vault-coverage-watchdog', '6-59/15 * * * *', $cmd$SELECT net.http_post(url := public.edge_function_url('vault-coverage-watchdog'), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers('vault-coverage-watchdog'), body := '{}'::jsonb, timeout_milliseconds := 20000)$cmd$) INTO v_id;
  -- visao-csp-anomaly-notify
  BEGIN
    PERFORM cron.unschedule('visao-csp-anomaly-notify');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('visao-csp-anomaly-notify', '6-59/20 * * * *', $cmd$SELECT net.http_post(url := public.edge_function_url('csp-anomaly-notify'), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers('csp-anomaly-notify'), body := '{}'::jsonb, timeout_milliseconds := 20000)$cmd$) INTO v_id;
  -- visao-daily-retention
  BEGIN
    PERFORM cron.unschedule('visao-daily-retention');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('visao-daily-retention', '30 3 * * *', $cmd$SELECT public.run_retention_cleanup();$cmd$) INTO v_id;
  -- visao-db-health-snapshot
  BEGIN
    PERFORM cron.unschedule('visao-db-health-snapshot');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('visao-db-health-snapshot', '7-59/10 * * * *', $cmd$SELECT public.capture_db_health_snapshot();$cmd$) INTO v_id;
  -- visao-monthly-index-maintenance
  BEGIN
    PERFORM cron.unschedule('visao-monthly-index-maintenance');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('visao-monthly-index-maintenance', '30 4 1 * *', $cmd$SELECT public.run_index_maintenance();$cmd$) INTO v_id;
  -- watchdog-ack-sla-alert-hourly
  BEGIN
    PERFORM cron.unschedule('watchdog-ack-sla-alert-hourly');
  EXCEPTION WHEN others THEN null;
  END;
  SELECT cron.schedule('watchdog-ack-sla-alert-hourly', '7 * * * *', $cmd$SELECT net.http_post(url := public.edge_function_url('watchdog-ack-sla-alert'), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers('watchdog-ack-sla-alert'), body := '{}'::jsonb, timeout_milliseconds := 20000)$cmd$) INTO v_id;
END
$cron$;

COMMIT;
