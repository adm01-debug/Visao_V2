-- =============================================================================
-- Onda 106 — Suíte de privilégios das rotinas DBA
--
-- Verifica, de forma NÃO destrutiva e sem dependência de pgTAP, que:
--   1. Nenhuma rotina DBA é executável por `anon`.
--   2. Toda rotina DBA executável por `authenticated` possui guard interno
--      `has_role(auth.uid(), 'admin')` — operador/viewer recebem 42501.
--   3. Toda rotina DBA é SECURITY DEFINER com `search_path` fixado.
--   4. Rotinas de manutenção/cron não são executáveis por nenhum papel de API.
--
-- Executada por `scripts/check-dba-privileges.mjs` (comando `npm run db:check:dba`).
-- Roda inteiramente dentro de uma transação com ROLLBACK — não altera estado.
-- =============================================================================
BEGIN;

DO $suite$
DECLARE
  -- Rotinas sensíveis que a UI admin pode chamar: exigem guard de admin.
  guarded_routines text[] := ARRAY[
    'terminate_db_session',
    'get_permissive_rls_policies',
    'get_slow_queries',
    'get_long_running_sessions'
  ];
  -- Rotinas internas de manutenção: apenas service_role/cron.
  internal_routines text[] := ARRAY[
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
    'arbitrate_agent_healing',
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
    'capture_db_health_snapshot',
    'check_csp_anomaly',
    'claim_agent_relay_tasks',
    'classify_device_silence',
    'cleanup_api_usage_logs',
    'cleanup_edge_cache',
    'claim_monitoring_center_dispatches',
    'cleanup_old_test_events',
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
    'ensure_future_partitions',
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
    'list_cron_jobs_service',
    'maintenance_suppression_selftest',
    'mark_ingest_unpublish',
    'match_collab_plate',
    'monitoring_center_backoff_seconds',
    'monitoring_center_policy',
    'normalize_agent_relay_task_window',
    'normalize_plate',
    'partition_maintenance_lock_key',
    'point_in_polygon',
    'point_triggers_motion',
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
    'system_health',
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
    'wrap_dek'
  ];
  r record;
  failures text[] := ARRAY[]::text[];
  checks int := 0;
BEGIN
  -- ---------------------------------------------------------------------
  -- 1 + 2 + 3: rotinas com guard de admin
  -- ---------------------------------------------------------------------
  FOR r IN
    SELECT p.oid,
           p.proname,
           p.oid::regprocedure::text AS sig,
           p.prosecdef,
           p.prosrc,
           has_function_privilege('anon', p.oid, 'EXECUTE')          AS anon_exec,
           has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_exec,
           COALESCE(array_to_string(p.proconfig, ','), '')           AS cfg
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = ANY(guarded_routines)
  LOOP
    checks := checks + 1;

    IF r.anon_exec THEN
      failures := array_append(failures,
        format('[anon] %s é executável por anon (SECURITY DEFINER ignora RLS)', r.sig));
    END IF;

    IF r.auth_exec AND r.prosrc !~* 'has_role[^;]{0,80}admin' THEN
      failures := array_append(failures,
        format('[guard] %s executável por authenticated sem has_role(...,''admin'')', r.sig));
    END IF;

    IF r.prosecdef AND r.cfg !~ 'search_path' THEN
      failures := array_append(failures,
        format('[search_path] %s é SECURITY DEFINER sem SET search_path', r.sig));
    END IF;
  END LOOP;

  -- ---------------------------------------------------------------------
  -- 4: rotinas internas não podem ser chamadas por papéis da Data API
  -- ---------------------------------------------------------------------
  FOR r IN
    SELECT p.oid::regprocedure::text AS sig,
           has_function_privilege('anon', p.oid, 'EXECUTE')          AS anon_exec,
           has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_exec
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = ANY(internal_routines)
  LOOP
    checks := checks + 1;
    IF r.anon_exec OR r.auth_exec THEN
      failures := array_append(failures,
        format('[internal] %s deveria ser exclusiva de service_role (anon=%s, authenticated=%s)',
               r.sig, r.anon_exec, r.auth_exec));
    END IF;
  END LOOP;

  -- ---------------------------------------------------------------------
  -- 5: nenhuma partição pode ficar sem RLS própria (Onda 106)
  -- ---------------------------------------------------------------------
  FOR r IN
    SELECT c.relname AS part
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND c.relispartition
      AND (NOT c.relrowsecurity
           OR NOT EXISTS (SELECT 1 FROM pg_policies p
                          WHERE p.schemaname = 'public' AND p.tablename = c.relname))
  LOOP
    checks := checks + 1;
    failures := array_append(failures,
      format('[partition] %s sem RLS/policy própria', r.part));
  END LOOP;

  IF array_length(failures, 1) > 0 THEN
    RAISE EXCEPTION E'DBA privilege suite FALHOU (% verificações):\n  - %',
      checks, array_to_string(failures, E'\n  - ');
  END IF;

  RAISE NOTICE 'DBA privilege suite OK — % verificações, 0 falhas.', checks;
END;
$suite$;

ROLLBACK;
