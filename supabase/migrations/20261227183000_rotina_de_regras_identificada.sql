-- A rotina de regras se identifica como as outras rotinas: `x-cron-secret`.
--
-- 1. `process-automation-rules` entra na lista de `edge_function_cron_extra_headers`.
-- 2. `dispatch_pending_rule_alerts` passa a mandar esse cabecalho. O resto do corpo e o mesmo.
--
-- Ordem: esta migration ANTES da nova versao da edge. Sozinha ela nao muda nada: a versao
-- anterior ignora o cabecalho a mais.
--
-- ROLLBACK: primeiro publicar a versao anterior da edge; depois restaurar o corpo de
-- `edge_function_cron_extra_headers` da 20261224120000 e o de `dispatch_pending_rule_alerts`
-- da 20261203190000, com CREATE OR REPLACE (DROP perderia as permissoes).

BEGIN;

CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
  SELECT case
    when _function = 'storage-tiering-orchestrator' then coalesce(
      (select jsonb_build_object('x-orchestrator', '1', 'x-cron-secret', secret)
         from public.internal_cron_secrets where name = 'retention_secret'),
      '{"x-orchestrator":"1"}'::jsonb
    )
    when _function in (
      'camera-health-monitor',
      'connectivity-resolution-alert',
      'cron-watchdog',
      'cron-watchdog-escalate',
      'csp-anomaly-notify',
      'glacier-stuck-monitor',
      'maintenance-alerts-dispatch',
      'monitoring-center-dispatch',
      'preview-telemetry-alert',
      'process-automation-rules',
      'push-notify',
      'rtsp-revalidate-scheduler',
      'send-report-email',
      'storage-purge',
      'stream-health-probe',
      'vault-coverage-watchdog',
      'watchdog-ack-sla-alert',
      'webhook-events-dispatch',
      'webhook-retry'
    ) then coalesce(
      (select jsonb_build_object('x-cron-secret', secret)
         from public.internal_cron_secrets where name = 'retention_secret'),
      '{}'::jsonb
    )
    else '{}'::jsonb
  end
$function$;

CREATE OR REPLACE FUNCTION public.dispatch_pending_rule_alerts(p_limit integer DEFAULT 25)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _lote    jsonb;
  _total   integer;
  _request bigint;
BEGIN
  SELECT coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb), count(*)
    INTO _lote, _total
    FROM public.claim_pending_rule_alerts(p_limit, 120) c;

  IF _total = 0 THEN
    RETURN 0;
  END IF;

  _request := net.http_post(
    url     := public.edge_function_url('process-automation-rules'),
    headers := public.edge_function_cron_headers()
               || public.edge_function_cron_extra_headers('process-automation-rules'),
    body    := jsonb_build_object('alerts', _lote),
    timeout_milliseconds := 15000
  );

  PERFORM set_config('app.last_rule_dispatch_request', _request::text, true);
  RETURN _total;
END;
$function$;

REVOKE ALL ON FUNCTION public.edge_function_cron_extra_headers(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.edge_function_cron_extra_headers(text) TO service_role;
REVOKE ALL ON FUNCTION public.dispatch_pending_rule_alerts(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dispatch_pending_rule_alerts(integer) TO service_role;

COMMIT;
