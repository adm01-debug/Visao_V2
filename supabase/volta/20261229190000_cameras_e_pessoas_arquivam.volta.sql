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

-- Acesso à função depende também do EXECUTE nativo de PUBLIC: recriar com CREATE FUNCTION
-- devolve esse EXECUTE sem ninguém ver. Guarda o estado exato (ACL da função) de cada
-- função que a restauração vairecriar, antes de qualquer DROP.
DROP TABLE IF EXISTS public.desfazer_20261229190000_acl;
CREATE TABLE public.desfazer_20261229190000_acl AS
SELECT p.oid::regprocedure::text AS funcao, p.proacl
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
 WHERE n.nspname = 'public'
   AND p.proacl IS NOT NULL
   AND p.proname IN ('evaluate_and_restart_streams', 'evaluate_dwell_alerts', 'resolve_schedule_cameras',
       'evaluate_vehicle_recurrence', 'detect_camera_clock_skew', 'correlate_backlog_root_cause',
       'tick_timelapse_capture', 'authorize_ingest_publish', 'detect_stale_ingest_publishers',
       'rule_eligible_io_port', 'get_camera_stream_url', 'get_camera_stream_url_v2',
       'get_ptz_password', 'set_ptz_password', 'apply_camera_setup', 'import_settings_backup',
       'tg_arquivar_no_lugar_de_excluir');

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

  -- As funções de outras entregas que chamam camera_arquivada() precisam sair antes, senão o
  -- DROP esbarra nelas. Para cada uma, o corpo de ANTES de esta migration rodar é copiado para
  -- public.desfazer_20261229190000_funcoes: desfazer é o caminho do arrependimento, e derrubar
  -- função que a entrega não criou (authorize_ingest_publish, evaluate_vehicle_recurrence…)
  -- deixava a produção pior do que estava. A cópia também é o que devolve essas funções na volta.
  CREATE TABLE IF NOT EXISTS public.desfazer_20261229190000_funcoes (
    funcao text PRIMARY KEY,
    corpo  text NOT NULL,
    copiado_em timestamptz NOT NULL DEFAULT now()
  );

  FOR _v IN
    SELECT DISTINCT n.nspname AS esquema, p.proname AS nome
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.proname <> 'camera_arquivada'
       AND p.proname NOT LIKE 'tg_%'
       AND p.prosrc ILIKE '%camera_arquivada%'
  LOOP
    -- A migration já guardou o corpo de antes; aqui só se ele não estiver guardado
    -- (banco que recebeu a migration antes desta versão do desfazer).
    EXECUTE format(
      'INSERT INTO public.desfazer_20261229190000_funcoes (funcao, corpo)
       SELECT p.oid::regprocedure::text, pg_get_functiondef(p.oid)
         FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = %L AND p.proname = %L
       ON CONFLICT (funcao) DO NOTHING', _v.esquema, _v.nome);
    RAISE NOTICE 'derrubada %.% antes de camera_arquivada (corpo guardado em public.desfazer_20261229190000_funcoes)', _v.esquema, _v.nome;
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
  -- Só os gatilhos criados por esta migration (trg_aa_*, trg_ab_*) e o de desarquivamento.
  -- Gatilho de outra entrega sobre tg_arquivar_no_lugar_de_excluir (20261230200000) fica:
  -- derrubá-lo apagaria trabalho alheio e o texto dele precisa continuar valendo.
  FOR _v IN
    SELECT c.relname AS filha, t.tgname AS gatilho
      FROM pg_trigger t
      JOIN pg_class c ON c.oid = t.tgrelid
      JOIN pg_proc  p ON p.oid = t.tgfoid
      JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.proname IN ('tg_arquivar_no_lugar_de_excluir', 'tg_recusa_item_arquivado', 'camera_arquivada')
       AND NOT t.tgisinternal
       AND (t.tgname LIKE 'trg_aa\_%' OR t.tgname LIKE 'trg_ab\_%')
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', _v.gatilho, _v.filha);
  END LOOP;
END $$;

DROP FUNCTION IF EXISTS public.desarquivar(text, timestamptz, uuid);
DROP FUNCTION IF EXISTS public.listar_arquivados();
DROP FUNCTION IF EXISTS public.resumo_arquivados(text[], timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.camera_arquivada(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.tg_recusa_item_arquivado();
-- Esta migration fez "CREATE OR REPLACE" nesta função (que já existia desde a
-- 20261229172000), então a definição anterior está guardada e volta na restauração abaixo.
DROP FUNCTION IF EXISTS public.tg_arquivar_no_lugar_de_excluir();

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

-- A restauração fica por último: ela recria as funções de outras entregas (e a
-- tg_arquivar_no_lugar_de_excluir, que esta migration tinha trocado) com o corpo de antes.
-- Sem ela, desfazer voltava um banco com as telas de exclusão quebradas.
DO $$
DECLARE
  _v record;
  _p record;
BEGIN
  FOR _v IN
    SELECT funcao, corpo FROM public.desfazer_20261229190000_funcoes ORDER BY funcao
  LOOP
    RAISE NOTICE 'devolvida %', _v.funcao;
    EXECUTE _v.corpo;
    -- Recriar a função devolve o EXECUTE de PUBLIC; o desfazer tem de deixar o acesso
    -- exatamente como era, senão ele abre para visitante o que a produção tinha fechado.
    FOR _p IN
      SELECT papel, pode_executar FROM public.desfazer_20261229190000_permissoes
       WHERE funcao = _v.funcao
    LOOP
      IF _p.pode_executar THEN
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO %I', _v.funcao, _p.papel);
      ELSE
        EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM %I', _v.funcao, _p.papel);
      END IF;
    END LOOP;
  END LOOP;
  -- Acesso volta ao que era, item a item (inclusive o EXECUTE de PUBLIC, que é nativo).
  FOR _v IN SELECT funcao, proacl FROM public.desfazer_20261229190000_acl ORDER BY funcao
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', _v.funcao);
    FOR _p IN
      SELECT (a.grantee)::regrole::text AS papel, a.privilege_type
        FROM aclexplode(_v.proacl) a
       WHERE a.grantee <> 0
    LOOP
      EXECUTE format('GRANT %s ON FUNCTION %s TO %I', _p.privilege_type, _v.funcao, _p.papel);
    END LOOP;
  END LOOP;
  DROP TABLE IF EXISTS public.desfazer_20261229190000_acl;
  -- só depois de devolver tudo: guarda o que a produção tinha antes desta migration
  DROP TABLE IF EXISTS public.desfazer_20261229190000_funcoes;
  DROP TABLE IF EXISTS public.desfazer_20261229190000_permissoes;
END $$;

COMMIT;
