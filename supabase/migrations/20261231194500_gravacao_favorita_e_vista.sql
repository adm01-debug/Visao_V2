-- Favoritar gravação e marcar como vista. A 20251219013705 já desenhava as duas colunas, mas a tabela
-- de produção nasceu sem elas, e a peça de tela que as usa (clips/ClipCard) ficou sem onde gravar.
-- Quem escreve é o dono da gravação, pela política "Users can update their own clips" que já existe.
--
-- ROLLBACK:
--   ALTER TABLE public.video_clips DROP COLUMN IF EXISTS is_favorite, DROP COLUMN IF EXISTS is_viewed;

BEGIN;

ALTER TABLE public.video_clips
  ADD COLUMN IF NOT EXISTS is_favorite boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_viewed boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.video_clips.is_favorite IS 'Marcada pelo dono na tela Gravações.';
COMMENT ON COLUMN public.video_clips.is_viewed IS 'Vira true quando o dono abre a gravação ou a marca como vista.';

COMMIT;
