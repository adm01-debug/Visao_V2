-- E110: `set_media_legal_hold` e `get_media_forget_audit` foram escritas contra
-- uma versao de `media_forget_audit` que nunca existiu no banco.
--
-- Colunas reais (20260717195647_...sql:1): id, requested_by, executed_by,
-- subject_user_id, reason, hot_deleted, warm_deleted, cold_deleted,
-- legal_hold_skipped, errors, dry_run, created_at.
--
-- As funcoes usavam user_id / actor_id / asset_id / action / tier / success.
-- Em producao davam `column "user_id" does not exist`. Nenhuma linha jamais
-- foi gravada — a auditoria de retencao legal estava sempre vazia.
--
-- A tabela nao tem coluna para o ativo nem para a acao, entao o evento vai
-- em `errors` (jsonb) e os contadores ficam em zero, que e o correto para
-- um evento de legal hold (nada foi apagado).

-- ROLLBACK:
--   DROP FUNCTION IF EXISTS public.set_media_legal_hold(uuid, boolean, text);
--   DROP FUNCTION IF EXISTS public.get_media_forget_audit(integer, integer, uuid);
--   As versoes anteriores referenciavam colunas que nao existem
--   (user_id / actor_id / asset_id / action / tier), entao nunca
--   gravaram nada; recria-las daria o mesmo erro em producao.

BEGIN;

CREATE OR REPLACE FUNCTION public.set_media_legal_hold(
  _asset_id UUID, _legal_hold BOOLEAN, _reason TEXT DEFAULT NULL
) RETURNS TABLE(asset_id UUID, legal_hold BOOLEAN, changed BOOLEAN)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $fn$
DECLARE
  _current BOOLEAN;
  _owner UUID;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  IF _legal_hold AND (_reason IS NULL OR length(btrim(_reason)) < 5) THEN
    RAISE EXCEPTION 'reason_required' USING ERRCODE = '22023';
  END IF;

  SELECT ma.legal_hold, ma.user_id INTO _current, _owner
  FROM public.media_assets ma
  WHERE ma.id = _asset_id;

  IF _owner IS NULL THEN
    RAISE EXCEPTION 'not_found' USING ERRCODE = 'P0002';
  END IF;

  IF _current = _legal_hold THEN
    RETURN QUERY SELECT _asset_id, _current, FALSE;
    RETURN;
  END IF;

  UPDATE public.media_assets
  SET legal_hold = _legal_hold,
      updated_at = now()
  WHERE id = _asset_id;

  INSERT INTO public.media_forget_audit (
    requested_by, executed_by, subject_user_id, reason, errors
  ) VALUES (
    COALESCE(auth.uid(), _owner), COALESCE(auth.uid(), _owner), _owner,
    COALESCE(NULLIF(btrim(_reason), ''),
             CASE WHEN _legal_hold THEN 'legal hold set' ELSE 'legal hold cleared' END),
    jsonb_build_object(
      'event', CASE WHEN _legal_hold THEN 'legal_hold_set' ELSE 'legal_hold_cleared' END,
      'asset_id', _asset_id
    )
  );

  RETURN QUERY SELECT _asset_id, _legal_hold, TRUE;
END;
$fn$;

REVOKE ALL ON FUNCTION public.set_media_legal_hold(UUID, BOOLEAN, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_media_legal_hold(UUID, BOOLEAN, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_media_forget_audit(
  _limit INT DEFAULT 50,
  _offset INT DEFAULT 0,
  _user_filter UUID DEFAULT NULL
)
RETURNS SETOF public.media_forget_audit
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $fn$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT * FROM public.media_forget_audit ma
  WHERE (_user_filter IS NULL OR ma.subject_user_id = _user_filter)
  ORDER BY ma.created_at DESC
  LIMIT LEAST(GREATEST(_limit, 1), 500)
  OFFSET GREATEST(_offset, 0);
END;
$fn$;

REVOKE ALL ON FUNCTION public.get_media_forget_audit(INT, INT, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_media_forget_audit(INT, INT, UUID) TO authenticated;

COMMIT;
