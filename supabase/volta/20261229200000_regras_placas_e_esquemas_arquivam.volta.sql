-- Volta da 20261229200000_regras_placas_e_esquemas_arquivam.
-- Só rodar com zero arquivados nestas cinco tabelas (desfazer antes); recria tudo como na 20261229180000.
-- As colunas archived_* podem ficar.

BEGIN;

DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.rules;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.rule_executions;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.alarm_schemes;
DROP POLICY IF EXISTS "Arquivado por esta versao" ON public.registered_plates;
DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.plate_detections;

DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.rules;
DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.rule_executions;
DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.alarm_schemes;
DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.plate_detections;

DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.rules;
DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.rule_executions;
DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.alarm_schemes;
DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.plate_detections;

DROP INDEX IF EXISTS public.idx_alarm_schemes_arquivados;
DROP INDEX IF EXISTS public.idx_plate_detections_arquivados;
DROP INDEX IF EXISTS public.idx_registered_plates_arquivados;
DROP INDEX IF EXISTS public.idx_rule_executions_arquivados;
DROP INDEX IF EXISTS public.idx_rules_arquivados;

DROP FUNCTION IF EXISTS public.resumo_arquivados(text[], timestamptz, timestamptz);
DROP FUNCTION IF EXISTS public.listar_arquivados();
DROP FUNCTION IF EXISTS public.desarquivar(text, timestamptz, uuid);
DROP FUNCTION IF EXISTS public.tabela_arquiva(text);


CREATE OR REPLACE FUNCTION public.resumo_arquivados(_tabelas text[], _desde timestamp with time zone DEFAULT NULL::timestamp with time zone, _ate timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(tabela text, quantidade bigint, arquivado_em timestamp with time zone, arquivado_por text, motivo text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $aa$
  WITH linhas AS (
    SELECT 'alerts' AS t, user_id, "timestamp" AS quando, archived_at, archived_by, archived_reason
      FROM public.alerts WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'analysis_history', user_id, "timestamp", archived_at, archived_by, archived_reason
      FROM public.analysis_history WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'recognition_logs', user_id, "timestamp", archived_at, archived_by, archived_reason
      FROM public.recognition_logs WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'zone_events', user_id, "timestamp", archived_at, archived_by, archived_reason
      FROM public.zone_events WHERE archived_at IS NOT NULL AND user_id = auth.uid()
    UNION ALL
    SELECT 'zones', user_id, NULL, archived_at, archived_by, archived_reason
      FROM public.zones WHERE archived_at IS NOT NULL AND user_id = auth.uid()
  )
  SELECT l.t, count(*), l.archived_at, CASE WHEN l.archived_by IS NULL THEN 'API' ELSE coalesce(max(p.full_name), 'conta sem nome') END, l.archived_reason
    FROM linhas l
    LEFT JOIN public.profiles p ON p.user_id = l.archived_by
   WHERE l.t = ANY (_tabelas)
     AND (_desde IS NULL OR l.quando IS NULL OR l.quando >= _desde)
     AND (_ate IS NULL OR l.quando IS NULL OR l.quando <= _ate)
   GROUP BY l.t, l.archived_at, l.archived_by, l.archived_reason
   ORDER BY l.archived_at DESC;
$aa$;

CREATE OR REPLACE FUNCTION public.listar_arquivados()
 RETURNS TABLE(tabela text, quantidade bigint, arquivado_em timestamp with time zone, arquivado_por text, motivo text, dono uuid, dono_nome text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $bb$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Só administradores' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  WITH linhas AS (
    SELECT 'alerts'::text AS t, a.user_id AS u, a.archived_at AS em, a.archived_by AS por, a.archived_reason AS pq
      FROM public.alerts a WHERE a.archived_at IS NOT NULL
    UNION ALL
    SELECT 'analysis_history', h.user_id, h.archived_at, h.archived_by, h.archived_reason
      FROM public.analysis_history h WHERE h.archived_at IS NOT NULL
    UNION ALL
    SELECT 'recognition_logs', r.user_id, r.archived_at, r.archived_by, r.archived_reason
      FROM public.recognition_logs r WHERE r.archived_at IS NOT NULL
    UNION ALL
    SELECT 'zones', z.user_id, z.archived_at, z.archived_by, z.archived_reason
      FROM public.zones z WHERE z.archived_at IS NOT NULL
    UNION ALL
    -- Evento arquivado por si; o que foi com a zona volta com ela.
    SELECT 'zone_events', e.user_id, e.archived_at, e.archived_by, e.archived_reason
      FROM public.zone_events e
      LEFT JOIN public.zones z ON z.id = e.zone_id
     WHERE e.archived_at IS NOT NULL AND z.archived_at IS DISTINCT FROM e.archived_at
  )
  SELECT l.t, count(*), l.em, CASE WHEN l.por IS NULL THEN 'API' ELSE coalesce(max(q.full_name), 'conta sem nome') END, l.pq, l.u, max(d.full_name)
    FROM linhas l
    LEFT JOIN public.profiles q ON q.user_id = l.por
    LEFT JOIN public.profiles d ON d.user_id = l.u
   GROUP BY l.t, l.em, l.por, l.pq, l.u
   ORDER BY l.em DESC
   LIMIT 200;
END;
$bb$;

CREATE OR REPLACE FUNCTION public.desarquivar(_tabela text, _arquivado_em timestamp with time zone, _dono uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $cc$
DECLARE
  _n integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Só administradores' USING ERRCODE = '42501';
  END IF;
  IF _tabela IS NULL
     OR _tabela NOT IN ('alerts', 'analysis_history', 'recognition_logs', 'zones', 'zone_events') THEN
    RAISE EXCEPTION 'Tabela desconhecida' USING ERRCODE = '22023';
  END IF;
  IF _tabela = 'zones' THEN
    UPDATE public.zone_events e
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.zones z
     WHERE z.id = e.zone_id AND z.user_id = _dono
       AND z.archived_at = _arquivado_em AND e.archived_at = _arquivado_em;
  END IF;
  EXECUTE format(
    'UPDATE public.%I SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      WHERE archived_at = $1 AND user_id = $2', _tabela)
    USING _arquivado_em, _dono;
  GET DIAGNOSTICS _n = ROW_COUNT;
  IF _n > 0 THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, details)
    VALUES (auth.uid(), 'dados.desarquivados', _tabela,
            jsonb_build_object('linhas', _n, 'arquivado_em', _arquivado_em, 'dono', _dono));
  END IF;
  RETURN _n;
END;
$cc$;
-- 6. Rotinas que leem placa, leitura ou regra passam a ignorar o arquivado ----------------------

-- alarm_admit_event, como na 20261229200000: placa arquivada deixa de contar
CREATE OR REPLACE FUNCTION public.alarm_admit_event(p_user_id uuid, p_source_id text, p_event_type text, p_at timestamp with time zone, p_tz_offset_minutes integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_source    text := btrim(coalesce(p_source_id, ''));
  v_type      text := btrim(coalesce(p_event_type, ''));
  v_per       jsonb := '[]'::jsonb;
  v_admitting text[] := '{}';
  v_missing   text[] := '{}';
  v_any_clean boolean := false;
  v_reason    text := 'no_scheme';
  v_rank      integer := 10;
  r           record;
  v_health    text;
  v_state     text;
  v_row_reason text;
  v_row_rank  integer;
BEGIN
  IF p_user_id IS NULL OR v_source = '' OR v_type = '' THEN
    RETURN jsonb_build_object(
      'admitted', false, 'reason', 'no_scheme',
      'admittingSchemeIds', '[]'::jsonb, 'perScheme', '[]'::jsonb,
      'missingSourceSchemeIds', '[]'::jsonb);
  END IF;

  FOR r IN
    SELECT s.id, s.enabled, s.schedule, s.source_ids, s.missing_source_ids, s.actions
      FROM public.alarm_schemes s
     WHERE s.user_id = p_user_id
       AND s.event_type = v_type
       AND v_source = ANY (s.source_ids)
     ORDER BY s.created_at, s.id  -- ordem estável de auditoria (lei E7)
  LOOP
    IF v_source = ANY (coalesce(r.missing_source_ids, '{}')) THEN
      -- E3: a origem ficou no cadastro para auditoria, não para alarmar.
      v_missing := v_missing || r.id::text;
      v_state := 'inoperative';
      v_row_reason := 'source_missing';
      v_row_rank := 20;
    ELSE
      v_health := public.alarm_scheme_stored_health(
        r.source_ids, r.missing_source_ids, r.actions);
      v_state := public.alarm_scheme_armed_state(
        r.schedule, r.enabled, v_health, p_at, p_tz_offset_minutes);
      v_row_reason := CASE v_state
        WHEN 'armed'          THEN 'admitted'
        WHEN 'armed_degraded' THEN 'admitted_degraded'
        WHEN 'idle'           THEN 'out_of_window'
        WHEN 'off'            THEN 'disabled'
        WHEN 'inoperative'    THEN 'inoperative'
        ELSE 'indeterminate'
      END;
      v_row_rank := CASE v_row_reason
        WHEN 'indeterminate'  THEN 60
        WHEN 'inoperative'    THEN 50
        WHEN 'out_of_window'  THEN 40
        WHEN 'disabled'       THEN 30
        ELSE 100
      END;
      IF v_state IN ('armed', 'armed_degraded') THEN
        v_admitting := v_admitting || r.id::text;
        IF v_state = 'armed' THEN v_any_clean := true; END IF;
      END IF;
    END IF;

    v_per := v_per || jsonb_build_object(
      'schemeId', r.id::text,
      'state', v_state,
      'admitted', v_state IN ('armed', 'armed_degraded'),
      'reason', v_row_reason);

    IF v_row_rank < 100 AND v_row_rank > v_rank THEN
      v_reason := v_row_reason;  -- E6: motivo mais informativo vence.
      v_rank := v_row_rank;
    END IF;
  END LOOP;

  IF cardinality(v_admitting) > 0 THEN
    -- Ressalva alheia não contamina: basta um esquema íntegro ter admitido.
    v_reason := CASE WHEN v_any_clean THEN 'admitted' ELSE 'admitted_degraded' END;
  END IF;

  RETURN jsonb_build_object(
    'admitted', cardinality(v_admitting) > 0,
    'reason', v_reason,
    'admittingSchemeIds', to_jsonb(v_admitting),
    'perScheme', v_per,
    'missingSourceSchemeIds', to_jsonb(v_missing));
END;
$function$;

CREATE OR REPLACE FUNCTION public.evaluate_vehicle_recurrence(_window_minutes integer DEFAULT NULL::integer, _min_passes integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  pol      record;
  win_min  int;
  min_pass int;
  rec      record;
  emitted  int := 0;
  skipped  int := 0;
BEGIN
  PERFORM set_config('statement_timeout', '30s', true);
  SELECT * INTO pol FROM public.vehicle_recurrence_policy();
  win_min  := GREATEST(COALESCE(_window_minutes, pol.window_minutes), 1);
  min_pass := GREATEST(COALESCE(_min_passes, pol.min_passes), 2);

  FOR rec IN
    WITH reads AS (
      SELECT d.user_id,
             upper(trim(d.plate)) AS plate,
             d.camera_id,
             d.camera_name,
             COALESCE(d."timestamp", d.created_at) AS seen_at
        FROM public.plate_detections d
       WHERE COALESCE(d."timestamp", d.created_at) > now() - make_interval(mins => win_min)
         AND d.plate IS NOT NULL
         AND length(trim(d.plate)) >= 5
         AND COALESCE(d.confidence, 0) >= pol.min_confidence
    ),
    marked AS (
      SELECT r.*,
             CASE
               WHEN lag(r.seen_at) OVER (PARTITION BY r.user_id, r.plate ORDER BY r.seen_at) IS NULL
                 OR r.seen_at - lag(r.seen_at) OVER (PARTITION BY r.user_id, r.plate ORDER BY r.seen_at)
                    > make_interval(secs => pol.same_pass_seconds)
               THEN 1 ELSE 0
             END AS is_new_pass
        FROM reads r
    )
    SELECT user_id, plate,
           sum(is_new_pass)::int AS passes,
           count(DISTINCT camera_id)::int AS cameras,
           max(seen_at) AS last_seen,
           (array_agg(camera_id ORDER BY seen_at DESC))[1] AS last_camera_id,
           (array_agg(camera_name ORDER BY seen_at DESC))[1] AS last_camera_name
      FROM marked
     GROUP BY user_id, plate
    HAVING sum(is_new_pass) >= min_pass
  LOOP
    IF EXISTS (
      SELECT 1 FROM public.alerts a
       WHERE a.user_id = rec.user_id
         AND a.type = 'recurrent_vehicle'
         AND a.message LIKE '%' || rec.plate || '%'
         AND a.created_at > now() - make_interval(mins => pol.alert_cooldown_minutes)
    ) THEN
      skipped := skipped + 1;
      CONTINUE;
    END IF;

    INSERT INTO public.alerts (camera_id, camera_name, type, severity, message, user_id, timestamp)
    VALUES (
      rec.last_camera_id, rec.last_camera_name, 'recurrent_vehicle'::alert_type,
      (CASE WHEN EXISTS (
        SELECT 1 FROM public.registered_plates p
         WHERE p.user_id = rec.user_id AND upper(trim(p.plate)) = rec.plate
           AND p.is_active AND p.list_type = 'blacklist'
      ) THEN 'critical' ELSE 'high' END)::rule_severity,
      format('Veículo recorrente %s: %s passagens em %s min (%s câmera(s))',
             rec.plate, rec.passes, win_min, rec.cameras),
      rec.user_id, rec.last_seen
    );
    emitted := emitted + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'emitted', emitted, 'skipped', skipped,
    'window_minutes', win_min, 'min_passes', min_pass
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.import_settings_backup(_payload jsonb, _strategy text DEFAULT 'skip'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  caller uuid := auth.uid();
  schema_ver text;
  cameras_arr jsonb;
  zones_arr jsonb;
  rules_arr jsonb;
  notifs_arr jsonb;
  inserted_cameras int := 0;
  inserted_zones int := 0;
  inserted_rules int := 0;
  inserted_notifs int := 0;
  updated int := 0;
  skipped int := 0;
  errors jsonb := '[]'::jsonb;
  rec jsonb;
  rec_id text;
  new_camera_id uuid;
  new_id uuid;
  target_camera_id uuid;
  camera_map jsonb := '{}'::jsonb;
  actions_txt text[];
  channels_txt text[];
  sev_txt text[];
  hora_ini public.notification_configs.schedule_start_time%TYPE;
  hora_fim public.notification_configs.schedule_end_time%TYPE;
  days_txt int[];
  zone_type_txt text;
BEGIN
  IF caller IS NULL THEN
    RAISE EXCEPTION 'Nao autenticado' USING ERRCODE = '42501';
  END IF;
  IF _strategy NOT IN ('skip', 'overwrite') THEN
    RAISE EXCEPTION 'strategy invalida: %', _strategy USING ERRCODE = '22023';
  END IF;

  schema_ver := _payload->>'schema_version';
  IF schema_ver IS NULL OR schema_ver <> '1.0.0' THEN
    RAISE EXCEPTION 'schema_version invalida (esperado 1.0.0): %', schema_ver USING ERRCODE = '22023';
  END IF;

  cameras_arr := COALESCE(_payload->'data'->'cameras', '[]'::jsonb);
  zones_arr   := COALESCE(_payload->'data'->'zones',   '[]'::jsonb);
  rules_arr   := COALESCE(_payload->'data'->'rules',   '[]'::jsonb);
  notifs_arr  := COALESCE(_payload->'data'->'notifications', '[]'::jsonb);

  IF jsonb_typeof(cameras_arr) <> 'array' OR jsonb_typeof(zones_arr) <> 'array'
     OR jsonb_typeof(rules_arr) <> 'array' OR jsonb_typeof(notifs_arr) <> 'array' THEN
    RAISE EXCEPTION 'Payload invalido: as colecoes devem ser listas' USING ERRCODE = '22023';
  END IF;

  -- Limite de seguranca (evita DoS via payload gigante)
  IF jsonb_array_length(cameras_arr) + jsonb_array_length(zones_arr)
     + jsonb_array_length(rules_arr) + jsonb_array_length(notifs_arr) > 2000 THEN
    RAISE EXCEPTION 'Backup excede limite de 2000 registros combinados' USING ERRCODE = '54000';
  END IF;

  -- ---------------- Cameras ----------------
  FOR rec IN SELECT * FROM jsonb_array_elements(cameras_arr) LOOP
    BEGIN
      rec_id := NULLIF(btrim(COALESCE(rec->>'id', '')), '');
      new_camera_id := NULL;

      IF rec_id IS NOT NULL AND rec_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
        SELECT id INTO new_camera_id
        FROM public.cameras
        WHERE id = rec_id::uuid AND user_id = caller;
      END IF;

      IF new_camera_id IS NOT NULL THEN
        IF _strategy = 'overwrite' THEN
          -- cameras nao tem "type"; os campos reais sao name/location/status.
          UPDATE public.cameras SET
            name = COALESCE(NULLIF(btrim(rec->>'name'), ''), name),
            location = COALESCE(rec->>'location', location),
            status = COALESCE(NULLIF(rec->>'status', '')::camera_status, status),
            updated_at = now()
          WHERE id = new_camera_id;
          updated := updated + 1;
        ELSE
          skipped := skipped + 1;
        END IF;
        camera_map := camera_map || jsonb_build_object(rec_id, new_camera_id::text);
        CONTINUE;
      END IF;

      IF NULLIF(btrim(COALESCE(rec->>'name', '')), '') IS NULL THEN
        skipped := skipped + 1;
        errors := errors || to_jsonb('Camera ignorada: sem nome'::text);
        CONTINUE;
      END IF;

      new_id := NULL;
      IF rec_id IS NOT NULL
         AND rec_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         AND NOT EXISTS (SELECT 1 FROM public.cameras WHERE id = rec_id::uuid) THEN
        -- preserva a identidade do backup para que o modo skip seja idempotente
        new_id := rec_id::uuid;
      END IF;

      INSERT INTO public.cameras (id, name, location, status, user_id)
      VALUES (
        COALESCE(new_id, gen_random_uuid()),
        btrim(rec->>'name'),
        rec->>'location',
        COALESCE(NULLIF(rec->>'status', '')::camera_status, 'offline'),
        caller
      )
      RETURNING id INTO new_camera_id;

      inserted_cameras := inserted_cameras + 1;
      IF rec_id IS NOT NULL THEN
        camera_map := camera_map || jsonb_build_object(rec_id, new_camera_id::text);
      END IF;
    EXCEPTION WHEN OTHERS THEN
      skipped := skipped + 1;
      IF jsonb_array_length(errors) < 5 THEN
        errors := errors || to_jsonb(('camera: ' || SQLERRM)::text);
      END IF;
    END;
  END LOOP;

  -- ---------------- Zonas ----------------
  -- zones.type e TEXT com CHECK zones_type_valid (6 rotulos); o enum zone_type
  -- existe so nas migrations antigas e nao sobreviveu em producao. Gravar os
  -- rotulos validos como texto evita 42704/22P02 e preserva a intencao.
  FOR rec IN SELECT * FROM jsonb_array_elements(zones_arr) LOOP
    BEGIN
      rec_id := NULLIF(btrim(COALESCE(rec->>'id', '')), '');
      target_camera_id := NULL;

      IF rec_id IS NOT NULL AND camera_map ? rec_id THEN
        -- camera criada/atualizada nesta importacao: usa o novo id
        target_camera_id := (camera_map->>rec_id)::uuid;
      ELSE
        IF NULLIF(btrim(COALESCE(rec->>'camera_id', '')), '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
          SELECT id INTO target_camera_id
          FROM public.cameras
          WHERE id = (rec->>'camera_id')::uuid AND user_id = caller;
        END IF;
        -- a camera do arquivo tambem pode ter sido remapeada pelo seu proprio id
        IF target_camera_id IS NULL AND (rec->>'camera_id') IS NOT NULL AND camera_map ? (rec->>'camera_id') THEN
          target_camera_id := (camera_map->>(rec->>'camera_id'))::uuid;
        END IF;
      END IF;

      IF target_camera_id IS NULL THEN
        skipped := skipped + 1;
        IF jsonb_array_length(errors) < 5 THEN
          errors := errors || to_jsonb('Zona ignorada: camera do arquivo nao existe'::text);
        END IF;
        CONTINUE;
      END IF;

      zone_type_txt := CASE
        WHEN rec->>'type' IN ('counting', 'occupancy', 'queue', 'parking') THEN 'counting'
        ELSE 'restricted'
      END;

      IF rec_id IS NOT NULL
         AND rec_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         AND EXISTS (
           SELECT 1 FROM public.zones z
           JOIN public.cameras c ON c.id = z.camera_id
           WHERE z.id = rec_id::uuid AND c.user_id = caller
         ) THEN
        IF _strategy = 'overwrite' THEN
          -- a coluna real e "points" (jsonb), nao "coordinates"
          UPDATE public.zones SET
            name = COALESCE(NULLIF(btrim(rec->>'name'), ''), name),
            points = COALESCE(rec->'points', points),
            type = zone_type_txt,
            color = COALESCE(rec->>'color', color),
            is_active = COALESCE((rec->>'is_active')::boolean, is_active),
            updated_at = now()
          WHERE id = rec_id::uuid;
          updated := updated + 1;
        ELSE
          skipped := skipped + 1;
        END IF;
        CONTINUE;
      END IF;

      new_id := NULL;
      IF rec_id IS NOT NULL
         AND rec_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         AND NOT EXISTS (SELECT 1 FROM public.zones WHERE id = rec_id::uuid) THEN
        new_id := rec_id::uuid;
      END IF;

      INSERT INTO public.zones (id, camera_id, name, type, points, color, is_active, user_id)
      VALUES (
        COALESCE(new_id, gen_random_uuid()),
        target_camera_id,
        COALESCE(NULLIF(btrim(rec->>'name'), ''), 'Zona importada'),
        zone_type_txt,
        COALESCE(rec->'points', '[]'::jsonb),
        COALESCE(rec->>'color', 'hsl(var(--primary))'),
        COALESCE((rec->>'is_active')::boolean, true),
        caller
      );
      inserted_zones := inserted_zones + 1;
    EXCEPTION WHEN OTHERS THEN
      skipped := skipped + 1;
      IF jsonb_array_length(errors) < 5 THEN
        errors := errors || to_jsonb(('zona: ' || SQLERRM)::text);
      END IF;
    END;
  END LOOP;

  -- ---------------- Regras ----------------
  FOR rec IN SELECT * FROM jsonb_array_elements(rules_arr) LOOP
    BEGIN
      rec_id := NULLIF(btrim(COALESCE(rec->>'id', '')), '');
      IF NULLIF(btrim(COALESCE(rec->>'name', '')), '') IS NULL THEN
        skipped := skipped + 1;
        errors := errors || to_jsonb('Regra ignorada: sem nome'::text);
        CONTINUE;
      END IF;

      actions_txt := ARRAY(
        SELECT a FROM unnest(
          ARRAY(SELECT jsonb_array_elements_text(COALESCE(rec->'actions', '[]'::jsonb)))
        ) AS t(a)
        WHERE a IN ('alert', 'notify', 'record', 'lockdown', 'dispatch')
      );

      IF EXISTS (SELECT 1 FROM public.rules WHERE user_id = caller AND name = btrim(rec->>'name')) THEN
        IF _strategy <> 'overwrite' THEN
          -- sem id estavel na regra: no modo skip o nome repetido e ignorado
          skipped := skipped + 1;
          CONTINUE;
        END IF;
        -- rules usa is_active (nao "enabled") e pertence ao usuario via user_id
        UPDATE public.rules SET
          description = COALESCE(rec->>'description', description),
          category = COALESCE(NULLIF(rec->>'category', ''), category::text)::rule_category,
          severity = COALESCE(NULLIF(rec->>'severity', ''), severity::text)::rule_severity,
          conditions = CASE WHEN jsonb_typeof(rec->'conditions') = 'array' THEN rec->'conditions' ELSE conditions END,
          actions = CASE WHEN array_length(actions_txt, 1) IS NULL THEN actions ELSE actions_txt::rule_action[] END,
          cameras = CASE
            WHEN jsonb_typeof(rec->'cameras') = 'array' THEN ARRAY(
              SELECT COALESCE(camera_map->>elem, elem)
              FROM jsonb_array_elements_text(rec->'cameras') AS t(elem)
            )
            ELSE cameras
          END,
          is_active = COALESCE((rec->>'is_active')::boolean, is_active),
          updated_at = now()
        WHERE user_id = caller AND name = btrim(rec->>'name');
        updated := updated + 1;
        CONTINUE;
      END IF;

      new_id := NULL;
      IF rec_id IS NOT NULL
         AND rec_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         AND NOT EXISTS (SELECT 1 FROM public.rules WHERE id = rec_id::uuid) THEN
        new_id := rec_id::uuid;
      END IF;

      INSERT INTO public.rules (
        id, user_id, name, description, category, severity,
        conditions, actions, cameras, schedule, schedule_cron, is_active
      ) VALUES (
        COALESCE(new_id, gen_random_uuid()),
        caller,
        btrim(rec->>'name'),
        rec->>'description',
        COALESCE(NULLIF(rec->>'category', ''), 'security')::rule_category,
        COALESCE(NULLIF(rec->>'severity', ''), 'medium')::rule_severity,
        COALESCE(rec->'conditions', '[]'::jsonb),
        COALESCE(actions_txt::rule_action[], ARRAY[]::rule_action[]),
        COALESCE(
          ARRAY(
            SELECT COALESCE(camera_map->>elem, elem)
            FROM jsonb_array_elements_text(rec->'cameras') AS t(elem)
          ),
          ARRAY[]::text[]
        ),
        rec->'schedule',
        NULLIF(btrim(COALESCE(rec->>'schedule_cron', '')), ''),
        COALESCE((rec->>'is_active')::boolean, true)
      );
      inserted_rules := inserted_rules + 1;
    EXCEPTION WHEN OTHERS THEN
      skipped := skipped + 1;
      IF jsonb_array_length(errors) < 5 THEN
        errors := errors || to_jsonb(('regra: ' || SQLERRM)::text);
      END IF;
    END;
  END LOOP;

  -- ---------------- Notificacoes ----------------
  FOR rec IN SELECT * FROM jsonb_array_elements(notifs_arr) LOOP
    BEGIN
      rec_id := NULLIF(btrim(COALESCE(rec->>'id', '')), '');
      -- notification_configs guarda channels/severity_filter (nao "type"/"filters")
      channels_txt := ARRAY(
        SELECT c FROM unnest(
          ARRAY(SELECT jsonb_array_elements_text(COALESCE(rec->'channels', '[]'::jsonb)))
        ) AS t(c)
        WHERE c IN ('email', 'sms', 'webhook', 'push', 'telegram', 'whatsapp', 'slack')
      );
      sev_txt := ARRAY(
        SELECT s FROM unnest(
          ARRAY(SELECT jsonb_array_elements_text(COALESCE(rec->'severity_filter', '[]'::jsonb)))
        ) AS t(s)
        WHERE s IN ('low', 'medium', 'high', 'critical', 'info')
      );
      days_txt := ARRAY(
        SELECT d::int FROM unnest(
          ARRAY(SELECT jsonb_array_elements_text(COALESCE(rec->'schedule_days', '[]'::jsonb)))
        ) AS t(d)
        WHERE d ~ '^[0-6]$'
      );

      -- Vazio no backup = manter o valor atual (NULL cai no COALESCE abaixo).
      IF NULLIF(btrim(rec->>'schedule_start_time'), '') IS NOT NULL THEN
        hora_ini := btrim(rec->>'schedule_start_time');
      ELSE
        hora_ini := NULL;
      END IF;
      IF NULLIF(btrim(rec->>'schedule_end_time'), '') IS NOT NULL THEN
        hora_fim := btrim(rec->>'schedule_end_time');
      ELSE
        hora_fim := NULL;
      END IF;

      IF EXISTS (
        SELECT 1 FROM public.notification_configs
        WHERE user_id = caller
          AND name = COALESCE(NULLIF(btrim(rec->>'name'), ''), 'Configuracao importada')
      ) THEN
        IF _strategy <> 'overwrite' THEN
          skipped := skipped + 1;
          CONTINUE;
        END IF;
        UPDATE public.notification_configs SET
          enabled = COALESCE((rec->>'enabled')::boolean, enabled),
          channels = CASE WHEN array_length(channels_txt, 1) IS NULL THEN channels ELSE channels_txt END,
          severity_filter = CASE WHEN array_length(sev_txt, 1) IS NULL THEN severity_filter ELSE sev_txt END,
          email_recipients = ARRAY(
            SELECT e FROM unnest(
              ARRAY(SELECT jsonb_array_elements_text(COALESCE(rec->'email_recipients', '[]'::jsonb)))
            ) AS t(e)
          ),
          phone_recipients = ARRAY(
            SELECT p FROM unnest(
              ARRAY(SELECT jsonb_array_elements_text(COALESCE(rec->'phone_recipients', '[]'::jsonb)))
            ) AS t(p)
          ),
          webhook_urls = ARRAY(
            SELECT w FROM unnest(
              ARRAY(SELECT jsonb_array_elements_text(COALESCE(rec->'webhook_urls', '[]'::jsonb)))
            ) AS t(w)
          ),
          cooldown_minutes = COALESCE((rec->>'cooldown_minutes')::int, cooldown_minutes),
          schedule_enabled = COALESCE((rec->>'schedule_enabled')::boolean, schedule_enabled),
          schedule_start_time = COALESCE(hora_ini, schedule_start_time),
          schedule_end_time = COALESCE(hora_fim, schedule_end_time),
          schedule_days = COALESCE(days_txt, schedule_days),
          updated_at = now()
        WHERE user_id = caller
          AND name = COALESCE(NULLIF(btrim(rec->>'name'), ''), 'Configuracao importada');
        updated := updated + 1;
        CONTINUE;
      END IF;

      new_id := NULL;
      IF rec_id IS NOT NULL
         AND rec_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         AND NOT EXISTS (SELECT 1 FROM public.notification_configs WHERE id = rec_id::uuid) THEN
        new_id := rec_id::uuid;
      END IF;

      INSERT INTO public.notification_configs (
        id, user_id, name, enabled, channels, severity_filter,
        email_recipients, phone_recipients, webhook_urls,
        cooldown_minutes, schedule_enabled, schedule_start_time, schedule_end_time, schedule_days
      ) VALUES (
        COALESCE(new_id, gen_random_uuid()),
        caller,
        COALESCE(NULLIF(btrim(rec->>'name'), ''), 'Configuracao importada'),
        COALESCE((rec->>'enabled')::boolean, true),
        CASE WHEN array_length(channels_txt, 1) IS NULL THEN ARRAY['email']::text[] ELSE channels_txt END,
        CASE WHEN array_length(sev_txt, 1) IS NULL THEN ARRAY['high', 'critical']::text[] ELSE sev_txt END,
        ARRAY(
          SELECT e FROM unnest(
            ARRAY(SELECT jsonb_array_elements_text(COALESCE(rec->'email_recipients', '[]'::jsonb)))
          ) AS t(e)
        ),
        ARRAY(
          SELECT p FROM unnest(
            ARRAY(SELECT jsonb_array_elements_text(COALESCE(rec->'phone_recipients', '[]'::jsonb)))
          ) AS t(p)
        ),
        ARRAY(
          SELECT w FROM unnest(
            ARRAY(SELECT jsonb_array_elements_text(COALESCE(rec->'webhook_urls', '[]'::jsonb)))
          ) AS t(w)
        ),
        COALESCE((rec->>'cooldown_minutes')::int, 5),
        COALESCE((rec->>'schedule_enabled')::boolean, false),
        COALESCE(hora_ini, '08:00'),
        COALESCE(hora_fim, '22:00'),
        COALESCE(days_txt, ARRAY[1, 2, 3, 4, 5])
      );
      inserted_notifs := inserted_notifs + 1;
    EXCEPTION WHEN OTHERS THEN
      skipped := skipped + 1;
      IF jsonb_array_length(errors) < 5 THEN
        errors := errors || to_jsonb(('notificacao: ' || SQLERRM)::text);
      END IF;
    END;
  END LOOP;

  INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, new_values, severity)
  VALUES (
    caller,
    'settings.import',
    'backup',
    gen_random_uuid(),
    jsonb_build_object(
      'cameras', inserted_cameras,
      'zones', inserted_zones,
      'rules', inserted_rules,
      'notifications', inserted_notifs,
      'updated', updated,
      'skipped', skipped,
      'strategy', _strategy
    ),
    CASE WHEN jsonb_array_length(errors) > 0 THEN 'warning' ELSE 'info' END
  );

  RETURN jsonb_build_object(
    'imported', jsonb_build_object(
      'cameras', inserted_cameras,
      'zones', inserted_zones,
      'rules', inserted_rules,
      'notifications', inserted_notifs
    ),
    'updated', updated,
    'skipped', skipped,
    'errors', errors,
    'strategy', _strategy,
    'schema_version', schema_ver
  );
END;
$function$;


-- Permissoes iguais as que estavam em producao antes da ida: so quem entrou executa.
-- Permissoes iguais as que estavam em producao antes da ida: so quem entrou executa.
REVOKE ALL ON FUNCTION public.resumo_arquivados(text[], timestamptz, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.listar_arquivados() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.desarquivar(text, timestamptz, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resumo_arquivados(text[], timestamptz, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.listar_arquivados() TO authenticated;
GRANT EXECUTE ON FUNCTION public.desarquivar(text, timestamptz, uuid) TO authenticated;

COMMIT;
