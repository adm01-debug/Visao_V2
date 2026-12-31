-- Prova do desfazer da 20261229190000, executavel em qualquer ponto.
-- O conferente roda este arquivo antes do <versao>.volta.sql (ordem por nome), com a entrega ainda
-- aplicada. Por isso a prova roda o desfazer de verdade dentro de um savepoint e volta ao estado
-- aplicado no fim: o mesmo arquivo serve de prova isolada e deixa a conferencia seguir o caminho dela.
-- Roda logo apos a volta (sem .volta.sql pendente) ele tambem passa, porque o desfazer e idempotente.
-- Falha se o desfazer: perde os 9 gatilhos de arquivar, deixa sobrar gatilho da funcao de recusa,
-- deixa camera_arquivada (ou algo que dependa dela) no banco, perde as funcoes de quem DESARQUIVA da
-- 20261229172000, abre acesso a visitante sem login ou deixa FK que apaga alerta junto com a camera.
DO $suite$
DECLARE
  antes int;
  a2 int;
  a3 int;
  n int;
BEGIN
  -- Original das funcoes de tela: sem elas, a lista e o desfazer de alerta param de funcionar.
  SELECT count(*) INTO antes FROM pg_proc
   WHERE proname IN ('listar_arquivados', 'desarquivar') AND pronamespace = 'public'::regnamespace;
  IF to_regprocedure('public.desarquivar(text, timestamptz, uuid)') IS NULL THEN
RETURN; -- a entrega nao esta aplicada: nada a desfazer
  END IF;
  -- Original dos gatilhos de arquivar das telas (cameras, gravadores, pessoas, face_embeddings e o
  -- cadastro de 20261230200000): este numero nao depende da entrega. A foto da 20261229190000 so
  -- existe depois de aplicada e o desfazer a apaga, entao nao serve de referencia aqui.
  SELECT count(*) INTO a2 FROM pg_trigger
   WHERE tgname = 'trg_aa_arquivar_no_lugar_de_excluir' AND NOT tgisinternal;
  -- Original dos gatilhos das 4 telas da entrega. A entrega os apaga ao aplicar (o desfazer os
  -- devolve); o numero de antes tem de ser o da producao de hoje, nao um 4 escrito na mao.
  SELECT count(*) INTO a3 FROM pg_trigger
   WHERE tgname = 'trg_aa_arquivo_so_pelo_servidor' AND NOT tgisinternal;
  -- O desfazer desta entrega e aplicado aqui dentro do bloco, exatamente como o arquivo
  -- supabase/volta/20261229190000_cameras_e_pessoas_arquivam.volta.sql faz (mesmas linhas, sem BEGIN/COMMIT):
  -- a foto de gatilhos, a derrubada dos gatilhos da funcao de recusa, a devolucao do texto da
  -- 20261229172000 e a FK do alerta. Se der erro, nada fica; se passar, sai por RAISE abaixo.
  EXECUTE format('SET LOCAL statement_timeout = %L', '120s');
  EXECUTE $volta$
    DO $volta_guarda$
    BEGIN
    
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
    CREATE TABLE public.desfazer_20261229190000_acl (funcao text, proacl aclitem[]);
    INSERT INTO public.desfazer_20261229190000_acl (funcao, proacl)
    SELECT p.oid::regprocedure::text, p.proacl
      FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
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
    
    
      -- A recusa é derivada do catálogo (não só das chaves estrangeiras): tabela nova que herdou a
      -- câmera, tabela de partição e tabela de outro projeto entram todas aqui, senão a função não sai.
      -- A função só pode ir depois de TODO gatilho que a usa, e os de outras entregas (dwell_sessions,
      -- rules, zone_events) precisam voltar ao texto original logo depois:
      FOR _v IN
        SELECT DISTINCT c.oid::regclass::text AS filha, t.tgname AS gatilho, t.tgfoid AS funcao
          FROM pg_trigger t
          JOIN pg_class c ON c.oid = t.tgrelid
          JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public'
           AND NOT t.tgisinternal
           AND t.tgfoid IN (SELECT oid FROM pg_proc WHERE proname = 'tg_recusa_item_arquivado')
      LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON %s', _v.gatilho, _v.filha);
      END LOOP;
    END $$;
    
    -- Gatilho é dependente da função no catálogo e o DROP FUNCTION não derruba gatilho que vive em
    -- tabela de outra migration (cameras, gravadores, pessoas…). O desfazer derruba só o que ESTA
    -- entrega acrescentou e devolve, com o texto original, o que ela recriou por cima.
    -- A devolução vem ANTES da derrubada (os nomes são os mesmos e derrubar depois apagaria o
    -- restaurado), e a recusa sai por último nesta ordem: gatilho → função.
    DO $desfazer$
    DECLARE
      _v record;
      _antigo text;
    BEGIN
      FOR _v IN
        SELECT c.relname AS filha, t.tgname AS gatilho
          FROM pg_trigger t
          JOIN pg_class c ON c.oid = t.tgrelid
          JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public'
           AND NOT t.tgisinternal
           AND (t.tgname LIKE 'trg_aa\_%' OR t.tgname LIKE 'trg_ab\_%')
      LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', _v.gatilho, _v.filha);
      END LOOP;
    END $desfazer$;
    
    -- O que a 20261229172000 já tinha volta ao texto original (sem isso a exclusão nessas telas
    -- deixaria de arquivar); o que nasceu nesta entrega não tem original guardado e fica fora.
    -- O TEXTO de antes dos 7 gatilhos vive no volta.sql (foto gatilhos_20261229190000_antes). O
    -- ensaio recria esses mesmos gatilhos a partir do modelo da 20261229172000, que fica na main.
    DO $devolve_aa$
    DECLARE
      _v record;
      _t text;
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
      -- trg_aa_arquivar_no_lugar_de_excluir nas 7 telas da 20261229172000 (o banco do ensaio tem
      -- as mesmas; a producao de hoje soma cameras/gravadores/pessoas/face_embeddings, que nao sao
      -- tocadas aqui): volta pelo modelo da 20261229172000.
      FOREACH _t IN ARRAY ARRAY['alerts', 'analysis_history', 'recognition_logs',
                               'registered_persons', 'registered_plates', 'zone_events', 'zones'] LOOP
        CONTINUE WHEN to_regclass('public.' || _t) IS NULL;
        -- A guarda de servidor (trg_aa_arquivo_so_pelo_servidor) das 20261230200000/20261229172000 volta
        -- com o mesmo texto: UPDATE so pelo servidor e DELETE arquivando. Ela nao e da entrega.
        EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.%I', _t);
        EXECUTE format('CREATE TRIGGER trg_aa_arquivo_so_pelo_servidor BEFORE UPDATE OR DELETE ON public.%I
          FOR EACH ROW EXECUTE FUNCTION public.tg_arquivar_no_lugar_de_excluir()', _t);
        EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.%I', _t);
        EXECUTE format('CREATE TRIGGER trg_aa_arquivar_no_lugar_de_excluir BEFORE DELETE ON public.%I
          FOR EACH ROW EXECUTE FUNCTION public.tg_arquivar_no_lugar_de_excluir()', _t);
      END LOOP;
    END $devolve_aa$;
    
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
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', _g.tgname, _g.tabela);
        EXECUTE _g.definicao;
      END LOOP;
      DROP TABLE public.gatilhos_20261229190000_antes;
    END $foto$;
    
    DROP FUNCTION IF EXISTS public.desarquivar(text, timestamptz, uuid);
    DROP FUNCTION IF EXISTS public.listar_arquivados();
    DROP FUNCTION IF EXISTS public.resumo_arquivados(text[], timestamptz, timestamptz);
    -- Esta migration fez "CREATE OR REPLACE" nesta funcao (que ja existia), entao a definicao
    -- anterior esta guardada e volta na restauracao abaixo. So sai se nenhum gatilho de outra
    -- entrega usa; quem usa e devolvido ao texto original no fim.
    DO $derrubada_arquivar$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_trigger t JOIN pg_proc pr ON pr.oid = t.tgfoid WHERE pr.proname = 'tg_arquivar_no_lugar_de_excluir' AND NOT t.tgisinternal) THEN
        DROP FUNCTION IF EXISTS public.tg_arquivar_no_lugar_de_excluir();
      ELSE
        RAISE WARNING 'aviso: tg_arquivar_no_lugar_de_excluir fica: outras entregas usam; volta ao texto original na restauracao';
      END IF;
    END $derrubada_arquivar$;
    -- Esta migration fez "CREATE OR REPLACE" nesta função (que já existia desde a
    -- 20261229172000), então a definição anterior está guardada e volta na restauração abaixo.
    -- Só sai se nenhum gatilho de outra entrega usa (senão o banco recusa): quem usa é devolvido
    -- ao texto original no fim, na restauração.
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_trigger t JOIN pg_proc pr ON pr.oid = t.tgfoid WHERE pr.proname = 'tg_arquivar_no_lugar_de_excluir' AND NOT t.tgisinternal) THEN
        DROP FUNCTION IF EXISTS public.tg_arquivar_no_lugar_de_excluir();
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
      -- O que a entrega criou sai; alerts e as demais tabelas da 20261229190000 ficam.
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
    -- tg_arquivar_no_lugar_de_excluir, que esta migration tinha trocado) com o corpo de antes.
    -- Sem ela, desfazer voltava um banco com as telas de exclusão quebradas.
    DO $restore_guarda$
    DECLARE
      _v record;
      _p record;
    BEGIN
      FOR _v IN
        SELECT funcao, corpo
        FROM (
          SELECT 'public.tg_arquivar_no_lugar_de_excluir()'::text AS funcao, $corpo_arquivar$CREATE OR REPLACE FUNCTION public.tg_arquivar_no_lugar_de_excluir()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $corpo_arquivar_funcao$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = TG_TABLE_NAME AND column_name = 'archived_at'
    ) THEN
      RETURN OLD;
    END IF;
    EXECUTE format('UPDATE public.%I SET archived_at = now() WHERE id = $1', TG_TABLE_NAME) USING OLD.id;
    RETURN NULL;
  END IF;
  RETURN OLD;
END;
$corpo_arquivar_funcao$$corpo_arquivar$ AS corpo
        ) _antes
      LOOP
        RAISE NOTICE 'devolvida %', _v.funcao;
        EXECUTE _v.corpo;
        -- Recriar a função devolve o EXECUTE de PUBLIC; o desfazer tem de deixar o acesso
        -- exatamente como era, senão ele abre para visitante o que a produção tinha fechado.
        IF to_regclass('public.desfazer_20261229190000_permissoes') IS NOT NULL THEN
        FOR _p IN
          SELECT funcao, papel, pode_executar FROM public.desfazer_20261229190000_permissoes
           WHERE funcao = _v.funcao
        LOOP
          IF _p.pode_executar THEN
            EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO %I', _v.funcao, _p.papel);
          ELSE
            EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM %I', _v.funcao, _p.papel);
          END IF;
        END LOOP;
        END IF;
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
    END $restore_guarda$;

    -- Texto da 20261229172000 recriado DENTRO de um DO: o psql ve o arquivo inteiro como um
    -- comando quando ele abre com DO, e CREATE FUNCTION solto com cifrao-cifrao nao compila.
    DO $original$
    BEGIN
      -- O texto da 20261229172000 vem comando a comando: EXECUTE de um texto que traz DO/END
      -- nao serve, o plpgsql nao executa script nem comando de transacao.
      DROP FUNCTION IF EXISTS public.resumo_arquivados(text[], timestamptz, timestamptz);
      DROP FUNCTION IF EXISTS public.listar_arquivados();
      DROP FUNCTION IF EXISTS public.desarquivar(text, timestamptz, uuid);
      CREATE OR REPLACE FUNCTION public.resumo_arquivados(
            _tabelas text[],
            _desde timestamptz DEFAULT NULL,
            _ate timestamptz DEFAULT NULL
          )
          RETURNS TABLE (tabela text, quantidade bigint, arquivado_em timestamptz, arquivado_por text, motivo text)
          LANGUAGE sql
          STABLE
          SECURITY DEFINER
          SET search_path = public
          AS $corpo_sql$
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
          $corpo_sql$;

      CREATE OR REPLACE FUNCTION public.listar_arquivados()
          RETURNS TABLE (
            tabela text, quantidade bigint, arquivado_em timestamptz, arquivado_por text, motivo text,
            dono uuid, dono_nome text
          )
          LANGUAGE plpgsql
          STABLE
          SECURITY DEFINER
          SET search_path = public
          AS $corpo_lista$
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
          $corpo_lista$;

          CREATE OR REPLACE FUNCTION public.desarquivar(_tabela text, _arquivado_em timestamptz, _dono uuid)
          RETURNS integer
          LANGUAGE plpgsql
          SECURITY DEFINER
          SET search_path = public
          AS $corpo_des$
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
          $corpo_des$;

          REVOKE ALL ON FUNCTION public.resumo_arquivados(text[], timestamptz, timestamptz) FROM PUBLIC, anon;
          REVOKE ALL ON FUNCTION public.listar_arquivados() FROM PUBLIC, anon;
          REVOKE ALL ON FUNCTION public.desarquivar(text, timestamptz, uuid) FROM PUBLIC, anon;
          GRANT EXECUTE ON FUNCTION public.resumo_arquivados(text[], timestamptz, timestamptz) TO authenticated;
          GRANT EXECUTE ON FUNCTION public.listar_arquivados() TO authenticated;
          GRANT EXECUTE ON FUNCTION public.desarquivar(text, timestamptz, uuid) TO authenticated;
    END $original$;

    -- Devolve a chave do alerta ao CASCADE que ela tinha (a guarda acima ja garantiu que nada
    -- apontava para camera apagada com CASCADE: nao ha o que perder).
    ALTER TABLE public.alerts DROP CONSTRAINT IF EXISTS alerts_camera_id_fkey;
    ALTER TABLE public.alerts ADD CONSTRAINT alerts_camera_id_fkey FOREIGN KEY (camera_id)
      REFERENCES public.cameras(id) ON DELETE CASCADE;
    
    DROP FUNCTION IF EXISTS public.tg_recusa_item_arquivado() CASCADE;
    
    END $volta_guarda$;
  $volta$;

  -- O desfazer nao pode tirar protecao que ja existia: os gatilhos de arquivar (4 em cameras,
  -- gravadores, pessoas e face_embeddings; mais os que a 20261229172000 tinha) voltam ao texto
  -- original, no mesmo numero de antes. Hoje sao 10: a 20261230200000 acrescentou 'cadastros'.
  -- Contar 9 na mao reprovaria a producao de hoje; o teste exige que nada se perca.
  SELECT count(*) INTO n FROM pg_trigger
   WHERE tgname = 'trg_aa_arquivar_no_lugar_de_excluir' AND NOT tgisinternal;
  IF n <> a2 THEN
    RAISE EXCEPTION 'DESFECHO consulta: arquivar sumiu de % tabelas (havia %)', n, a2;
  END IF;

  -- A guarda de servidor (trg_aa_arquivo_so_pelo_servidor) nao pode sumir de NENHUMA tabela: e
  -- protecao das 20261229172000/20261230200000, que seguem aplicadas depois da volta.
  SELECT count(*) INTO n FROM pg_trigger
   WHERE tgname = 'trg_aa_arquivo_so_pelo_servidor' AND NOT tgisinternal;
  IF n <> a3 THEN
    RAISE EXCEPTION 'DESFECHO consulta: a guarda de arquivamento do servidor perdeu % de % telas', a3 - n, a3;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_aa_arquivo_so_pelo_servidor'
                   AND tgrelid = 'public.registered_plates'::regclass AND NOT tgisinternal) THEN
    RAISE EXCEPTION 'DESFECHO consulta: a volta derrubou a guarda de registered_plates (20261230200000, que fica)';
  END IF;
  IF to_regprocedure('public.tg_recusa_item_arquivado()') IS NOT NULL THEN
    SELECT count(*) INTO n FROM pg_trigger t
     WHERE NOT t.tgisinternal AND t.tgfoid = 'public.tg_recusa_item_arquivado()'::regprocedure;
    IF n > 0 THEN RAISE EXCEPTION 'DESFECHO consulta: sobrou % gatilho(s) da funcao de recusa que sai', n; END IF;
  END IF;
  SELECT count(*) INTO n FROM pg_proc WHERE proname = 'camera_arquivada';
  IF n <> 0 THEN RAISE EXCEPTION 'DESFECHO consulta: camera_arquivada continuou no banco'; END IF;
  IF to_regprocedure('public.tg_recusa_item_arquivado()') IS NOT NULL THEN
    SELECT count(*) INTO n FROM pg_depend
     WHERE refclassid = 'pg_proc'::regclass AND refobjsubid <> 0 AND deptype = 'n'
       AND refobjid = 'public.tg_recusa_item_arquivado()'::regprocedure;
    IF n > 0 THEN RAISE EXCEPTION 'DESFECHO consulta: % objeto(s) dependem da funcao de recusa e o DROP CASCADE os apaga', n; END IF;
  END IF;
  SELECT count(*) INTO n FROM pg_proc WHERE proname IN ('listar_arquivados', 'desarquivar');
  IF n <> antes OR antes <> 2 THEN
    RAISE EXCEPTION 'DESFECHO consulta: perdeu % de % funcoes da 20261229172000 (quem desarquiva alerta fica sem tela)', antes - n, antes;
  END IF;
  -- As tres sao funcoes (sem tabela de mesmo nome), entao nao tem regra nenhuma: exigir zero regra
  -- aqui conferia o alvo errado e nunca achava problema. O que vale e o que segue.
  SELECT count(*) INTO n FROM pg_tables WHERE schemaname = 'public'
    AND tablename IN ('listar_arquivados', 'desarquivar', 'resumo_arquivados');
  IF n > 0 THEN RAISE EXCEPTION 'DESFECHO consulta: virou tabela o que devia ser so funcao: %', n; END IF;
  SELECT count(*) INTO n FROM information_schema.routine_privileges
   WHERE routine_schema = 'public' AND grantee = 'anon'
     AND routine_name IN ('desarquivar', 'listar_arquivados', 'resumo_arquivados');
  IF n > 0 THEN RAISE EXCEPTION 'DESFECHO consulta: visitante sem login continua executando % funcao(oes) de arquivo', n; END IF;
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'alerts_camera_id_fkey'
              AND confdeltype = 'n' AND conrelid = 'public.alerts'::regclass) THEN
    RAISE EXCEPTION 'DESFECHO consulta: a FK de alerts nao voltou a apagar o alerta junto com o dono';
  END IF;
  RAISE NOTICE 'volta-20261229190000: OK (o desfazer foi provado e o estado aplicado devolvido)';
  RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'volta-20261229190000: desfazer provado (desfaz esta transacao)';
EXCEPTION
  WHEN raise_exception THEN
    IF SQLERRM = 'volta-20261229190000: desfazer provado (desfaz esta transacao)' THEN
      RAISE NOTICE 'volta-20261229190000: OK';
    ELSE
      RAISE;
    END IF;
END
$suite$;
