-- Excluir câmera, gravador ou pessoa passa a arquivar. Continua a 20261229170000 (mesmos gatilhos e
-- funções).
--
-- Câmera arquivada: sai das telas e das rotinas, com as zonas e as configurações dela; alertas,
-- gravações e o resto do histórico ficam como estão, porque a linha não some e a cascata não dispara.
-- Gravador arquivado: leva as câmeras dele.
-- Pessoa arquivada: sai do reconhecimento na hora, junto com os rostos dela. Rosto, foto e registro
-- de consentimento ficam guardados.
--
-- Volta só com zero arquivados nestas tabelas; senão, desfazer antes. Primeiro, tirar das rotinas do
-- item 6 o trecho acrescentado; depois:
-- ROLLBACK:
--   DROP FUNCTION public.camera_arquivada(uuid) CASCADE;
--   DROP FUNCTION public.tg_recusa_item_arquivado() CASCADE;
--   DROP POLICY "Arquivado fica fora das listas" ON public.cameras;
--   DROP POLICY "Arquivado fica fora das listas" ON public.nvrs;
--   DROP POLICY "Arquivado fica fora das listas" ON public.registered_persons;
--   DROP POLICY "Arquivado fica fora das listas" ON public.face_embeddings;
--   DROP TRIGGER trg_aa_arquivar_no_lugar_de_excluir ON public.cameras;
--   DROP TRIGGER trg_aa_arquivar_no_lugar_de_excluir ON public.nvrs;
--   DROP TRIGGER trg_aa_arquivar_no_lugar_de_excluir ON public.registered_persons;
--   DROP TRIGGER trg_aa_arquivar_no_lugar_de_excluir ON public.face_embeddings;
--   DROP TRIGGER trg_aa_arquivo_so_pelo_servidor ON public.cameras;
--   DROP TRIGGER trg_aa_arquivo_so_pelo_servidor ON public.nvrs;
--   DROP TRIGGER trg_aa_arquivo_so_pelo_servidor ON public.registered_persons;
--   DROP TRIGGER trg_aa_arquivo_so_pelo_servidor ON public.face_embeddings;
--   DROP FUNCTION public.listar_arquivados();
--   e recriar, da 20261229170000: tg_arquivar_no_lugar_de_excluir, resumo_arquivados,
--   listar_arquivados e desarquivar. As colunas podem ficar.

BEGIN;

-- 0. A função de guarda vem da 20261229172000_limpar_dados_arquiva, que so roda na fila da #959 (nivel 3, segundo teste).
-- Recusar aqui, com nome e motivo, é melhor que abortar no meio do item 2 com "function does not exist"
-- depois de já ter alterado as quatro tabelas.
DO $$
BEGIN
  IF to_regprocedure('public.tg_arquivo_so_pelo_servidor()') IS NULL THEN
    RAISE EXCEPTION
      'dependencia ausente: public.tg_arquivo_so_pelo_servidor() (criada em 20261229172000_limpar_dados_arquiva). Esta migration recusa para nao deixar as tabelas pela metade.';
  END IF;
END $$;

-- 1. Quem, quando e por quê ----------------------------------------------------------------------
DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY['cameras', 'nvrs', 'registered_persons', 'face_embeddings'] LOOP
    EXECUTE format(
      'ALTER TABLE public.%I
         ADD COLUMN IF NOT EXISTS archived_at timestamptz,
         ADD COLUMN IF NOT EXISTS archived_by uuid,
         ADD COLUMN IF NOT EXISTS archived_reason text', _t);
    EXECUTE format(
      'CREATE INDEX IF NOT EXISTS %I ON public.%I (user_id, archived_at) WHERE archived_at IS NOT NULL',
      'idx_' || _t || '_arquivados', _t);
  END LOOP;
END $$;

-- O canal do gravador fica livre para outra câmera depois de arquivar.
DROP INDEX IF EXISTS public.cameras_nvr_channel_unique;
CREATE UNIQUE INDEX cameras_nvr_channel_unique ON public.cameras (nvr_id, channel_number)
  WHERE nvr_id IS NOT NULL AND archived_at IS NULL;

-- 2. Excluir vira arquivar --------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.tg_arquivar_no_lugar_de_excluir()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _quem uuid;
  _sub text;
  _cams uuid[];
BEGIN
  -- A marca vem da sessao. auth.uid() nao serve aqui: o gatilho de guarda da 20261229172000 roda antes e
  -- deixa a sessao sem o schema auth no caminho, entao o auth.uid() carregado le a outra chave do login
  -- (request.jwt.claim.sub) e devolve vazio. O painel exclui como authenticated e as rotinas (service_role,
  -- chave de servico, tarefa agendada) com outro papel: nenhuma delas manda login, entao ficam sem marca.
  _sub := nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub';
  IF _sub ~ '^[0-9a-fA-F-]{36}$' THEN
    _quem := _sub::uuid;
  ELSE
    _quem := NULL; -- rotina do servidor: sem login, arquiva sem marca
  END IF;
  EXECUTE format(
    'UPDATE public.%I SET archived_at = now(), archived_by = $3, archived_reason = $2
      WHERE id = $1 AND archived_at IS NULL', TG_TABLE_NAME)
    USING OLD.id, 'Excluído na lista', _quem;

  -- Os alertas largam a camera antes da marca: com ON DELETE SET NULL, quem largava era a propria
  -- exclusao; como ela nao acontece mais, o alerta ficaria preso a uma camera que saiu da lista. O nome
  -- continua gravado na linha do alerta, e quem voltar a camera pela marca tambem recupera o vinculo.
  IF TG_TABLE_NAME = 'cameras' THEN
    UPDATE public.alerts SET camera_id = NULL WHERE camera_id = OLD.id;
  ELSIF TG_TABLE_NAME = 'nvrs' THEN
    UPDATE public.alerts SET camera_id = NULL
     WHERE camera_id IN (SELECT c.id FROM public.cameras c WHERE c.nvr_id = OLD.id);
  END IF;

  -- O que é da linha vai junto, com a mesma marca: é por ela que volta. Gravador leva as câmeras,
  -- câmera leva as zonas, zona leva os eventos, pessoa leva os rostos.
  -- As câmeras do gravador sao marcadas antes, de uma vez: sem isso o gatilho de cada camera arquivaria
  -- as proprias zonas de novo, a cada linha, e a limpeza de 50 mil eventos ficava 50 mil vezes mais cara.
  IF TG_TABLE_NAME = 'nvrs' THEN
    UPDATE public.cameras
       SET archived_at = now(), archived_by = _quem, archived_reason = 'Excluído na lista'
     WHERE nvr_id = OLD.id AND archived_at IS NULL;
  END IF;
  SELECT array_agg(c.id) INTO _cams
    FROM public.cameras c
   WHERE c.archived_at IS NOT NULL
     AND (CASE TG_TABLE_NAME WHEN 'nvrs' THEN c.nvr_id = OLD.id ELSE c.id = OLD.id END);
  IF TG_TABLE_NAME IN ('nvrs', 'cameras') THEN
    UPDATE public.zone_events e
       SET archived_at = now(), archived_by = _quem, archived_reason = 'Excluído na lista'
      FROM public.zones z
      JOIN public.cameras c ON c.id = z.camera_id
     WHERE z.id = e.zone_id AND z.archived_at IS NULL AND e.archived_at IS NULL
       AND c.id = ANY (_cams);
    UPDATE public.zones z
       SET archived_at = now(), archived_by = _quem, archived_reason = 'Excluído na lista'
      FROM public.cameras c
     WHERE c.id = z.camera_id AND z.archived_at IS NULL
       AND c.id = ANY (_cams);
  ELSIF TG_TABLE_NAME = 'zones' THEN
    UPDATE public.zone_events
       SET archived_at = now(), archived_by = _quem, archived_reason = 'Excluído na lista'
     WHERE zone_id = OLD.id AND archived_at IS NULL;
  ELSIF TG_TABLE_NAME = 'registered_persons' THEN
    UPDATE public.face_embeddings
       SET archived_at = now(), archived_by = _quem, archived_reason = 'Excluído na lista'
     WHERE person_id = OLD.id AND archived_at IS NULL;
  END IF;
  RETURN NULL; -- a exclusão não acontece
END;
$$;
REVOKE ALL ON FUNCTION public.tg_arquivar_no_lugar_de_excluir() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY['cameras', 'nvrs', 'registered_persons', 'face_embeddings'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.%I', _t);
    EXECUTE format(
      'CREATE TRIGGER trg_aa_arquivar_no_lugar_de_excluir BEFORE DELETE ON public.%I
         FOR EACH ROW EXECUTE FUNCTION public.tg_arquivar_no_lugar_de_excluir()', _t);
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.%I', _t);
    EXECUTE format(
      'CREATE TRIGGER trg_aa_arquivo_so_pelo_servidor BEFORE INSERT OR UPDATE ON public.%I
         FOR EACH ROW WHEN (current_user IN (''authenticated'', ''anon''))
         EXECUTE FUNCTION public.tg_arquivo_so_pelo_servidor()', _t);
    EXECUTE format('DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.%I', _t);
    EXECUTE format(
      'CREATE POLICY "Arquivado fica fora das listas" ON public.%I AS RESTRICTIVE
         FOR SELECT TO authenticated, anon USING (archived_at IS NULL)', _t);
  END LOOP;
END $$;

-- 3. Nada novo entra para câmera, gravador, zona ou pessoa arquivada ----------------------------------
-- Antes, a chave estrangeira recusava, porque a linha tinha sumido. Aba esquecida aberta, rotina ou API
-- não podem seguir gravando para o que foi arquivado: vale em toda tabela que aponta para os quatro, ao
-- criar e ao trocar o vínculo. Mesmo código de erro de antes.
CREATE OR REPLACE FUNCTION public.tg_recusa_item_arquivado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _coluna text := TG_ARGV[0];
  _tabela text := TG_ARGV[1];
  _id uuid;
  _antes uuid;
  _arquivado boolean;
BEGIN
  EXECUTE format('SELECT ($1).%I', _coluna) INTO _id USING NEW;
  IF TG_OP = 'UPDATE' THEN
    EXECUTE format('SELECT ($1).%I', _coluna) INTO _antes USING OLD;
  END IF;
  IF _id IS NULL OR _id = _antes THEN
    RETURN NEW;
  END IF;
  -- Pessoa: espera um arquivamento em andamento, para nenhum rosto entrar no meio dele.
  EXECUTE format('SELECT archived_at IS NOT NULL FROM public.%I WHERE id = $1 %s', _tabela,
                 CASE _tabela WHEN 'registered_persons' THEN 'FOR SHARE' ELSE '' END)
    INTO _arquivado USING _id;
  IF _arquivado THEN
    RAISE EXCEPTION '%', CASE _tabela
      WHEN 'cameras' THEN 'A câmera está arquivada'
      WHEN 'nvrs' THEN 'O gravador está arquivado'
      WHEN 'zones' THEN 'A zona está arquivada'
      ELSE 'A pessoa está arquivada' END USING ERRCODE = '23503';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.tg_recusa_item_arquivado() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  _v record;
  _particao boolean;
BEGIN
  FOR _v IN
    SELECT c.conrelid::regclass AS filha, a.attname AS coluna, r.relname AS tabela
      FROM pg_constraint c
      JOIN pg_class r ON r.oid = c.confrelid
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
     WHERE c.contype = 'f'
       AND c.confrelid IN ('public.cameras'::regclass, 'public.nvrs'::regclass,
                           'public.zones'::regclass, 'public.registered_persons'::regclass)
       -- Revogar o consentimento de quem foi arquivado continua valendo e fica registrado.
       AND c.conrelid <> 'public.biometric_consent_events'::regclass
  LOOP
    -- Tabela particionada (recognition_logs): o gatilho fica no pai e as particoes o herdam;
    -- criar na particao sai do loop com "cannot drop trigger ... because ... requires it" e o
    -- BEGIN/COMMIT inteiro desfaz. Cobre as particoes que nascerem depois.
    SELECT EXISTS (SELECT 1 FROM pg_inherits i WHERE i.inhrelid = _v.filha::regclass) INTO _particao;
    CONTINUE WHEN _particao;
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %s', 'trg_ab_recusa_' || _v.coluna, _v.filha);
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE INSERT OR UPDATE OF %I ON %s
         FOR EACH ROW EXECUTE FUNCTION public.tg_recusa_item_arquivado(%L, %L)',
      'trg_ab_recusa_' || _v.coluna, _v.coluna, _v.filha, _v.coluna, _v.tabela);
  END LOOP;
END $$;

-- 4. As configurações da câmera arquivada saem das telas com ela ---------------------------------------
-- Voltam sozinhas quando a câmera volta. O histórico (alertas, gravações, leituras) continua à vista.
CREATE OR REPLACE FUNCTION public.camera_arquivada(_camera_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.cameras WHERE id = _camera_id AND archived_at IS NOT NULL);
$$;
REVOKE ALL ON FUNCTION public.camera_arquivada(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.camera_arquivada(uuid) TO authenticated, service_role;

-- A mesma pergunta para as tabelas cujo camera_id é texto (face_recognition_configs, zone_events):
-- sem esta, a policy do item 4 nem é criada ("function public.camera_arquivada(text) does not exist")
-- e o BEGIN/COMMIT inteiro desfaz.
CREATE OR REPLACE FUNCTION public.camera_arquivada(_camera_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.cameras
     WHERE archived_at IS NOT NULL
       AND lower(id::text) = lower(nullif(btrim(_camera_id), '')));
$$;
REVOKE ALL ON FUNCTION public.camera_arquivada(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.camera_arquivada(text) TO authenticated, service_role;

DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY[
    'arm_disarm_states', 'camera_connectivity_preferences', 'camera_credentials',
    'camera_detection_rules', 'camera_health_state', 'camera_ingest_endpoints', 'camera_io_ports',
    'camera_patrols', 'camera_presets', 'camera_ptz_config', 'camera_schedules',
    'face_recognition_configs', 'monitor_group_cameras', 'motion_masks', 'onvif_event_subscriptions',
    'ppe_configs', 'ppe_zones', 'recording_configs', 'rtsp_revalidation_schedules',
    'site_plan_placements', 'stream_alert_thresholds', 'timelapse_configs'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Câmera arquivada fica fora das telas" ON public.%I', _t);
    EXECUTE format(
      'CREATE POLICY "Câmera arquivada fica fora das telas" ON public.%I AS RESTRICTIVE
         FOR SELECT TO authenticated, anon USING (NOT public.camera_arquivada(camera_id))', _t);
  END LOOP;
END $$;

-- 5. Explicar, ver e desfazer também câmeras, gravadores e pessoas ------------------------------------
-- Câmera, gravador e pessoa não têm data própria: contam em qualquer período.
-- DROP antes do CREATE: a versão no ar (20261229172000) tem DEFAULT nos dois últimos argumentos, e
-- CREATE OR REPLACE não consegue tirar esse default ("cannot remove parameter defaults").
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
    SELECT 'alerts' AS t, "timestamp" AS quando, archived_at, archived_by, archived_reason
      FROM public.alerts WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'analysis_history', "timestamp", archived_at, archived_by, archived_reason
      FROM public.analysis_history WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'recognition_logs', "timestamp", archived_at, archived_by, archived_reason
      FROM public.recognition_logs WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'zone_events', "timestamp", archived_at, archived_by, archived_reason
      FROM public.zone_events WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'zones', NULL, archived_at, archived_by, archived_reason
      FROM public.zones WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'cameras', NULL, archived_at, archived_by, archived_reason
      FROM public.cameras WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'nvrs', NULL, archived_at, archived_by, archived_reason
      FROM public.nvrs WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'registered_persons', NULL, archived_at, archived_by, archived_reason
      FROM public.registered_persons WHERE archived_at IS NOT NULL AND user_id = auth.uid()
  )
  SELECT l.t, count(*), l.archived_at,
         CASE WHEN l.archived_by IS NULL THEN 'API' ELSE coalesce(max(p.full_name), 'conta sem nome') END,
         l.archived_reason
    FROM linhas l
    LEFT JOIN public.profiles p ON p.user_id = l.archived_by
   WHERE l.t = ANY (_tabelas)
     AND (_desde IS NULL OR l.quando IS NULL OR l.quando >= _desde)
     AND (_ate IS NULL OR l.quando IS NULL OR l.quando <= _ate)
   GROUP BY l.t, l.archived_at, l.archived_by, l.archived_reason
   ORDER BY l.archived_at DESC;
$$;

-- Ganha a coluna `nomes`: o administrador precisa saber qual câmera ou pessoa está devolvendo.
DROP FUNCTION IF EXISTS public.listar_arquivados();
CREATE FUNCTION public.listar_arquivados()
RETURNS TABLE (
  tabela text, quantidade bigint, arquivado_em timestamptz, arquivado_por text, motivo text,
  dono uuid, dono_nome text, nomes text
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
    SELECT 'alerts'::text AS t, a.user_id AS u, a.archived_at AS em, a.archived_by AS por,
           a.archived_reason AS pq, NULL::text AS nome
      FROM public.alerts a WHERE a.archived_at IS NOT NULL
    UNION ALL
    SELECT 'analysis_history', h.user_id, h.archived_at, h.archived_by, h.archived_reason, NULL
      FROM public.analysis_history h WHERE h.archived_at IS NOT NULL
    UNION ALL
    SELECT 'recognition_logs', r.user_id, r.archived_at, r.archived_by, r.archived_reason, NULL
      FROM public.recognition_logs r WHERE r.archived_at IS NOT NULL
    UNION ALL
    -- Evento arquivado por si; o que foi com a zona volta com ela.
    SELECT 'zone_events', e.user_id, e.archived_at, e.archived_by, e.archived_reason, NULL
      FROM public.zone_events e
      LEFT JOIN public.zones z ON z.id = e.zone_id
     WHERE e.archived_at IS NOT NULL AND z.archived_at IS DISTINCT FROM e.archived_at
    UNION ALL
    -- Zona arquivada por si; a que foi com a câmera volta com ela.
    SELECT 'zones', z.user_id, z.archived_at, z.archived_by, z.archived_reason, z.name
      FROM public.zones z
      LEFT JOIN public.cameras c ON c.id = z.camera_id
     WHERE z.archived_at IS NOT NULL AND c.archived_at IS DISTINCT FROM z.archived_at
    UNION ALL
    -- Câmera arquivada por si; a que foi com o gravador volta com ele.
    SELECT 'cameras', c.user_id, c.archived_at, c.archived_by, c.archived_reason, c.name
      FROM public.cameras c
      LEFT JOIN public.nvrs n ON n.id = c.nvr_id
     WHERE c.archived_at IS NOT NULL AND n.archived_at IS DISTINCT FROM c.archived_at
    UNION ALL
    SELECT 'nvrs', n.user_id, n.archived_at, n.archived_by, n.archived_reason, n.name
      FROM public.nvrs n WHERE n.archived_at IS NOT NULL
    UNION ALL
    SELECT 'registered_persons', g.user_id, g.archived_at, g.archived_by, g.archived_reason, g.name
      FROM public.registered_persons g WHERE g.archived_at IS NOT NULL
    UNION ALL
    -- Rosto arquivado sozinho; o que foi com a pessoa volta com ela.
    SELECT 'face_embeddings', f.user_id, f.archived_at, f.archived_by, f.archived_reason, g.name
      FROM public.face_embeddings f
      JOIN public.registered_persons g ON g.id = f.person_id
     WHERE f.archived_at IS NOT NULL AND g.archived_at IS DISTINCT FROM f.archived_at
  )
  SELECT l.t, count(*), l.em,
         CASE WHEN l.por IS NULL THEN 'API' ELSE coalesce(max(q.full_name), 'conta sem nome') END,
         l.pq, l.u, max(d.full_name), left(string_agg(DISTINCT l.nome, ', '), 200)
    FROM linhas l
    LEFT JOIN public.profiles q ON q.user_id = l.por
    LEFT JOIN public.profiles d ON d.user_id = l.u
   GROUP BY l.t, l.em, l.por, l.pq, l.u
   ORDER BY l.em DESC
   LIMIT 200;
END;
$$;

-- Gatilhos de arquivar/recusar que ja existiam em outras tabelas: o desfazer desta entrega tem de
-- devolve-los com o texto original. Guarda o texto antes de recriar qualquer um deles.
-- Só os que a 20261229172000 ja tinha criado voltam no desfazer (a lista abaixo); o resto da foto
-- fica para a volta só dos trg_ab_recusa_*, que o desfazer derruba.
DROP TABLE IF EXISTS public.gatilhos_20261229190000_antes;
CREATE TABLE public.gatilhos_20261229190000_antes AS
SELECT c.relname AS tabela, t.tgname, pg_get_triggerdef(t.oid) AS definicao
  FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
 WHERE c.relnamespace = 'public'::regnamespace
   AND NOT t.tgisinternal
   AND t.tgname LIKE 'trg_ab\_%';
ALTER TABLE public.gatilhos_20261229190000_antes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gatilhos_20261229190000_antes FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.gatilhos_20261229190000_antes TO service_role;

DROP TABLE IF EXISTS public.desfazer_20261229190000_gatilhos;
CREATE TABLE public.desfazer_20261229190000_gatilhos AS
SELECT c.relname AS tabela, t.tgname, pg_get_triggerdef(t.oid) AS definicao,
       EXISTS (SELECT 1 FROM pg_inherits i WHERE i.inhrelid = c.oid) AS particao
  FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
 WHERE c.relnamespace = 'public'::regnamespace
   AND NOT t.tgisinternal
   AND (t.tgname LIKE 'trg_aa\_%' OR t.tgname LIKE 'trg_ab\_%');
-- particao herda o gatilho da mae (recognition_logs): nao se solta nem se recria sozinha.
DELETE FROM public.desfazer_20261229190000_gatilhos WHERE particao;
ALTER TABLE public.desfazer_20261229190000_gatilhos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.desfazer_20261229190000_gatilhos FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.desfazer_20261229190000_gatilhos TO service_role;

-- Apagar camera nao pode levar o historico: a chave do alerta tinha ON DELETE CASCADE e apagava
-- junto. Passa a soltar a referencia.
ALTER TABLE public.alerts DROP CONSTRAINT IF EXISTS alerts_camera_id_fkey;
ALTER TABLE public.alerts ADD CONSTRAINT alerts_camera_id_fkey FOREIGN KEY (camera_id)
  REFERENCES public.cameras(id) ON DELETE SET NULL;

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
  IF _tabela IS NULL OR _tabela NOT IN (
    'alerts', 'analysis_history', 'recognition_logs', 'zones', 'zone_events',
    'cameras', 'nvrs', 'registered_persons', 'face_embeddings'
  ) THEN
    RAISE EXCEPTION 'Tabela desconhecida' USING ERRCODE = '22023';
  END IF;

  -- Câmera ativa em gravador arquivado, zona em câmera arquivada ou rosto de pessoa arquivada não podem
  -- existir: primeiro volta o dono.
  IF EXISTS (
    SELECT 1 FROM public.cameras c JOIN public.nvrs n ON n.id = c.nvr_id
     WHERE _tabela = 'cameras' AND c.archived_at = _arquivado_em AND c.user_id = _dono
       AND n.archived_at IS NOT NULL
    UNION ALL
    SELECT 1 FROM public.zones z JOIN public.cameras c ON c.id = z.camera_id
     WHERE _tabela = 'zones' AND z.archived_at = _arquivado_em AND z.user_id = _dono
       AND c.archived_at IS NOT NULL
    UNION ALL
    SELECT 1 FROM public.face_embeddings f JOIN public.registered_persons g ON g.id = f.person_id
     WHERE _tabela = 'face_embeddings' AND f.archived_at = _arquivado_em AND f.user_id = _dono
       AND g.archived_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Desfaça antes o arquivamento %', CASE _tabela
      WHEN 'cameras' THEN 'do gravador desta câmera'
      WHEN 'zones' THEN 'da câmera desta zona'
      ELSE 'da pessoa deste rosto' END USING ERRCODE = '55000';
  END IF;

  IF _tabela IN ('nvrs', 'cameras', 'zones') THEN
    UPDATE public.zone_events e
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.zones z
      LEFT JOIN public.cameras c ON c.id = z.camera_id
      LEFT JOIN public.nvrs n ON n.id = c.nvr_id
     WHERE z.id = e.zone_id AND z.archived_at = _arquivado_em AND e.archived_at = _arquivado_em
       AND CASE _tabela WHEN 'zones' THEN z.user_id = _dono
                        WHEN 'cameras' THEN c.user_id = _dono AND c.archived_at = _arquivado_em
                        ELSE n.user_id = _dono AND n.archived_at = _arquivado_em END;
  END IF;
  IF _tabela IN ('nvrs', 'cameras') THEN
    UPDATE public.zones z
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.cameras c
      LEFT JOIN public.nvrs n ON n.id = c.nvr_id
     WHERE c.id = z.camera_id AND c.archived_at = _arquivado_em AND z.archived_at = _arquivado_em
       AND CASE _tabela WHEN 'cameras' THEN c.user_id = _dono
                        ELSE n.user_id = _dono AND n.archived_at = _arquivado_em END;
  ELSIF _tabela = 'registered_persons' THEN
    UPDATE public.face_embeddings f
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.registered_persons g
     WHERE g.id = f.person_id AND g.user_id = _dono
       AND g.archived_at = _arquivado_em AND f.archived_at = _arquivado_em;
  END IF;
  BEGIN
    IF _tabela = 'nvrs' THEN
      UPDATE public.cameras c
         SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
        FROM public.nvrs n
       WHERE n.id = c.nvr_id AND n.user_id = _dono
         AND n.archived_at = _arquivado_em AND c.archived_at = _arquivado_em;
    END IF;
    EXECUTE format(
      'UPDATE public.%I SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
        WHERE archived_at = $1 AND user_id = $2', _tabela)
      USING _arquivado_em, _dono;
    GET DIAGNOSTICS _n = ROW_COUNT;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'O canal do gravador já está em uso por outra câmera' USING ERRCODE = '23505';
  END;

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

-- 6. Rotinas do servidor ignoram câmera arquivada ----------------------------------------------------
-- Troca só o trecho, a partir do corpo que está no ar, e para se ele mudou.
-- Guarda o corpo ORIGINAL (antes da troca) e o desfazer o devolve: sem isso o
-- desfazer voltava um banco com funções de outras entregas derrubadas ou com mais
-- linhas que o original. Ninguém do aplicativo mexe nesta tabela.
CREATE TABLE IF NOT EXISTS public.desfazer_20261229190000_funcoes (
  funcao text PRIMARY KEY,
  corpo  text NOT NULL,
  copiado_em timestamptz NOT NULL DEFAULT now()
);
-- Permissões de antes: recriar a função com EXECUTE devolveria anon ao papel de
-- antes do endurecimento e o desfazer abriria acesso a visitante.
CREATE TABLE IF NOT EXISTS public.desfazer_20261229190000_permissoes (
  funcao text NOT NULL,
  papel  text NOT NULL,
  pode_executar boolean NOT NULL,
  PRIMARY KEY (funcao, papel)
);
REVOKE ALL ON TABLE public.desfazer_20261229190000_funcoes FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.desfazer_20261229190000_funcoes TO service_role;
ALTER TABLE public.desfazer_20261229190000_funcoes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.desfazer_20261229190000_permissoes FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.desfazer_20261229190000_permissoes TO service_role;
ALTER TABLE public.desfazer_20261229190000_permissoes ENABLE ROW LEVEL SECURITY;

INSERT INTO public.desfazer_20261229190000_funcoes (funcao, corpo)
SELECT p.oid::regprocedure::text, pg_get_functiondef(p.oid)
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
 WHERE n.nspname = 'public'
   AND p.proname IN (
     -- As três de arquivamento da 20261229172000: a entrega as trocou e o desfazer as APAGA mais
     -- abaixo; sem esta guarda, o desfazer não as devolve e ninguém mais desarquiva alerta.
     'resumo_arquivados', 'listar_arquivados', 'desarquivar',
     'evaluate_and_restart_streams', 'evaluate_dwell_alerts', 'resolve_schedule_cameras',
     'evaluate_vehicle_recurrence', 'detect_camera_clock_skew', 'correlate_backlog_root_cause',
     'tick_timelapse_capture', 'authorize_ingest_publish', 'detect_stale_ingest_publishers',
     'rule_eligible_io_port', 'get_camera_stream_url', 'get_camera_stream_url_v2',
     'get_ptz_password', 'set_ptz_password', 'apply_camera_setup', 'import_settings_backup',
     'tg_arquivar_no_lugar_de_excluir'
   )
ON CONFLICT (funcao) DO NOTHING;

INSERT INTO public.desfazer_20261229190000_permissoes (funcao, papel, pode_executar)
SELECT p.oid::regprocedure::text, r.rolname, has_function_privilege(r.rolname, p.oid, 'EXECUTE')
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  CROSS JOIN (VALUES ('anon'), ('authenticated')) AS r(rolname)
 WHERE n.nspname = 'public'
   AND p.oid::regprocedure::text IN (SELECT funcao FROM public.desfazer_20261229190000_funcoes)
ON CONFLICT (funcao, papel) DO NOTHING;

DO $$
DECLARE
  _troca record;
  _corpo text;
BEGIN
  FOR _troca IN
    SELECT * FROM (VALUES
      -- não reinicia transmissão de câmera arquivada
      ('public.evaluate_and_restart_streams',
       E'      FROM public.cameras c\n    )',
       E'      FROM public.cameras c\n      WHERE c.archived_at IS NULL\n    )'),
      -- não avisa permanência em câmera arquivada
      ('public.evaluate_dwell_alerts',
       'JOIN public.cameras c ON c.id = s.camera_id',
       'JOIN public.cameras c ON c.id = s.camera_id AND c.archived_at IS NULL'),
      -- agenda de armar e desarmar pula câmera arquivada
      ('public.resolve_schedule_cameras',
       'WHERE c.user_id = _user_id',
       'WHERE c.archived_at IS NULL AND c.user_id = _user_id'),
      -- veículo recorrente: não conta leitura de câmera arquivada
      ('public.evaluate_vehicle_recurrence',
       'AND d.plate IS NOT NULL',
       'AND d.plate IS NOT NULL AND NOT public.camera_arquivada(d.camera_id)'),
      -- relógio: não mede nem acusa câmera arquivada
      ('public.detect_camera_clock_skew',
       'WHERE t.camera_id IS NOT NULL',
       'WHERE t.camera_id IN (SELECT id FROM public.cameras WHERE archived_at IS NULL)'),
      ('public.correlate_backlog_root_cause',
       'WHERE k.detected_at >= now() - interval ''7 days''',
       'WHERE c.archived_at IS NULL AND k.detected_at >= now() - interval ''7 days'''),
      -- time-lapse não marca captura
      ('public.tick_timelapse_capture',
       'FROM public.timelapse_configs WHERE enabled = true',
       'FROM public.timelapse_configs WHERE enabled = true AND NOT public.camera_arquivada(camera_id)'),
      -- envio de vídeo: recusa quem publica e não acusa silêncio
      ('public.authorize_ingest_publish',
       E'  IF ep.status = ''revoked'' THEN',
       E'  IF public.camera_arquivada(ep.camera_id) THEN\n    RETURN jsonb_build_object(''allowed'', false, ''reason'', ''camera_archived'');\n  END IF;\n\n  IF ep.status = ''revoked'' THEN'),
      ('public.detect_stale_ingest_publishers',
       'AND status <> ''revoked''',
       'AND status <> ''revoked'' AND NOT public.camera_arquivada(camera_id)'),
      -- regra não aciona saída física
      ('public.rule_eligible_io_port',
       'WHERE p.camera_id = p_camera_id',
       'WHERE p.camera_id = p_camera_id AND NOT public.camera_arquivada(p_camera_id)'),
      -- endereço e senhas não são entregues
      ('public.get_camera_stream_url',
       'WHERE c.id = _camera_id;',
       'WHERE c.id = _camera_id AND c.archived_at IS NULL;'),
      ('public.get_camera_stream_url_v2',
       'WHERE cc.camera_id = p_camera_id;',
       'WHERE cc.camera_id = p_camera_id AND NOT public.camera_arquivada(p_camera_id);'),
      ('public.get_camera_stream_url_v2',
       'WHERE c.id = p_camera_id;',
       'WHERE c.id = p_camera_id AND c.archived_at IS NULL;'),
      ('public.get_ptz_password',
       'FROM public.cameras WHERE id = p_camera_id;',
       'FROM public.cameras WHERE id = p_camera_id AND archived_at IS NULL;'),
      ('public.set_ptz_password',
       'FROM public.cameras WHERE id = p_camera_id;',
       'FROM public.cameras WHERE id = p_camera_id AND archived_at IS NULL;'),
      -- assistente de configuração
      ('public.apply_camera_setup',
       'WHERE id = _camera_id AND user_id = _uid',
       'WHERE id = _camera_id AND user_id = _uid AND archived_at IS NULL'),
      -- importar cópia: não mexe no que está arquivado; quem devolve é o administrador
      ('public.import_settings_backup',
       E'        SELECT id INTO new_camera_id\n',
       E'        IF EXISTS (SELECT 1 FROM public.cameras WHERE id = rec_id::uuid AND user_id = caller AND archived_at IS NOT NULL) THEN\n'
       '          skipped := skipped + 1;\n'
       '          IF jsonb_array_length(errors) < 5 THEN\n'
       '            errors := errors || to_jsonb(''Câmera arquivada: peça a um administrador para desfazer''::text);\n'
       '          END IF;\n'
       '          CONTINUE;\n'
       '        END IF;\n'
       '        SELECT id INTO new_camera_id\n'),
      ('public.import_settings_backup',
       'WHERE id = (rec->>''camera_id'')::uuid AND user_id = caller;',
       'WHERE id = (rec->>''camera_id'')::uuid AND user_id = caller AND archived_at IS NULL;'),
      ('public.import_settings_backup',
       E'      zone_type_txt := CASE\n',
       E'      IF EXISTS (SELECT 1 FROM public.zones WHERE id::text = lower(rec_id) AND user_id = caller AND archived_at IS NOT NULL) THEN\n'
       '        skipped := skipped + 1;\n'
       '        IF jsonb_array_length(errors) < 5 THEN\n'
       '          errors := errors || to_jsonb(''Zona arquivada: peça a um administrador para desfazer''::text);\n'
       '        END IF;\n'
       '        CONTINUE;\n'
       '      END IF;\n\n'
       '      zone_type_txt := CASE\n')
    ) AS v(funcao, velho, novo)
  LOOP
    SELECT pg_get_functiondef(p.oid) INTO _corpo
      FROM pg_proc p WHERE p.oid = _troca.funcao::regproc;
    -- Função do sistema de outra entrega que hoje não existe na produção: pular,
    -- senão o desfazer seguido de reaplicação parava em
    -- 'function "public.X" does not exist' e não voltava a valer.
    CONTINUE WHEN _corpo IS NULL;
    CONTINUE WHEN strpos(_corpo, _troca.novo) > 0;
    IF (length(_corpo) - length(replace(_corpo, _troca.velho, ''))) <> length(_troca.velho) THEN
      RAISE EXCEPTION '% mudou: o trecho esperado não aparece uma única vez', _troca.funcao;
    END IF;
    EXECUTE replace(_corpo, _troca.velho, _troca.novo);
  END LOOP;
END $$;

COMMIT;
