-- O tique do minuto gastava um slot de worker por rotina e o motor de regras
-- rodava uma vez por hora.
--
-- 1) `cron.job_run_details` mostra 19 inicios no mesmo minuto nos picos e
--    `max_worker_processes = 6`. Os doze jobs `* * * * *` pediam worker ao mesmo
--    tempo no segundo zero de cada minuto; quando a fila passava do limite o
--    pg_cron devolvia `job startup timeout` e o watchdog anunciava "sistema fora
--    do ar". Medido em 2026-12-12 em `pmzxbffnbenkmzpnbehb`: 21 falhas em 3 dias,
--    todas com essa mensagem, e nenhuma das rotinas tem defeito proprio.
--
-- 2) `avaliar-regras-de-automacao` estava agendado como `45 * * * * *`. Este
--    pg_cron le 5 campos: o sexto e ignorado e a agenda efetiva e "minuto 45 de
--    toda hora". Medido: 2 execucoes em 70 minutos, intervalo de 01:00:05. A
--    fila `rule_alert_queue` ficava parada 59 minutos por hora, ao contrario do
--    que a propria migration de origem (`20261203190000_liga_motor_de_regras.sql`,
--    secao 7) dizia estar fazendo.
--
-- Correcao: uma funcao consolida as nove rotinas de minuto que nao tem gate
-- fixando o nome do job, mais o despacho de regras, em um unico inicio por
-- minuto. A cadencia de cada rotina continua 1/minuto; o que cai e a quantidade
-- de workers pedidos ao mesmo tempo (9 + 1 -> 1).
--
-- Ficaram de fora, de proposito: `onvif-event-puller-minutely`,
-- `rtsp-revalidate-scheduler-every-minute` e
-- `monitoring-center-dispatch-every-minute` sao fixados por nome em
-- `tests/rls/cron-jobs-commands.sql`.
--
-- Idempotente: rodar de novo recria a funcao e reagenda o mesmo job.

BEGIN;

CREATE OR REPLACE FUNCTION public.tique_crons_um_minuto()
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = public
AS $fn$
DECLARE
  v_item   record;
  v_ok     integer := 0;
  v_falhas text[] := '{}';
BEGIN
  FOR v_item IN
    SELECT * FROM (VALUES
      ( 1, 'execute_camera_schedules',   $q$SELECT public.execute_camera_schedules()$q$),
      ( 2, 'close_expired_test_sessions', $q$SELECT public.close_expired_test_sessions()$q$),
      ( 3, 'close_stale_dwell_sessions',  $q$SELECT public.close_stale_dwell_sessions()$q$),
      ( 4, 'evaluate_dwell_alerts',       $q$SELECT public.evaluate_dwell_alerts()$q$),
      ( 5, 'expire_agent_relay_tasks',    $q$SELECT public.expire_agent_relay_tasks()$q$),
      ( 6, 'tick_timelapse_capture',      $q$SELECT public.tick_timelapse_capture()$q$),
      ( 7, 'dispatch_pending_rule_alerts', $q$SELECT public.dispatch_pending_rule_alerts(40)$q$),
      ( 8, 'timelapse-capture',           $q$SELECT net.http_post(
            url := public.edge_function_url('timelapse-capture'),
            headers := public.edge_function_cron_headers()
              || public.cron_internal_secret('timelapse_capture'),
            body := '{"limit": 20}'::jsonb,
            timeout_milliseconds := 50000)$q$),
      ( 9, 'webhook-retry',               $q$SELECT net.http_post(
            url := public.edge_function_url('webhook-retry'),
            headers := public.edge_function_cron_headers()
              || public.cron_internal_secret('webhook_retry'),
            body := '{}'::jsonb,
            timeout_milliseconds := 55000)$q$),
      (10, 'webhook-events-dispatch',     $q$SELECT net.http_post(
            url := public.edge_function_url('webhook-events-dispatch'),
            headers := public.edge_function_cron_headers()
              || public.edge_function_cron_extra_headers('webhook-events-dispatch'),
            body := '{}'::jsonb,
            timeout_milliseconds := 55000)$q$)
    ) AS t(ordem, rotina, comando)
    ORDER BY ordem
  LOOP
    -- Uma rotina quebrada nao pode calar as outras nove: o erro fica retido e o
    -- job termina em falha no fim, para o watchdog ver o conjunto.
    BEGIN
      EXECUTE v_item.comando;
      v_ok := v_ok + 1;
    EXCEPTION WHEN OTHERS THEN
      v_falhas := v_falhas || format('%s: %s', v_item.rotina, SQLERRM);
    END;
  END LOOP;

  IF cardinality(v_falhas) > 0 THEN
    RAISE EXCEPTION 'tique_crons_um_minuto: % rotina(s) falharam (% ok): %',
      cardinality(v_falhas), v_ok, array_to_string(v_falhas, ' | ');
  END IF;

  RETURN jsonb_build_object('rotinas_ok', v_ok);
END
$fn$;

COMMENT ON FUNCTION public.tique_crons_um_minuto() IS
  'Executa em sequencia as rotinas de minuto que antes eram nove jobs separados. Um job = um worker, para nao estourar max_worker_processes=6.';

REVOKE ALL ON FUNCTION public.tique_crons_um_minuto() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tique_crons_um_minuto() TO service_role;

DO $crons$
DECLARE
  v_nome text;
BEGIN
  FOREACH v_nome IN ARRAY ARRAY[
    'camera-schedules-tick',
    'close-expired-test-sessions',
    'close-stale-dwell-sessions',
    'evaluate-dwell-alerts',
    'relay-lease-reaper',
    'tick-timelapse-capture-mark',
    'timelapse-capture-tick',
    'webhook-retry-tick',
    'webhook-events-dispatch-tick',
    'avaliar-regras-de-automacao',
    'tique-crons-um-minuto'
  ]
  LOOP
    PERFORM cron.unschedule(v_nome) WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = v_nome);
  END LOOP;

  PERFORM cron.schedule(
    'tique-crons-um-minuto',
    '* * * * *',
    $cron$SELECT public.tique_crons_um_minuto()$cron$
  );
END
$crons$;

COMMIT;

-- ROLLBACK: devolve os dez jobs separados com as agendas originais.
-- SELECT cron.unschedule('tique-crons-um-minuto');
-- SELECT cron.schedule('camera-schedules-tick',                    '* * * * *', 'SELECT public.execute_camera_schedules()');
-- SELECT cron.schedule('close-expired-test-sessions',              '* * * * *', 'SELECT public.close_expired_test_sessions()');
-- SELECT cron.schedule('close-stale-dwell-sessions',               '* * * * *', 'select public.close_stale_dwell_sessions()');
-- SELECT cron.schedule('evaluate-dwell-alerts',                    '* * * * *', 'select public.evaluate_dwell_alerts()');
-- SELECT cron.schedule('relay-lease-reaper',                       '* * * * *', 'select public.expire_agent_relay_tasks()');
-- SELECT cron.schedule('tick-timelapse-capture-mark',              '* * * * *', 'SELECT public.tick_timelapse_capture()');
-- SELECT cron.schedule('timelapse-capture-tick',                   '* * * * *', 'SELECT net.http_post(url := public.edge_function_url(''timelapse-capture''), headers := public.edge_function_cron_headers() || public.cron_internal_secret(''timelapse_capture''), body := ''{"limit": 20}''::jsonb, timeout_milliseconds := 50000)');
-- SELECT cron.schedule('webhook-retry-tick',                       '* * * * *', 'SELECT net.http_post(url := public.edge_function_url(''webhook-retry''), headers := public.edge_function_cron_headers() || public.cron_internal_secret(''webhook_retry''), body := ''{}''::jsonb, timeout_milliseconds := 55000)');
-- SELECT cron.schedule('webhook-events-dispatch-tick',             '* * * * *', 'SELECT net.http_post(url := public.edge_function_url(''webhook-events-dispatch''), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers(''webhook-events-dispatch''), body := ''{}''::jsonb, timeout_milliseconds := 55000)');
-- SELECT cron.schedule('avaliar-regras-de-automacao',              '* * * * *', 'SELECT public.dispatch_pending_rule_alerts(40)');
-- DROP FUNCTION IF EXISTS public.tique_crons_um_minuto();
