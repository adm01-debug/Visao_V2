-- Desfazer de 20270101120000_arquivar_cadastros_coerente.
--
-- Devolve `desarquivar` e `listar_arquivados` como estavam antes desta entrega: versão da
-- 20261229200000 (regras, placas e leituras) somada à 20270101024000 (câmeras, gravadores, pessoas e
-- rostos). Nenhuma coluna, gatilho, policy ou dado é tocado; a ida também não mexe em dado.
-- `resumo_arquivados` fica intocada (a ida não a troca).
--
-- Como a 20261229200000 não guardou o corpo anterior, a volta o recria a partir do que ela deixou:
--   desarquivar     -> corpo da 20270101024000 com a recusa e a tabela de placas da 20261229200000;
--   listar_arquivados -> versão da 20270101024000 com as colunas de placa e esquema da 20261229200000.
--
-- RECUSA se alguma função esperada não estiver no ar (banco sem a 20261229200000 ou sem a
-- 20270101024000): devolver um corpo inventado seria pior que não desfazer.
DO $g$
BEGIN
  IF to_regproc('public.tabela_arquiva(text)') IS NULL THEN
    RAISE EXCEPTION 'desfazer recusado: falta public.tabela_arquiva (20261229200000)';
  END IF;
  IF to_regproc('public.camera_arquivada(uuid)') IS NULL THEN
    RAISE EXCEPTION 'desfazer recusado: falta public.camera_arquivada (20270101024000)';
  END IF;
END;
$g$;

BEGIN;

DROP FUNCTION IF EXISTS public.desarquivar(text, timestamptz, uuid);
CREATE FUNCTION public.desarquivar(_tabela text, _arquivado_em timestamptz, _dono uuid)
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
    'cameras', 'nvrs', 'registered_persons', 'face_embeddings',
    'rules', 'rule_executions', 'alarm_schemes', 'registered_plates', 'plate_detections'
  ) THEN
    RAISE EXCEPTION 'Tabela desconhecida' USING ERRCODE = '22023';
  END IF;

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
    IF _tabela = 'registered_plates' THEN
      RAISE EXCEPTION 'Esta placa já está cadastrada de novo: apague o cadastro novo antes de desfazer'
        USING ERRCODE = '23505';
    END IF;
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
    SELECT 'zone_events', e.user_id, e.archived_at, e.archived_by, e.archived_reason, NULL
      FROM public.zone_events e
      LEFT JOIN public.zones z ON z.id = e.zone_id
     WHERE e.archived_at IS NOT NULL AND z.archived_at IS DISTINCT FROM e.archived_at
    UNION ALL
    SELECT 'zones', z.user_id, z.archived_at, z.archived_by, z.archived_reason, z.name
      FROM public.zones z
      LEFT JOIN public.cameras c ON c.id = z.camera_id
     WHERE z.archived_at IS NOT NULL AND c.archived_at IS DISTINCT FROM z.archived_at
    UNION ALL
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
    SELECT 'face_embeddings', f.user_id, f.archived_at, f.archived_by, f.archived_reason, g.name
      FROM public.face_embeddings f
      JOIN public.registered_persons g ON g.id = f.person_id
     WHERE f.archived_at IS NOT NULL AND g.archived_at IS DISTINCT FROM f.archived_at
    UNION ALL
    SELECT 'rules', r.user_id, r.archived_at, r.archived_by, r.archived_reason, r.name
      FROM public.rules r WHERE r.archived_at IS NOT NULL
    UNION ALL
    SELECT 'rule_executions', x.user_id, x.archived_at, x.archived_by, x.archived_reason, NULL
      FROM public.rule_executions x
      LEFT JOIN public.rules r ON r.id = x.rule_id
     WHERE x.archived_at IS NOT NULL AND r.archived_at IS DISTINCT FROM x.archived_at
    UNION ALL
    SELECT 'alarm_schemes', s.user_id, s.archived_at, s.archived_by, s.archived_reason, s.name
      FROM public.alarm_schemes s WHERE s.archived_at IS NOT NULL
    UNION ALL
    SELECT 'registered_plates', v.user_id, v.archived_at, v.archived_by, v.archived_reason, v.plate
      FROM public.registered_plates v WHERE v.archived_at IS NOT NULL
    UNION ALL
    SELECT 'plate_detections', d.user_id, d.archived_at, d.archived_by, d.archived_reason, d.plate
      FROM public.plate_detections d WHERE d.archived_at IS NOT NULL
  )
  SELECT l.t, count(*), l.em,
         CASE WHEN l.por IS NULL THEN 'API' ELSE coalesce(max(q.full_name), 'conta sem nome') END,
         l.pq, l.u, max(pr.full_name), left(string_agg(DISTINCT l.nome, ', '), 200)
    FROM linhas l
    LEFT JOIN public.profiles q ON q.user_id = l.por
    LEFT JOIN public.profiles pr ON pr.user_id = l.u
   GROUP BY l.t, l.em, l.por, l.pq, l.u
   ORDER BY l.em DESC
   LIMIT 200;
END;
$$;

REVOKE ALL ON FUNCTION public.desarquivar(text, timestamptz, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.listar_arquivados() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.desarquivar(text, timestamptz, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.listar_arquivados() TO authenticated;

COMMIT;