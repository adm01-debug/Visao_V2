-- Convergencia entre o que as migrations declaram e o que o banco de producao
-- tem hoje nos helpers do pg_cron.
--
-- Medido em 2026-12-10 no projeto pmzxbffnbenkmzpnbehb (pg_proc):
--   * public.edge_function_url(text) esta com o fallback literal para
--     'https://pmzxbffnbenkmzpnbehb.supabase.co' e NAO le
--     internal_cron_secrets.supabase_url. Esse e o texto que a
--     20261126221000 declara como superado: com ele um banco de teste sem
--     configuracao instala cron apontando para producao.
--   * public.invoke_onvif_event_puller() esta com search_path = public,
--     extensions (a 20261126221000 declara public).
--   * internal_cron_secrets nao tem a chave supabase_url, embora a
--     20261126221000 a documente como fonte configuravel da URL.
--   * camera_health_monitor_every_3m roda em '1-59/3 * * * *', fase que nenhuma
--     migration escreveu (as demais fases espalhadas vieram da 20261203210000 e
--     da 20261208182000).
-- Nada disso veio de migration: foi alterado direto no banco. A suite
-- tests/rls/cron-jobs-commands.sql reprova esses quatro pontos desde entao.
--
-- Correcao: reafirma os helpers exatamente como a 20261126221000 os declara,
-- cadastra a URL do projeto na tabela de segredos (para os 14 jobs de cron
-- continuarem resolvendo a URL depois de remover o literal) e adota a fase de
-- 1-59/3 do monitor de cameras como decisao documentada, em vez de deixa-la
-- como deriva invisivel.
--
-- Idempotente: reaplicar reescreve as mesmas funcoes, nao duplica o segredo e
-- reagenda o mesmo horario.
--
-- Seguranca: nenhum valor sensivel entra aqui. `supabase_url` e a URL publica do
-- projeto; as chaves (cron_anon_key, retention_secret, onvif_event_puller...)
-- seguem cadastradas fora das migrations. Em banco de teste, cadastrar
-- `supabase_url` apontando para o proprio projeto do teste antes de instalar o
-- cron, como sempre.

BEGIN;

-- 1) URL de edge function sem host literal: GUC ou tabela de segredos.
CREATE OR REPLACE FUNCTION public.edge_function_url(_function text)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT coalesce(
    nullif(current_setting('app.settings.supabase_url', true), ''),
    (SELECT secret FROM public.internal_cron_secrets WHERE name = 'supabase_url')
  ) || '/functions/v1/' || _function
$function$;

revoke all on function public.edge_function_url(text) from PUBLIC, anon, authenticated;
grant execute on function public.edge_function_url(text) to service_role;

comment on function public.edge_function_url(text) is
  'URL de uma edge function do projeto corrente (app.settings.supabase_url ou internal_cron_secrets.supabase_url); NULL sem configuracao.';

-- 2) A fonte configuravel que faltava, para os jobs nao ficarem sem URL.
INSERT INTO public.internal_cron_secrets (name, secret)
SELECT 'supabase_url', 'https://pmzxbffnbenkmzpnbehb.supabase.co'
WHERE NOT EXISTS (
  SELECT 1 FROM public.internal_cron_secrets WHERE name = 'supabase_url'
);

-- 3) Coletor ONVIF de volta ao search_path declarado (sem extensions).
CREATE OR REPLACE FUNCTION public.invoke_onvif_event_puller()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_secret text;
  v_url text;
BEGIN
  SELECT secret INTO v_secret
    FROM public.internal_cron_secrets WHERE name = 'onvif_event_puller';
  IF v_secret IS NULL THEN
    RAISE WARNING 'segredo do coletor ONVIF ausente; chamada abortada';
    RETURN;
  END IF;

  v_url := public.edge_function_url('onvif-event-puller');
  IF v_url IS NULL THEN
    RAISE WARNING 'sem URL de projeto configurada; chamada abortada';
    RETURN;
  END IF;

  PERFORM net.http_post(
    url     := v_url,
    headers := public.edge_function_cron_headers() || jsonb_build_object('x-internal-secret', v_secret),
    body    := '{}'::jsonb,
    timeout_milliseconds := 50000
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.invoke_onvif_event_puller() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_onvif_event_puller() TO service_role;

-- 4) Fase do monitor de cameras: mesma frequencia, minuto deslocado para nao
--    colidir com os outros jobs que disparam no minuto zero (mesma logica da
--    20261203210000, que espalhou dezenove jobs e derrubou o `job startup
--    timeout`).
SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'camera_health_monitor_every_3m' LIMIT 1)
    , schedule => '1-59/3 * * * *'
)
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'camera_health_monitor_every_3m');

COMMIT;

-- ROLLBACK:
--   recriar public.edge_function_url(text) com o texto anterior (fallback
--   literal 'https://pmzxbffnbenkmzpnbehb.supabase.co');
--   recriar public.invoke_onvif_event_puller() com search_path = public, extensions;
--   delete from public.internal_cron_secrets where name = 'supabase_url';
--   select cron.alter_job(1, schedule => '*/3 * * * *');   -- jobid do monitor de cameras
