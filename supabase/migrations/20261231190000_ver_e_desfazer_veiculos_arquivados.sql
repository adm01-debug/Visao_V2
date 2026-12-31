-- E116 — ver e trazer de volta veículo arquivado.
--
-- A 20261230200000 passou a arquivar o cadastro de veículo, mas nada lista o que foi arquivado: a
-- política "Arquivado fica fora das listas" esconde a linha até de quem arquivou, e sem o id não há o
-- que desfazer. A tela diz "um administrador consegue desfazer", e a função só aceitava o dono.
-- Pessoa arquivada fica de fora daqui: quem lista e desfaz é a 20261229190000 (listar_arquivados).
--
-- Aqui: (1) a lista de veículos arquivados, do próprio dono, ou de todos para o administrador;
-- (2) desarquivar_cadastro aceita também o administrador. Nenhuma coluna, política ou linha muda.
--
-- ROLLBACK: ver supabase/volta/20261231190000_ver_e_desfazer_veiculos_arquivados.volta.sql

BEGIN;

-- 1. Lista -----------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.listar_veiculos_arquivados()
RETURNS TABLE (
  id uuid, plate text, owner_name text, arquivado_em timestamptz, arquivado_por text, motivo text,
  dono uuid, dono_nome text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT v.id, v.plate, v.owner_name, v.archived_at,
         CASE WHEN v.archived_by IS NULL THEN 'API' ELSE coalesce(q.full_name, 'conta sem nome') END,
         v.archived_reason, v.user_id, d.full_name
    FROM public.registered_plates v
    LEFT JOIN public.profiles q ON q.user_id = v.archived_by
    LEFT JOIN public.profiles d ON d.user_id = v.user_id
   WHERE v.archived_at IS NOT NULL
     AND (v.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
   ORDER BY v.archived_at DESC
   LIMIT 500;
$$;
REVOKE ALL ON FUNCTION public.listar_veiculos_arquivados() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.listar_veiculos_arquivados() TO authenticated;

-- 2. Desfazer --------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.desarquivar_cadastro(_tabela text, _id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _dono uuid;
BEGIN
  IF _tabela IS NULL OR _tabela NOT IN ('registered_persons', 'registered_plates') THEN
    RAISE EXCEPTION 'Tabela desconhecida' USING ERRCODE = '22023';
  END IF;
  EXECUTE format(
    'UPDATE public.%I
        SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      WHERE id = $1 AND archived_at IS NOT NULL
        AND (user_id = auth.uid() OR public.has_role(auth.uid(), ''admin''))
      RETURNING user_id', _tabela)
    INTO _dono USING _id;
  IF _dono IS NULL THEN
    RETURN false;
  END IF;
  INSERT INTO public.audit_logs (user_id, action, entity_type, details)
  VALUES (auth.uid(), 'cadastro.desarquivado', _tabela,
          jsonb_build_object('id', _id, 'dono', _dono));
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.desarquivar_cadastro(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.desarquivar_cadastro(text, uuid) TO authenticated;

COMMIT;
