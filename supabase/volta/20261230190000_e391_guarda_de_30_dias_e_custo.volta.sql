\set ON_ERROR_STOP on
BEGIN;
DROP TRIGGER IF EXISTS "trg_camera_nasce_com_guarda" ON public.cameras;
DROP FUNCTION IF EXISTS criar_config_de_gravacao_da_camera();
DROP FUNCTION IF EXISTS custo_mensal_do_video_continuo(integer,integer,integer,numeric);
COMMIT;
