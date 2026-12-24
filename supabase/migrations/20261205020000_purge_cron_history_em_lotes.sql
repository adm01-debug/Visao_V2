BEGIN;

-- purge-cron-history-daily (cron 91) falhava com statement timeout: o DELETE
-- unico varria cron.job_run_details inteira (75k linhas / 21 MB). Passa a
-- apagar em lotes curtos, com teto de tempo por lote, e devolve o total.
CREATE OR REPLACE FUNCTION public.purge_cron_job_run_details(p_days integer DEFAULT 3)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'cron'
AS $function$
DECLARE
  deleted bigint;
  total bigint := 0;
  batch constant integer := 5000;
  limite timestamp := now() - make_interval(days => p_days);
BEGIN
  IF p_days IS NULL OR p_days < 1 THEN
    RAISE EXCEPTION 'p_days deve ser >= 1';
  END IF;
  PERFORM set_config('lock_timeout', '10s', true);
  PERFORM set_config('statement_timeout', '120s', true);

  LOOP
    DELETE FROM cron.job_run_details
    WHERE ctid IN (
      SELECT ctid FROM cron.job_run_details
      WHERE start_time < limite
      LIMIT batch
    );
    GET DIAGNOSTICS deleted = ROW_COUNT;
    total := total + deleted;
    EXIT WHEN deleted < batch;
  END LOOP;

  RETURN total;
END;
$function$;

COMMENT ON FUNCTION public.purge_cron_job_run_details(integer) IS
  'Apaga cron.job_run_details em lotes de 5000 para nao estourar statement_timeout.';

COMMIT;

-- ROLLBACK:
-- CREATE OR REPLACE FUNCTION public.purge_cron_job_run_details(p_days integer DEFAULT 3)
--  RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER
--  SET search_path TO 'public', 'cron'
-- AS $function$
-- DECLARE deleted bigint;
-- BEGIN
--   IF p_days IS NULL OR p_days < 1 THEN RAISE EXCEPTION 'p_days deve ser >= 1'; END IF;
--   PERFORM set_config('lock_timeout', '10s', true);
--   DELETE FROM cron.job_run_details WHERE start_time < now() - make_interval(days => p_days);
--   GET DIAGNOSTICS deleted = ROW_COUNT;
--   RETURN deleted;
-- END;
-- $function$;
-- (versao anterior, sujeita ao statement timeout em tabelas grandes)
