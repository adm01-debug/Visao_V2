-- N-051 (continuacao): alerta novo de alta severidade chega ao celular
-- mesmo com o app fechado, via Web Push.
--
-- `push-notify` faz o envio (VAPID + criptografia da assinatura). Este
-- migration so liga o alerta ao dispatcher usando os helpers de cron que o
-- projeto ja usa (`edge_function_url`, `edge_function_cron_headers`,
-- `edge_function_cron_extra_headers`). Se `VAPID_PRIVATE_KEY` nao estiver
-- configurada, a edge responde 501 e o alerta segue o fluxo normal.

BEGIN;

CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT case
    when _function = 'storage-tiering-orchestrator' then '{"x-orchestrator":"1"}'::jsonb
    when _function in ('csp-anomaly-notify', 'webhook-events-dispatch', 'push-notify') then coalesce(
      (select jsonb_build_object('x-cron-secret', secret)
         from public.internal_cron_secrets where name = 'retention_secret'),
      '{}'::jsonb
    )
    else '{}'::jsonb
  end
$function$;

CREATE OR REPLACE FUNCTION public.push_alert_dispatch(_alert_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.alerts a
     WHERE a.id = _alert_id
       AND a.severity IN ('high', 'critical')
       AND coalesce(a.is_test, false) = false
  ) THEN
    RETURN;
  END IF;

  PERFORM net.http_post(
    url := public.edge_function_url('push-notify'),
    headers := public.edge_function_cron_headers()
               || public.edge_function_cron_extra_headers('push-notify'),
    body := jsonb_build_object('alertId', _alert_id),
    timeout_milliseconds := 10000
  );
EXCEPTION WHEN OTHERS THEN
  -- Push e melhor-esforco: nunca faz o INSERT do alerta falhar.
  RAISE WARNING 'push_alert_dispatch falhou para %: %', _alert_id, SQLERRM;
END
$function$;

REVOKE ALL ON FUNCTION public.push_alert_dispatch(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_alerts_push_notify()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM public.push_alert_dispatch(NEW.id);
  RETURN NEW;
END
$function$;

REVOKE ALL ON FUNCTION public.trg_alerts_push_notify() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS alerts_push_notify ON public.alerts;
CREATE TRIGGER alerts_push_notify
  AFTER INSERT ON public.alerts
  FOR EACH ROW
  WHEN (NEW.severity IN ('high', 'critical'))
  EXECUTE FUNCTION public.trg_alerts_push_notify();

COMMIT;

-- ROLLBACK:
-- DROP TRIGGER IF EXISTS alerts_push_notify ON public.alerts;
-- DROP FUNCTION IF EXISTS public.trg_alerts_push_notify();
-- DROP FUNCTION IF EXISTS public.push_alert_dispatch(uuid);
-- -- edge_function_cron_extra_headers(): restaurar o corpo anterior (remover
-- -- 'push-notify' da lista de edges que recebem x-cron-secret); a copia de
-- -- referencia esta em 20261206000000_webhook_event_cursor.sql
