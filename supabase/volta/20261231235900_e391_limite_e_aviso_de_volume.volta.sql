-- Desfazer de 20261231235900_e391_limite_e_aviso_de_volume (E391: limite de volume do video).
--
-- Aquela migration criou o limite configuravel de volume (video_volume_config),
-- a visao do volume atual (video_volume_atual), a avaliacao do limite com aviso
-- (video_volume_avisos) e o gatilho trg_clip_avalia_volume em stream_recordings.
-- Desfazer remove tudo isto e devolve o banco ao estado anterior.
--
-- As tabelas podem ter dados legitimos (configuracao e avisos): a volta recusa
-- em vez de apagar dado.

\set ON_ERROR_STOP on
BEGIN;

DROP TRIGGER IF EXISTS trg_clip_avalia_volume ON public.stream_recordings;
DROP TRIGGER IF EXISTS trg_clip_avalia_volume ON public.video_clips;

DROP FUNCTION IF EXISTS public.registrar_aviso_de_volume();
DROP FUNCTION IF EXISTS public.avaliar_volume_de_video();
DROP FUNCTION IF EXISTS public.limite_de_volume_de_video();

REVOKE SELECT ON public.video_volume_atual FROM authenticated;
REVOKE SELECT ON public.video_volume_atual FROM service_role;
DROP VIEW IF EXISTS public.video_volume_atual;

DROP POLICY IF EXISTS "Avisos de volume sao legiveis por quem esta logado" ON public.video_volume_avisos;
DROP POLICY IF EXISTS "Limite de volume e legivel por quem esta logado" ON public.video_volume_config;

DO $g$
BEGIN
  -- A configuracao nasce com uma unica linha (id = true, limite padrao de 4000 GB):
  -- essa linha e da propria migration e sai junto; qualquer mudanca e dado e recusa.
  IF to_regclass('public.video_volume_config') IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.video_volume_config
      HAVING count(*) = 1
         AND bool_and(id IS TRUE AND limite_gb = 4000 AND alertar_ao_ultrapassar
                      AND atualizado_por IS NULL)
         AND max(atualizado_em) - min(atualizado_em) <= interval '1 second'
    ) THEN
      RAISE EXCEPTION 'desfazer recusado: public.video_volume_config foi alterado';
    END IF;
  END IF;
  IF to_regclass('public.video_volume_avisos') IS NOT NULL THEN
    IF EXISTS (SELECT 1 FROM public.video_volume_avisos) THEN
      RAISE EXCEPTION 'desfazer recusado: public.video_volume_avisos tem dado';
    END IF;
  END IF;
  DROP TABLE IF EXISTS public.video_volume_avisos;
  DROP TABLE IF EXISTS public.video_volume_config;
END $g$;

COMMIT;
