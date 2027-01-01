-- Desfazer: 20261229190000_cameras_e_pessoas_arquivam
--
-- (comentario provisorio do ensaio; a versao final reescreve o cabecalho)
\set ON_ERROR_STOP on
BEGIN;
DO $v$
DECLARE
  _t text;
  _v record;
  _p record;
  _corpo text;
BEGIN
  FOREACH _t IN ARRAY ARRAY['cameras', 'nvrs', 'registered_persons', 'face_embeddings'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.%I', _t);
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.%I', _t);
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.%I', _t);
    EXECUTE format('DROP INDEX IF EXISTS public.%I', 'idx_' || _t || '_arquivados');
  END LOOP;

  -- As policies que usam camera_arquivada() saem primeiro: a funcao nao pode ser
  -- dropada com policy apontando para ela. Cobre todas as tabelas com camera_id,
  -- inclusive as 15 que a migration alterou fora desta lista.
  FOR _p IN
    SELECT p.tablename AS tabela, p.policyname AS politica
      FROM pg_policies p
      JOIN pg_attribute a
        ON a.attrelid = format('public.%I', p.tablename)::regclass
       AND a.attname = 'camera_id' AND NOT a.attisdropped
     WHERE p.schemaname = 'public'
       AND p.qual LIKE '%camera_arquivada(%'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', _p.politica, _p.tabela);
  END LOOP;

  FOR _v IN
    SELECT c.conrelid::regclass::text AS filha, a.attname AS coluna
      FROM pg_constraint c
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
     WHERE c.contype = 'f'
       AND c.confrelid IN ('public.cameras'::regclass, 'public.nvrs'::regclass,
                           'public.zones'::regclass, 'public.registered_persons'::regclass)
       AND c.conrelid <> 'public.biometric_consent_events'::regclass
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %s', 'trg_ab_recusa_' || _v.coluna, _v.filha);
  END LOOP;
END $v$;

-- As funcoes desarquivar, listar_arquivados, resumo_arquivados e tg_arquivar_no_lugar_de_excluir
-- pertencem a 20261229172000_limpar_dados_arquiva (aplicada): a volta daqui nao as dropa.
-- camera_arquivada(uuid) e camera_arquivada(text) ficam: as rotinas do item 6 da migration
-- seguem no ar chamando a versao (uuid), e as policies usam a (text). Sem elas o video
-- nao abre (get_camera_stream_url_v2) e a regra nao aciona saida (rule_eligible_io_port).
DROP FUNCTION IF EXISTS public.tg_recusa_item_arquivado();

DROP INDEX IF EXISTS public.cameras_nvr_channel_unique;
CREATE UNIQUE INDEX cameras_nvr_channel_unique ON public.cameras (nvr_id, channel_number)
  WHERE nvr_id IS NOT NULL;

-- As colunas archived_* ficam: a 20261229172000_limpar_dados_arquiva usa as mesmas nas tabelas dela.
COMMIT;
