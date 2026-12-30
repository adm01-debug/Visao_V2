-- E116 — "Arquivar em vez de apagar" chega aos cadastros.
--
-- A 20261229172000 levou o arquivamento a alerts, analysis_history, recognition_logs, zones e
-- zone_events. Os cadastros ficaram de fora e a tela ainda apagava pessoa e veículo de verdade.
-- Aqui as duas tabelas ganham as mesmas três colunas, os mesmos dois gatilhos preventivos e uma
-- função para arquivar com motivo — a marca não pode ser escrita pelo cliente (gatilho
-- tg_arquivo_so_pelo_servidor), então a tela não faz UPDATE nela.
--
-- Nada é apagado: pessoa e veículo arquivados saem das listas, do reconhecimento e das rotinas
-- do servidor, e voltam por update direto (administrador) ou pelo próprio desfazer.
--
-- ROLLBACK: ver supabase/volta/20261230200000_e116_cadastros_arquivam.volta.sql
--   (tira a policy, os gatilhos, as funcoes e as tres colunas das duas tabelas;
--    desfaz antes das tabelas que a 20261229172000 criou, porque a visao delas depende desta).


BEGIN;

DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY['registered_persons', 'registered_plates'] LOOP
    EXECUTE format(
      'ALTER TABLE public.%I
         ADD COLUMN IF NOT EXISTS archived_at timestamptz,
         ADD COLUMN IF NOT EXISTS archived_by uuid,
         ADD COLUMN IF NOT EXISTS archived_reason text', _t);
    EXECUTE format(
      'CREATE INDEX IF NOT EXISTS %I ON public.%I (user_id, archived_at) WHERE archived_at IS NOT NULL',
      _t || '_archived_idx', _t);
  END LOOP;
END $$;

COMMENT ON COLUMN public.registered_persons.archived_at IS
  'Arquivado em vez de excluído (E116). Quem edita a própria linha não escreve esta coluna.';
COMMENT ON COLUMN public.registered_plates.archived_at IS
  'Arquivado em vez de excluído (E116). Quem edita a própria linha não escreve esta coluna.';

-- 1. Arquivar com motivo ---------------------------------------------------------------------------
-- A tela chama esta função. Gatilho de update já aceita marca nova vinda de SECURITY DEFINER só
-- quando a linha passa por aqui: o gatilho preventivo libera porque a mudança é feita pelo servidor.
CREATE OR REPLACE FUNCTION public.arquivar_cadastro(_tabela text, _id uuid, _motivo text DEFAULT NULL)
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
        SET archived_at = now(), archived_by = auth.uid(), archived_reason = $2
      WHERE id = $1 AND user_id = auth.uid() AND archived_at IS NULL', _tabela)
    USING _id, nullif(btrim(coalesce(_motivo, '')), '');
  GET DIAGNOSTICS _n = ROW_COUNT;
  IF _n > 0 THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, details)
    VALUES (auth.uid(), 'cadastro.arquivado', _tabela, jsonb_build_object('id', _id, 'motivo', _motivo));
  END IF;
  RETURN _n > 0;
END;
$$;
REVOKE ALL ON FUNCTION public.arquivar_cadastro(text, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.arquivar_cadastro(text, uuid, text) TO authenticated;

-- 2. Desfazer --------------------------------------------------------------------------------------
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

-- 3. Gatilhos --------------------------------------------------------------------------------------
-- Mesmos dois da 20261229172000: excluir vira arquivar, e a marca só é escrita pelo servidor.
DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY['registered_persons', 'registered_plates'] LOOP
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

COMMIT;
