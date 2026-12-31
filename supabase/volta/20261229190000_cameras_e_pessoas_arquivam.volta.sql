-- Desfazer: 20261229190000_cameras_e_pessoas_arquivam
--
-- Volta com zero arquivados nestas quatro tabelas; senão, desfaça antes.
-- O que esta migration substituiu é devolvido como estava: o índice cameras_nvr_channel_unique sem o
-- filtro. As funções de arquivamento da 20261229172000_limpar_dados_arquiva (tg_arquivar_no_lugar_de_excluir,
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

  -- A regra "Câmera arquivada fica fora das telas" pode ter sido criada em qualquer tabela com
  -- camera_id (a migration a recria nas que existirem no banco). Varrê-las por catálogo, senão o
  -- DROP de camera_arquivada esbarra em "other objects depend on it".
  FOR _v IN
    SELECT n.nspname AS esquema, c.relname AS tabela
      FROM pg_policy p
      JOIN pg_class c ON c.oid = p.polrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE p.polname = 'Câmera arquivada fica fora das telas'
       AND n.nspname = 'public'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Câmera arquivada fica fora das telas" ON %I.%I', _v.esquema, _v.tabela);
  END LOOP;

  -- As funções de outras entregas que chamam camera_arquivada() precisam sair antes. Só são
  -- derrubadas as que dependem dela; as demais ficam. O RAISE NOTICE lista cada uma para quem roda
  -- saber o que recriar (a volta da entrega dona do texto de antes).
  FOR _v IN
    SELECT DISTINCT n.nspname AS esquema, p.proname AS nome
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.proname <> 'camera_arquivada'
       AND p.proname NOT LIKE 'tg_%'
       AND p.prosrc ILIKE '%camera_arquivada%'
  LOOP
    RAISE NOTICE 'derrubada %.% antes de camera_arquivada', _v.esquema, _v.nome;
    EXECUTE format('DROP FUNCTION IF EXISTS %I.%I', _v.esquema, _v.nome);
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

-- Gatilho é dependente da função no catálogo e o DROP FUNCTION não derruba gatilho
-- que vive em tabela de outra migration (cameras, gravadores, pessoas…). Sem esta
-- varredura o desfazer parava em "cannot drop function ... because other objects
-- depend on it" — o defeito relatado pelo coordenador.
DO $$
DECLARE
  _v record;
BEGIN
  FOR _v IN
    SELECT c.relname AS filha, t.tgname AS gatilho
      FROM pg_trigger t
      JOIN pg_class c ON c.oid = t.tgrelid
      JOIN pg_proc  p ON p.oid = t.tgfoid
      JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.proname IN (
         'tg_arquivar_no_lugar_de_excluir',
         'tg_recusa_item_arquivado',
         'camera_arquivada'
       )
       AND NOT t.tgisinternal
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', _v.gatilho, _v.filha);
  END LOOP;
END $$;

DROP FUNCTION IF EXISTS public.desarquivar(text, timestamptz, uuid);
DROP FUNCTION IF EXISTS public.listar_arquivados();
DROP FUNCTION IF EXISTS public.resumo_arquivados(text[], timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.camera_arquivada(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.tg_recusa_item_arquivado() CASCADE;
DROP FUNCTION IF EXISTS public.tg_arquivar_no_lugar_de_excluir() CASCADE;

DROP INDEX IF EXISTS public.cameras_nvr_channel_unique;
CREATE UNIQUE INDEX cameras_nvr_channel_unique ON public.cameras (nvr_id, channel_number)
  WHERE nvr_id IS NOT NULL;

-- As colunas archived_* da 20261229172000_limpar_dados_arquiva ficam (ela depende delas).
-- Aqui só sai a marca que ESTA migration acrescentou às tabelas que já existiam, se
-- não sobrou nenhum item arquivado — senão a linha arquivada reapareceria nas telas.
DO $$
DECLARE
  _t text;
  _restou bigint;
BEGIN
  FOREACH _t IN ARRAY ARRAY['cameras', 'nvrs', 'gravadores', 'pessoas', 'face_embeddings'] LOOP
    CONTINUE WHEN to_regclass('public.' || _t) IS NULL;
    CONTINUE WHEN NOT EXISTS (
      SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = _t AND column_name = 'archived_at'
    );
    EXECUTE format('SELECT count(*) FROM public.%I WHERE archived_at IS NOT NULL', _t) INTO _restou;
    IF _restou <> 0 THEN
      RAISE NOTICE 'public.% mantem as colunas archived_*: % item(ns) arquivado(s); desarquive antes', _t, _restou;
      CONTINUE;
    END IF;
    EXECUTE format(
      'ALTER TABLE public.%I DROP COLUMN IF EXISTS archived_at, DROP COLUMN IF EXISTS archived_by, DROP COLUMN IF EXISTS archived_reason',
      _t);
  END LOOP;
END $$;

COMMIT;
