-- N-xxx — crons disputavam o mesmo minuto e ~10% das execucoes falhavam com
-- `job startup timeout`.
--
-- Medido em 2026-12-03 (`cron.job_run_details`, 7 dias): 531 de 5476 execucoes
-- do jobid 33, 528 do 36, 527 do 32, 526 do 34, 526 do 116, 523 do 31, 523 do
-- 35, 522 do 112, 516 do 37 e 282 do 113 terminaram em `job startup timeout`.
-- Causa: nove jobs em `* * * * *` e sete em `*/15 * * * *` disparando no mesmo
-- segundo, com `max_connections = 60` (33 sessoes ativas no momento da analise).
-- O job nao falha a tarefa: nao chega a iniciar.
--
-- Correcao: cada job mantem a FREQUENCIA e so muda a fase em relacao ao minuto
-- zero. Nenhuma linha de dado e lida, escrita ou apagada, e nenhuma funcao e
-- alterada — so o `schedule` do agendamento.
--
-- Idempotente: rodar de novo reescreve os mesmos horarios.

BEGIN;

SELECT cron.alter_job(31,  schedule => '0 * * * *');       -- execute_camera_schedules
SELECT cron.alter_job(32,  schedule => '1 * * * *');       -- close_expired_test_sessions
SELECT cron.alter_job(33,  schedule => '2 * * * *');       -- close_stale_dwell_sessions
SELECT cron.alter_job(34,  schedule => '3 * * * *');       -- evaluate_dwell_alerts
SELECT cron.alter_job(35,  schedule => '4 * * * *');       -- expire_agent_relay_tasks
SELECT cron.alter_job(36,  schedule => '5 * * * *');       -- tick_timelapse_capture
SELECT cron.alter_job(37,  schedule => '6 * * * *');       -- invoke_onvif_event_puller
SELECT cron.alter_job(112, schedule => '7 * * * *');       -- rtsp-revalidate-scheduler
SELECT cron.alter_job(116, schedule => '8 * * * *');       -- monitoring-center-dispatch

SELECT cron.alter_job(46,  schedule => '0-59/15 * * * *'); -- escalate_stale_maintenance_alerts
SELECT cron.alter_job(47,  schedule => '1-59/15 * * * *'); -- check_relay_reliability_and_alert
SELECT cron.alter_job(48,  schedule => '2-59/15 * * * *'); -- check_csp_anomaly
SELECT cron.alter_job(111, schedule => '3-59/15 * * * *'); -- preview-telemetry-alert
SELECT cron.alter_job(117, schedule => '4-59/15 * * * *'); -- glacier-stuck-monitor
SELECT cron.alter_job(118, schedule => '5-59/15 * * * *'); -- storage-tiering-orchestrator
SELECT cron.alter_job(119, schedule => '6-59/15 * * * *'); -- vault-coverage-watchdog

-- Bloco das 03:00 (purga/limpeza diaria): cinco jobs em 15 3 e tres em 17 3.
SELECT cron.alter_job(7,  schedule => '2 3 * * *');        -- prune_preview_telemetry_events
SELECT cron.alter_job(8,  schedule => '4 3 * * *');        -- purge_timelapse_snapshots
SELECT cron.alter_job(9,  schedule => '9 3 * * *');        -- purge_bandwidth_samples
SELECT cron.alter_job(10, schedule => '11 3 * * *');       -- purge_agent_relay_tasks
SELECT cron.alter_job(4,  schedule => '13 3 * * *');       -- prune_edge_function_error_audit
SELECT cron.alter_job(5,  schedule => '19 3 * * *');       -- prune_cron_watchdog_escalations
SELECT cron.alter_job(6,  schedule => '21 3 * * *');       -- prune_cron_watchdog_runs
SELECT cron.alter_job(11, schedule => '23 3 * * *');       -- cleanup_old_test_events
SELECT cron.alter_job(18, schedule => '25 3 * * *');       -- ensure_future_partitions

COMMIT;

-- ROLLBACK: restaura os horarios anteriores ao aplicar.
-- SELECT cron.alter_job(31,  schedule => '* * * * *');
-- SELECT cron.alter_job(32,  schedule => '* * * * *');
-- SELECT cron.alter_job(33,  schedule => '* * * * *');
-- SELECT cron.alter_job(34,  schedule => '* * * * *');
-- SELECT cron.alter_job(35,  schedule => '* * * * *');
-- SELECT cron.alter_job(36,  schedule => '* * * * *');
-- SELECT cron.alter_job(37,  schedule => '* * * * *');
-- SELECT cron.alter_job(112, schedule => '* * * * *');
-- SELECT cron.alter_job(116, schedule => '* * * * *');
-- SELECT cron.alter_job(46,  schedule => '*/15 * * * *');
-- SELECT cron.alter_job(47,  schedule => '*/15 * * * *');
-- SELECT cron.alter_job(48,  schedule => '*/15 * * * *');
-- SELECT cron.alter_job(111, schedule => '*/15 * * * *');
-- SELECT cron.alter_job(117, schedule => '*/15 * * * *');
-- SELECT cron.alter_job(118, schedule => '*/15 * * * *');
-- SELECT cron.alter_job(119, schedule => '*/15 * * * *');
-- SELECT cron.alter_job(4,  schedule => '15 3 * * *');
-- SELECT cron.alter_job(5,  schedule => '15 3 * * *');
-- SELECT cron.alter_job(6,  schedule => '17 3 * * *');
-- SELECT cron.alter_job(7,  schedule => '15 3 * * *');
-- SELECT cron.alter_job(8,  schedule => '15 3 * * *');
-- SELECT cron.alter_job(9,  schedule => '15 3 * * *');
-- SELECT cron.alter_job(10, schedule => '15 3 * * *');
-- SELECT cron.alter_job(11, schedule => '17 3 * * *');
-- SELECT cron.alter_job(18, schedule => '17 3 * * *');
