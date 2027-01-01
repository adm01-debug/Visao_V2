-- Volta da 20261229200000_regras_placas_e_esquemas_arquivam.
-- Só rodar com zero arquivados nestas cinco tabelas (desfazer antes); recria tudo como na 20261229180000.
-- As colunas archived_* podem ficar.

BEGIN;

DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.rules;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.rule_executions;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.alarm_schemes;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.registered_plates;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.plate_detections;

DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.rules;
DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.rule_executions;
DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.alarm_schemes;
DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.registered_plates;
DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.plate_detections;

DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.rules;
DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.rule_executions;
DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.alarm_schemes;
DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.registered_plates;
DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.plate_detections;

DROP INDEX IF EXISTS public.uq_registered_plates_user_plate;
CREATE UNIQUE INDEX uq_registered_plates_user_plate ON public.registered_plates (user_id, plate);

DROP FUNCTION IF EXISTS public.resumo_arquivados(text[], timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.listar_arquivados();
DROP FUNCTION IF EXISTS public.desarquivar(text, timestamptz, uuid);
DROP FUNCTION IF EXISTS public.tabela_arquiva(text);

CREATE OR REPLACE FUNCTION public.resumo_arquivados(_tabelas text[], _desde timestamp with time zone DEFAULT NULL::timestamp with time zone, _ate timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(tabela text, quantidade bigint, arquivado_em timestamp with time zone, arquivado_por text, motivo text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $aa$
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
$aa$

CREATE OR REPLACE FUNCTION public.listar_arquivados()
 RETURNS TABLE(tabela text, quantidade bigint, arquivado_em timestamp with time zone, arquivado_por text, motivo text, dono uuid, dono_nome text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $bb$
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
$bb$

CREATE OR REPLACE FUNCTION public.desarquivar(_tabela text, _arquivado_em timestamp with time zone, _dono uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $cc$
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
$cc$

COMMIT;
