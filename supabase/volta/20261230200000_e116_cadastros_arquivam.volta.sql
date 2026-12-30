-- Desfazer de 20261230200000_e116_cadastros_arquivam.sql — devolve as duas tabelas ao estado anterior.
-- Ordem inversa: gatilhos, funções, depois as colunas. Recusa se houver linha arquivada, porque
-- apagar a coluna perderia o registro de quem foi arquivado e por quê.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.registered_persons WHERE archived_at IS NOT NULL)
     OR EXISTS (SELECT 1 FROM public.registered_plates WHERE archived_at IS NOT NULL) THEN
    RAISE EXCEPTION 'Há cadastro arquivado: desarquive antes de remover o arquivamento'
      USING ERRCODE = '55000';
  END IF;
END $$;

DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY['registered_persons', 'registered_plates'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.%I', _t);
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.%I', _t);
    EXECUTE format('DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.%I', _t);
    EXECUTE format('DROP INDEX IF EXISTS public.%I', _t || '_archived_idx');
    EXECUTE format(
      'ALTER TABLE public.%I DROP COLUMN IF EXISTS archived_reason, DROP COLUMN IF EXISTS archived_by,
         DROP COLUMN IF EXISTS archived_at', _t);
  END LOOP;
END $$;

DROP FUNCTION IF EXISTS public.arquivar_cadastro(text, uuid, text);
DROP FUNCTION IF EXISTS public.desarquivar_cadastro(text, uuid);
