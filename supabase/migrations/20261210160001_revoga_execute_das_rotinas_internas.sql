-- Fecha o EXECUTE para `authenticated` em todas as rotinas internas que
-- voltaram a ficar expostas.
--
-- Causa raiz: `20261208233000_grants_anon_fora_das_funcoes.sql` (linha 53) faz
--   GRANT EXECUTE ON FUNCTION <cada funcao de public> TO authenticated, service_role
-- para garantir que nenhuma RPC usada pela tela perdesse a chamada. O efeito
-- colateral foi reabrir rotinas que nao sao API publica: jobs de cron, jobs de
-- pg_cron, gatilhos, helpers internos e rotinas de selftest/limpeza.
--
-- Metodo da lista (executado em 2026-12-11 contra pmzxbffnbenkmzpnbehb):
--   1. 368 funcoes de `public` com EXECUTE para anon ou authenticated;
--   2. descartadas as 42 de extensao, as 53 de gatilho e as 5 usadas dentro de
--      policies/views (collab_user_orgs, has_org_role, has_role, is_org_member,
--      owns_plan_and_camera) - essas precisam continuar executaveis pelo app;
--   3. sobram 319 candidatas; descartadas as 170 cujo nome aparece em src/ ou
--      supabase/functions (RPC real da tela ou nome em tipo gerado);
--   4. fechamento transitivo sobre o corpo (prosrc) de todas as funcoes: nenhuma
--      das 149 restantes e chamada por funcao que fica executavel.
-- Resultado: 149 rotinas fechadas aqui. As 4 da versao anterior desta migration
-- (close_expired_test_sessions, system_health e as duas sobrecargas de
-- arbitrate_agent_healing) continuam na lista.
--
-- Acesso preservado: `service_role` (edge functions, crons via headers) e o dono
-- `postgres` (pg_cron e gatilhos executam como dono). O app autenticado nao
-- perde nenhuma RPC: todas as que ele usa ficaram fora da lista.
-- `npm run db:check:dba` reprovava exatamente estas rotinas.
--
-- rollback:
--   grant execute on function public.<cada rotina> to authenticated;
--   (lista completa no corpo abaixo)

BEGIN;

DO $$
DECLARE
  v_fn regprocedure;
BEGIN
  FOR v_fn IN
    SELECT p.oid::regprocedure
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.proname = ANY (ARRAY[
    'acknowledgement_decay_selftest',
    'add_owner_on_org_create',
    'admission_backlog_assess',
    'admission_backlog_classify',
    'admission_counts_sum',
    'admission_counts_valid',
    'admission_coverage',
    'admission_ledger_reconcile',
    'admission_ledger_selftest_verified',
    'admission_orphan_trend_classify',
    'admission_reconcile_classify',
    'admission_reconcile_cooldown',
    'admission_reconcile_severity',
    'admission_retention_selftest',
    'admission_trend_cooldown',
    'admission_trend_severity',
    'alarm_admission_selftest',
    'alarm_armed_state_selftest',
    'alarm_schedule_refusal',
    'alarm_schedule_selftest',
    'alarm_scheme_armed_state',
    'alarm_scheme_is_armed',
    'alarm_scheme_selftest',
    'alarm_scheme_stored_health',
    'app_feedback_touch_updated_at',
    'array_days_valid',
    'assess_alarm_recurrence',
    'assess_dispatch_deliverability',
    'audit_role_changes',
    'authorize_ingest_publish',
    'backfill_envelope_encryption',
    'blame_alert_thresholds',
    'block_admission_ledger_mutation',
    'block_alarm_recurrence_mutation',
    'block_alert_treatment_mutation',
    'block_capability_audit_mutation',
    'block_device_audit_mutation',
    'block_dispatch_run_mutation',
    'block_dispatch_suppression_mutation',
    'block_evidence_export_mutation',
    'block_io_actuation_log_mutation',
    'block_media_forget_audit_mutation',
    'block_onvif_event_mutation',
    'block_reconcile_snapshot_mutation',
    'block_retention_run_mutation',
    'block_timeline_attestation_mutation',
    'bump_version',
    'calculate_media_expiration',
    'cap_ptz_limits_history',
    'capability_catalog',
    'check_csp_anomaly',
    'claim_agent_relay_tasks',
    'classify_device_silence',
    'cleanup_api_usage_logs',
    'cleanup_edge_cache',
    'cleanup_old_test_events',
    'claim_monitoring_center_dispatches',
    'close_expired_test_sessions',
    'close_stale_dwell_sessions',
    'collab_effective_invite_status',
    'collab_emit_notifications',
    'collab_expire_invitations',
    'collab_effective_retention_days',
    'collab_governance_audit_immutable',
    'collab_matches_snapshot',
    'collab_member_status',
    'collab_network_bootstrap',
    'collab_notification_audiences',
    'collab_notification_severity',
    'collab_plate_hash',
    'collab_purge_entries',
    'collab_purge_notifications',
    'collab_silences_validate',
    'consume_evidence_share_link',
    'contact_id_for_event',
    'cron_matches',
    'cron_watchdog_escalations_ack_guard',
    'deliverability_alert_selftest',
    'deliverability_cooldown',
    'detect_stale_ingest_publishers',
    'device_remote_command_delivery_selftest',
    'device_remote_command_selftest',
    'device_remote_command_sweep_selftest',
    'device_silence_thresholds',
    'dispatch_runs_selftest',
    'effective_app_role',
    'effective_capabilities',
    'enforce_alert_transition',
    'enforce_device_registration_rules',
    'enforce_monitor_group_ownership',
    'enforce_monitor_group_quota',
    'enforce_monitor_group_slot_limit',
    'enforce_timeline_attestation',
    'enqueue_alert_for_rules',
    'enqueue_monitoring_center_event',
    'episode_bridge_watch_policy',
    'episode_reconciliation_policy',
    'escalate_stale_rule_alerts',
    'escalation_ack_frozen',
    'escalation_condition_persists',
    'escalation_decay_selftest',
    'escalation_profile_selftest',
    'escalation_profile_timing',
    'evaluate_abandoned_episode_alerts',
    'evaluate_admission_backlog_alerts',
    'evaluate_admission_reconcile_alerts',
    'evaluate_admission_trend_alerts',
    'evaluate_deliverability_alerts',
    'evaluate_dwell_alerts',
    'evaluate_vehicle_recurrence',
    'evidence_canonical_segment',
    'evidence_chain',
    'evidence_current_subject',
    'evidence_exports_seal',
    'execute_camera_schedules',
    'expire_agent_relay_tasks',
    'expire_device_remote_commands',
    'extract_url_credentials',
    'fanout_alert_notifications',
    'find_glacier_stuck_pending_alert',
    'generate_ingest_stream_key',
    'get_camera_stream_url_v2',
    'get_partition_coverage',
    'get_table_bloat_stats',
    'get_user_role',
    'guard_device_remote_command',
    'handle_new_user_role',
    'has_capability',
    'maintenance_suppression_selftest',
    'mark_ingest_unpublish',
    'match_collab_plate',
    'monitoring_center_backoff_seconds',
    'monitoring_center_policy',
    'normalize_agent_relay_task_window',
    'normalize_plate',
    'partition_maintenance_lock_key',
    'point_in_polygon',
    'prevent_audit_log_mutation',
    'prevent_vault_audit_mutation',
    'promise_window_minutes',
    'prune_connectivity_resolution_telemetry',
    'prune_cron_watchdog_escalations',
    'prune_cron_watchdog_runs',
    'prune_edge_function_error_audit',
    'prune_preview_telemetry_events',
    'purge_admission_ledger',
    'purge_admission_reconcile_snapshots',
    'purge_agent_discoveries',
    'purge_agent_relay_tasks',
    'purge_alarm_recurrence_episodes',
    'purge_bandwidth_samples',
    'purge_cron_job_run_details',
    'purge_dispatch_suppressions',
    'purge_timelapse_snapshots',
    'reap_agent_relay_leases',
    'reap_monitoring_center_leases',
    'reconcile_retention_selftest',
    'record_admission_reconcile_snapshot',
    'record_dwell_observation',
    'record_onvif_event',
    'relay_lease_policy',
    'resolve_schedule_cameras',
    'retention_debut_selftest',
    'retention_health_thresholds',
    'retention_routine_registry',
    'revoke_collab_entry',
    'rewrap_camera_vault_kek',
    'rls_auto_enable',
    'role_baseline_capabilities',
    'rotate_camera_dek',
    'rotate_camera_vault_key',
    'set_camera_credentials_v2',
    'set_media_assets_updated_at',
    'settle_monitoring_center_dispatch',
    'share_collab_plate',
    'stable_hash32',
    'suppression_retention_selftest',
    'sweep_device_remote_commands',
    'tg_local_agents_updated_at',
    'tg_rtsp_reval_touch',
    'tick_timelapse_capture',
    'timeline_attestation_selftest',
    'timeline_attestation_verdict',
    'tm_touch_updated_at',
    'touch_camera_ingest_endpoints',
    'touch_dwell_sessions',
    'unwrap_dek',
    'update_rules_updated_at',
    'update_updated_at_column',
    'validate_armed_by_email',
    'validate_camera_substream',
    'validate_cdr_camera_org_consistency',
    'verify_agent_token',
    'wilson_lower_bound',
    'wrap_dek',
    'close_expired_test_sessions',
    'system_health',
    'arbitrate_agent_healing'
       ]::text[])
  LOOP
    -- regprocedure resolve a assinatura: sobrecargas da mesma rotina (ex.:
    -- arbitrate_agent_healing integer/bigint) precisam ser revogadas uma a uma.
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM anon, authenticated, PUBLIC', v_fn);
    -- O cron e as edge functions rodam como service_role: o EXECUTE dele precisa
    -- existir por concessao explicita, senao a revogacao de PUBLIC derrubaria os jobs.
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', v_fn);
  END LOOP;
END $$;

COMMIT;
