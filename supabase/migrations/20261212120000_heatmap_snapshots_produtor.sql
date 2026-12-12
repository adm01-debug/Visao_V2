-- N-109: produtor de `heatmap_snapshots`.
--
-- Estado encontrado (2026-12-12): `src/hooks/useHeatmap.tsx` le a tabela em
-- `loadHistory` (linha 220) e o proprio hook documenta que "nao tem escritor".
-- Grep em src/, supabase/functions/, agent/ e workers/ devolve zero INSERT.
-- Resultado pratico: o historico do mapa de calor sempre volta vazio e o
-- periodo so pode ser recalculado ao vivo a partir de `zone_events`, que e
-- expurgado por retencao — ou seja, historico antigo se perde de vez.
--
-- O que esta migration faz:
--   1. `zone_centroid(jsonb)`   — centroide tolerante de `zones.points`
--      (formato real: {shape, coordinates:[{x,y}], opacity}, com fallback para
--      array direto de pontos).
--   2. `build_heatmap_snapshots(...)` — agrega `zone_events` da janela por
--      (user_id, camera_id) e grava um snapshot idempotente por periodo.
--   3. `purge_heatmap_snapshots(...)` — retencao, no mesmo padrao de
--      `purge_admission_ledger` (corte por idade + `LIMIT` por lote).
--   4. cron: horario (janela de 1 h, alinhada na hora cheia) e purga diaria.
--   5. `heatmap_snapshot_selftest()` — prova adversarial com mutacao desfeita.

BEGIN;

CREATE OR REPLACE FUNCTION public.zone_centroid(p_points jsonb)
RETURNS jsonb
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $function$
  WITH elems AS (
    SELECT CASE
             WHEN jsonb_typeof(e) = 'array' THEN
               jsonb_build_object('x', e->>0, 'y', e->>1)
             ELSE e
           END AS p
      FROM jsonb_array_elements(
             CASE
               WHEN jsonb_typeof(p_points->'coordinates') = 'array'
                 THEN p_points->'coordinates'
               WHEN jsonb_typeof(p_points) = 'array'
                 THEN p_points
               ELSE '[]'::jsonb
             END
           ) AS e
  ), nums AS (
    SELECT (p->>'x')::numeric AS x, (p->>'y')::numeric AS y
      FROM elems
     WHERE p ? 'x' AND p ? 'y'
       AND (p->>'x') ~ '^-?[0-9]+(\.[0-9]+)?$'
       AND (p->>'y') ~ '^-?[0-9]+(\.[0-9]+)?$'
  )
  SELECT CASE WHEN count(*) = 0 THEN NULL
              ELSE jsonb_build_object(
                     'x', round(avg(x), 2),
                     'y', round(avg(y), 2))
         END
    FROM nums;
$function$;

COMMENT ON FUNCTION public.zone_centroid(jsonb) IS
  'Centroide de zones.points (coordinates:[{x,y}] ou array direto). NULL quando nao ha coordenada legivel.';

CREATE OR REPLACE FUNCTION public.build_heatmap_snapshots(
  p_window_hours integer DEFAULT 1,
  p_max_pairs integer DEFAULT 200
)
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

COMMENT ON FUNCTION public.build_heatmap_snapshots(integer, integer) IS
  'N-109: grava um heatmap_snapshot por (user_id,camera_id) agregando zone_events da janela alinhada na hora cheia. Idempotente por periodo; devolve quantas linhas inseriu.';

CREATE OR REPLACE FUNCTION public.purge_heatmap_snapshots(
  p_max_age_days integer DEFAULT 180,
  p_batch_cap integer DEFAULT 5000
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_cutoff timestamptz;
  v_apagadas integer := 0;
BEGIN
  IF p_max_age_days IS NULL OR p_max_age_days < 1 OR p_max_age_days > 3650 THEN
    RAISE EXCEPTION 'p_max_age_days fora de 1..3650: %', p_max_age_days;
  END IF;
  IF p_batch_cap IS NULL OR p_batch_cap < 1 OR p_batch_cap > 500000 THEN
    RAISE EXCEPTION 'p_batch_cap fora de 1..500000: %', p_batch_cap;
  END IF;

  v_cutoff := now() - make_interval(days => p_max_age_days);

  WITH alvo AS (
    SELECT id
      FROM public.heatmap_snapshots
     WHERE period_end < v_cutoff
     ORDER BY period_end ASC, id ASC
     LIMIT p_batch_cap
  ), apagadas AS (
    DELETE FROM public.heatmap_snapshots s
     USING alvo a
     WHERE s.id = a.id
    RETURNING 1
  )
  SELECT count(*) INTO v_apagadas FROM apagadas;

  RETURN v_apagadas;
END;
$function$;

COMMENT ON FUNCTION public.purge_heatmap_snapshots(integer, integer) IS
  'N-109: retencao de heatmap_snapshots. Corte por period_end mais antigo, ordenado e limitado por lote.';

-- ---- Agendamento -----------------------------------------------------------
-- Janela de 1 h alinhada na hora cheia, de hora em hora: 1 snapshot por
-- camera por hora. `loadHistory` le ate 500 snapshots (24 por camera/dia).
DO $do$
BEGIN
  PERFORM cron.unschedule('build-heatmap-snapshots');
EXCEPTION WHEN OTHERS THEN
  NULL;
END;
$do$;

DO $do$
BEGIN
  PERFORM cron.unschedule('purge-heatmap-snapshots');
EXCEPTION WHEN OTHERS THEN
  NULL;
END;
$do$;

SELECT cron.schedule(
  'build-heatmap-snapshots',
  '7 * * * *',
  $cron$SELECT public.build_heatmap_snapshots(1, 200);$cron$
);

SELECT cron.schedule(
  'purge-heatmap-snapshots',
  '23 4 * * *',
  $cron$SELECT public.purge_heatmap_snapshots(180, 5000);$cron$
);

-- ---- Prova adversarial -----------------------------------------------------
CREATE OR REPLACE FUNCTION public.heatmap_snapshot_selftest()
RETURNS TABLE(guard text, ok boolean, detail text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user   uuid;
  v_cam    uuid;
  v_zona   uuid;
  v_zona2  uuid;
  v_hour   timestamptz := date_trunc('hour', now() - interval '1 hour');
  v_ins    integer;
  v_ins2   integer;
  v_snap   record;
  v_centro jsonb;
BEGIN
  -- `zones.camera_id` tem FK para `cameras` e `cameras.user_id` para
  -- `auth.users`: o ensaio usa um usuario real e cria a camera sintetica,
  -- apagando tudo no cleanup.
  SELECT id INTO v_user FROM auth.users ORDER BY created_at LIMIT 1;
  IF v_user IS NULL THEN
    RETURN QUERY SELECT 'S0 precisa de um usuario real', false, 'auth.users vazio';
    RETURN;
  END IF;
  v_cam  := gen_random_uuid();
  v_zona := gen_random_uuid();
  v_zona2 := gen_random_uuid();

  BEGIN
    INSERT INTO public.cameras (id, name, location, status, user_id)
    VALUES (v_cam, 'selftest camera', 'selftest', 'offline', v_user);

    INSERT INTO public.zones (id, camera_id, user_id, name, type, points, is_active, created_at)
    VALUES
      (v_zona,  v_cam, v_user, 'selftest A', 'counting',
       jsonb_build_object('shape','polygon','coordinates',
         jsonb_build_array(jsonb_build_object('x',0,'y',0),
                           jsonb_build_object('x',100,'y',0),
                           jsonb_build_object('x',100,'y',100),
                           jsonb_build_object('x',0,'y',100))),
       true, now()),
      (v_zona2, v_cam, v_user, 'selftest B', 'heatmap',
       jsonb_build_array(jsonb_build_object('x',300,'y',200),
                         jsonb_build_object('x',340,'y',240)),
       true, now());

    INSERT INTO public.zone_events (zone_id, user_id, event_type, timestamp)
    VALUES (v_zona,  v_user, 'enter', v_hour + interval '5 min'),
           (v_zona,  v_user, 'enter', v_hour + interval '15 min'),
           (v_zona2, v_user, 'enter', v_hour + interval '25 min');

    v_centro := public.zone_centroid(
      jsonb_build_object('coordinates',
        jsonb_build_array(jsonb_build_object('x',0,'y',0),
                          jsonb_build_object('x',100,'y',100))));
    RETURN QUERY SELECT 'S1 centroide do formato real',
      v_centro = jsonb_build_object('x', 50.00, 'y', 50.00), v_centro::text;

    v_centro := public.zone_centroid('[[10,20],[30,40]]'::jsonb);
    RETURN QUERY SELECT 'S2 aceita array direto de pontos',
      v_centro = jsonb_build_object('x', 20.00, 'y', 30.00), v_centro::text;

    RETURN QUERY SELECT 'S3 sem coordenada devolve NULL',
      public.zone_centroid('{"shape":"line"}'::jsonb) IS NULL, 'null';

    v_ins := public.build_heatmap_snapshots(1, 200);
    RETURN QUERY SELECT 'S4 grava um snapshot por camera',
      v_ins = 1, v_ins::text;

    SELECT * INTO v_snap
      FROM public.heatmap_snapshots
     WHERE user_id = v_user AND camera_id = v_cam;

    RETURN QUERY SELECT 'S5 janela alinhada na hora cheia',
      v_snap.period_start = v_hour AND v_snap.period_end = v_hour + interval '1 hour',
      format('%s..%s', v_snap.period_start, v_snap.period_end);

    RETURN QUERY SELECT 'S6 conta todos os eventos da janela',
      v_snap.data_points = 3, v_snap.data_points::text;

    RETURN QUERY SELECT 'S7 intensidade normalizada em 0..1',
      v_snap.max_intensity = 1.0
      AND v_snap.min_intensity = round(1::numeric / 2, 4)
      AND v_snap.avg_intensity > 0 AND v_snap.avg_intensity <= 1,
      format('%s/%s/%s', v_snap.max_intensity, v_snap.min_intensity, v_snap.avg_intensity);

    RETURN QUERY SELECT 'S8 pontos reconstruiveis pelo hook',
      jsonb_array_length(v_snap.metadata->'points') = 2
      AND (v_snap.metadata->'points'->0) ? 'x'
      AND (v_snap.metadata->'points'->0) ? 'y'
      AND (v_snap.metadata->'points'->0) ? 'v',
      (v_snap.metadata->'points')::text;

    RETURN QUERY SELECT 'S9 ordena zona mais intensa primeiro',
      (v_snap.metadata->'points'->0->>'v')::int = 2,
      (v_snap.metadata->'points'->0->>'v');

    v_ins2 := public.build_heatmap_snapshots(1, 200);
    RETURN QUERY SELECT 'S10 idempotente no mesmo periodo',
      v_ins2 = 0 AND (SELECT count(*) FROM public.heatmap_snapshots
                       WHERE user_id = v_user AND camera_id = v_cam) = 1,
      v_ins2::text;

    RETURN QUERY SELECT 'S11 purga respeita a idade',
      public.purge_heatmap_snapshots(180, 5000) = 0,
      'snapshot recente preservado';

    BEGIN
      PERFORM public.build_heatmap_snapshots(0, 200);
      RETURN QUERY SELECT 'S12 janela invalida falha alto', false, 'nao lancou';
    EXCEPTION WHEN others THEN
      RETURN QUERY SELECT 'S12 janela invalida falha alto', true, 'lancou';
    END;

    BEGIN
      PERFORM public.purge_heatmap_snapshots(0, 10);
      RETURN QUERY SELECT 'S13 retencao invalida falha alto', false, 'nao lancou';
    EXCEPTION WHEN others THEN
      RETURN QUERY SELECT 'S13 retencao invalida falha alto', true, 'lancou';
    END;

    -- Prova de que a purga apaga: envelhece o snapshot e confirma.
    UPDATE public.heatmap_snapshots
       SET period_start = now() - interval '400 days',
           period_end   = now() - interval '399 days'
     WHERE user_id = v_user AND camera_id = v_cam;

    RETURN QUERY SELECT 'S14 purga apaga snapshot vencido',
      public.purge_heatmap_snapshots(180, 5000) = 1, 'apagado';
  EXCEPTION WHEN others THEN
    DELETE FROM public.zone_events WHERE user_id = v_user;
    DELETE FROM public.zones       WHERE user_id = v_user;
    DELETE FROM public.heatmap_snapshots WHERE user_id = v_user;
    DELETE FROM public.cameras     WHERE id = v_cam;
    RAISE;
  END;

  DELETE FROM public.zone_events WHERE user_id = v_user;
  DELETE FROM public.zones       WHERE user_id = v_user;
  DELETE FROM public.heatmap_snapshots WHERE user_id = v_user;
  DELETE FROM public.cameras     WHERE id = v_cam;
END;
$function$;

COMMENT ON FUNCTION public.heatmap_snapshot_selftest() IS
  'N-109: 14 asseracoes do produtor de snapshots, com mutacao real desfeita no FINALLY.';

-- ---- ACL -------------------------------------------------------------------
-- Regra do projeto: SECURITY DEFINER nao nasce exposta. `anon` e
-- `authenticated` nao tem o que fazer com o produtor; o front le a tabela.
REVOKE ALL ON FUNCTION public.zone_centroid(jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.build_heatmap_snapshots(integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.purge_heatmap_snapshots(integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.heatmap_snapshot_selftest() FROM PUBLIC;

DO $do$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.zone_centroid(jsonb) FROM anon';
    EXECUTE 'REVOKE ALL ON FUNCTION public.build_heatmap_snapshots(integer, integer) FROM anon';
    EXECUTE 'REVOKE ALL ON FUNCTION public.purge_heatmap_snapshots(integer, integer) FROM anon';
    EXECUTE 'REVOKE ALL ON FUNCTION public.heatmap_snapshot_selftest() FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.zone_centroid(jsonb) FROM authenticated';
    EXECUTE 'REVOKE ALL ON FUNCTION public.build_heatmap_snapshots(integer, integer) FROM authenticated';
    EXECUTE 'REVOKE ALL ON FUNCTION public.purge_heatmap_snapshots(integer, integer) FROM authenticated';
    EXECUTE 'REVOKE ALL ON FUNCTION public.heatmap_snapshot_selftest() FROM authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.build_heatmap_snapshots(integer, integer) TO service_role';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.purge_heatmap_snapshots(integer, integer) TO service_role';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.heatmap_snapshot_selftest() TO service_role';
  END IF;
END;
$do$;

-- ROLLBACK:
-- DROP FUNCTION IF EXISTS public.build_heatmap_snapshots(integer, integer);
-- DROP FUNCTION IF EXISTS public.purge_heatmap_snapshots(integer, integer);
-- DROP FUNCTION IF EXISTS public.heatmap_snapshot_selftest();
-- DROP FUNCTION IF EXISTS public.zone_centroid(jsonb);
-- SELECT cron.unschedule('build-heatmap-snapshots') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'build-heatmap-snapshots');
-- SELECT cron.unschedule('purge-heatmap-snapshots') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'purge-heatmap-snapshots');
-- A tabela heatmap_snapshots ja existia antes desta migracao: nao deve ser dropada.
COMMIT;
