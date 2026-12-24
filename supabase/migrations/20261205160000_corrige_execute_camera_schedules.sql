-- ROLLBACK: restaurar a versao anterior com `array_agg(id)` -- o comando fica
-- registrado em pg_get_functiondef antes desta migracao; reverter reintroduz o
-- erro 42703 e os cronogramas voltam a falhar. Nao ha perda de dado.

BEGIN;
-- Bug de producao: `resolve_schedule_cameras` e `RETURNS SETOF uuid`, ou seja, a
-- coluna de saida se chama `resolve_schedule_cameras` e nao `id`. O
-- `array_agg(id)` levantava 42703 dentro de um `EXCEPTION WHEN OTHERS` e toda
-- execucao terminava com `last_status = 'error'`: a regra aparecia na tela e
-- nenhuma camera era armada ou desarmada no horario programado.
--
-- Alias explicito em FROM resolve as duas coisas: a coluna passa a ser
-- referenciavel e o nome fica estavel se a funcao ganhar OUT params no futuro.

CREATE OR REPLACE FUNCTION public.execute_camera_schedules()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
      -- `AS c(camera_id)` da nome a coluna do SETOF uuid.
      SELECT array_agg(c.camera_id) INTO cams
      FROM public.resolve_schedule_cameras(
        sched.user_id, sched.scope, sched.camera_id, sched.group_id
      ) AS c(camera_id);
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
END $function$;

-- Falhas antigas ficam registradas; das proximas execucoes em diante o status
-- real substitui o erro.
COMMENT ON FUNCTION public.execute_camera_schedules() IS
  'Arm/disarm de cameras por cronograma. Corrigido em 2026-12-05: array_agg(id) apontava para coluna inexistente do SETOF uuid de resolve_schedule_cameras.';

COMMIT;
