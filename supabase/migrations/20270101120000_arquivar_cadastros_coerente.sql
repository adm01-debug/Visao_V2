-- Complemento da 20261230200000 (E116) e da 20261229172000 depois do resgate da #1040/#947.
--
-- A 20261230200000 já arquiva `registered_persons` e `registered_plates` com os mesmos gatilhos,
-- a mesma policy (triggers e policy não são recriados aqui) e as funções arquivar_cadastro e
-- desarquivar_cadastro. Faltava o que a 20261229172000 faz para as outras tabelas:
--   (1) `listar_arquivados` e `resumo_arquivados` não enxergam pessoa arquivada;
--   (2) `desarquivar` recusa `registered_persons` como "Tabela desconhecida".
-- Aqui as duas passam a atender `registered_persons` (um administrador lista e devolve pelo mesmo
-- caminho). Nada é apagado; `desarquivar_cadastro` continua aceitando dono ou administrador.
--
-- ROLLBACK: ver supabase/volta/20270101120000_arquivar_cadastros_coerente.volta.sql

BEGIN;

-- 1. Resumo -----------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.resumo_arquivados(
  _tabelas text[] DEFAULT NULL, _desde timestamptz DEFAULT NULL, _ate timestamptz DEFAULT NULL)
RETURNS TABLE (tabela text, quantidade bigint, arquivado_em timestamptz, arquivado_por text, motivo text)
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
    SELECT 'alerts'::text AS t, archived_at, archived_by, archived_reason, user_id
      FROM public.alerts WHERE archived_at IS NOT NULL
    UNION ALL
    SELECT 'analysis_history', archived_at, archived_by, archived_reason, user_id
      FROM public.analysis_history WHERE archived_at IS NOT NULL
    UNION ALL
    SELECT 'recognition_logs', archived_at, archived_by, archived_reason, user_id
      FROM public.recognition_logs WHERE archived_at IS NOT NULL
    UNION ALL
    SELECT 'zones', archived_at, archived_by, archived_reason, user_id
      FROM public.zones WHERE archived_at IS NOT NULL
    UNION ALL
    SELECT 'zone_events', archived_at, archived_by, archived_reason, user_id
      FROM public.zone_events WHERE archived_at IS NOT NULL
    UNION ALL
    SELECT 'cameras', archived_at, archived_by, archived_reason, user_id
      FROM public.cameras WHERE archived_at IS NOT NULL
    UNION ALL
    SELECT 'nvrs', archived_at, archived_by, archived_reason, user_id
      FROM public.nvrs WHERE archived_at IS NOT NULL
    UNION ALL
    SELECT 'registered_persons', archived_at, archived_by, archived_reason, user_id
      FROM public.registered_persons WHERE archived_at IS NOT NULL
  )
  SELECT l.t, count(*), l.archived_at, coalesce(max(p.full_name), 'conta sem nome'), l.archived_reason
    FROM linhas l
    LEFT JOIN public.profiles p ON p.user_id = l.archived_by
   WHERE (_tabelas IS NULL OR l.t = ANY (_tabelas))
     AND (_desde IS NULL OR l.archived_at >= _desde)
     AND (_ate IS NULL OR l.archived_at <= _ate)
   GROUP BY l.t, l.archived_at, l.archived_by, l.archived_reason
   ORDER BY l.archived_at DESC;
END;
$$;

-- 2. Lista ------------------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.listar_arquivados();
CREATE FUNCTION public.listar_arquivados()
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
    SELECT 'zone_events', e.user_id, e.archived_at, e.archived_by, e.archived_reason
      FROM public.zone_events e
      LEFT JOIN public.zones z ON z.id = e.zone_id
     WHERE e.archived_at IS NOT NULL AND z.archived_at IS DISTINCT FROM e.archived_at
    UNION ALL
    SELECT 'cameras', c.user_id, c.archived_at, c.archived_by, c.archived_reason
      FROM public.cameras c WHERE c.archived_at IS NOT NULL
    UNION ALL
    SELECT 'nvrs', n.user_id, n.archived_at, n.archived_by, n.archived_reason
      FROM public.nvrs n WHERE n.archived_at IS NOT NULL
    UNION ALL
    SELECT 'registered_persons', p.user_id, p.archived_at, p.archived_by, p.archived_reason
      FROM public.registered_persons p WHERE p.archived_at IS NOT NULL
    UNION ALL
    SELECT 'registered_plates', v.user_id, v.archived_at, v.archived_by, v.archived_reason
      FROM public.registered_plates v WHERE v.archived_at IS NOT NULL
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

-- 3. Desfazer ---------------------------------------------------------------------------------------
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
     OR _tabela NOT IN ('alerts', 'analysis_history', 'recognition_logs', 'zones', 'zone_events',
                        'cameras', 'nvrs', 'registered_persons', 'registered_plates') THEN
    RAISE EXCEPTION 'Tabela desconhecida' USING ERRCODE = '22023';
  END IF;
  IF _tabela = 'zones' THEN
    UPDATE public.zone_events e
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.zones z
     WHERE z.id = e.zone_id AND z.user_id = _dono
       AND z.archived_at = _arquivado_em AND e.archived_at = _arquivado_em;
  ELSIF _tabela = 'cameras' THEN
    UPDATE public.zone_events e
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.zones z
     WHERE z.id = e.zone_id AND z.user_id = _dono
       AND z.archived_at = _arquivado_em AND e.archived_at = _arquivado_em
       AND z.camera_id IN (SELECT id FROM public.cameras WHERE archived_at = _arquivado_em AND user_id = _dono);
  ELSIF _tabela = 'nvrs' THEN
    UPDATE public.zone_events e
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.zones z
     WHERE z.id = e.zone_id AND z.user_id = _dono
       AND z.archived_at = _arquivado_em AND e.archived_at = _arquivado_em
       AND z.camera_id IN (SELECT id FROM public.cameras WHERE archived_at = _arquivado_em AND user_id = _dono);
    UPDATE public.zones z
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.cameras c
     WHERE c.id = z.camera_id AND c.user_id = _dono
       AND c.archived_at = _arquivado_em AND z.archived_at = _arquivado_em;
    UPDATE public.cameras
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
     WHERE archived_at = _arquivado_em AND user_id = _dono;
  ELSIF _tabela = 'registered_persons' THEN
    UPDATE public.face_embeddings
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.registered_persons p
     WHERE p.id = face_embeddings.person_id AND p.user_id = _dono
       AND p.archived_at = _arquivado_em AND face_embeddings.archived_at = _arquivado_em;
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

COMMIT;
