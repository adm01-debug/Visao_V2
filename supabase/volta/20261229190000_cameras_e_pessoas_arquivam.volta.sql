-- Desfazer: 20261229190000_cameras_e_pessoas_arquivam
--
-- Volta com zero arquivados nestas quatro tabelas; senão, desfaça antes.
-- O que esta migration substituiu é devolvido como estava: o índice cameras_nvr_channel_unique sem o
-- filtro. As funções de arquivamento da 20261229170000_limpar_dados_arquiva (tg_arquivar_no_lugar_de_excluir,
-- resumo_arquivados, listar_arquivados, desarquivar) NÃO são recriadas aqui de propósito: pertencem
-- àquela migration. Depois desta volta, rode a volta da 170000, se ela estiver no banco.
--
-- Os gatilhos dinâmicos (trg_ab_recusa_*) são descobertos por catálogo, porque a lista depende das
-- chaves estrangeiras que existirem no banco.

BEGIN;

DO $$
DECLARE
  _t text;
  _v record;
BEGIN
  FOREACH _t IN ARRAY ARRAY['cameras', 'nvrs', 'registered_persons', 'face_embeddings'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.%I', _t);
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.%I', _t);
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.%I', _t);
    EXECUTE format('DROP INDEX IF EXISTS public.%I', 'idx_' || _t || '_arquivados');
  END LOOP;

  FOREACH _t IN ARRAY ARRAY[
    'camera_ptz_config', 'face_recognition_configs', 'onvif_event_subscriptions', 'recording_configs',
    'rtsp_revalidation_schedules', 'stream_alert_thresholds', 'timelapse_configs'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Câmera arquivada fica fora das telas" ON public.%I', _t);
  END LOOP;

  FOR _v IN
    SELECT c.conrelid::regclass::text AS filha, a.attname AS coluna
      FROM pg_constraint c
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
     WHERE c.contype = 'f'
       AND c.confrelid IN ('public.cameras'::regclass, 'public.nvrs'::regclass,
                           'public.zones'::regclass, 'public.registered_persons'::regclass)
       AND c.conrelid <> 'public.biometric_consent_events'::regclass
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %s', 'trg_ab_recusa_' || _v.coluna, _v.filha);
  END LOOP;
END $$;

DROP FUNCTION IF EXISTS public.desarquivar(text, timestamptz, uuid);
DROP FUNCTION IF EXISTS public.listar_arquivados();
DROP FUNCTION IF EXISTS public.resumo_arquivados(text[], timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.camera_arquivada(uuid);
DROP FUNCTION IF EXISTS public.tg_recusa_item_arquivado();
DROP FUNCTION IF EXISTS public.tg_arquivar_no_lugar_de_excluir();

DROP INDEX IF EXISTS public.cameras_nvr_channel_unique;
CREATE UNIQUE INDEX cameras_nvr_channel_unique ON public.cameras (nvr_id, channel_number)
  WHERE nvr_id IS NOT NULL;

-- As colunas archived_* ficam: a 20261229170000_limpar_dados_arquiva usa as mesmas nas tabelas dela.

COMMIT;
