-- Onda 254 — alertas que sobem e nunca descem: resolucao automatica.
--
-- Sintoma medido em producao (2026-12-12 20:20 UTC): 4.109 alertas abertos,
-- sendo 2.732 de `maintenance_escalation`, 1.265 de
-- `dispatch_deliverability:maintenance_alerts_dispatch` e 51 de
-- `partition_backlog_trend` (esses ja sem emitir desde 13:23 do mesmo dia, com
-- a causa raiz corrigida em 20261212010000_fix_coletor_backlog_sem_default).
--
-- Causa raiz: o barramento de alertas so tem `acknowledge_maintenance_alert`
-- — uma chamada por alerta, feita a mao no console — e nenhum mecanismo fecha
-- o alerta quando a condicao deixa de existir. Resultado: alerta resolvido
-- continua contando como aberto, alimenta a escada de escalonamento
-- (908 degraus pendentes) e derruba os gates `db:check:maintenance-alerts`,
-- `db:check:maintenance-sources`, `db:check:escalation`,
-- `db:check:maintenance-dispatch` e `db:check:retention-alerts`.
--
-- Duas regras, ambas conferiveis no proprio dado:
--   R1 silencio — alerta aberto ha >= p_silencio_horas cuja rotina nao emitiu
--      nada da mesma severidade no mesmo periodo: a condicao acabou.
--   R2 cascata — alerta de `maintenance_escalation` cujo `source_alert_id`
--      (em `detail`) ja esta reconhecido: o motivo da escalada sumiu.
--   R3 superado — alerta aberto que ja tem um alerta mais novo da mesma
--      rotina e severidade: a condicao reincidente e representada pelo mais
--      recente, e manter os antigos abertos infla o plantao com o mesmo fato.
--   R4 reavaliacao saudavel — `partition_backlog_trend` sobe apenas quando ha
--      particao DEFAULT sem serie ou serie obsoleta. Estado atual saudavel
--      (nenhum DEFAULT, ou serie recente) prova que o alerta antigo ficou sem
--      causa: fecha.
--   R5 evidencia de expurgo — alerta `retention:<rotina>` cujo livro de
--      execucao (`*_purge_runs`, o mesmo que o avaliador le) tem rodada
--      recente: o expurgo executou depois do alerta, a condicao acabou.
--
-- `maintenance_escalation` fica fora da R1 de proposito: ela reemite a cada
-- 15 min enquanto existir alerta sem tratamento, entao nunca fica silenciosa;
-- o encerramento dela vem pela R2, junto com o alerta de origem.
--
-- `acknowledged_by` fica NULL: reconhecimento automatico nao forja um dono
-- humano. O carimbo `acknowledged_at` e a prova de quando a condicao acabou.
--
-- Idempotente: never reescreve `acknowledged_at` de alerta ja reconhecido.

-- ROLLBACK:
--   SELECT cron.unschedule('resolver-alertas-automaticos');
--   DROP FUNCTION IF EXISTS public.resolver_alertas_automaticos(int, timestamptz);
--   (os alertas ja fechados continuam fechados — reabrir nao e desejavel)

BEGIN;

CREATE OR REPLACE FUNCTION public.resolver_alertas_automaticos(
  p_silencio_horas int DEFAULT 24,
  p_now timestamptz DEFAULT now()
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_janela    interval;
  v_silencio  int := 0;
  v_cascata   int := 0;
  v_superados int := 0;
  v_saudavel  int := 0;
  v_evidencia int := 0;
  v_default   boolean;
  v_series    int;
  v_novo      timestamptz;
  v_ultima    timestamptz;
  v_n         int;
  rec         record;
BEGIN
  PERFORM set_config('statement_timeout', '20s', true);
  v_janela := make_interval(hours => GREATEST(p_silencio_horas, 1));

  -- R1: a rotina parou de emitir a mesma severidade.
  WITH silenciosos AS (
    UPDATE public.maintenance_alert_events e
       SET acknowledged_at = p_now
     WHERE e.acknowledged_at IS NULL
       AND e.routine <> 'maintenance_escalation'
       AND e.created_at <= p_now - v_janela
       AND NOT EXISTS (
         SELECT 1
           FROM public.maintenance_alert_events n
          WHERE n.routine = e.routine
            AND n.severity = e.severity
            AND n.created_at > p_now - v_janela
       )
    RETURNING 1
  )
  SELECT count(*) INTO v_silencio FROM silenciosos;

  -- R2: a escalada perdeu o motivo quando o alerta de origem foi reconhecido.
  WITH escaladas AS (
    UPDATE public.maintenance_alert_events e
       SET acknowledged_at = p_now
     WHERE e.acknowledged_at IS NULL
       AND e.routine = 'maintenance_escalation'
       AND jsonb_typeof(e.detail -> 'source_alert_id') = 'string'
       AND EXISTS (
         SELECT 1
           FROM public.maintenance_alert_events s
          WHERE s.id = (e.detail ->> 'source_alert_id')::uuid
            AND s.acknowledged_at IS NOT NULL
       )
    RETURNING 1
  )
  SELECT count(*) INTO v_cascata FROM escaladas;

  -- R3: reincidencia — so o alerta mais recente de cada rotina/severidade
  -- precisa de tratamento; os anteriores foram superados pelo fato novo.
  WITH superados AS (
    UPDATE public.maintenance_alert_events e
       SET acknowledged_at = p_now
      FROM (
        SELECT id,
               row_number() OVER (
                 PARTITION BY routine, severity
                 ORDER BY created_at DESC, id DESC
               ) AS posicao
          FROM public.maintenance_alert_events
         WHERE acknowledged_at IS NULL
      ) r
     WHERE e.id = r.id
       AND r.posicao > 1
    RETURNING 1
  )
  SELECT count(*) INTO v_superados FROM superados;

  -- R4: reavaliacao saudavel do coletor de backlog. O avaliador emite quando
  -- existe particao DEFAULT sem serie, ou serie mais velha que 48h. Estado
  -- oposto — sem DEFAULT, ou serie recente — prova que o alerta antigo ficou
  -- sem causa. A verificacao so roda quando ha alerta aberto dessa rotina.
  IF EXISTS (
    SELECT 1
      FROM public.maintenance_alert_events
     WHERE acknowledged_at IS NULL
       AND routine = 'partition_backlog_trend'
  ) THEN
    SELECT EXISTS (
      SELECT 1
        FROM pg_class c
        JOIN pg_inherits i ON i.inhrelid = c.oid
        JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public'
         AND pg_get_expr(c.relpartbound, c.oid) = 'DEFAULT'
    ) INTO v_default;

    SELECT count(*), max(s.sampled_at)
      INTO v_series, v_novo
      FROM (
        SELECT DISTINCT ON (parent_table) parent_table, sampled_at
          FROM public.partition_backlog_samples
         ORDER BY parent_table, sampled_at DESC
      ) s;

    IF NOT v_default
       OR (v_series > 0 AND v_novo IS NOT NULL
           AND v_novo <= p_now AND p_now - v_novo <= interval '48 hours')
    THEN
      UPDATE public.maintenance_alert_events
         SET acknowledged_at = p_now
       WHERE acknowledged_at IS NULL
         AND routine = 'partition_backlog_trend';
      GET DIAGNOSTICS v_saudavel = ROW_COUNT;
    END IF;
  END IF;

  -- R5: evidencia de expurgo recente. O avaliador de retencao le
  -- `max(executed_at)` do livro de cada rotina; se o livro tem rodada dentro
  -- de duas cadencias, a condicao que gerou o alerta nao existe mais.
  FOR rec IN SELECT * FROM public.retention_routine_registry() LOOP
    IF to_regclass(format('public.%I', rec.source_table)) IS NULL THEN
      CONTINUE;
    END IF;

    v_ultima := NULL;
    EXECUTE format('SELECT max(executed_at) FROM public.%I', rec.source_table) INTO v_ultima;

    IF v_ultima IS NOT NULL
       AND v_ultima <= p_now
       AND v_ultima >= p_now - make_interval(mins => GREATEST(2 * rec.cadence_minutes, 120))
    THEN
      UPDATE public.maintenance_alert_events
         SET acknowledged_at = p_now
       WHERE acknowledged_at IS NULL
         AND routine = 'retention:' || rec.job_name;
      GET DIAGNOSTICS v_n = ROW_COUNT;
      v_evidencia := v_evidencia + v_n;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'resolved_at',   p_now,
    'silencio_horas', p_silencio_horas,
    'por_silencio',  v_silencio,
    'por_cascata',   v_cascata,
    'por_superado',  v_superados,
    'por_saudavel',  v_saudavel,
    'por_evidencia', v_evidencia,
    'total',         v_silencio + v_cascata + v_superados + v_saudavel + v_evidencia
  );
END;
$function$;

COMMENT ON FUNCTION public.resolver_alertas_automaticos(int, timestamptz) IS
  'Fecha alertas cuja condicao acabou: rotina silenciosa ha N horas (R1), escalada de alerta ja reconhecido (R2), alerta superado por um mais novo da mesma rotina/severidade (R3), reavaliacao saudavel do coletor de backlog (R4) ou livro de expurgo com rodada recente (R5). Nunca reescreve reconhecimento existente.';

REVOKE ALL ON FUNCTION public.resolver_alertas_automaticos(int, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolver_alertas_automaticos(int, timestamptz) TO service_role;

-- ---- Agendamento -----------------------------------------------------------
DO $$
BEGIN
  PERFORM cron.unschedule('resolver-alertas-automaticos')
   WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'resolver-alertas-automaticos');
END $$;

SELECT cron.schedule(
  'resolver-alertas-automaticos',
  '*/20 * * * *',
  $cron$SELECT public.resolver_alertas_automaticos();$cron$
);

-- ---- Prova adversarial -----------------------------------------------------
-- Roda em subtransacao que sempre aborta: prova as duas regras sem deixar
-- fixture nem efeito colateral no banco.
DO $$
DECLARE
  v_fonte   uuid;
  v_esc     uuid;
  v_res     jsonb;
  v_ack     timestamptz;
  v_ret     uuid;
  v_velho   uuid;
  v_novo_alert uuid;
BEGIN
  BEGIN
    INSERT INTO public.maintenance_alert_events (routine, severity, reason, detail, observed_at, created_at)
    VALUES ('selftest_resolucao_automatica', 'critical', 'fixture silenciosa', '{}'::jsonb,
            now() - interval '48 hours', now() - interval '48 hours')
    RETURNING id INTO v_fonte;

    INSERT INTO public.maintenance_alert_events (routine, severity, reason, detail, observed_at, created_at)
    VALUES ('maintenance_escalation', 'critical', 'fixture escalada',
            jsonb_build_object('source_alert_id', v_fonte, 'source_routine', 'selftest_resolucao_automatica'),
            now() - interval '1 hour', now() - interval '1 hour')
    RETURNING id INTO v_esc;

    -- R3: dois alertas abertos da mesma rotina/severidade, ambos recentes para
    -- a R1 nao interferir. So o mais novo deve sobreviver.
    INSERT INTO public.maintenance_alert_events (routine, severity, reason, detail, observed_at, created_at)
    VALUES ('selftest_superado', 'warning', 'fixture velho', '{}'::jsonb,
            now() - interval '2 hours', now() - interval '2 hours')
    RETURNING id INTO v_velho;

    INSERT INTO public.maintenance_alert_events (routine, severity, reason, detail, observed_at, created_at)
    VALUES ('selftest_superado', 'warning', 'fixture novo', '{}'::jsonb,
            now() - interval '1 hour', now() - interval '1 hour')
    RETURNING id INTO v_novo_alert;

    v_res := public.resolver_alertas_automaticos(24, now());

    SELECT acknowledged_at INTO v_ack FROM public.maintenance_alert_events WHERE id = v_velho;
    IF v_ack IS NULL THEN
      RAISE EXCEPTION 'prova R3 falhou: alerta superado continuou aberto';
    END IF;

    SELECT acknowledged_at INTO v_ack FROM public.maintenance_alert_events WHERE id = v_novo_alert;
    IF v_ack IS NOT NULL THEN
      RAISE EXCEPTION 'prova R3 falhou: alerta mais recente foi fechado indevidamente';
    END IF;

    SELECT acknowledged_at INTO v_ack FROM public.maintenance_alert_events WHERE id = v_fonte;
    IF v_ack IS NULL THEN
      RAISE EXCEPTION 'prova R1 falhou: alerta silencioso continuou aberto';
    END IF;

    SELECT acknowledged_at INTO v_ack FROM public.maintenance_alert_events WHERE id = v_esc;
    IF v_ack IS NULL THEN
      RAISE EXCEPTION 'prova R2 falhou: escalada de alerta reconhecido continuou aberta';
    END IF;

    IF (v_res ->> 'por_silencio')::int < 1 OR (v_res ->> 'por_cascata')::int < 1 THEN
      RAISE EXCEPTION 'prova falhou: contadores %', v_res;
    END IF;

    IF (v_res ->> 'por_superado')::int < 1 THEN
      RAISE EXCEPTION 'prova R3 falhou: contadores %', v_res;
    END IF;

    -- R5: livro de expurgo com rodada recente fecha o alerta da rotina.
    INSERT INTO public.collab_notification_purge_runs (base_days, hard_ceiling_days)
    VALUES (30, 90);

    INSERT INTO public.maintenance_alert_events (routine, severity, reason, detail, observed_at, created_at)
    VALUES ('retention:collab_notifications', 'critical', 'fixture expurgo saudavel', '{}'::jsonb,
            now() - interval '5 hours', now() - interval '5 hours')
    RETURNING id INTO v_ret;

    v_res := public.resolver_alertas_automaticos(24, now());

    SELECT acknowledged_at INTO v_ack FROM public.maintenance_alert_events WHERE id = v_ret;
    IF v_ack IS NULL THEN
      RAISE EXCEPTION 'prova R5 falhou: alerta de retencao com expurgo recente continuou aberto';
    END IF;

    RAISE EXCEPTION 'prova_ok_rollback';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'prova_ok_rollback' THEN
      RAISE;
    END IF;
  END;

  IF EXISTS (
    SELECT 1 FROM public.maintenance_alert_events
     WHERE routine IN ('selftest_resolucao_automatica', 'selftest_superado')
  ) OR EXISTS (
    SELECT 1 FROM public.collab_notification_purge_runs
     WHERE executed_at > now() - interval '1 minute'
       AND deleted_notifications = 0 AND deleted_silences = 0
       AND base_days = 30 AND hard_ceiling_days = 90
  ) THEN
    RAISE EXCEPTION 'fixture vazou para producao';
  END IF;
END $$;

COMMIT;
