-- Desfazer de 20261229180000: devolve edge_function_cron_extra_headers()
-- ao corpo vivo de 20261227183000 (sem notification-email-dispatch na lista).
-- Nenhuma coluna ou tabela e removida aqui.
\set ON_ERROR_STOP on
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
COMMIT;
