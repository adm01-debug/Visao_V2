-- N-185: cursor do despacho de eventos de webhook.
--
-- docs/WEBHOOKS.md:9-20 prometia seis familias de evento, mas so `alert.created`
-- saia: o corpo era montado com string fixa dentro de send-alert-notification e
-- nenhum emissor existia para reconhecimento, zona, status de camera e gravacao.
-- A edge `webhook-events-dispatch` le as tabelas de origem desde o ultimo curso
-- aqui gravado e entrega pela mesma fila assinada de N-186/N-187/N-188.
--
-- Sem linha, a primeira execucao so grava a marca d'agua: nenhuma rajada com o
-- historico inteiro e enviada para a integracao do cliente.
--
-- ROLLBACK:
--   DO $$ BEGIN
--     IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'webhook-events-dispatch-tick') THEN
--       PERFORM cron.unschedule('webhook-events-dispatch-tick');
--     END IF;
--   END $$;
--   DROP TABLE IF EXISTS public.webhook_event_cursor;

BEGIN;

-- lint-ignore: R9 fila/estado de entregador de webhook do sistema (sem dono)
CREATE TABLE IF NOT EXISTS public.webhook_event_cursor (
  -- 'recognition_logs' | 'zone_events' | 'camera_events' | 'video_clips'
  source TEXT NOT NULL PRIMARY KEY,
  last_seen_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.webhook_event_cursor IS
  'Marca d agua do despacho de eventos de webhook (N-185). So a service_role acessa.';

-- Controle interno da edge: nenhuma policy para authenticated.
ALTER TABLE public.webhook_event_cursor ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.webhook_event_cursor FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.webhook_event_cursor TO service_role;

-- Cron de minuto em minuto, com os mesmos helpers das demais edges de cron:
-- `edge_function_url` resolve a URL do projeto e o `x-cron-secret` sai de
-- `internal_cron_secrets` em tempo de execucao (mapeado abaixo), nunca do
-- texto do comando — `cron.job.command` e legivel por administrador.
DO $jobs$
DECLARE
  v_cmd text;
BEGIN
  v_cmd := $cmd$
    SELECT net.http_post(
      url := public.edge_function_url('webhook-events-dispatch'),
      headers := public.edge_function_cron_headers()
        || public.edge_function_cron_extra_headers('webhook-events-dispatch'),
      body := '{}'::jsonb,
      timeout_milliseconds := 55000
    );
  $cmd$;

  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'webhook-events-dispatch-tick') THEN
    PERFORM cron.alter_job(
      (SELECT jobid FROM cron.job WHERE jobname = 'webhook-events-dispatch-tick'),
      schedule => '* * * * *',
      command => v_cmd
    );
  ELSE
    PERFORM cron.schedule('webhook-events-dispatch-tick', '* * * * *', v_cmd);
  END IF;
  RAISE NOTICE 'job webhook-events-dispatch-tick agendado';
END
$jobs$;

-- Mapeia o segredo do cron para esta edge, no mesmo helper das outras. Sem o
-- cadastro em `internal_cron_secrets`, o job sai sem `x-cron-secret` e a
-- guarda continua desligada (retrocompativel).
CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT case
    when _function = 'storage-tiering-orchestrator' then '{"x-orchestrator":"1"}'::jsonb
    when _function in ('csp-anomaly-notify', 'webhook-events-dispatch') then coalesce(
      (select jsonb_build_object('x-cron-secret', secret)
         from public.internal_cron_secrets where name = 'retention_secret'),
      '{}'::jsonb
    )
    else '{}'::jsonb
  end
$function$;

REVOKE ALL ON FUNCTION public.edge_function_cron_extra_headers(text) FROM PUBLIC, anon, authenticated;

COMMIT;
