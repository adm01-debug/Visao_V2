-- Remove 4 funções SQL com zero chamador confirmado: nenhum cron.job, nenhum
-- .rpc() no front/edges, nenhuma outra função, trigger, policy, view ou
-- CHECK constraint referencia qualquer uma delas. Verificado em produção
-- (2026-12-10) cruzando cron.job, pg_trigger, pg_get_functiondef de todas as
-- 368 funções não-extensão de public, pg_policies, pg_views e pg_constraint,
-- mais grep completo em src/ e supabase/functions/.
--
-- fix_cron_jobs_to_correct_project: remediação pontual de 2026-07 para apontar
-- cron jobs ao projeto certo após a migração do Lovable antigo (fsisdfdwlbfeadwfqpir
-- -> pmzxbffnbenkmzpnbehb); não exposta via GRANT a nenhuma role, nunca agendada.
--
-- tick_timelapse_capture: migration original agendava via cron.schedule, mas a
-- arquitetura mudou para a edge function timelapse-capture, que lê e grava
-- timelapse_configs.last_capture_at direto em TypeScript (supabase/functions/
-- timelapse-capture/index.ts:89-131) sem chamar esta função. O cron job atual
-- (timelapse-capture-tick) chama a edge via net.http_post, não esta função.
--
-- generate_ingest_stream_key: GRANT EXECUTE concedido a authenticated/service_role
-- em duas migrations, mas nenhum caminho do app (src/ ou supabase/functions/)
-- jamais chamou via .rpc().
--
-- point_triggers_motion: a lógica foi duplicada em TypeScript tanto no cliente
-- (src/lib/motionMaskRedaction.ts, que se descreve como "espelho" da função)
-- quanto na edge process-frame (supabase/functions/process-frame/index.ts:64,
-- mesmo comentário "Espelha public.point_triggers_motion") — a função SQL
-- ficou sem chamador depois da duplicação.
--
-- ROLLBACK: recriar a partir das migrations originais
-- (20260726200504_20a67fc8-..., 20260721224434_d87b33aa-..., 20260721224716_872d45f9-...,
-- e a que criou fix_cron_jobs_to_correct_project) caso algum uso externo apareça.

BEGIN;

DROP FUNCTION IF EXISTS public.fix_cron_jobs_to_correct_project(text);
DROP FUNCTION IF EXISTS public.tick_timelapse_capture();
DROP FUNCTION IF EXISTS public.generate_ingest_stream_key();
DROP FUNCTION IF EXISTS public.point_triggers_motion(uuid, numeric, numeric);

COMMIT;
