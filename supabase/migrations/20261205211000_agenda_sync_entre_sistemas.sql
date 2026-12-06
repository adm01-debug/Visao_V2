-- ROLLBACK: `select cron.unschedule('parceiros-sync-diario');` e
-- `select cron.unschedule('catalogo-sync-diario');` — e remover as duas edges
-- do CASE de `edge_function_cron_extra_headers`. O espelho ja gravado
-- permanece: reverter a agenda para a rotina, nao apaga dado sincronizado.

BEGIN;

-- Decisao do dono: o Visao_V2 espelha por rotina o que e de outro sistema
-- (Singu_V2, Departamento_Pessoal_V3, Promo_Gifts_V4). As edges
-- `parceiros-sync` e `catalogo-sync` existiam sem ninguem chamando — sem
-- agenda, o espelho ficaria sempre vazio.
--
-- A guarda das edges (`assertCronSecret`) so passa quem manda
-- `x-cron-secret`. O valor vive em `internal_cron_secrets` e chega ao job pelo
-- helper de headers extras, nunca no corpo do comando.
INSERT INTO public.internal_cron_secrets (name, secret)
VALUES ('sync_entre_sistemas', encode(gen_random_bytes(32), 'hex'))
ON CONFLICT (name) DO NOTHING;

CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  SELECT CASE
    WHEN _function = 'storage-tiering-orchestrator' THEN '{"x-orchestrator":"1"}'::jsonb
    WHEN _function IN ('parceiros-sync', 'catalogo-sync') THEN coalesce(
      (SELECT jsonb_build_object('x-cron-secret', secret)
         FROM public.internal_cron_secrets WHERE name = 'sync_entre_sistemas'),
      '{}'::jsonb
    )
    WHEN _function IN (
      'csp-anomaly-notify',
      'glacier-stuck-monitor',
      'monitoring-center-dispatch',
      'preview-telemetry-alert',
      'vault-coverage-watchdog',
      'watchdog-ack-sla-alert'
    ) THEN coalesce(
      (SELECT jsonb_build_object('x-cron-secret', secret)
         FROM public.internal_cron_secrets WHERE name = 'retention_secret'),
      '{}'::jsonb
    )
    ELSE '{}'::jsonb
  END;
$fn$;

DO $jobs$
DECLARE
  v_parceiros text;
  v_catalogo text;
BEGIN
  v_parceiros := $cmd$
    SELECT net.http_post(
      url := public.edge_function_url('parceiros-sync'),
      headers := public.edge_function_cron_headers()
        || public.edge_function_cron_extra_headers('parceiros-sync'),
      body := '{}'::jsonb,
      timeout_milliseconds := 90000
    );
  $cmd$;

  v_catalogo := $cmd$
    SELECT net.http_post(
      url := public.edge_function_url('catalogo-sync'),
      headers := public.edge_function_cron_headers()
        || public.edge_function_cron_extra_headers('catalogo-sync'),
      body := '{}'::jsonb,
      timeout_milliseconds := 90000
    );
  $cmd$;

  -- Madrugada, fora do horario comercial: a leitura percorre o cadastro
  -- inteiro da origem e nao pode competir com o uso normal do sistema.
  -- 15 e 45 minutos para as duas rotinas nao disputarem a mesma janela.
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'parceiros-sync-diario') THEN
    PERFORM cron.alter_job(
      (SELECT jobid FROM cron.job WHERE jobname = 'parceiros-sync-diario'),
      schedule => '15 4 * * *',
      command => v_parceiros
    );
  ELSE
    PERFORM cron.schedule('parceiros-sync-diario', '15 4 * * *', v_parceiros);
  END IF;

  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'catalogo-sync-diario') THEN
    PERFORM cron.alter_job(
      (SELECT jobid FROM cron.job WHERE jobname = 'catalogo-sync-diario'),
      schedule => '45 4 * * *',
      command => v_catalogo
    );
  ELSE
    PERFORM cron.schedule('catalogo-sync-diario', '45 4 * * *', v_catalogo);
  END IF;
END
$jobs$;

COMMIT;
