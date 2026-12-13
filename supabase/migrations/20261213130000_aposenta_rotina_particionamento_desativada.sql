-- Encerra o critico permanente de `partition_maintenance` e impede alerta
-- eterno de rotina que foi desativada de proposito.
--
-- Causa raiz (medida em producao em 2026-12-13):
--   * `20261211240000_desativa_cron_particionamento_orfao.sql` removeu o job
--     `ensure-future-partitions-daily` porque `ensure_future_partitions()` e
--     no-op neste banco: a unica tabela particionada com `user_id` nao existe,
--     e `messages` (particionada de verdade, filhos ate 2026-12-16) nao tem
--     `user_id`, entao a funcao sempre pulava.
--   * `evaluate_maintenance_alerts()` continua avaliando `partition_maintenance`
--     a partir da ultima linha de `partition_maintenance_runs`. Sem novas linhas,
--     ela passa das 48h e gera `critical` para sempre -- a ultima linha e de
--     2026-12-11 03:25.
--   * Resultado: `npm run db:check:maintenance-alerts` saia 1 (alerta critico
--     aberto) e o console de manutencao mostrava um critico que ninguem podia
--     resolver, porque a rotina nunca mais roda.
--
-- Relacao com a #594 (mesmo dia): aquele PR resolve os dois fantasmas por
-- condicao -- `evaluate_maintenance_alerts()` so cobra `partition_maintenance`
-- quando existe pai particionado com `user_id`, e a escada deixa de escalar o
-- despachante mudo (`NOT LIKE 'dispatch_deliverability%'`). Este arquivo parte
-- daquelas mesmas versoes de funcao e acrescenta a aposentadoria explicita, de
-- modo que a ordem de merge nao importa: a aplicacao e por data de migration
-- (064000 -> 070000 -> 130000), entao o corpo final e sempre o daqui.
--
-- Correcao: aposentadoria registrada em tabela propria. O avaliador pula rotinas
-- aposentadas e reconhece (nao apaga) os incidentes abertos delas; o console passa
-- a mostrar `none` com o motivo. Aposentar uma rotina viva continua gerando alerta
-- no gate, que checa se a rotina aposentada teve execucao recente.
--
-- rollback:
--   DROP FUNCTION IF EXISTS public.get_maintenance_alert_status();
--   DROP FUNCTION IF EXISTS public.evaluate_maintenance_alerts();
--   (restaurar as versoes anteriores a este arquivo)
--   DROP TABLE IF EXISTS public.maintenance_routine_retirements;
--   e reagendar: SELECT cron.schedule('ensure-future-partitions-daily', '25 3 * * *',
--     $$SELECT public.ensure_future_partitions(6);$$);

BEGIN;

CREATE TABLE IF NOT EXISTS public.maintenance_routine_retirements (
  routine    text PRIMARY KEY,
  retired_at timestamptz NOT NULL DEFAULT now(),
  reason     text NOT NULL
);

COMMENT ON TABLE public.maintenance_routine_retirements IS
  'Rotinas de manutencao desativadas de proposito: o avaliador nao gera nem mantem alerta para elas.';

-- Sem acesso pelo cliente: a tabela e lida apenas pelas funcoes SECURITY DEFINER.
REVOKE ALL ON TABLE public.maintenance_routine_retirements FROM anon, authenticated;
GRANT SELECT ON TABLE public.maintenance_routine_retirements TO service_role;
ALTER TABLE public.maintenance_routine_retirements ENABLE ROW LEVEL SECURITY;

INSERT INTO public.maintenance_routine_retirements (routine, reason)
VALUES (
  'partition_maintenance',
  'job ensure-future-partitions-daily desativado em 20261211240000: a rotina nao criava particao (nenhuma tabela particionada com user_id)'
)
ON CONFLICT (routine) DO NOTHING;

CREATE OR REPLACE FUNCTION public.get_maintenance_alert_status()
 RETURNS TABLE(routine text, ran_at timestamp with time zone, severity text, reason text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
#variable_conflict use_column
DECLARE
  stale_hours    constant int := 48;
  backlog_max    constant int := 10000;

  particionamento_vivo boolean;
  rec            record;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'acesso restrito a administradores';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_partitioned_table pt ON pt.partrelid = c.oid
    WHERE n.nspname = 'public'
      AND EXISTS (SELECT 1 FROM pg_attribute a
                  WHERE a.attrelid = c.oid AND a.attname = 'user_id')
  ) INTO particionamento_vivo;

  FOR rec IN
    SELECT 'partition_maintenance'::text AS r, x.ran_at, x.ok, false AS locked_out, 0::bigint AS backlog
    FROM (SELECT ran_at, ok FROM public.partition_maintenance_runs ORDER BY ran_at DESC LIMIT 1) x
    WHERE particionamento_vivo
    UNION ALL
    SELECT 'partition_drain', x.ran_at, x.ok, x.locked_out, COALESCE(x.quarantined,0)::bigint
    FROM (SELECT ran_at, ok, locked_out, quarantined FROM public.partition_drain_runs ORDER BY ran_at DESC LIMIT 1) x
    UNION ALL
    SELECT 'partition_quarantine', x.ran_at, x.ok, x.locked_out, COALESCE(x.total_quarantined,0)::bigint
    FROM (SELECT ran_at, ok, locked_out, total_quarantined FROM public.partition_quarantine_runs ORDER BY ran_at DESC LIMIT 1) x
  LOOP
    routine := rec.r;
    ran_at  := rec.ran_at;
    IF EXISTS (
      SELECT 1 FROM public.maintenance_routine_retirements r WHERE r.routine = rec.r
    ) THEN
      severity := 'none';
      reason := COALESCE(
        (SELECT 'rotina desativada: ' || r.reason
           FROM public.maintenance_routine_retirements r WHERE r.routine = rec.r),
        'rotina desativada'
      );
      RETURN NEXT;
      CONTINUE;
    END IF;

    IF EXTRACT(EPOCH FROM (now() - rec.ran_at)) / 3600.0 > stale_hours THEN
      severity := 'critical'; reason := 'sem execução na janela de 48h';
    ELSIF NOT rec.ok THEN
      severity := 'critical'; reason := 'última execução falhou';
    ELSIF rec.backlog > backlog_max THEN
      severity := 'critical'; reason := 'backlog acima do limite';
    ELSIF rec.locked_out THEN
      severity := 'warning';  reason := 'execução adiada por trava concorrente';
    ELSIF rec.backlog > 0 THEN
      severity := 'warning';  reason := 'backlog residual sob controle';
    ELSE
      severity := 'none';     reason := 'saudável';
    END IF;

    RETURN NEXT;
  END LOOP;
END;
$function$;;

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

  -- mesma condição de `ensure_future_partitions`: só há o que manter quando
  -- existe pai particionado em `public` com coluna `user_id`
  particionamento_vivo boolean;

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
BEGIN
  -- G6: o avaliador roda de hora em hora; nunca pode segurar o pool.
  PERFORM set_config('statement_timeout', '20s', true);
  -- Rotina aposentada nao pode ficar com alerta aberto para sempre: o registro
  -- em maintenance_routine_retirements encerra os incidentes pendentes dela e as
  -- escaladas que nasceram deles (`source_routine` no detalhe).
  UPDATE public.maintenance_alert_events e
     SET acknowledged_at = coalesce(e.acknowledged_at, now())
   WHERE e.acknowledged_at IS NULL
     AND (
       EXISTS (
         SELECT 1 FROM public.maintenance_routine_retirements r WHERE r.routine = e.routine
       )
       OR EXISTS (
         SELECT 1 FROM public.maintenance_routine_retirements r
         WHERE r.routine = e.detail->>'source_routine'
       )
     );

  SELECT EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_partitioned_table pt ON pt.partrelid = c.oid
    WHERE n.nspname = 'public'
      AND EXISTS (SELECT 1 FROM pg_attribute a
                  WHERE a.attrelid = c.oid AND a.attname = 'user_id')
  ) INTO particionamento_vivo;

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
    -- Rotina desativada nao e medida: continua no relatorio como `none` para o
    -- console mostrar o motivo, e nao entra na regra de execucao vencida.
    IF EXISTS (
      SELECT 1 FROM public.maintenance_routine_retirements r WHERE r.routine = rec.routine
    ) THEN
      results := results || jsonb_build_object(
        'routine',  rec.routine,
        'ran_at',   rec.ran_at,
        'severity', 'none',
        'reason',   'rotina desativada'
      );
      CONTINUE;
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
      SELECT 1 FROM public.maintenance_routine_retirements r WHERE r.routine = rec.routine
    ) THEN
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
$function$;;

COMMIT;
