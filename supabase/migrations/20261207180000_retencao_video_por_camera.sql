-- N-089 - Limpeza de gravacoes respeita o prazo configurado por camera.
--
-- Achado: `run_retention_cleanup()` (jobs `visao-daily-retention`, 03:30, e
-- `daily-retention-cleanup`, 03:00, ambos ativos em producao) apaga
-- `query_telemetry`, `idempotency_keys`, `edge_cache`, `api_usage_logs` e
-- `audit_logs`. Ele NAO toca em `video_clips`: nenhuma migration, funcao ou
-- edge apagava clip vencido. Somado a N-088 (`recording_configs` vazia e sem
-- escritor), o prazo de retencao existia apenas como promessa de tela.
--
-- Esta migration acrescenta a parte de video sem alterar os prazos que ja
-- estavam combinados para as outras tabelas:
--   * dias configurados por camera em `recording_configs.retention_days`;
--   * sem configuracao, cai no parametro (30 dias por padrao);
--   * o objeto no bucket sai junto do registro.
--
-- Nao apaga o registro: marca `status = 'expired'` e limpa `file_url`/
-- `thumbnail_url` (URLs assinadas que ja venceram). O historico de que houve
-- gravacao naquele intervalo continua auditavel, sem o binario.
--
-- ROLLBACK:
--   SELECT cron.unschedule('video-retention-cleanup');
--   DROP FUNCTION IF EXISTS public.run_video_retention_cleanup(integer);
--   DROP INDEX IF EXISTS public.recording_configs_camera_user_uniq;
--   ALTER TABLE public.video_clips
--     DROP COLUMN IF EXISTS storage_path,
--     DROP COLUMN IF EXISTS thumbnail_storage_path;
--   UPDATE public.video_clips SET status = 'completed' WHERE status = 'expired';
--   (o binario removido do bucket nao volta; este rollback desfaz o codigo.)

BEGIN;

-- Configuracoes sem camera nao se aplicam a nenhuma camera.
DELETE FROM public.recording_configs WHERE camera_id IS NULL;

-- Duas linhas para a mesma camera faziam a UI ler uma e a limpeza ler outra.
DELETE FROM public.recording_configs a
USING public.recording_configs b
WHERE a.camera_id = b.camera_id
  AND a.user_id = b.user_id
  AND a.created_at < b.created_at;

CREATE UNIQUE INDEX IF NOT EXISTS recording_configs_camera_user_uniq
  ON public.recording_configs (user_id, camera_id);

-- O `file_url` e uma URL assinada de 7 dias: depois disso o path do arquivo
-- dentro do bucket nao pode mais ser reconstruido a partir dela. Guardar o
-- path separado e o que permite apagar o binario vencido.
ALTER TABLE public.video_clips
  ADD COLUMN IF NOT EXISTS storage_path text,
  ADD COLUMN IF NOT EXISTS thumbnail_storage_path text;

COMMENT ON COLUMN public.video_clips.storage_path IS
  'Path do objeto no bucket `camera-clips` (ex.: {user}/{camera}/123_clip.webm). Usado pela limpeza de retencao.';

CREATE OR REPLACE FUNCTION public.run_video_retention_cleanup(
  p_default_days integer DEFAULT 30
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
  _default_days integer := GREATEST(1, LEAST(3650, COALESCE(p_default_days, 30)));
  _expired bigint := 0;
  _objects bigint := 0;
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

  -- Remove o binario que sobrou no bucket. O path sai do `file_url` assinado.
  WITH orfaos AS (
    SELECT o.id
    FROM storage.objects o
    JOIN public.video_clips c
      ON o.name = c.storage_path
    WHERE c.status = 'expired'
      AND c.storage_path IS NOT NULL
      AND o.bucket_id IN ('camera-clips', 'recordings', 'camera-continuous')
  ), apagados AS (
    DELETE FROM storage.objects s USING orfaos
     WHERE s.id = orfaos.id
    RETURNING s.id
  )
  SELECT count(*) INTO _objects FROM apagados;

  SELECT jsonb_object_agg(camera_id, total) INTO _per_camera
    FROM (
      SELECT camera_id, count(*) AS total
        FROM public.video_clips
       WHERE status = 'expired'
       GROUP BY camera_id
    ) t;

  RETURN jsonb_build_object(
    'expired', _expired,
    'objects_removed', _objects,
    'default_days', _default_days,
    'by_camera', COALESCE(_per_camera, '{}'::jsonb),
    'ran_at', now()
  );
END;
$fn$;

REVOKE ALL ON FUNCTION public.run_video_retention_cleanup(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.run_video_retention_cleanup(integer) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.run_video_retention_cleanup(integer) TO service_role;

DO $job$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'video-retention-cleanup') THEN
    PERFORM cron.schedule(
      'video-retention-cleanup',
      '45 3 * * *',
      $cron$SELECT public.run_video_retention_cleanup();$cron$
    );
  END IF;
END;
$job$;

COMMIT;
