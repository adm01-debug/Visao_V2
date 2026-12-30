-- Desfazer: 20261230180000_e116_trilha_de_auditoria_arquiva
--
-- Devolve run_retention_cleanup ao corpo que ESTA EM PRODUCAO hoje (conferido no pg_proc antes de
-- escrever este arquivo), tira a view e só então a tabela. A view lê a tabela: derrubar a tabela antes
-- aborta a transação inteira.
--
-- RECUSA se audit_logs_arquivo tiver linha. Voltar aqui significa que a trilha vencida passa a ser
-- APAGADA de vez em vez de arquivada. Com linha no arquivo, apagar a tabela perderia histórico.
-- Esvazie ou decida antes, com o dono.

BEGIN;

DO $$
DECLARE
  n bigint;
BEGIN
  IF to_regclass('public.audit_logs_arquivo') IS NOT NULL THEN
    EXECUTE 'SELECT count(*) FROM public.audit_logs_arquivo' INTO n;
    IF n > 0 THEN
      RAISE EXCEPTION
        'recusado: audit_logs_arquivo tem % linha(s). Voltar agora faria a trilha vencida ser apagada de vez. Esvazie o arquivo (ou decida com o dono) antes de desfazer.', n;
    END IF;
  END IF;
END $$;

-- 1. A limpeza volta a apagar, como esta em produção.
CREATE OR REPLACE FUNCTION public.run_retention_cleanup()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  telemetry_deleted bigint := 0;
  idem_deleted bigint := 0;
  audit_deleted bigint := 0;
  edge_cache_deleted bigint := 0;
  api_usage_deleted bigint := 0;
BEGIN
  DELETE FROM public.query_telemetry WHERE created_at < now() - interval '30 days';
  GET DIAGNOSTICS telemetry_deleted = ROW_COUNT;

  DELETE FROM public.idempotency_keys WHERE created_at < now() - interval '7 days';
  GET DIAGNOSTICS idem_deleted = ROW_COUNT;

  DELETE FROM public.edge_cache WHERE expires_at < now();
  GET DIAGNOSTICS edge_cache_deleted = ROW_COUNT;

  DELETE FROM public.api_usage_logs WHERE created_at < now() - interval '90 days';
  GET DIAGNOSTICS api_usage_deleted = ROW_COUNT;

  SET LOCAL session_replication_role = replica;
  DELETE FROM public.audit_logs
  WHERE created_at < now() - interval '180 days'
    AND (severity IS NULL OR severity IN ('low', 'info', 'debug'));
  GET DIAGNOSTICS audit_deleted = ROW_COUNT;
  SET LOCAL session_replication_role = origin;

  RETURN jsonb_build_object(
    'telemetry_deleted', telemetry_deleted,
    'idempotency_deleted', idem_deleted,
    'edge_cache_deleted', edge_cache_deleted,
    'api_usage_deleted', api_usage_deleted,
    'audit_deleted', audit_deleted,
    'ran_at', now()
  );
END;
$function$;

-- 2. A view sai antes da tabela.
DROP VIEW IF EXISTS public.v_audit_logs_completo;

-- 3. A tabela de arquivo.
DROP TABLE IF EXISTS public.audit_logs_arquivo;

COMMIT;
