-- Fecha achados residuais do sweep de db:check:all (pos PR #532/#537/#551/#552):
-- 5 tabelas onde `authenticated` tinha INSERT/UPDATE/DELETE direto, mas toda
-- escrita real ja acontece por rotina SECURITY DEFINER ou gatilho (confirmado
-- em src/: as telas so leem com .select()):
--   - monitoring_center_dispatches: escrita via claim_monitoring_center_dispatches()
--   - collab_governance_audit: escrita via gatilho de auditoria
--   - collab_notification_reads: escrita exclusiva do gatilho DEFINER (ack de leitura)
--   - alarm_recurrence_episodes: escrita via assess_alarm_recurrence()
--   - alarm_recurrence_purge_runs: escrita via rotina de expurgo
-- e 1 tabela de fila onde o app grava e atualiza de verdade
-- (src/hooks/useRemoteCommand.ts insere e atualiza status), mas jamais deve
-- poder apagar:
--   - device_remote_commands: revoga so DELETE, mantem INSERT/UPDATE/SELECT
--
-- ROLLBACK:
--   begin;
--   grant insert, update, delete on public.monitoring_center_dispatches to authenticated;
--   grant insert, update, delete on public.collab_governance_audit to authenticated;
--   grant insert, update, delete on public.collab_notification_reads to authenticated;
--   grant insert, update, delete on public.alarm_recurrence_episodes to authenticated;
--   grant insert, update, delete on public.alarm_recurrence_purge_runs to authenticated;
--   grant delete on public.device_remote_commands to authenticated;
--   commit;

begin;

REVOKE INSERT, UPDATE, DELETE ON public.monitoring_center_dispatches FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.collab_governance_audit FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.collab_notification_reads FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.alarm_recurrence_episodes FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.alarm_recurrence_purge_runs FROM authenticated;

REVOKE DELETE ON public.device_remote_commands FROM authenticated;

commit;