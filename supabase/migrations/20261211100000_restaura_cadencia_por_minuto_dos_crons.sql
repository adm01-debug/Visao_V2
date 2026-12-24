-- N-479 - oito crons perderam a cadencia de um minuto sem que ninguem tivesse
-- decidido isso.
--
-- A 20261203210000_espalha_crons_startup_timeout.sql tinha como premissa
-- "cada job mantem a FREQUENCIA e so muda a fase em relacao ao minuto zero",
-- mas `* * * * *` nao tem fase para deslocar: os nove jobs que rodavam a cada
-- minuto foram empurrados para minutos distintos de uma hora (`7 * * * *`,
-- `8 * * * *`, `2 * * * *` ...) e a frequencia caiu 60x. O proprio bloco
-- `-- ROLLBACK:` daquela migration lista os horarios originais como
-- `* * * * *`, o que confirma que a degradacao foi efeito colateral.
--
-- A 20261208182000_cron_jobs_orfaos_n284.sql reversionou o estado ja degradado
-- ("nomes, agendas e comandos foram copiados de cron.job"), mas o job equivalente
-- do timelapse (`timelapse-capture-tick`) ficou de fora e continua `* * * * *`
-- em producao - prova de que a cadencia por minuto e a intencao do sistema.
--
-- Medido em 2026-12-11 em `pmzxbffnbenkmzpnbehb` (`cron.job_run_details`,
-- 93 execucoes por job): custo medio de 0,03 s a 0,06 s e maximo de 1,04 s nos
-- oito jobs abaixo. A perda do minuto nao e por desempenho.
--
-- As fases que preservaram a frequencia (`1-59/3`, `3-59/15`, `1-59/2`,
-- `6-59/20`, `2-59/5`, `1-59/5`, `*/30`) continuam valendo: elas resolvem a
-- disputa pelo mesmo minuto sem mexer no intervalo.
--
-- Idempotente: rodar de novo reescreve a mesma agenda.

BEGIN;

DO $crons$
DECLARE
  j record;
  v_id bigint;
BEGIN
  FOR j IN
    SELECT * FROM (VALUES
      ('camera-schedules-tick'),                  -- execute_camera_schedules
      ('close-expired-test-sessions'),            -- close_expired_test_sessions
      ('close-stale-dwell-sessions'),             -- close_stale_dwell_sessions
      ('evaluate-dwell-alerts'),                  -- evaluate_dwell_alerts
      ('relay-lease-reaper'),                     -- expire_agent_relay_tasks
      ('onvif-event-puller-minutely'),            -- invoke_onvif_event_puller
      ('rtsp-revalidate-scheduler-every-minute'), -- rtsp-revalidate-scheduler
      ('monitoring-center-dispatch-every-minute') -- monitoring-center-dispatch
    ) AS t(jobname)
  LOOP
    SELECT jobid INTO v_id FROM cron.job WHERE jobname = j.jobname;
    IF v_id IS NULL THEN
      RAISE WARNING 'job % ausente: cadencia nao restaurada', j.jobname;
      CONTINUE;
    END IF;
    PERFORM cron.alter_job(v_id, schedule => '* * * * *');
  END LOOP;
END
$crons$;

COMMIT;

-- ROLLBACK: devolve a cadencia horaria que o espalhamento deixou.
-- SELECT cron.alter_job((SELECT jobid FROM cron.job WHERE jobname = 'camera-schedules-tick'), schedule => '52 * * * *');
-- SELECT cron.alter_job((SELECT jobid FROM cron.job WHERE jobname = 'close-expired-test-sessions'), schedule => '1 * * * *');
-- SELECT cron.alter_job((SELECT jobid FROM cron.job WHERE jobname = 'close-stale-dwell-sessions'), schedule => '2 * * * *');
-- SELECT cron.alter_job((SELECT jobid FROM cron.job WHERE jobname = 'evaluate-dwell-alerts'), schedule => '3 * * * *');
-- SELECT cron.alter_job((SELECT jobid FROM cron.job WHERE jobname = 'relay-lease-reaper'), schedule => '4 * * * *');
-- SELECT cron.alter_job((SELECT jobid FROM cron.job WHERE jobname = 'onvif-event-puller-minutely'), schedule => '6 * * * *');
-- SELECT cron.alter_job((SELECT jobid FROM cron.job WHERE jobname = 'rtsp-revalidate-scheduler-every-minute'), schedule => '7 * * * *');
-- SELECT cron.alter_job((SELECT jobid FROM cron.job WHERE jobname = 'monitoring-center-dispatch-every-minute'), schedule => '8 * * * *');
