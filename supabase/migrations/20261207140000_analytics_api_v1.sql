-- N-201 — Series agregadas para /v1/analytics/{alerts,recognition}
--
-- Procedência: recuperada em 2026-12-08 do ref arquivado `91d61c225` (PR #396, fechada
-- sem merge). O `public-api` em `main` chama os dois RPCs (`index.ts:1035,1067`) e esta
-- migration era o único lugar onde as funções existiam: sem o arquivo, o schema de
-- produção tinha função que o repositório não sabia criar. Nenhum comando mudou.
--
-- Contexto: `public-api` ja expunha /v1/events/{summary,count}, mas o guia
-- promete /v1/analytics/dashboard, /v1/analytics/alerts e
-- /v1/analytics/recognition. Nao existia nenhuma funcao de agregacao: o edge
-- so teria como trazer todas as linhas e contar em memoria — com 24 mil
-- alertas isso estoura o tempo da funcao e a memoria da instancia.
--
-- Desenho:
--   * `analytics_alerts_series(p_since, p_bucket)` agrega por bucket e
--     severidade. Respeita a RLS do chamador: nao e SECURITY DEFINER, entao
--     `auth.uid()` filtra igual a um SELECT direto (`alerts` tem policy por
--     `user_id`). O public-api chama com o JWT do usuario.
--   * `analytics_recognition_series(p_since, p_bucket)` faz o mesmo para
--     `recognition_logs`, contando reconhecidos e nao reconhecidos.
--   * Ambas conferem se o chamador e `authenticated`/`service_role` para nao
--     virar superficie de enumeracao para `anon`.

BEGIN;

CREATE OR REPLACE FUNCTION public.analytics_alerts_series(p_since TIMESTAMPTZ, p_bucket TEXT DEFAULT 'day')
RETURNS TABLE (bucket TIMESTAMPTZ, severity TEXT, total BIGINT)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT date_trunc(CASE WHEN p_bucket = 'hour' THEN 'hour' ELSE 'day' END, a.created_at) AS bucket,
         COALESCE(a.severity::text, 'unknown') AS severity,
         count(*)::bigint AS total
    FROM public.alerts a
   WHERE a.created_at >= p_since
     AND (auth.uid() IS NOT NULL OR (current_user = ANY (ARRAY['postgres']::name[]) OR session_user = ANY (ARRAY['postgres','service_role','supabase_admin']::name[])))
   GROUP BY 1, 2
   ORDER BY 1, 2;
$$;

COMMENT ON FUNCTION public.analytics_alerts_series(TIMESTAMPTZ, TEXT) IS
  'Serie de alertas por bucket (hour|day) e severidade para /v1/analytics/alerts. Nao SECURITY DEFINER: a RLS de alerts filtra por auth.uid().';

CREATE OR REPLACE FUNCTION public.analytics_recognition_series(p_since TIMESTAMPTZ, p_bucket TEXT DEFAULT 'day')
RETURNS TABLE (bucket TIMESTAMPTZ, recognized BIGINT, unrecognized BIGINT, spoof_detected BIGINT)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT date_trunc(CASE WHEN p_bucket = 'hour' THEN 'hour' ELSE 'day' END, r.created_at) AS bucket,
         count(*) FILTER (WHERE r.recognized)::bigint AS recognized,
         count(*) FILTER (WHERE NOT r.recognized)::bigint AS unrecognized,
         count(*) FILTER (WHERE r.spoof_detected)::bigint AS spoof_detected
    FROM public.recognition_logs r
   WHERE r.created_at >= p_since
     AND (auth.uid() IS NOT NULL OR (current_user = ANY (ARRAY['postgres']::name[]) OR session_user = ANY (ARRAY['postgres','service_role','supabase_admin']::name[])))
   GROUP BY 1
   ORDER BY 1;
$$;

COMMENT ON FUNCTION public.analytics_recognition_series(TIMESTAMPTZ, TEXT) IS
  'Serie de reconhecimento facial por bucket (hour|day) para /v1/analytics/recognition. Nao SECURITY DEFINER: a RLS de recognition_logs filtra por auth.uid().';

REVOKE ALL ON FUNCTION public.analytics_alerts_series(TIMESTAMPTZ, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.analytics_recognition_series(TIMESTAMPTZ, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.analytics_alerts_series(TIMESTAMPTZ, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.analytics_recognition_series(TIMESTAMPTZ, TEXT) TO authenticated, service_role;

COMMIT;

-- ROLLBACK:
-- BEGIN;
--   DROP FUNCTION IF EXISTS public.analytics_alerts_series(TIMESTAMPTZ, TEXT);
--   DROP FUNCTION IF EXISTS public.analytics_recognition_series(TIMESTAMPTZ, TEXT);
-- COMMIT;
