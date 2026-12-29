-- N-089 (correcao) - a limpeza de gravacoes vencidas nunca rodou de verdade.
--
-- Medido em producao em 2026-12-09: o job `video-retention-cleanup` (03:45)
-- executou 2 vezes e falhou nas 2 com
--   ERROR: Direct deletion from storage tables is not allowed. Use the Storage API instead.
-- A versao anterior (20261207180000) apagava `storage.objects` direto e o
-- Supabase instala um trigger de protecao que recusa QUALQUER DELETE nessa
-- tabela. A excecao derrubava a transacao inteira, entao nem o
-- `status = 'expired'` ficava gravado: a retencao de video era 100%
-- inoperante e o bucket crescia sem limite.
--
-- Correcao: o SQL nao toca mais em `storage.objects`. Ele marca os clipes como
-- vencidos, limpa as URLs assinadas e enfileira o binario em
-- `storage_purge_queue`. A edge `storage-purge` drena a fila pela Storage API
-- (o caminho suportado para remover objeto), disparada pelo cron
-- `storage-purge-dispatch` a cada 10 minutos.
--
-- ROLLBACK:
--   SELECT cron.unschedule('storage-purge-dispatch');
--   DROP FUNCTION IF EXISTS public.claim_storage_purge_batch(integer);
--   DROP FUNCTION IF EXISTS public.run_video_retention_cleanup(integer);
--   DROP TABLE IF EXISTS public.storage_purge_queue;
--   (a versao anterior da funcao esta em 20261207180000; ela falhava todo dia.
--    Os binarios ja purgados nao voltam.)

BEGIN;

-- lint-ignore: R9 tabela anterior a R9: divida declarada em docs/estado/separacao-de-dados-e122.md
CREATE TABLE IF NOT EXISTS public.storage_purge_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id text NOT NULL,
  object_path text NOT NULL,
  motivo text NOT NULL DEFAULT 'retencao_video',
  status text NOT NULL DEFAULT 'pending',
  tentativas integer NOT NULL DEFAULT 0,
  erro text,
  criado_em timestamptz NOT NULL DEFAULT now(),
  processado_em timestamptz,
  CONSTRAINT storage_purge_queue_status_check
    CHECK (status IN ('pending', 'processing', 'done', 'failed'))
);

COMMENT ON TABLE public.storage_purge_queue IS
  'Fila de objetos a remover do Storage pela API. O SQL nao pode apagar storage.objects (trigger de protecao do Supabase); a edge storage-purge drena esta fila.';

CREATE UNIQUE INDEX IF NOT EXISTS storage_purge_queue_pendente_uniq
  ON public.storage_purge_queue (bucket_id, object_path)
  WHERE status IN ('pending', 'processing');

CREATE INDEX IF NOT EXISTS storage_purge_queue_status_idx
  ON public.storage_purge_queue (status, criado_em);

ALTER TABLE public.storage_purge_queue ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.storage_purge_queue FROM anon, authenticated, PUBLIC;
GRANT ALL ON public.storage_purge_queue TO service_role;

-- Reivindica um lote com lease. Sem `FOR UPDATE SKIP LOCKED` dois disparos do
-- cron poderiam pegar a mesma linha e a segunda remocao falharia com 404.
CREATE OR REPLACE FUNCTION public.claim_storage_purge_batch(
  p_limit integer DEFAULT 50
)
RETURNS SETOF public.storage_purge_queue
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _limite integer := GREATEST(1, LEAST(500, COALESCE(p_limit, 50)));
BEGIN
  -- Lease vencido (edge morreu no meio) volta para a fila.
  UPDATE public.storage_purge_queue
     SET status = 'pending', processado_em = NULL
   WHERE status = 'processing'
     AND processado_em < now() - interval '1 hour';

  RETURN QUERY
  WITH lote AS (
    SELECT q.id
      FROM public.storage_purge_queue q
     WHERE q.status = 'pending'
     ORDER BY q.criado_em
     LIMIT _limite
     FOR UPDATE SKIP LOCKED
  )
  UPDATE public.storage_purge_queue t
     SET status = 'processing',
         tentativas = t.tentativas + 1,
         processado_em = now()
    FROM lote
   WHERE t.id = lote.id
  RETURNING t.*;
END;
$function$;

REVOKE ALL ON FUNCTION public.claim_storage_purge_batch(integer) FROM anon, authenticated, PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_storage_purge_batch(integer) TO service_role;

CREATE OR REPLACE FUNCTION public.run_video_retention_cleanup(
  p_default_days integer DEFAULT 30
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _default_days integer := GREATEST(1, LEAST(3650, COALESCE(p_default_days, 30)));
  _expired bigint := 0;
  _queued bigint := 0;
  _per_camera jsonb;
BEGIN
  WITH alvo AS (
    SELECT c.id
      FROM public.video_clips c
      LEFT JOIN public.recording_configs rc ON rc.camera_id = c.camera_id
     WHERE c.status <> 'expired'
       AND COALESCE(c.end_time, c.start_time, c.created_at)
           < now() - make_interval(days => COALESCE(rc.retention_days, _default_days))
  ), atualizado AS (
    UPDATE public.video_clips v
       SET status = 'expired',
           file_url = NULL,
           thumbnail_url = NULL
      FROM alvo
     WHERE v.id = alvo.id
    RETURNING v.id
  )
  SELECT count(*) INTO _expired FROM atualizado;

  -- O binario vai para a fila: `storage.objects` so muda pela Storage API.
  WITH enfileirado AS (
    INSERT INTO public.storage_purge_queue (bucket_id, object_path, motivo)
    SELECT 'camera-clips', p, 'retencao_video'
      FROM public.video_clips c
     CROSS JOIN LATERAL (VALUES (c.storage_path), (c.thumbnail_storage_path)) AS t(p)
     WHERE c.status = 'expired'
       AND p IS NOT NULL
       AND NOT EXISTS (
         SELECT 1
           FROM public.storage_purge_queue q
          WHERE q.bucket_id = 'camera-clips'
            AND q.object_path = p
            AND q.status IN ('pending', 'processing', 'done')
       )
    ON CONFLICT DO NOTHING
    RETURNING 1
  )
  SELECT count(*) INTO _queued FROM enfileirado;

  SELECT jsonb_object_agg(camera_id, total) INTO _per_camera
    FROM (
      SELECT camera_id, count(*) AS total
        FROM public.video_clips
       WHERE status = 'expired'
       GROUP BY camera_id
    ) t;

  RETURN jsonb_build_object(
    'expired', _expired,
    'queued', _queued,
    'default_days', _default_days,
    'by_camera', COALESCE(_per_camera, '{}'::jsonb),
    'ran_at', now()
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.run_video_retention_cleanup(integer) FROM anon, authenticated, PUBLIC;
GRANT EXECUTE ON FUNCTION public.run_video_retention_cleanup(integer) TO service_role;

-- A edge precisa do x-cron-secret; a lista de funcoes que recebem esse header
-- fica centralizada em `edge_function_cron_extra_headers`.
CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
  SELECT case
    when _function = 'storage-tiering-orchestrator' then '{"x-orchestrator":"1"}'::jsonb
    when _function in ('csp-anomaly-notify', 'webhook-events-dispatch', 'push-notify', 'storage-purge') then coalesce(
      (select jsonb_build_object('x-cron-secret', secret)
         from public.internal_cron_secrets where name = 'retention_secret'),
      '{}'::jsonb
    )
    else '{}'::jsonb
  end
$function$;

SELECT cron.schedule(
  'storage-purge-dispatch',
  '*/10 * * * *',
  $cmd$
    SELECT net.http_post(
      url := public.edge_function_url('storage-purge'),
      headers := public.edge_function_cron_headers()
                 || public.edge_function_cron_extra_headers('storage-purge'),
      body := '{}'::jsonb,
      timeout_milliseconds := 25000
    );
  $cmd$
);

COMMIT;
