-- Fecha o `job startup timeout` que sobrou depois de 20261212233000.
--
-- Estado medido em 2026-12-13 em `pmzxbffnbenkmzpnbehb`: 17 falhas de
-- `job startup timeout` nas ultimas 24 h, em duas rajadas (14:42 e 19:05), e
-- ainda quatro jobs `* * * * *` pedindo worker no mesmo segundo zero de cada
-- minuto, contra `max_worker_processes = 6`. A migration anterior consolidou
-- nove rotinas e o despacho de regras, mas deixou estes tres de fora so porque
-- `tests/rls/cron-jobs-commands.sql` fixava o nome deles:
--
--   jobid 37  onvif-event-puller-minutely             -> public.invoke_onvif_event_puller()
--   jobid 133 rtsp-revalidate-scheduler-every-minute  -> net.http_post rtsp-revalidate-scheduler
--   jobid 160 monitoring-center-dispatch-every-minute -> net.http_post monitoring-center-dispatch
--
-- A media de duracao deles e de 0,10 s, ou seja, o que eles gastam nao e tempo
-- de CPU e sim um slot de worker no pico. Absorvidos pelo tique, o minuto passa
-- a pedir UM worker em vez de quatro, e a suite passa a exigir que essas rotinas
-- estejam dentro do tique (o gate nao perde cobertura, muda de lugar).
--
-- O gate `tests/rls/cron-jobs-commands.sql` foi atualizado nesta mesma PR: os
-- dois jobs que ele fixava por nome sairam de `_esperado` e a checagem 15 passou
-- a aceitar o coletor ONVIF dentro do tique.
--
-- Idempotente: rodar de novo recria a funcao e reagenda o mesmo conjunto.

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
            timeout_milliseconds := 55000)$q$),
      (11, 'invoke_onvif_event_puller',   $q$SELECT public.invoke_onvif_event_puller()$q$),
      (12, 'rtsp-revalidate-scheduler',   $q$SELECT net.http_post(
            url := public.edge_function_url('rtsp-revalidate-scheduler'),
            headers := public.edge_function_cron_headers()
              || public.edge_function_cron_extra_headers('rtsp-revalidate-scheduler'),
            body := '{}'::jsonb,
            timeout_milliseconds := 20000)$q$),
      (13, 'monitoring-center-dispatch',  $q$SELECT net.http_post(
            url := public.edge_function_url('monitoring-center-dispatch'),
            headers := public.edge_function_cron_headers()
              || public.edge_function_cron_extra_headers('monitoring-center-dispatch'),
            body := '{}'::jsonb,
            timeout_milliseconds := 20000)$q$)
    ) AS t(ordem, rotina, comando)
    ORDER BY ordem
  LOOP
    -- Uma rotina quebrada nao pode calar as outras doze: o erro fica retido e o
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
  'Executa em sequencia as treze rotinas de minuto. Um job = um worker, para nao estourar max_worker_processes=6.';

REVOKE ALL ON FUNCTION public.tique_crons_um_minuto() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tique_crons_um_minuto() TO service_role;

DO $crons$
DECLARE
  v_nome text;
BEGIN
  FOREACH v_nome IN ARRAY ARRAY[
    'onvif-event-puller-minutely',
    'rtsp-revalidate-scheduler-every-minute',
    'monitoring-center-dispatch-every-minute',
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

-- ROLLBACK: devolve os tres jobs separados e a versao de dez rotinas do tique.
-- SELECT cron.unschedule('tique-crons-um-minuto');
-- SELECT cron.schedule('tique-crons-um-minuto',                   '* * * * *', 'SELECT public.tique_crons_um_minuto()');
-- SELECT cron.schedule('onvif-event-puller-minutely',             '* * * * *', 'SELECT public.invoke_onvif_event_puller()');
-- SELECT cron.schedule('rtsp-revalidate-scheduler-every-minute',  '* * * * *', 'SELECT net.http_post(url := public.edge_function_url(''rtsp-revalidate-scheduler''), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers(''rtsp-revalidate-scheduler''), body := ''{}''::jsonb, timeout_milliseconds := 20000)');
-- SELECT cron.schedule('monitoring-center-dispatch-every-minute', '* * * * *', 'SELECT net.http_post(url := public.edge_function_url(''monitoring-center-dispatch''), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers(''monitoring-center-dispatch''), body := ''{}''::jsonb, timeout_milliseconds := 20000)');