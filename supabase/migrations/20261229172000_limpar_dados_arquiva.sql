-- "Limpar dados" e excluir passam a arquivar: alertas, histórico de análise, reconhecimentos, zonas e
-- eventos de zona. Nenhuma linha some. Câmeras e pessoas vêm na migration seguinte; até ela, excluir
-- uma câmera ainda leva em cascata os alertas, as análises e as zonas dela.
--
-- Como funciona: quem hoje pode excluir continua mandando DELETE (tela, API ou aba antiga aberta),
-- e um gatilho troca a exclusão por marca de arquivado, com quem, quando e por quê. A linha
-- arquivada sai das listas de todo mundo; `resumo_arquivados` explica a diferença nos números, e o
-- administrador vê e desfaz.
--
-- Volta só com zero arquivados; senão, desfazer antes: a linha voltaria para as listas sem aviso.
-- ROLLBACK:
--   DROP FUNCTION public.tg_arquivar_no_lugar_de_excluir() CASCADE;
--   DROP FUNCTION public.tg_arquivo_so_pelo_servidor() CASCADE;
--   DROP FUNCTION public.limpar_dados(text, text);
--   DROP FUNCTION public.resumo_arquivados(text[], timestamptz, timestamptz);
--   DROP FUNCTION public.listar_arquivados();
--   DROP FUNCTION public.desarquivar(text, timestamptz, uuid);
--   DROP POLICY "Arquivado fica fora das listas" ON public.alerts;
--   DROP POLICY "Arquivado fica fora das listas" ON public.analysis_history;
--   DROP POLICY "Arquivado fica fora das listas" ON public.recognition_logs;
--   DROP POLICY "Arquivado fica fora das listas" ON public.zones;
--   DROP POLICY "Arquivado fica fora das listas" ON public.zone_events;
--   e, nas três rotinas do item 6, tirar o filtro `archived_at IS NULL`. As colunas podem ficar.

BEGIN;

-- 1. Quem, quando e por quê ----------------------------------------------------------------------
DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY[
    'alerts', 'analysis_history', 'recognition_logs', 'zones', 'zone_events',
    -- cameras, gravadores e pessoas: a #947 (closed) nao entrou, mas a tela e
    -- src/lib/arquivados.ts da main ja contam com estas colunas.
    'cameras', 'nvrs', 'registered_persons', 'face_embeddings'
  ] LOOP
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

-- 2. A marca só é escrita pelo banco ---------------------------------------------------------------
-- Quem edita a própria linha não pode forjar nem apagar quem arquivou. E linha arquivada não se edita:
-- a regra de leitura só a esconde de quem filtra; uma edição sem filtro ainda a alcançaria.
CREATE OR REPLACE FUNCTION public.tg_arquivo_so_pelo_servidor()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF num_nonnulls(NEW.archived_at, NEW.archived_by, NEW.archived_reason) = 0 THEN
      RETURN NEW;
    END IF;
  ELSIF OLD.archived_at IS NOT NULL THEN
    RETURN NULL;
  ELSIF (NEW.archived_at, NEW.archived_by, NEW.archived_reason)
        IS NOT DISTINCT FROM (OLD.archived_at, OLD.archived_by, OLD.archived_reason) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Arquivar é pela exclusão ou por limpar_dados' USING ERRCODE = '42501';
END;
$$;
REVOKE ALL ON FUNCTION public.tg_arquivo_so_pelo_servidor() FROM PUBLIC, anon, authenticated;

-- 3. Excluir vira arquivar --------------------------------------------------------------------------
-- SECURITY DEFINER: a policy de DELETE já autorizou a linha antes de o gatilho rodar.
CREATE OR REPLACE FUNCTION public.tg_arquivar_no_lugar_de_excluir()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  EXECUTE format(
    'UPDATE public.%I SET archived_at = now(), archived_by = auth.uid(), archived_reason = $2
      WHERE id = $1 AND archived_at IS NULL', TG_TABLE_NAME)
    USING OLD.id, 'Excluído na lista';

  -- Os eventos iam embora em cascata com a zona. Vão junto, com a mesma marca: é por ela que voltam.
  IF TG_TABLE_NAME = 'zones' THEN
    UPDATE public.zone_events
       SET archived_at = now(), archived_by = auth.uid(), archived_reason = 'Excluído na lista'
     WHERE zone_id = OLD.id AND archived_at IS NULL;
  END IF;
  RETURN NULL; -- a exclusão não acontece
END;
$$;
REVOKE ALL ON FUNCTION public.tg_arquivar_no_lugar_de_excluir() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY[
    'alerts', 'analysis_history', 'recognition_logs', 'zones', 'zone_events'
  ] LOOP
    -- current_user na condição é o papel de quem mandou o comando.
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.%I', _t);
    EXECUTE format(
      'CREATE TRIGGER trg_aa_arquivar_no_lugar_de_excluir BEFORE DELETE ON public.%I
         FOR EACH ROW WHEN (current_user IN (''authenticated'', ''anon'', ''service_role''))
         EXECUTE FUNCTION public.tg_arquivar_no_lugar_de_excluir()', _t);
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

-- 4. "Limpar dados" ---------------------------------------------------------------------------------
-- Arquiva de uma vez tudo o que é de quem pede, com o motivo. Devolve quantas linhas.
CREATE OR REPLACE FUNCTION public.limpar_dados(_tipo text, _motivo text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _eu uuid := auth.uid();
  _razao text := btrim(coalesce(_motivo, ''));
  _tabelas text[];
  _t text;
  _n integer;
  _por_tabela jsonb := '{}'::jsonb;
  _total integer := 0;
BEGIN
  IF _eu IS NULL THEN
    RAISE EXCEPTION 'Não autenticado' USING ERRCODE = '42501';
  END IF;
  IF length(_razao) < 3 OR length(_razao) > 300 THEN
    RAISE EXCEPTION 'Diga o motivo (de 3 a 300 letras)' USING ERRCODE = '22023';
  END IF;
  _tabelas := CASE _tipo
    WHEN 'alerts' THEN ARRAY['alerts']
    WHEN 'history' THEN ARRAY['analysis_history', 'recognition_logs']
    WHEN 'zones' THEN ARRAY['zone_events']
  END;
  IF _tabelas IS NULL THEN
    RAISE EXCEPTION 'Tipo desconhecido' USING ERRCODE = '22023';
  END IF;

  FOREACH _t IN ARRAY _tabelas LOOP
    EXECUTE format(
      'UPDATE public.%I SET archived_at = now(), archived_by = $1, archived_reason = $2
        WHERE user_id = $1 AND archived_at IS NULL', _t)
      USING _eu, _razao;
    GET DIAGNOSTICS _n = ROW_COUNT;
    _total := _total + _n;
    _por_tabela := _por_tabela || jsonb_build_object(_t, _n);
  END LOOP;

  IF _total > 0 THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, details)
    VALUES (_eu, 'dados.arquivados', _tipo, jsonb_build_object('linhas', _por_tabela, 'motivo', _razao));
  END IF;
  RETURN _total;
END;
$$;

-- 5. Explicar, ver e desfazer -----------------------------------------------------------------------
-- Quantos registros DA PRÓPRIA PESSOA, com data no período, estão fora dos números, e por quê. Zona
-- não tem data própria: conta em qualquer período.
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

-- Administrador: o que foi arquivado, de quem, por quem e por quê. Cada limpeza é um item; os 200 mais recentes.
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

-- Administrador: devolve às listas o que foi arquivado naquele momento. Devolve quantas linhas.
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

REVOKE ALL ON FUNCTION public.limpar_dados(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.resumo_arquivados(text[], timestamptz, timestamptz) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.listar_arquivados() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.desarquivar(text, timestamptz, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.limpar_dados(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resumo_arquivados(text[], timestamptz, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.listar_arquivados() TO authenticated;
GRANT EXECUTE ON FUNCTION public.desarquivar(text, timestamptz, uuid) TO authenticated;

-- 6. Rotinas do servidor ignoram o arquivado ----------------------------------------------------------
-- Elas não passam pela regra de linha. Antes, a exclusão tirava a linha do caminho delas; agora é o
-- filtro. Troca só o trecho, a partir do corpo que está no ar, e para se ele mudou.
DO $$
DECLARE
  _troca record;
  _corpo text;
BEGIN
  FOR _troca IN
    SELECT * FROM (VALUES
      -- alerta arquivado não sobe na escada de aviso
      ('public.escalate_stale_rule_alerts',
       'WHERE a.is_test IS NOT TRUE',
       'WHERE a.archived_at IS NULL AND a.is_test IS NOT TRUE'),
      -- nem é entregue às regras se foi arquivado antes de a fila andar
      ('public.claim_pending_rule_alerts',
       'JOIN claimed c ON c.alert_id = a.id',
       'JOIN claimed c ON c.alert_id = a.id AND a.archived_at IS NULL'),
      -- evento arquivado não entra em mapa de calor novo
      ('public.build_heatmap_snapshots',
       'WHERE e."timestamp" >= v_start',
       'WHERE e.archived_at IS NULL AND e."timestamp" >= v_start')
    ) AS v(funcao, velho, novo)
  LOOP
    SELECT pg_get_functiondef(p.oid) INTO STRICT _corpo
      FROM pg_proc p WHERE p.oid = _troca.funcao::regproc;
    CONTINUE WHEN strpos(_corpo, _troca.novo) > 0;
    IF (length(_corpo) - length(replace(_corpo, _troca.velho, ''))) <> length(_troca.velho) THEN
      RAISE EXCEPTION '% mudou: o trecho esperado não aparece uma única vez', _troca.funcao;
    END IF;
    EXECUTE replace(_corpo, _troca.velho, _troca.novo);
  END LOOP;
END $$;

COMMIT;
