-- Excluir câmera ou pessoa passa a arquivar. Continua a 20261229170000 (mesmos gatilhos e funções).
--
-- Câmera arquivada: sai das telas e das rotinas, com as zonas dela; alertas, gravações, credencial e o
-- resto do que é dela ficam como estão, porque a linha não some e a cascata não dispara.
-- Pessoa arquivada: sai do reconhecimento na hora, junto com os rostos dela. Rosto, foto e registro
-- de consentimento ficam guardados.
--
-- Volta só com zero arquivados nestas tabelas; senão, desfazer antes.
-- ROLLBACK:
--   DROP POLICY "Arquivado fica fora das listas" ON public.cameras;
--   DROP POLICY "Arquivado fica fora das listas" ON public.registered_persons;
--   DROP POLICY "Arquivado fica fora das listas" ON public.face_embeddings;
--   DROP TRIGGER trg_aa_arquivar_no_lugar_de_excluir ON public.cameras;
--   DROP TRIGGER trg_aa_arquivar_no_lugar_de_excluir ON public.registered_persons;
--   DROP TRIGGER trg_aa_arquivar_no_lugar_de_excluir ON public.face_embeddings;
--   DROP TRIGGER trg_aa_arquivo_so_pelo_servidor ON public.cameras;
--   DROP TRIGGER trg_aa_arquivo_so_pelo_servidor ON public.registered_persons;
--   DROP TRIGGER trg_aa_arquivo_so_pelo_servidor ON public.face_embeddings;
--   DROP FUNCTION public.tg_recusa_item_arquivado() CASCADE;
--   DROP FUNCTION public.listar_arquivados();
--   e recriar, da 20261229170000: tg_arquivar_no_lugar_de_excluir, resumo_arquivados,
--   listar_arquivados e desarquivar; nas três rotinas do item 5, tirar o filtro. As colunas podem ficar.

BEGIN;

-- 1. Quem, quando e por quê ----------------------------------------------------------------------
DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY['cameras', 'registered_persons', 'face_embeddings'] LOOP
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
BEGIN
  EXECUTE format(
    'UPDATE public.%I SET archived_at = now(), archived_by = auth.uid(), archived_reason = $2
      WHERE id = $1 AND archived_at IS NULL', TG_TABLE_NAME)
    USING OLD.id, 'Excluído na lista';

  -- O que é da linha vai junto, com a mesma marca: é por ela que volta. Câmera leva as zonas, zona leva
  -- os eventos, pessoa leva os rostos.
  IF TG_TABLE_NAME = 'cameras' THEN
    UPDATE public.zone_events e
       SET archived_at = now(), archived_by = auth.uid(), archived_reason = 'Excluído na lista'
      FROM public.zones z
     WHERE z.id = e.zone_id AND z.camera_id = OLD.id
       AND z.archived_at IS NULL AND e.archived_at IS NULL;
    UPDATE public.zones
       SET archived_at = now(), archived_by = auth.uid(), archived_reason = 'Excluído na lista'
     WHERE camera_id = OLD.id AND archived_at IS NULL;
  ELSIF TG_TABLE_NAME = 'zones' THEN
    UPDATE public.zone_events
       SET archived_at = now(), archived_by = auth.uid(), archived_reason = 'Excluído na lista'
     WHERE zone_id = OLD.id AND archived_at IS NULL;
  ELSIF TG_TABLE_NAME = 'registered_persons' THEN
    UPDATE public.face_embeddings
       SET archived_at = now(), archived_by = auth.uid(), archived_reason = 'Excluído na lista'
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
  FOREACH _t IN ARRAY ARRAY['cameras', 'registered_persons', 'face_embeddings'] LOOP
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

-- 3. Nada novo entra para câmera ou pessoa arquivada -------------------------------------------------
-- Antes, a chave estrangeira recusava, porque a linha tinha sumido. Uma aba esquecida aberta não pode
-- seguir reconhecendo quem foi arquivado. Mesmo código de erro de antes.
CREATE OR REPLACE FUNCTION public.tg_recusa_item_arquivado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.cameras WHERE id = NEW.camera_id AND archived_at IS NOT NULL) THEN
    RAISE EXCEPTION 'A câmera está arquivada' USING ERRCODE = '23503';
  END IF;
  IF TG_TABLE_NAME = 'recognition_logs' THEN
    IF EXISTS (
      SELECT 1 FROM public.registered_persons WHERE id = NEW.person_id AND archived_at IS NOT NULL
    ) THEN
      RAISE EXCEPTION 'A pessoa está arquivada' USING ERRCODE = '23503';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.tg_recusa_item_arquivado() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY[
    'alerts', 'analysis_history', 'recognition_logs', 'plate_detections', 'camera_events'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_ab_recusa_item_arquivado ON public.%I', _t);
    EXECUTE format(
      'CREATE TRIGGER trg_ab_recusa_item_arquivado BEFORE INSERT ON public.%I
         FOR EACH ROW EXECUTE FUNCTION public.tg_recusa_item_arquivado()', _t);
  END LOOP;
END $$;

-- 4. Explicar, ver e desfazer também câmeras e pessoas ------------------------------------------------
-- Câmera e pessoa não têm data própria: contam em qualquer período.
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
    SELECT 'cameras', c.user_id, c.archived_at, c.archived_by, c.archived_reason, c.name
      FROM public.cameras c WHERE c.archived_at IS NOT NULL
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
    'cameras', 'registered_persons', 'face_embeddings'
  ) THEN
    RAISE EXCEPTION 'Tabela desconhecida' USING ERRCODE = '22023';
  END IF;

  IF _tabela IN ('cameras', 'zones') THEN
    UPDATE public.zone_events e
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.zones z
      LEFT JOIN public.cameras c ON c.id = z.camera_id
     WHERE z.id = e.zone_id AND z.archived_at = _arquivado_em AND e.archived_at = _arquivado_em
       AND CASE _tabela WHEN 'zones' THEN z.user_id = _dono
                        ELSE c.user_id = _dono AND c.archived_at = _arquivado_em END;
  END IF;
  IF _tabela = 'cameras' THEN
    UPDATE public.zones z
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.cameras c
     WHERE c.id = z.camera_id AND c.user_id = _dono
       AND c.archived_at = _arquivado_em AND z.archived_at = _arquivado_em;
  ELSIF _tabela = 'registered_persons' THEN
    UPDATE public.face_embeddings f
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.registered_persons g
     WHERE g.id = f.person_id AND g.user_id = _dono
       AND g.archived_at = _arquivado_em AND f.archived_at = _arquivado_em;
  END IF;
  BEGIN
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

-- 5. Rotinas do servidor ignoram câmera arquivada ----------------------------------------------------
-- Troca só o trecho, a partir do corpo que está no ar, e para se ele mudou.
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
       'WHERE c.archived_at IS NULL AND c.user_id = _user_id')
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
