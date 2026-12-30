-- Desfazer de 20261229172000_limpar_dados_arquiva.
--
-- Base: rascunho gerado por conferir-entrega.py a partir da estrutura real de producao.
-- Entrega: alertas, analysis_history, recognition_logs, zones e zone_events deixam de arquivar e
-- voltam a excluir como antes.
--
-- RECUSA se qualquer linha estiver arquivada (archived_* com dado): desfazer com linha arquivada
-- devolveria o registro para as listas de todo mundo sem aviso. Desarquive antes.
-- As funcoes recriadas (build_heatmap_snapshots e demais) sao as de producao, lidas do banco.
-- Recusa com contagem: 5 tabelas x 3 colunas de arquivo.
DO $g$
DECLARE v_n bigint;
BEGIN
  SELECT count(*) INTO v_n FROM (
    SELECT 1 FROM alerts WHERE archived_at IS NOT NULL OR archived_by IS NOT NULL OR archived_reason IS NOT NULL
    UNION ALL SELECT 1 FROM analysis_history WHERE archived_at IS NOT NULL OR archived_by IS NOT NULL OR archived_reason IS NOT NULL
    UNION ALL SELECT 1 FROM recognition_logs WHERE archived_at IS NOT NULL OR archived_by IS NOT NULL OR archived_reason IS NOT NULL
    UNION ALL SELECT 1 FROM zone_events WHERE archived_at IS NOT NULL OR archived_by IS NOT NULL OR archived_reason IS NOT NULL
    UNION ALL SELECT 1 FROM zones WHERE archived_at IS NOT NULL OR archived_by IS NOT NULL OR archived_reason IS NOT NULL
  ) a;
  IF v_n > 0 THEN
    RAISE EXCEPTION 'desfazer recusado: % linha(s) arquivada(s) voltariam para as listas. Desarquive antes.', v_n;
  END IF;
END;
$g$;
BEGIN;
DROP TRIGGER IF EXISTS "trg_aa_arquivar_no_lugar_de_excluir" ON public.alerts;
DROP TRIGGER IF EXISTS "trg_aa_arquivo_so_pelo_servidor" ON public.alerts;
DROP TRIGGER IF EXISTS "trg_aa_arquivar_no_lugar_de_excluir" ON public.analysis_history;
DROP TRIGGER IF EXISTS "trg_aa_arquivo_so_pelo_servidor" ON public.analysis_history;
DROP TRIGGER IF EXISTS "trg_aa_arquivar_no_lugar_de_excluir" ON public.recognition_logs;
DROP TRIGGER IF EXISTS "trg_aa_arquivo_so_pelo_servidor" ON public.recognition_logs;
DROP TRIGGER IF EXISTS "trg_aa_arquivar_no_lugar_de_excluir" ON public.zone_events;
DROP TRIGGER IF EXISTS "trg_aa_arquivo_so_pelo_servidor" ON public.zone_events;
DROP TRIGGER IF EXISTS "trg_aa_arquivar_no_lugar_de_excluir" ON public.zones;
DROP TRIGGER IF EXISTS "trg_aa_arquivo_so_pelo_servidor" ON public.zones;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.alerts;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.analysis_history;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.recognition_logs;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.zone_events;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.zones;
CREATE OR REPLACE FUNCTION public.build_heatmap_snapshots(p_window_hours integer DEFAULT 1, p_max_pairs integer DEFAULT 200)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_end    timestamptz := date_trunc('hour', now());
  v_start  timestamptz;
  v_ins    integer := 0;
BEGIN
  IF p_window_hours IS NULL OR p_window_hours < 1 OR p_window_hours > 720 THEN
    RAISE EXCEPTION 'p_window_hours fora de 1..720: %', p_window_hours;
  END IF;
  IF p_max_pairs IS NULL OR p_max_pairs < 1 OR p_max_pairs > 5000 THEN
    RAISE EXCEPTION 'p_max_pairs fora de 1..5000: %', p_max_pairs;
  END IF;

  v_start := v_end - make_interval(hours => p_window_hours);

  WITH por_zona AS (
    SELECT z.user_id,
           z.camera_id,
           z.id    AS zone_id,
           z.name  AS zone_name,
           public.zone_centroid(z.points) AS centro,
           count(*)::int AS n
      FROM public.zone_events e
      JOIN public.zones z ON z.id = e.zone_id
     WHERE e."timestamp" >= v_start
       AND e."timestamp" <  v_end
       AND z.is_active
       AND z.camera_id IS NOT NULL
     GROUP BY z.user_id, z.camera_id, z.id, z.name, 5
  ), por_par AS (
    SELECT user_id,
           camera_id,
           sum(n)::int        AS total,
           max(n)::int        AS max_zona,
           min(n)::int        AS min_zona,
           count(*)::int      AS zonas,
           jsonb_agg(
             jsonb_build_object(
               'zone_id', zone_id,
               'name',    zone_name,
               'n',       n,
               'x',       centro->'x',
               'y',       centro->'y'
             )
             ORDER BY n DESC, zone_id
           ) AS zonas_json,
           jsonb_agg(
             jsonb_build_object('x', (centro->>'x')::numeric,
                                'y', (centro->>'y')::numeric,
                                'v', n)
             ORDER BY n DESC
           ) FILTER (WHERE centro IS NOT NULL) AS pontos_json
      FROM por_zona
     GROUP BY user_id, camera_id
     ORDER BY total DESC
     LIMIT p_max_pairs
  )
  INSERT INTO public.heatmap_snapshots (
    user_id, camera_id, image_url, data_points,
    max_intensity, min_intensity, avg_intensity,
    period_start, period_end, resolution, metadata
  )
  SELECT p.user_id,
         p.camera_id,
         NULL,
         p.total,
         CASE WHEN p.max_zona > 0 THEN 1.0 ELSE 0 END,
         CASE WHEN p.max_zona > 0 THEN round(p.min_zona::numeric / p.max_zona, 4) ELSE 0 END,
         CASE WHEN p.max_zona > 0
              THEN round((p.total::numeric / p.zonas) / p.max_zona, 4)
              ELSE 0 END,
         v_start,
         v_end,
         jsonb_build_object('width', 640, 'height', 480),
         jsonb_build_object(
           'origin',        'build_heatmap_snapshots',
           'window_hours',  p_window_hours,
           'zones',         p.zonas_json,
           'points',        COALESCE(p.pontos_json, '[]'::jsonb)
         )
    FROM por_par p
   WHERE NOT EXISTS (
     SELECT 1
       FROM public.heatmap_snapshots s
      WHERE s.user_id   = p.user_id
        AND s.camera_id IS NOT DISTINCT FROM p.camera_id
        AND s.period_start = v_start
        AND s.period_end   = v_end
   );

  GET DIAGNOSTICS v_ins = ROW_COUNT;
  RETURN v_ins;
END;
$function$;
CREATE OR REPLACE FUNCTION public.claim_pending_rule_alerts(p_limit integer DEFAULT 25, p_lease_seconds integer DEFAULT 120)
 RETURNS TABLE(alert_id uuid, type text, severity text, message text, camera_id uuid, camera_name text, alert_ts timestamp with time zone, user_id uuid, is_test boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 200 THEN
    RAISE EXCEPTION 'p_limit fora de 1..200: %', p_limit;
  END IF;
  IF p_lease_seconds IS NULL OR p_lease_seconds < 30 OR p_lease_seconds > 600 THEN
    RAISE EXCEPTION 'p_lease_seconds fora de 30..600: %', p_lease_seconds;
  END IF;

  RETURN QUERY
  WITH alvo AS (
    SELECT q.alert_id
      FROM public.rule_alert_queue q
     WHERE q.processed_at IS NULL
       AND q.attempts < 3
       AND (q.claimed_at IS NULL
            OR q.claimed_at < now() - make_interval(secs => p_lease_seconds))
     ORDER BY q.enqueued_at
     LIMIT p_limit
       FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.rule_alert_queue q
       SET claimed_at = now(),
           attempts   = q.attempts + 1
      FROM alvo
     WHERE q.alert_id = alvo.alert_id
    RETURNING q.alert_id
  )
  SELECT a.id, a.type::text, a.severity::text, a.message,
         a.camera_id, a.camera_name, a."timestamp",
         a.user_id, a.is_test
    FROM public.alerts a
    JOIN claimed c ON c.alert_id = a.id
   ORDER BY a."timestamp";
END;
$function$;
CREATE OR REPLACE FUNCTION public.escalate_stale_rule_alerts(p_limit integer DEFAULT 200)
 RETURNS TABLE(alert_id uuid, previous_level smallint, new_level smallint, age_min numeric)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  r RECORD;
  i INT;
  v_required NUMERIC;
  v_target SMALLINT;
  v_age NUMERIC;
  v_min_step NUMERIC;
  v_since_step NUMERIC;
  v_profile CONSTANT TEXT := 'operational';
BEGIN
  FOR r IN
    SELECT a.id, a.user_id, a.severity::TEXT AS severity,
           a.escalation_level, a.last_escalated_at,
           EXTRACT(EPOCH FROM (now() - a.timestamp)) / 60.0 AS age_min
      FROM public.alerts a
     WHERE a.is_test IS NOT TRUE
       AND a.is_read IS NOT TRUE
       AND a.escalation_level < 3
       AND (
         a.rules_processed_at IS NOT NULL
         OR EXISTS (SELECT 1 FROM public.rule_executions re WHERE re.alert_id = a.id)
         OR EXISTS (SELECT 1 FROM public.rule_action_log rl WHERE rl.alert_id = a.id)
       )
     ORDER BY a.timestamp
     LIMIT GREATEST(p_limit, 1)
     FOR UPDATE OF a SKIP LOCKED
  LOOP
    v_age := r.age_min;
    v_target := r.escalation_level;

    -- Sobe tantos degraus quanto a idade permitir.
    FOR i IN 1..3 LOOP
      v_required := public.escalation_ladder_minutes(v_profile, r.severity, i);
      EXIT WHEN v_required IS NULL OR v_age < v_required;
      v_target := i::SMALLINT;
    END LOOP;

    CONTINUE WHEN v_target <= r.escalation_level;

    -- Intervalo minimo entre degraus (mesma regra da escada de manutencao).
    SELECT t.min_step_minutes INTO v_min_step
      FROM public.escalation_profile_timing(v_profile) t;

    IF r.last_escalated_at IS NOT NULL THEN
      v_since_step := EXTRACT(EPOCH FROM (now() - r.last_escalated_at)) / 60.0;
      CONTINUE WHEN v_min_step IS NOT NULL AND v_since_step < v_min_step;
    END IF;

    -- Um degrau por execucao: a escada tem que ser observavel.
    v_target := LEAST(r.escalation_level + 1, v_target);

    UPDATE public.alerts
       SET escalation_level = v_target,
           last_escalated_at = now()
     WHERE id = r.id;

    INSERT INTO public.rule_alert_escalations
      (alert_id, user_id, from_level, to_level, age_minutes, severity, reason)
    VALUES (
      r.id, r.user_id, r.escalation_level, v_target, ROUND(v_age, 1), r.severity,
      format('%s min sem leitura; degrau %s de 3 [perfil: %s]',
             ROUND(v_age, 1), v_target, v_profile)
    );

    alert_id := r.id;
    previous_level := r.escalation_level;
    new_level := v_target;
    age_min := ROUND(v_age, 1);
    RETURN NEXT;
  END LOOP;
END;
$function$;
DROP FUNCTION IF EXISTS desarquivar(text,timestamp with time zone,uuid);
DROP FUNCTION IF EXISTS limpar_dados(text,text);
DROP FUNCTION IF EXISTS listar_arquivados();
DROP FUNCTION IF EXISTS resumo_arquivados(text[],timestamp with time zone,timestamp with time zone);
DROP FUNCTION IF EXISTS tg_arquivar_no_lugar_de_excluir();
DROP FUNCTION IF EXISTS tg_arquivo_so_pelo_servidor();
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM alerts WHERE "archived_at" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: alerts.archived_at tem dado'; END IF; ALTER TABLE alerts DROP COLUMN IF EXISTS "archived_at"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM alerts WHERE "archived_by" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: alerts.archived_by tem dado'; END IF; ALTER TABLE alerts DROP COLUMN IF EXISTS "archived_by"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM alerts WHERE "archived_reason" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: alerts.archived_reason tem dado'; END IF; ALTER TABLE alerts DROP COLUMN IF EXISTS "archived_reason"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM analysis_history WHERE "archived_at" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: analysis_history.archived_at tem dado'; END IF; ALTER TABLE analysis_history DROP COLUMN IF EXISTS "archived_at"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM analysis_history WHERE "archived_by" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: analysis_history.archived_by tem dado'; END IF; ALTER TABLE analysis_history DROP COLUMN IF EXISTS "archived_by"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM analysis_history WHERE "archived_reason" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: analysis_history.archived_reason tem dado'; END IF; ALTER TABLE analysis_history DROP COLUMN IF EXISTS "archived_reason"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM recognition_logs WHERE "archived_at" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: recognition_logs.archived_at tem dado'; END IF; ALTER TABLE recognition_logs DROP COLUMN IF EXISTS "archived_at"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM recognition_logs WHERE "archived_by" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: recognition_logs.archived_by tem dado'; END IF; ALTER TABLE recognition_logs DROP COLUMN IF EXISTS "archived_by"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM recognition_logs WHERE "archived_reason" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: recognition_logs.archived_reason tem dado'; END IF; ALTER TABLE recognition_logs DROP COLUMN IF EXISTS "archived_reason"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM zone_events WHERE "archived_at" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: zone_events.archived_at tem dado'; END IF; ALTER TABLE zone_events DROP COLUMN IF EXISTS "archived_at"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM zone_events WHERE "archived_by" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: zone_events.archived_by tem dado'; END IF; ALTER TABLE zone_events DROP COLUMN IF EXISTS "archived_by"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM zone_events WHERE "archived_reason" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: zone_events.archived_reason tem dado'; END IF; ALTER TABLE zone_events DROP COLUMN IF EXISTS "archived_reason"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM zones WHERE "archived_at" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: zones.archived_at tem dado'; END IF; ALTER TABLE zones DROP COLUMN IF EXISTS "archived_at"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM zones WHERE "archived_by" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: zones.archived_by tem dado'; END IF; ALTER TABLE zones DROP COLUMN IF EXISTS "archived_by"; END $g$;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM zones WHERE "archived_reason" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: zones.archived_reason tem dado'; END IF; ALTER TABLE zones DROP COLUMN IF EXISTS "archived_reason"; END $g$;
DROP INDEX IF EXISTS public."idx_alerts_arquivados";
DROP INDEX IF EXISTS public."idx_analysis_history_arquivados";
DROP INDEX IF EXISTS public."idx_recognition_logs_arquivados";
DROP INDEX IF EXISTS public."idx_zone_events_arquivados";
DROP INDEX IF EXISTS public."idx_zones_arquivados";
COMMIT;
