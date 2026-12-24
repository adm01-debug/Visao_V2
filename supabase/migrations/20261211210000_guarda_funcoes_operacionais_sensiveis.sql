-- Onda 104 — Fecha brecha real: get_operational_metrics, laundered_critical_count
-- e undelivered_critical_count são SECURITY DEFINER sem nenhum guard interno
-- (has_role/auth.uid) e expõem métricas operacionais internas (status de cron,
-- estatísticas de cache, contagem de alertas críticos não entregues) a
-- QUALQUER usuário autenticado que descubra o nome da rotina via RPC — mesmo
-- que as telas que as usam (Operações, Console de Manutenção) já exijam
-- minRole="admin" no front, isso é só decoração de UI, não proteção real.
--
-- As 3 continuam chamáveis via .rpc() pelo browser (OperationsPage.tsx,
-- useCronFreshness.ts, useDispatchDeliverability.ts) — não dá pra revogar o
-- EXECUTE sem quebrar essas telas. A correção certa é guardar por dentro.
--
-- ROLLBACK:
--   (restaura as 3 funções para a versão sem guard; reintroduz a brecha)
--   CREATE OR REPLACE FUNCTION public.get_operational_metrics() ...
--   (ver versão anterior a esta migração no histórico do git)
--   CREATE OR REPLACE FUNCTION public.laundered_critical_count(interval) ...
--   CREATE OR REPLACE FUNCTION public.undelivered_critical_count(interval) ...

BEGIN;

CREATE OR REPLACE FUNCTION public.get_operational_metrics()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'cron'
AS $function$
DECLARE
  result JSONB;
  cache_stats JSONB;
  cache_size JSONB;
  cron_runs JSONB;
  partition_runs JSONB;
  cron_health JSONB;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Acesso negado' USING ERRCODE = '42501';
  END IF;

  PERFORM set_config('statement_timeout', '4s', true);

  BEGIN
    SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO cache_stats
    FROM (
      SELECT (metadata->>'namespace') AS namespace,
             COUNT(*) FILTER (WHERE query_type = 'edge_cache_hit') AS hits,
             COUNT(*) FILTER (WHERE query_type = 'edge_cache_miss') AS misses,
             ROUND(100.0 * COUNT(*) FILTER (WHERE query_type = 'edge_cache_hit')::numeric / NULLIF(COUNT(*), 0), 2) AS hit_ratio_pct
      FROM public.query_telemetry
      WHERE table_name = 'edge_cache'
        AND created_at > now() - interval '24 hours'
        AND metadata->>'namespace' IS NOT NULL
      GROUP BY metadata->>'namespace'
      ORDER BY namespace
      LIMIT 20
    ) t;
  EXCEPTION WHEN OTHERS THEN cache_stats := '[]'::jsonb;
  END;

  BEGIN
    SELECT jsonb_build_object('total_rows', COUNT(*), 'total_bytes', COALESCE(SUM(size_bytes), 0), 'oldest', MIN(created_at), 'newest', MAX(created_at)) INTO cache_size
    FROM public.edge_cache;
  EXCEPTION WHEN OTHERS THEN cache_size := jsonb_build_object('total_rows', 0, 'total_bytes', 0, 'oldest', NULL, 'newest', NULL);
  END;

  BEGIN
    SELECT COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb) INTO cron_runs
    FROM (
      SELECT jrd.jobid, jrd.runid, jrd.status, jrd.return_message, jrd.start_time, jrd.end_time
      FROM cron.job_run_details jrd JOIN cron.job j ON j.jobid = jrd.jobid
      WHERE j.jobname = 'visao-daily-retention' AND jrd.start_time > now() - interval '30 days'
      ORDER BY jrd.start_time DESC LIMIT 10
    ) r;
  EXCEPTION WHEN OTHERS THEN cron_runs := '[]'::jsonb;
  END;

  BEGIN
    SELECT COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb) INTO partition_runs
    FROM (
      SELECT jrd.jobid, jrd.runid, jrd.status, jrd.return_message, jrd.start_time, jrd.end_time
      FROM cron.job_run_details jrd JOIN cron.job j ON j.jobid = jrd.jobid
      WHERE j.jobname = 'visao-monthly-partitions' AND jrd.start_time > now() - interval '180 days'
      ORDER BY jrd.start_time DESC LIMIT 6
    ) r;
  EXCEPTION WHEN OTHERS THEN partition_runs := '[]'::jsonb;
  END;

  BEGIN
    SELECT COALESCE(jsonb_agg(row_to_json(h)), '[]'::jsonb) INTO cron_health
    FROM (
      SELECT j.jobname, j.schedule, j.active,
             COUNT(*) FILTER (WHERE jrd.status = 'failed' AND jrd.start_time > now() - interval '7 days') AS failed_7d,
             MAX(jrd.start_time) AS last_run,
             (ARRAY_AGG(jrd.status ORDER BY jrd.start_time DESC))[1] AS last_status
      FROM cron.job j
      LEFT JOIN cron.job_run_details jrd ON jrd.jobid = j.jobid AND jrd.start_time > now() - interval '7 days'
      WHERE j.jobname LIKE 'visao-%'
      GROUP BY j.jobname, j.schedule, j.active
      ORDER BY j.jobname LIMIT 100
    ) h;
  EXCEPTION WHEN OTHERS THEN cron_health := '[]'::jsonb;
  END;

  result := jsonb_build_object('cache_stats', cache_stats, 'cache_size', cache_size,
    'cron_runs', cron_runs, 'partition_runs', partition_runs, 'cron_health', cron_health,
    'generated_at', now());
  RETURN result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.laundered_critical_count(p_since interval DEFAULT '90 days'::interval)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT count(*)
  FROM public.maintenance_alert_events e
  WHERE public.has_role(auth.uid(), 'admin')
    AND e.severity = 'critical'
    AND e.created_at > now() - p_since
    AND e.acknowledged_at IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.maintenance_alert_dispatches d
      WHERE d.alert_id = e.id AND d.status = 'sent'
    );
$function$;

CREATE OR REPLACE FUNCTION public.undelivered_critical_count(p_since interval DEFAULT '90 days'::interval)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT count(*)
  FROM public.maintenance_alert_events e
  WHERE public.has_role(auth.uid(), 'admin')
    AND e.severity = 'critical'
    AND e.created_at > now() - p_since
    AND NOT EXISTS (
      SELECT 1 FROM public.maintenance_alert_dispatches d
      WHERE d.alert_id = e.id AND d.status = 'sent'
    );
$function$;
COMMIT;
