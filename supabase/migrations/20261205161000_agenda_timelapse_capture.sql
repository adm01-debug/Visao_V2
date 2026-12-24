-- ROLLBACK: `select cron.unschedule('timelapse-capture-tick');` e
-- `delete from public.internal_cron_secrets where name = 'timelapse_capture';`
-- As imagens ja gravadas em `camera-snapshots` e as linhas de
-- `timelapse_snapshots` permanecem (nao ha perda de dado ao reverter).

BEGIN;

-- `tick_timelapse_capture()` so avanca `last_capture_at`; nenhum processo do
-- repositorio lia essa marcacao, entao a tela `/timelapse` nunca tinha imagem.
-- A edge `timelapse-capture` consome a marcacao e grava o snapshot.
--
-- O cron do banco nao consegue portar a chave de servico, entao o segredo vem
-- de `internal_cron_secrets` -- mesmo desenho do `onvif-event-puller`.
INSERT INTO public.internal_cron_secrets (name, secret)
VALUES ('timelapse_capture', encode(gen_random_bytes(32), 'hex'))
ON CONFLICT (name) DO NOTHING;

-- Helper que devolve o segredo para o header do job, no formato que o
-- `edge_function_cron_extra_headers` usa. Nao exposto ao anon.
CREATE OR REPLACE FUNCTION public.cron_internal_secret(_name text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'x-internal-secret',
    coalesce((SELECT secret FROM public.internal_cron_secrets WHERE name = _name), '')
  );
$function$;

REVOKE ALL ON FUNCTION public.cron_internal_secret(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cron_internal_secret(text) FROM anon, authenticated;

-- Uma linha por (config, marcacao): o job pode ser disparado duas vezes no
-- mesmo minuto e sem isto a captura duplicaria.
CREATE UNIQUE INDEX IF NOT EXISTS timelapse_snapshots_config_captured_uidx
  ON public.timelapse_snapshots (config_id, captured_at);

-- A cada minuto, acompanhando o job que marca `last_capture_at`.
DO $jobs$
DECLARE
  v_cmd text;
BEGIN
  v_cmd := $cmd$
    SELECT net.http_post(
      url := public.edge_function_url('timelapse-capture'),
      headers := public.edge_function_cron_headers()
        || public.cron_internal_secret('timelapse_capture'),
      body := '{"limit": 20}'::jsonb,
      timeout_milliseconds := 50000
    );
  $cmd$;

  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'timelapse-capture-tick') THEN
    PERFORM cron.alter_job(
      (SELECT jobid FROM cron.job WHERE jobname = 'timelapse-capture-tick'),
      schedule => '* * * * *',
      command => v_cmd
    );
  ELSE
    PERFORM cron.schedule('timelapse-capture-tick', '* * * * *', v_cmd);
  END IF;
  RAISE NOTICE 'job timelapse-capture-tick agendado';
END
$jobs$;
-- `timelapse_videos` e o que a tela `/timelapse` lista; nada preenchia a tabela.
INSERT INTO public.internal_cron_secrets (name, secret)
VALUES ('timelapse_render', encode(gen_random_bytes(32), 'hex'))
ON CONFLICT (name) DO NOTHING;

-- Render diario as 03:20 UTC (00:20 em Sao Paulo), quando o dia anterior fechou.
DO $jobs$
DECLARE
  v_cmd text;
BEGIN
  v_cmd := $cmd$
    SELECT net.http_post(
      url := public.edge_function_url('timelapse-render'),
      headers := public.edge_function_cron_headers()
        || public.cron_internal_secret('timelapse_render'),
      body := '{"limit": 3}'::jsonb,
      timeout_milliseconds := 150000
    );
  $cmd$;

  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'timelapse-render-daily') THEN
    PERFORM cron.alter_job(
      (SELECT jobid FROM cron.job WHERE jobname = 'timelapse-render-daily'),
      schedule => '20 3 * * *',
      command => v_cmd
    );
  ELSE
    PERFORM cron.schedule('timelapse-render-daily', '20 3 * * *', v_cmd);
  END IF;
  RAISE NOTICE 'job timelapse-render-daily agendado';
END
$jobs$;

COMMIT;