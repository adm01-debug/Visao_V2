-- O vigia para de cobrar rotina desativada de proposito.
--
-- Causa raiz (medida em producao em 2026-12-13):
--   * `20261211240000_desativa_cron_particionamento_orfao.sql` removeu o job
--     `ensure-future-partitions-daily` porque `ensure_future_partitions()` e
--     no-op neste banco: nenhum pai particionado em `public` tem `user_id`
--     (`pg_partitioned_table` + `pg_attribute.attname='user_id'` = 0).
--   * `evaluate_maintenance_alerts()` continuou lendo
--     `partition_maintenance_runs`; sem execucao nova passou de 48h e abriu
--     `critical` "sem execucao ha 62h", e `escalate_stale_maintenance_alerts()`
--     subiu para nivel 2 criando o `maintenance_escalation`.
--   * Resultado medido: `db:check:maintenance-alerts`,
--     `db:check:maintenance-dispatch` e `db:check:escalation` vermelhos, com
--     dois criticos fantasma que ninguem podia resolver.
--
-- Relacao com a #597 (mesmo dia): a #597 tentou aposentar por tabela
-- `maintenance_routine_retirements`, mas ninguem cria a linha de uma rotina
-- cujo cron ja foi removido, e a versao dela devolve
-- `partition_maintenance` ao 2o laco logo depois de o tirar do 1o (o "rotina
-- nunca executou" voltaria). Este arquivo parte do mesmo ponto de partida
-- (a versao de `20261212010000`, que e a que esta em producao).
--
-- Correcao:
--   1. `evaluate_maintenance_alerts()` so cobra `partition_maintenance` quando
--      a rotina tem como agir -- a mesma condicao de `ensure_future_partitions`
--      (existe pai particionado em `public` com `user_id`). Quando a condicao
--      voltar a ser verdadeira a rotina e cobrada sozinha, sem reaplicar nada.
--   2. Respeita aposentadoria explicita em `maintenance_routine_retirements`
--      quando a tabela existir (compativel com #594/#597): a rotina vira
--      `none` com o motivo e os incidentes abertos dela sao reconhecidos.
--   3. Os incidentes fantasma ja abertos sao reconhecidos (`acknowledged_at`),
--      nunca apagados -- o historico fica.
--
-- rollback:
--   \i supabase/migrations/20261212010000_fix_coletor_backlog_sem_default.sql
--   UPDATE public.maintenance_alert_events SET acknowledged_at = NULL
--    WHERE routine = 'partition_maintenance'
--       OR (routine = 'maintenance_escalation'
--           AND COALESCE(detail->>'source_routine','') LIKE 'partition_maintenance%');

-- Estado aplicado medido em 2026-12-13 (uma unica vez, com o mesmo corpo deste
-- arquivo):
--   * position('particionamento_vivo' IN prosrc) > 0 = true;
--   * evaluate_maintenance_alerts() devolve 4 rotinas, partition_maintenance
--     fora do resultado, sem incidente novo;
--   * criticos abertos = 0; o unico aberto e o warning do despachante
--     dispatch_deliverability (que continua sendo tratado na #594).
-- A migracao e idempotente: rodar de novo reescreve a mesma funcao e o UPDATE
-- final nao encontra nada para reconhecer.

BEGIN;

CREATE OR REPLACE FUNCTION public.evaluate_maintenance_alerts()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  stale_hours    constant int := 48;
  cooldown_hours constant int := 6;
  backlog_max    constant int := 10000;

  rec            record;
  -- `alert_severity`, nao `severity`: o nome antigo colidia com a coluna
  -- maintenance_alert_events.severity e o PL/pgSQL abortava com
  -- "column reference severity is ambiguous" (0% de sucesso desde 2026-08-02).
  alert_severity text;
  reason         text;
  detail         jsonb;
  age_hours      numeric;
  emitted        int := 0;
  suppressed     int := 0;
  results        jsonb := '[]'::jsonb;

  skew_run       record;
  backlog_row    record;
  default_exists boolean;

  -- Aposentadoria explicita de rotina (`maintenance_routine_retirements`):
  -- rotina desativada de proposito vira `none` com o motivo, e os incidentes
  -- abertos dela sao reconhecidos (nunca apagados).
  retiro text;
  -- partition_maintenance so entra no laco quando ha o que manter.
  particionamento_vivo boolean;
BEGIN
  -- G6: o avaliador roda de hora em hora; nunca pode segurar o pool.
  PERFORM set_config('statement_timeout', '20s', true);

  -- `partition_maintenance` so e cobrada quando a rotina tem como agir: a
  -- mesma condicao de `ensure_future_partitions` (pai particionado em `public`
  -- com `user_id`). Sem isso, o cron removido em `20261211240000` deixa a
  -- ultima linha de `partition_maintenance_runs` envelhecendo e o vigia abre
  -- `critical` eterno. Quando a condicao voltar a ser verdadeira, a rotina
  -- volta a ser cobrada sozinha.
  SELECT EXISTS (
    SELECT 1
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_partitioned_table pt ON pt.partrelid = c.oid
     WHERE n.nspname = 'public'
       AND EXISTS (SELECT 1 FROM pg_attribute a
                    WHERE a.attrelid = c.oid AND a.attname = 'user_id')
  ) INTO particionamento_vivo;

  -- Rotina aposentada nao fica com incidente aberto para sempre. A tabela so
  -- existe depois que alguem aposentou a rotina (o cron do particionamento ja
  -- foi removido por `20261211240000`).
  IF to_regclass('public.maintenance_routine_retirements') IS NOT NULL THEN
    UPDATE public.maintenance_alert_events e
       SET acknowledged_at = coalesce(e.acknowledged_at, now())
     WHERE e.acknowledged_at IS NULL
       AND (
         EXISTS (SELECT 1 FROM public.maintenance_routine_retirements r
                  WHERE r.routine = e.routine)
         OR EXISTS (SELECT 1 FROM public.maintenance_routine_retirements r
                    WHERE r.routine = e.detail->>'source_routine')
       );
  END IF;

  FOR rec IN
    SELECT 'partition_maintenance'::text AS routine, x.ran_at, x.ok,
           false AS locked_out, 0::bigint AS backlog, x.error_detail
    FROM (SELECT ran_at, ok, error_detail FROM public.partition_maintenance_runs
          ORDER BY ran_at DESC LIMIT 1) x
    WHERE particionamento_vivo
    UNION ALL
    SELECT 'partition_drain', x.ran_at, x.ok, x.locked_out,
           COALESCE(x.quarantined, 0)::bigint, x.error_detail
    FROM (SELECT ran_at, ok, locked_out, quarantined, error_detail FROM public.partition_drain_runs
          ORDER BY ran_at DESC LIMIT 1) x
    UNION ALL
    SELECT 'partition_quarantine', x.ran_at, x.ok, x.locked_out,
           COALESCE(x.total_quarantined, 0)::bigint, x.error_detail
    FROM (SELECT ran_at, ok, locked_out, total_quarantined, error_detail FROM public.partition_quarantine_runs
          ORDER BY ran_at DESC LIMIT 1) x
  LOOP
    IF to_regclass('public.maintenance_routine_retirements') IS NOT NULL THEN
      SELECT r.reason INTO retiro FROM public.maintenance_routine_retirements r
       WHERE r.routine = rec.routine;
      IF retiro IS NOT NULL THEN
        results := results || jsonb_build_object(
          'routine', rec.routine, 'ran_at', rec.ran_at, 'severity', 'none',
          'reason', 'rotina desativada: ' || retiro);
        retiro := NULL;
        CONTINUE;
      END IF;
    END IF;

    age_hours := EXTRACT(EPOCH FROM (now() - rec.ran_at)) / 3600.0;
    alert_severity := NULL;
    reason    := NULL;

    IF age_hours > stale_hours THEN
      alert_severity := 'critical';
      reason   := format('sem execução há %sh (limite %sh)', round(age_hours), stale_hours);
    ELSIF NOT rec.ok THEN
      alert_severity := 'critical';
      reason   := COALESCE('última execução falhou: ' || rec.error_detail, 'última execução falhou');
    ELSIF rec.backlog > backlog_max THEN
      alert_severity := 'critical';
      reason   := format('backlog de %s linhas na partição DEFAULT', rec.backlog);
    ELSIF rec.locked_out THEN
      alert_severity := 'warning';
      reason   := 'execução adiada por trava concorrente';
    ELSIF rec.backlog > 0 THEN
      alert_severity := 'warning';
      reason   := format('backlog residual de %s linhas', rec.backlog);
    END IF;

    IF alert_severity IS NOT NULL THEN
      IF EXISTS (
        SELECT 1 FROM public.maintenance_alert_events e
        WHERE e.routine = rec.routine
          AND e.severity = alert_severity
          AND e.created_at > now() - make_interval(hours => cooldown_hours)
      ) THEN
        suppressed := suppressed + 1;
      ELSE
        INSERT INTO public.maintenance_alert_events (routine, severity, reason, detail, observed_at)
        VALUES (
          rec.routine, alert_severity, reason,
          jsonb_build_object('backlog', rec.backlog, 'locked_out', rec.locked_out, 'ok', rec.ok),
          rec.ran_at
        );
        emitted := emitted + 1;
      END IF;
    END IF;

    results := results || jsonb_build_object(
      'routine',  rec.routine,
      'ran_at',   rec.ran_at,
      'severity', COALESCE(alert_severity, 'none'),
      'reason',   COALESCE(reason, 'saudável')
    );
  END LOOP;

  FOR rec IN
    SELECT unnest(CASE WHEN particionamento_vivo
                    THEN ARRAY['partition_maintenance','partition_drain','partition_quarantine']
                    ELSE ARRAY['partition_drain','partition_quarantine'] END) AS routine
  LOOP
    IF EXISTS (
      SELECT 1 FROM jsonb_array_elements(results) x WHERE x->>'routine' = rec.routine
    ) THEN
      CONTINUE;
    END IF;

    IF to_regclass('public.maintenance_routine_retirements') IS NOT NULL
       AND EXISTS (SELECT 1 FROM public.maintenance_routine_retirements r
                    WHERE r.routine = rec.routine) THEN
      CONTINUE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(results) x WHERE x->>'routine' = rec.routine) THEN
      IF NOT EXISTS (
        SELECT 1 FROM public.maintenance_alert_events e
        WHERE e.routine = rec.routine AND e.severity = 'critical'
          AND e.created_at > now() - make_interval(hours => cooldown_hours)
      ) THEN
        INSERT INTO public.maintenance_alert_events (routine, severity, reason, detail)
        VALUES (rec.routine, 'critical', 'rotina nunca executou', '{"never_ran": true}'::jsonb);
        emitted := emitted + 1;
      ELSE
        suppressed := suppressed + 1;
      END IF;

      results := results || jsonb_build_object(
        'routine', rec.routine, 'ran_at', NULL,
        'severity', 'critical', 'reason', 'rotina nunca executou'
      );
    END IF;
  END LOOP;

  -- ==========================================================================
  -- Onda 114 / fonte 1: detector de relógio das câmeras (Onda 112).
  -- Ordem das regras = ordem de gravidade. Um detector quebrado tem
  -- precedência sobre as contagens que ele mediu antes de quebrar.
  -- ==========================================================================
  SELECT r.ran_at, r.ok, r.error_detail, r.cameras_analyzed,
         r.cameras_warning, r.cameras_critical
    INTO skew_run
  FROM public.camera_clock_skew_runs r
  ORDER BY r.ran_at DESC
  LIMIT 1;

  alert_severity := NULL; reason := NULL; detail := '{}'::jsonb;

  IF skew_run IS NULL THEN
    alert_severity := 'critical';
    reason   := 'detector de relógio nunca executou';
    detail   := jsonb_build_object('never_ran', true);
  ELSE
    -- GREATEST(0, ...) protege contra recuo de relógio (NTP step) no servidor.
    age_hours := GREATEST(0, EXTRACT(EPOCH FROM (now() - skew_run.ran_at)) / 3600.0);

    IF age_hours > stale_hours THEN
      alert_severity := 'critical';
      reason   := format('detector de relógio sem execução há %sh (limite %sh)', round(age_hours), stale_hours);
      detail   := jsonb_build_object('stale', true, 'age_hours', round(age_hours, 2));
    ELSIF NOT skew_run.ok THEN
      alert_severity := 'critical';
      reason   := COALESCE('última varredura de relógio falhou: ' || skew_run.error_detail,
                           'última varredura de relógio falhou');
      detail   := jsonb_build_object('ok', false, 'error_detail', skew_run.error_detail);
    ELSIF skew_run.cameras_critical > 0 THEN
      alert_severity := 'critical';
      reason   := format('%s câmera(s) com relógio criticamente dessincronizado', skew_run.cameras_critical);
      detail   := jsonb_build_object('cameras_critical', skew_run.cameras_critical,
                                     'cameras_warning',  skew_run.cameras_warning,
                                     'cameras_analyzed', skew_run.cameras_analyzed);
    ELSIF skew_run.cameras_warning > 0 THEN
      alert_severity := 'warning';
      reason   := format('%s câmera(s) com desvio de relógio acima do tolerado', skew_run.cameras_warning);
      detail   := jsonb_build_object('cameras_critical', 0,
                                     'cameras_warning',  skew_run.cameras_warning,
                                     'cameras_analyzed', skew_run.cameras_analyzed);
    END IF;
  END IF;

  IF alert_severity IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.maintenance_alert_events e
      WHERE e.routine = 'camera_clock_skew' AND e.severity = alert_severity
        AND e.created_at > now() - make_interval(hours => cooldown_hours)
    ) THEN
      suppressed := suppressed + 1;
    ELSE
      INSERT INTO public.maintenance_alert_events (routine, severity, reason, detail, observed_at)
      VALUES ('camera_clock_skew', alert_severity, reason, detail,
              CASE WHEN skew_run IS NULL THEN NULL ELSE skew_run.ran_at END);
      emitted := emitted + 1;
    END IF;
  END IF;

  results := results || jsonb_build_object(
    'routine',  'camera_clock_skew',
    'ran_at',   CASE WHEN skew_run IS NULL THEN NULL ELSE skew_run.ran_at END,
    'severity', COALESCE(alert_severity, 'none'),
    'reason',   COALESCE(reason, 'saudável')
  );

  -- ==========================================================================
  -- Onda 114 / fonte 2: coletor de backlog das partições DEFAULT (Onda 113).
  -- Só fatos: coletor cego, coletor obsoleto, volume absoluto. A projeção de
  -- saturação continua sendo responsabilidade exclusiva do gate de CI/UI.
  -- ==========================================================================
  alert_severity := NULL; reason := NULL; detail := '{}'::jsonb;

  SELECT count(*)                                             AS series_count,
         max(s.sampled_at)                                    AS newest,
         GREATEST(0, EXTRACT(EPOCH FROM (now() - max(s.sampled_at))) / 3600.0) AS age_hours
    INTO backlog_row
  FROM (
    SELECT DISTINCT ON (parent_table) parent_table, sampled_at, row_count
    FROM public.partition_backlog_samples
    ORDER BY parent_table, sampled_at DESC
  ) s;

  -- `public` pode nao ter nenhuma particao DEFAULT. Sem DEFAULT nao existe
  -- serie a medir, e isso e saudavel, nao cegueira: o gate de CI
  -- (`scripts/check-partition-backlog-trend.mjs`) so acusa coletor cego quando
  -- ha DEFAULT sem amostra. Medido em 2026-12-12: `public` tem 0 tabela
  -- particionada (relkind = 'p' so em realtime.messages), logo o coletor
  -- gravava 0 linhas legitimamente e o alerta ficava critico para sempre.
  SELECT EXISTS (
    SELECT 1
      FROM pg_class c
      JOIN pg_inherits i ON i.inhrelid = c.oid
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND pg_get_expr(c.relpartbound, c.oid) = 'DEFAULT'
  ) INTO default_exists;

  IF backlog_row.series_count = 0 AND default_exists THEN
    alert_severity := 'critical';
    reason   := 'coletor de backlog cego: nenhuma série disponível';
    detail   := jsonb_build_object('blind', true);
  ELSIF backlog_row.series_count = 0 THEN
    -- Sem particao DEFAULT: nada a monitorar. Nao emitir nada e o correto.
    NULL;
  ELSIF backlog_row.age_hours > stale_hours THEN
    alert_severity := 'critical';
    reason   := format('coletor de backlog sem amostra há %sh (limite %sh)',
                       round(backlog_row.age_hours), stale_hours);
    detail   := jsonb_build_object('stale', true, 'age_hours', round(backlog_row.age_hours, 2));
  ELSE
    SELECT s.parent_table, s.row_count
      INTO rec
    FROM (
      SELECT DISTINCT ON (parent_table) parent_table, row_count
      FROM public.partition_backlog_samples
      ORDER BY parent_table, sampled_at DESC
    ) s
    ORDER BY s.row_count DESC
    LIMIT 1;

    IF rec.row_count > backlog_max THEN
      alert_severity := 'critical';
      reason   := format('backlog crítico em %s: %s linhas na DEFAULT', rec.parent_table, rec.row_count);
      detail   := jsonb_build_object('parent', rec.parent_table, 'current_rows', rec.row_count);
    ELSIF rec.row_count > 0 THEN
      alert_severity := 'warning';
      reason   := format('backlog residual em %s: %s linhas na DEFAULT', rec.parent_table, rec.row_count);
      detail   := jsonb_build_object('parent', rec.parent_table, 'current_rows', rec.row_count);
    END IF;
  END IF;

  IF alert_severity IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.maintenance_alert_events e
      WHERE e.routine = 'partition_backlog_trend' AND e.severity = alert_severity
        AND e.created_at > now() - make_interval(hours => cooldown_hours)
    ) THEN
      suppressed := suppressed + 1;
    ELSE
      INSERT INTO public.maintenance_alert_events (routine, severity, reason, detail, observed_at)
      VALUES ('partition_backlog_trend', alert_severity, reason, detail, backlog_row.newest);
      emitted := emitted + 1;
    END IF;
  END IF;

  results := results || jsonb_build_object(
    'routine',  'partition_backlog_trend',
    'ran_at',   backlog_row.newest,
    'severity', COALESCE(alert_severity, 'none'),
    'reason',   COALESCE(reason, 'saudável')
  );

  -- G8: retenção de 90 dias.
  DELETE FROM public.maintenance_alert_events
  WHERE created_at < now() - interval '90 days';

  RETURN jsonb_build_object(
    'emitted', emitted, 'suppressed', suppressed, 'routines', results
  );
END;
$function$;

-- Reconhece (nao apaga) os incidentes abertos da rotina que nao tem como agir.
UPDATE public.maintenance_alert_events e
   SET acknowledged_at = now()
 WHERE e.acknowledged_at IS NULL
   AND (
     e.routine = 'partition_maintenance'
     OR (e.routine = 'maintenance_escalation'
         AND COALESCE(e.detail->>'source_routine', '') LIKE 'partition_maintenance%')
   )
   AND NOT EXISTS (
     SELECT 1
       FROM pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
       JOIN pg_partitioned_table pt ON pt.partrelid = c.oid
      WHERE n.nspname = 'public'
        AND EXISTS (SELECT 1 FROM pg_attribute a
                    WHERE a.attrelid = c.oid AND a.attname = 'user_id')
   );

COMMIT;
