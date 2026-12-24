-- Faz o tique do minuto mandar o segredo que `webhook-retry` realmente confere.
--
-- Estado medido em 2026-12-13 em `pmzxbffnbenkmzpnbehb`: o item 9 do tique
-- chamava `public.cron_internal_secret('webhook_retry')`, mas essa funcao le a
-- tabela `internal_cron_secrets`, onde nao existe linha com esse nome (as linhas
-- sao `retention_secret`, `timelapse_capture`, `timelapse_render`,
-- `frame_producer`, `onvif_event_puller`, `supabase_url`, `cron_anon_key`).
-- Resultado: o cabecalho enviado era `{"x-internal-secret": ""}` e a edge
-- `webhook-retry`, que confere `x-cron-secret` contra `RETENTION_SECRET`,
-- respondia 401 em TODA execucao.
--
-- Prova: POST identico ao do tique devolveu 401 `{"error":"unauthorized"}`,
-- enquanto o mesmo POST com `edge_function_cron_extra_headers('webhook-retry')`
-- (que monta `x-cron-secret`) devolveu 200. Em `net._http_response`, a janela
-- de 25 min tinha exatamente 25 respostas 401 -- uma por minuto, o item 9.
--
-- Efeito pratico: a fila de reentrega de webhooks deixou de ser drenada por
-- cron desde que o tique foi criado (2026-12-12 23:30). A fila estava vazia no
-- momento da correcao, ou seja, o defeito nao gerou perda de evento, mas
-- qualquer falha de webhook ficaria parada.
--
-- Correcao: uma linha. O item 9 passa a montar o cabecalho por
-- `edge_function_cron_extra_headers('webhook-retry')`, a mesma funcao ja usada
-- pelo item 10 (`webhook-events-dispatch`) e pelos demais jobs de cron.
-- Nenhuma outra rotina do tique muda.
--
-- Idempotente: CREATE OR REPLACE da mesma funcao e o mesmo reagendamento.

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
              || public.edge_function_cron_extra_headers('webhook-retry'),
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