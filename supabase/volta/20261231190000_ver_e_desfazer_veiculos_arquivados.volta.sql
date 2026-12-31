-- Volta da 20261231190000: tira a lista e devolve desarquivar_cadastro ao corpo da 20261230200000,
-- em que só o dono da linha desfaz. Nada arquivado se perde.

BEGIN;

DROP FUNCTION IF EXISTS public.listar_veiculos_arquivados();

CREATE OR REPLACE FUNCTION public.desarquivar_cadastro(_tabela text, _id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _n integer;
BEGIN
  IF _tabela IS NULL OR _tabela NOT IN ('registered_persons', 'registered_plates') THEN
    RAISE EXCEPTION 'Tabela desconhecida' USING ERRCODE = '22023';
  END IF;
  EXECUTE format(
    'UPDATE public.%I
        SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      WHERE id = $1 AND user_id = auth.uid() AND archived_at IS NOT NULL', _tabela)
    USING _id;
  GET DIAGNOSTICS _n = ROW_COUNT;
  IF _n > 0 THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, details)
    VALUES (auth.uid(), 'cadastro.desarquivado', _tabela, jsonb_build_object('id', _id));
  END IF;
  RETURN _n > 0;
END;
$$;
REVOKE ALL ON FUNCTION public.desarquivar_cadastro(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.desarquivar_cadastro(text, uuid) TO authenticated;

COMMIT;
