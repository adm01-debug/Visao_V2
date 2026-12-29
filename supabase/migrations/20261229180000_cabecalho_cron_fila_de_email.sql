-- E058: `notification-email-dispatch` entra na lista de funcoes que recebem
-- `x-cron-secret` das rotinas agendadas.
--
-- Sem isso o cron chama a edge sem o cabecalho e ela responde 401 em todo
-- disparo, deixando a fila de e-mail de `notification_dispatches` parada.
--
-- ROLLBACK: reexecutar o corpo desta funcao da 20261227183000 (sem a linha
-- nova). Nenhuma coluna ou tabela e criada aqui.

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
      'notification-email-dispatch',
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
