BEGIN;

-- ROLLBACK: reaproveitar o corpo anterior de public.execute_camera_schedules()
-- desta mesma migration, trocando `array_agg(t.camera_id) ... AS t(camera_id)` pela
-- agregacao direta da coluna de saida da funcao — definicao vigente em
-- supabase/migrations/20260721223250_826b4eec-9373-499c-a8dd-ca1ec3bc9c2e.sql:141-197,
-- que falha com 42703 a cada execução.

-- Fix: execute_camera_schedules agregava a coluna `id` de uma função
-- RETURNS SETOF uuid. A coluna de saída se chama como a função, logo a
-- agregação levantava `column "id" does not exist` (42703), o EXCEPTION do
-- laço registrava status='error' em camera_schedule_runs e nenhuma câmera era
-- armada ou desarmada no horário programado.
-- Confirmado no banco de produção em 2026-11-26:
--   SELECT array_agg(<coluna>) FROM public.resolve_schedule_cameras(gen_random_uuid(), 'all', NULL, NULL)
--   → erro 400: column "id" does not exist

CREATE OR REPLACE FUNCTION public.execute_camera_schedules()
RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  sched RECORD;
  cams UUID[];
  affected INT := 0;
  run_status TEXT;
  run_error TEXT;
  total INT := 0;
BEGIN
  FOR sched IN
    SELECT * FROM public.camera_schedules
    WHERE enabled = true
      AND public.cron_matches(cron_expression, now(), timezone)
  LOOP
    run_status := 'ok'; run_error := NULL; affected := 0;
    BEGIN
      -- resolve_schedule_cameras devolve um escalar por linha (RETURNS SETOF uuid),
      -- entao a coluna de saida precisa de alias explicito: agrupar `id` aqui
      -- levantava 42703 e abortava a execucao inteira dentro do EXCEPTION.
      SELECT array_agg(t.camera_id) INTO cams FROM public.resolve_schedule_cameras(
        sched.user_id, sched.scope, sched.camera_id, sched.group_id
      ) AS t(camera_id);
      IF cams IS NULL OR array_length(cams, 1) IS NULL THEN
        run_status := 'skipped';
      ELSE
        INSERT INTO public.arm_disarm_states (user_id, camera_id, state, armed_at, armed_by_email, updated_at)
        SELECT sched.user_id, c, CASE WHEN sched.action='arm' THEN 'armed' ELSE 'disarmed' END,
               CASE WHEN sched.action='arm' THEN now() ELSE NULL END,
               'schedule:' || sched.id::TEXT, now()
        FROM unnest(cams) c
        ON CONFLICT (camera_id) DO UPDATE
          SET state = EXCLUDED.state,
              armed_at = EXCLUDED.armed_at,
              armed_by_email = EXCLUDED.armed_by_email,
              updated_at = now();
        affected := array_length(cams, 1);
      END IF;
    EXCEPTION WHEN OTHERS THEN
      run_status := 'error'; run_error := SQLERRM;
    END;

    INSERT INTO public.camera_schedule_runs (schedule_id, user_id, status, affected_cameras, error)
    VALUES (sched.id, sched.user_id, run_status, affected, run_error);

    UPDATE public.camera_schedules
      SET last_run_at = now(), last_status = run_status, last_error = run_error
      WHERE id = sched.id;

    total := total + 1;
  END LOOP;
  RETURN total;
END $$;

REVOKE EXECUTE ON FUNCTION public.execute_camera_schedules() FROM PUBLIC, anon, authenticated;

COMMIT;
