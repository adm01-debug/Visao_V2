-- E391 — 30 dias de guarda do vídeo contínuo e custo mensal
--
-- ROLLBACK:
--   BEGIN;
--   DROP TRIGGER IF EXISTS trg_camera_nasce_com_guarda ON public.cameras;
--   DROP FUNCTION IF EXISTS public.criar_config_de_gravacao_da_camera();
--   DROP FUNCTION IF EXISTS public.custo_mensal_do_video_continuo(integer, integer, integer, numeric);
--   -- As configs criadas por esta migration ficam: apagá-las tiraria a guarda
--   -- de uma câmera já em operação. Para desfazer só as que nasceram aqui:
--   --   DELETE FROM public.recording_configs WHERE retention_days = 30 AND id IN (...);
--   COMMIT;
--
-- Problema medido em 30/12: a câmera nasce sem config de gravação.
-- `createCamera` (src/hooks/useCameras.ts:71) faz INSERT só em `cameras`,
-- e nenhuma trigger criava `recording_configs`. Resultado em produção:
-- 2 câmeras, 0 configs, 0 clipes. A guarda de 30 dias aprovada em 23/12
-- (Q89) nunca valia, porque a rotina de retenção não tem de onde ler.
--
-- Aqui a config nasce com a câmera, pelo banco, para valer também quando
-- o cadastro chega pela fila offline (useCameras enfileira a linha pronta).
-- Os defaults da tabela já são os aprovados: retention_days = 30,
-- quality = medium, format = webm.

BEGIN;

CREATE OR REPLACE FUNCTION public.criar_config_de_gravacao_da_camera()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
BEGIN
  INSERT INTO public.recording_configs (user_id, camera_id, retention_days)
  VALUES (NEW.user_id, NEW.id, 30)
  ON CONFLICT (user_id, camera_id) DO NOTHING;
  RETURN NEW;
END;
$fn$;

REVOKE ALL ON FUNCTION public.criar_config_de_gravacao_da_camera() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_camera_nasce_com_guarda ON public.cameras;
CREATE TRIGGER trg_camera_nasce_com_guarda
AFTER INSERT ON public.cameras
FOR EACH ROW
EXECUTE FUNCTION public.criar_config_de_gravacao_da_camera();

-- Câmeras que já existem e nunca receberam config (as 2 de produção).
INSERT INTO public.recording_configs (user_id, camera_id, retention_days)
SELECT c.user_id, c.id, 30
FROM public.cameras c
WHERE NOT EXISTS (
  SELECT 1 FROM public.recording_configs rc WHERE rc.camera_id = c.id
)
ON CONFLICT (user_id, camera_id) DO NOTHING;

-- Custo mensal do vídeo contínuo, por faixa de bitrate.
-- Não há bitrate medido em produção (camera_bandwidth_samples e
-- camera_bandwidth_hourly estão vazias), então o custo é calculado por
-- faixa padrão de H.264, e a fórmula fica aqui para ser refeita quando
-- houver medição real do primeiro fluxo gravado.
--
-- GB por câmera por dia = kbps * 86400 / 8 / 1e6 / 1000 * 1000  -> kbps * 10.8
-- (kbps/8 = KB/s, * 86400 s = KB/dia, /1e6 = GB/dia)
CREATE OR REPLACE FUNCTION public.custo_mensal_do_video_continuo(
  p_cameras integer DEFAULT 6,
  p_kbps integer DEFAULT 2048,
  p_dias integer DEFAULT 30,
  p_preco_gb numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SET search_path TO 'public'
AS $fn$
DECLARE
  v_gb_camera_dia numeric;
  v_gb_total      numeric;
BEGIN
  v_gb_camera_dia := p_kbps / 8.0 * 86400.0 / 1000000.0;
  v_gb_total      := round(v_gb_camera_dia * p_cameras * p_dias, 1);

  RETURN jsonb_build_object(
    'cameras',            p_cameras,
    'kbps',               p_kbps,
    'dias',               p_dias,
    'gb_por_camera_dia',  round(v_gb_camera_dia, 2),
    'gb_por_camera_30d',  round(v_gb_camera_dia * p_dias, 1),
    'gb_total_mes',       v_gb_total,
    'preco_gb',           p_preco_gb,
    'custo_mes',          CASE WHEN p_preco_gb IS NULL THEN NULL
                               ELSE round(v_gb_total * p_preco_gb, 2) END
  );
END;
$fn$;

GRANT EXECUTE ON FUNCTION public.custo_mensal_do_video_continuo(integer, integer, integer, numeric)
  TO authenticated, service_role;

COMMIT;
