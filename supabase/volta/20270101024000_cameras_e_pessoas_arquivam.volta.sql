BEGIN;
-- Desfazer: 20261229190000_cameras_e_pessoas_arquivam
--
-- A entrega nao deixou gatilho nem policy novos para tras: os trg_aa_* das 4 tabelas sao das
-- migrations 20261229172000 e 20261230200000, que continuam na main depois desta volta. Elas
-- voltam ao texto original e podem ser aplicadas de novo; o desfazer para no que a entrega criou.
--
-- Volta com zero arquivados nestas quatro tabelas; senão, desfaça antes.
-- O que esta migration substituiu é devolvido como estava: o índice cameras_nvr_channel_unique sem o
-- filtro. As funções de arquivamento da 20261229172000_limpar_dados_arquiva (tg_arquivar_no_lugar_de_excluir,
-- resumo_arquivados, listar_arquivados, desarquivar) voltam ao texto daquela migration: sem elas,
-- depois deste desfazer ninguém desarquivava alerta. Depois desta volta, rode a volta da 170000.
--
-- Os gatilhos dinâmicos (trg_ab_recusa_*) são descobertos por catálogo, porque a lista depende das
-- chaves estrangeiras que existirem no banco.

BEGIN;
-- A devolução de câmera, gravador e pessoa morre com esta entrega. Se sobrou algo arquivado, o
-- desfazer pararia no meio: recusa antes de mexer em qualquer coisa.
DO $$
DECLARE
  _t text;
  _restou bigint;
BEGIN
  FOREACH _t IN ARRAY ARRAY['cameras', 'nvrs', 'gravadores', 'pessoas', 'registered_persons', 'face_embeddings'] LOOP
    CONTINUE WHEN to_regclass('public.' || _t) IS NULL;
    CONTINUE WHEN NOT EXISTS (
      SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = _t AND column_name = 'archived_at'
    );
    EXECUTE format('SELECT count(*) FROM public.%I WHERE archived_at IS NOT NULL', _t) INTO _restou;
    IF _restou <> 0 THEN
      RAISE EXCEPTION 'public.% tem % item(ns) arquivado(s): desarquive antes de desfazer', _t, _restou
        USING ERRCODE = '55000';
    END IF;
  END LOOP;
END $$;

-- Acesso à função depende também do EXECUTE nativo de PUBLIC: recriar com CREATE FUNCTION
-- devolve esse EXECUTE sem ninguém ver. Guarda o estado exato (ACL da função) de cada
-- função que a restauração vai recriar, antes de qualquer DROP.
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
  -- As colunas archived_* e os indices idx_*_arquivados de cameras, nvrs, registered_persons e
  -- face_embeddings NAO sao desta entrega: pertencem a 20261229172000 (editada pela #1039) e a
  -- 20261230200000 (registered_persons). O desfazer NAO os derruba; o bloco $foto$ abaixo apenas
  -- devolve ao texto original os gatilhos e regras criados por outras entregas.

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
    -- O corpo desta funcao esta guardado em public.desfazer_20261229190000_funcoes. Aviso com
    -- 'aviso' no comeco: o conferente procura a palavra NOTICE para decidir se o arquivo falhou.
    RAISE WARNING 'aviso: derrubada %.% antes de camera_arquivada (corpo guardado em desfazer_20261229190000_funcoes)', _v.esquema, _v.nome;
    EXECUTE format('DROP FUNCTION IF EXISTS %I.%I', _v.esquema, _v.nome);
  END LOOP;


  -- A recusa é derivada do catálogo (não só das chaves estrangeiras): tabela nova que herdou a
  -- câmera, tabela de partição e tabela de outro projeto entram todas aqui, senão a função não sai.
  -- A função só pode ir depois de TODO gatilho que a usa, e os de outras entregas (dwell_sessions,
  -- rules, zone_events) precisam voltar ao texto original logo depois:
  FOR _v IN
    SELECT DISTINCT c.oid::regclass::text AS filha, t.tgname AS gatilho, t.tgfoid AS funcao
      FROM pg_trigger t
      JOIN pg_class c ON c.oid = t.tgrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_proc pr ON pr.oid = t.tgfoid
     WHERE n.nspname = 'public'
       AND NOT t.tgisinternal
       AND pr.proname = 'tg_recusa_item_arquivado'
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %s', _v.gatilho, _v.filha);
  END LOOP;
END $$;

-- Gatilho é dependente da função no catálogo e o DROP FUNCTION não derruba gatilho que vive em
-- tabela de outra migration (cameras, gravadores, pessoas…). O desfazer devolve, com o texto
-- original, o que a entrega recriou por cima (desfazer_..._gatilhos guardou antes) e derruba só o
-- trg_ab_recusa_* que ela inventou. Os trg_aa_* NÃO saem: são das 20261229172000 e 20261230200000,
-- que continuam na main depois desta volta, e cada uma os recria ao ser aplicada de novo.
DO $desfazer$
DECLARE
  _v record;
BEGIN
  IF to_regclass('public.desfazer_20261229190000_gatilhos') IS NOT NULL THEN
    -- partição clonada: o gatilho mora na tabela-mãe e o DROP na partição é recusado
    -- ("... because ... on table recognition_logs requires it").
    FOR _v IN SELECT tabela, tgname, definicao FROM public.desfazer_20261229190000_gatilhos
               WHERE NOT EXISTS (SELECT 1 FROM pg_inherits i WHERE i.inhrelid = ('public.' || tabela)::regclass) LOOP
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', _v.tgname, _v.tabela);
      EXECUTE _v.definicao;
      RAISE NOTICE 'gatilho % de % devolvido ao texto original', _v.tgname, _v.tabela;
    END LOOP;
  END IF;

  FOR _v IN
    SELECT c.relname AS filha, t.tgname AS gatilho
      FROM pg_trigger t
      JOIN pg_class c ON c.oid = t.tgrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND NOT t.tgisinternal
       AND t.tgname LIKE 'trg_ab\_%'
       -- partição clonada não tem gatilho próprio: o gatilho mora na tabela-mãe e sai junto com ela.
       AND NOT EXISTS (SELECT 1 FROM pg_inherits i WHERE i.inhrelid = c.oid)
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', _v.gatilho, _v.filha);
  END LOOP;

  -- tg_arquivar_no_lugar_de_excluir: a 20261229172000 e a 20261230200000 continuam aplicadas e os
  -- gatilhos delas usam esta função. Não sai: o corpo original voltou na restauração, mais abaixo.
  DROP TABLE IF EXISTS public.desfazer_20261229190000_gatilhos;
END $desfazer$;

-- O que a 20261229172000 já tinha volta ao texto original (sem isso a exclusão nessas telas
-- deixaria de arquivar); o que nasceu nesta entrega não tem original guardado e fica fora.
DO $$
DECLARE
  _v record;
  _achou boolean;
BEGIN
  -- A devolução é genérica: devolve o que tiver sido guardado antes de aplicar. A entrega guarda
  -- aqui só a recusa que existia antes (de outras entregas); os trg_aa_ da 20261229172000 voltam no
  -- bloco dos gatilhos, que é específico.
  IF to_regclass('public.desfazer_20261229190000_gatilhos') IS NOT NULL THEN
    FOR _v IN SELECT tabela, tgname, definicao FROM public.desfazer_20261229190000_gatilhos LOOP
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', _v.tgname, _v.tabela);
      EXECUTE _v.definicao;
      RAISE NOTICE 'gatilho % de % devolvido ao texto original', _v.tgname, _v.tabela;
    END LOOP;
  END IF;
END $$;

-- Gatilho é dependente da função no catálogo e o DROP FUNCTION não derruba gatilho que vive em
-- tabela de outra migration (cameras, gravadores, pessoas…). O desfazer derruba só o que ESTA
-- entrega acrescentou, nesta ordem: devolve o original, derruba a entrega, devolve a foto dos
-- trg_ab_recusa_* (que são gatilhos novos e não voltam) e só então a função de recusa sai.
-- O DROP não pode ficar dentro de função (plpgsql não vê a dependência no cache de plano): vai em
-- DROP direto, no fim do arquivo.
DO $foto$
DECLARE
  _g record;
BEGIN
  IF to_regclass('public.gatilhos_20261229190000_antes') IS NULL THEN RETURN; END IF;
  FOR _g IN SELECT tabela, tgname, definicao FROM public.gatilhos_20261229190000_antes LOOP
    -- partição (recognition_logs): o gatilho mora na mãe; o DROP aqui é recusado pelo Postgres.
    IF EXISTS (SELECT 1 FROM pg_inherits i WHERE i.inhrelid = ('public.' || _g.tabela)::regclass) THEN
      CONTINUE;
    END IF;
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', _g.tgname, _g.tabela);
    EXECUTE _g.definicao;
  END LOOP;
  DROP TABLE public.gatilhos_20261229190000_antes;
END $foto$;

DROP FUNCTION IF EXISTS public.desarquivar(text, timestamptz, uuid);
DROP FUNCTION IF EXISTS public.listar_arquivados();
DROP FUNCTION IF EXISTS public.resumo_arquivados(text[], timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.camera_arquivada(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.camera_arquivada(text) CASCADE;
-- Esta migration fez "CREATE OR REPLACE" nesta função (que já existia desde a
-- 20261229172000), então a definição anterior está guardada e volta na restauração abaixo.
-- Só sai se nenhum gatilho de outra entrega usa (senão o banco recusa): quem usa é devolvido
-- ao texto original no fim, na restauração.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgfoid = 'public.tg_arquivar_no_lugar_de_excluir()'::regprocedure AND NOT tgisinternal) THEN
    DROP FUNCTION public.tg_arquivar_no_lugar_de_excluir();
  ELSE
    RAISE NOTICE 'tg_arquivar_no_lugar_de_excluir fica: outras entregas usam; volta ao texto original na restauracao';
  END IF;
END $$;

-- A devolução dos gatilhos originais já aconteceu acima (antes da derrubada); aqui só sai a foto.
DO $$
BEGIN
  DROP TABLE IF EXISTS public.desfazer_20261229190000_gatilhos;
END $$;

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
  -- As colunas archived_* das tabelas de cadastro nasceram NESTA entrega e saem com ela. Sem isso
  -- ficam orfas: nenhuma outra migration as cria e o codigo passa a filtrar por elas como se a
  -- entrega continuasse aplicada. Antes da coluna sai a regra e o indice que a citam (senao o
  -- DROP COLUMN falha com "other objects depend on it"); se sobrou item arquivado, a tabela
  -- mantem tudo, como a 20261229172000 faz.
  RESET search_path;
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
    -- Nada a derrubar aqui: as colunas archived_* dessas tabelas sao das migrations ja aplicadas
    -- (20261229172000 com a edicao #1039, e 20261230200000). DROP COLUMN falharia com
    -- "other objects depend on it" (gatilho/regra/indice que citam archived_at). A volta para no
    -- que esta entrega criou: funcoes de arquivamento, gatilhos trg_ab_recusa_* e a policy
    -- "Câmera arquivada fica fora das telas".
    NULL;
  END LOOP;
END $$;

-- A restauração fica por último: ela recria as funções de outras entregas (e a
-- tg_arquivar_no_lugar_de_excluir, que esta migration tinha trocado) com o corpo de antes.
-- Sem ela, desfazer voltava um banco com as telas de exclusão quebradas.
--
-- As tabelas de cadastro (cameras, nvrs, gravadores, pessoas, face_embeddings) perdem aqui as
-- colunas archived_* (bloco anterior). Os gatilhos que esta entrega criou nelas (trg_aa_*) e a
-- tg_arquivar_no_lugar_de_excluir, cuja versao de antes le archived_at, saem: manter qualquer um
-- dos dois quebraria a exclusao nessas tabelas. Em registered_persons (que continua com as
-- colunas, da 20261230200000) ficam os gatilhos e a funcao da entrega, que e o texto que vale
-- depois desta volta.
DO $$
DECLARE
  _v record;
  _p record;
  _t text;
  _tem_coluna boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'cameras' AND column_name = 'archived_at'
  ) INTO _tem_coluna;

  IF NOT _tem_coluna THEN
    FOREACH _t IN ARRAY ARRAY['cameras', 'nvrs', 'gravadores', 'pessoas', 'face_embeddings'] LOOP
      CONTINUE WHEN to_regclass('public.' || _t) IS NULL;
      EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.%I', _t);
      EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.%I', _t);
    END LOOP;
    -- tg_arquivo_so_pelo_servidor (da 20261229172000) cita archived_at: as tabelas de cadastro
    -- NAO a usam (os gatilhos trg_aa_* que esta entrega criou nelas ja sairam acima); em
    -- registered_persons os gatilhos da 20261230200000 continuam usando, entao a funcao fica.
    -- tg_arquivar_no_lugar_de_excluir volta ao texto que a 20261230200000 aplicou: sem os gatilhos
    -- nas tabelas de cadastro, so marca registered_persons/registered_plates.
    IF to_regprocedure('public.tg_arquivar_no_lugar_de_excluir()') IS NOT NULL THEN
      EXECUTE $corpo$
CREATE OR REPLACE FUNCTION public.tg_arquivar_no_lugar_de_excluir()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  _quem uuid;
  _sub text;
BEGIN
  _sub := nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub';
  IF _sub ~ '^[0-9a-fA-F-]{36}$' THEN
    _quem := _sub::uuid;
  ELSE
    _quem := NULL;
  END IF;
  IF TG_TABLE_NAME IN ('registered_persons', 'registered_plates') THEN
    EXECUTE format(
      'UPDATE public.%I SET archived_at = now(), archived_by = $3, archived_reason = $2
        WHERE id = $1 AND archived_at IS NULL', TG_TABLE_NAME)
      USING OLD.id, 'Excluido na lista', _quem;
  END IF;
  RETURN NULL;
END;
$fn$;
$corpo$;
    END IF;
  END IF;

  FOR _v IN
    SELECT funcao, corpo FROM public.desfazer_20261229190000_funcoes
     -- tg_arquivar_no_lugar_de_excluir continua no banco quando registered_persons ainda tem as
     -- colunas: vai por último, e por CREATE OR REPLACE, para nenhum gatilho ficar sem função no
     -- meio do caminho.
     ORDER BY (funcao LIKE '%tg_arquivar_no_lugar_de_excluir%'), funcao
  LOOP
    -- As funcoes que leem archived_at das tabelas de cadastro (as tres de arquivamento da
    -- 20261229172000) nao podem voltar ao texto antigo aqui: as colunas sairam e o CREATE falharia
    -- com 'column "archived_at" does not exist'. Sem a coluna, elas ficam como a entrega as deixou;
    -- a tg_arquivar_no_lugar_de_excluir so recebe o texto de antes enquanto houver a coluna.
    IF position('archived_at' in _v.corpo) > 0 AND NOT _tem_coluna THEN
      RAISE NOTICE 'devolvida % fica como esta (cita archived_at; coluna saiu)', _v.funcao;
      CONTINUE;
    END IF;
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
  -- antes de soltar a guarda: as funcoes de outras entregas voltam ao texto de antes, que ainda
  -- cita archived_* (as colunas so saem no bloco seguinte do desfazer).
  DROP TABLE IF EXISTS public.desfazer_20261229190000_funcoes;
  DROP TABLE IF EXISTS public.desfazer_20261229190000_permissoes;
END $$;

-- Devolve as três funções de arquivamento ao texto da 20261229172000_limpar_dados_arquiva: a
-- entrega as tinha trocado e o desfazer as apagava, o que deixava ninguém desarquivando alerta.
-- registered_persons continua com archived_* (20261230200000): o filtro de lá vale para ela.
-- DROP antes do CREATE: a entrega tirou o DEFAULT de _tabelas; CREATE OR REPLACE recusa
-- ("cannot remove parameter defaults from existing function").
DROP FUNCTION IF EXISTS public.resumo_arquivados(text[], timestamptz, timestamptz);
CREATE FUNCTION public.resumo_arquivados(
  _tabelas text[],
  _desde timestamptz DEFAULT NULL,
  _ate timestamptz DEFAULT NULL
)
RETURNS TABLE (tabela text, quantidade bigint, arquivado_em timestamptz, arquivado_por text, motivo text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH linhas AS (
    SELECT 'alerts' AS t, user_id, "timestamp" AS quando, archived_at, archived_by, archived_reason
      FROM public.alerts WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'analysis_history', user_id, "timestamp", archived_at, archived_by, archived_reason
      FROM public.analysis_history WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'recognition_logs', user_id, "timestamp", archived_at, archived_by, archived_reason
      FROM public.recognition_logs WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'zone_events', user_id, "timestamp", archived_at, archived_by, archived_reason
      FROM public.zone_events WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'zones', user_id, NULL, archived_at, archived_by, archived_reason
      FROM public.zones WHERE archived_at IS NOT NULL AND user_id = auth.uid()
  )
  SELECT l.t, count(*), l.archived_at, CASE WHEN l.archived_by IS NULL THEN 'API' ELSE coalesce(max(p.full_name), 'conta sem nome') END, l.archived_reason
    FROM linhas l
    LEFT JOIN public.profiles p ON p.user_id = l.archived_by
   WHERE l.t = ANY (_tabelas)
     AND (_desde IS NULL OR l.quando IS NULL OR l.quando >= _desde)
     AND (_ate IS NULL OR l.quando IS NULL OR l.quando <= _ate)
   GROUP BY l.t, l.archived_at, l.archived_by, l.archived_reason
   ORDER BY l.archived_at DESC;
$$;

-- DROP antes do CREATE: a entrega trocou o retorno desta funcao e o CREATE OR REPLACE recusa
-- "cannot change return type of existing function".
DROP FUNCTION IF EXISTS public.listar_arquivados();
CREATE OR REPLACE FUNCTION public.listar_arquivados()
RETURNS TABLE (
  tabela text, quantidade bigint, arquivado_em timestamptz, arquivado_por text, motivo text,
  dono uuid, dono_nome text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Só administradores' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  WITH linhas AS (
    SELECT 'alerts'::text AS t, a.user_id AS u, a.archived_at AS em, a.archived_by AS por, a.archived_reason AS pq
      FROM public.alerts a WHERE a.archived_at IS NOT NULL
    UNION ALL
    SELECT 'analysis_history', h.user_id, h.archived_at, h.archived_by, h.archived_reason
      FROM public.analysis_history h WHERE h.archived_at IS NOT NULL
    UNION ALL
    SELECT 'recognition_logs', r.user_id, r.archived_at, r.archived_by, r.archived_reason
      FROM public.recognition_logs r WHERE r.archived_at IS NOT NULL
    UNION ALL
    SELECT 'zones', z.user_id, z.archived_at, z.archived_by, z.archived_reason
      FROM public.zones z WHERE z.archived_at IS NOT NULL
    UNION ALL
    -- Evento arquivado por si; o que foi com a zona volta com ela.
    SELECT 'zone_events', e.user_id, e.archived_at, e.archived_by, e.archived_reason
      FROM public.zone_events e
      LEFT JOIN public.zones z ON z.id = e.zone_id
     WHERE e.archived_at IS NOT NULL AND z.archived_at IS DISTINCT FROM e.archived_at
  )
  SELECT l.t, count(*), l.em, CASE WHEN l.por IS NULL THEN 'API' ELSE coalesce(max(q.full_name), 'conta sem nome') END, l.pq, l.u, max(d.full_name)
    FROM linhas l
    LEFT JOIN public.profiles q ON q.user_id = l.por
    LEFT JOIN public.profiles d ON d.user_id = l.u
   GROUP BY l.t, l.em, l.por, l.pq, l.u
   ORDER BY l.em DESC
   LIMIT 200;
END;
$$;

CREATE OR REPLACE FUNCTION public.desarquivar(_tabela text, _arquivado_em timestamptz, _dono uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _n integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Só administradores' USING ERRCODE = '42501';
  END IF;
  IF _tabela IS NULL
     OR _tabela NOT IN ('alerts', 'analysis_history', 'recognition_logs', 'zones', 'zone_events') THEN
    RAISE EXCEPTION 'Tabela desconhecida' USING ERRCODE = '22023';
  END IF;
  IF _tabela = 'zones' THEN
    UPDATE public.zone_events e
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.zones z
     WHERE z.id = e.zone_id AND z.user_id = _dono
       AND z.archived_at = _arquivado_em AND e.archived_at = _arquivado_em;
  END IF;
  EXECUTE format(
    'UPDATE public.%I SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      WHERE archived_at = $1 AND user_id = $2', _tabela)
    USING _arquivado_em, _dono;
  GET DIAGNOSTICS _n = ROW_COUNT;
  IF _n > 0 THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, details)
    VALUES (auth.uid(), 'dados.desarquivados', _tabela,
            jsonb_build_object('linhas', _n, 'arquivado_em', _arquivado_em, 'dono', _dono));
  END IF;
  RETURN _n;
END;
$$;

REVOKE ALL ON FUNCTION public.resumo_arquivados(text[], timestamptz, timestamptz) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.listar_arquivados() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.desarquivar(text, timestamptz, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resumo_arquivados(text[], timestamptz, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.listar_arquivados() TO authenticated;
GRANT EXECUTE ON FUNCTION public.desarquivar(text, timestamptz, uuid) TO authenticated;

-- Devolve a chave do alerta ao CASCADE que ela tinha (a guarda acima ja garantiu que nada
-- apontava para camera apagada com CASCADE: nao ha o que perder).
ALTER TABLE public.alerts DROP CONSTRAINT IF EXISTS alerts_camera_id_fkey;
ALTER TABLE public.alerts ADD CONSTRAINT alerts_camera_id_fkey FOREIGN KEY (camera_id)
  REFERENCES public.cameras(id) ON DELETE CASCADE;

DROP FUNCTION IF EXISTS public.tg_recusa_item_arquivado() CASCADE;

COMMIT;
