-- Revoga EXECUTE de anon/PUBLIC nas funcoes internas que escrevem em tabelas.
--
-- N-170: as funcoes abaixo eram executaveis pela chave publica (anon) porque o
-- default ACL de public concede EXECUTE a PUBLIC. As mais sensiveis
-- (delete_user_data, mcp_exec, run_retention_cleanup) ja estavam fechadas, mas
-- purgas e avaliadores rodavam sob demanda: um anonimo podia forcar a execucao
-- de cleanup_edge_cache, cleanup_old_test_events e collab_purge_entries fora do
-- horario do cron (gasto de I/O) e disparar avaliadores de alerta/telemetria.
--
-- Nenhuma destas funcoes e chamada pelo frontend (verificado em src/): o app usa
-- apenas RPCs de leitura/administracao que nao entram nesta lista.
-- authenticated e service_role mantem EXECUTE; apenas anon e PUBLIC sao revogados.

BEGIN;

REVOKE EXECUTE ON FUNCTION public.add_owner_on_org_create() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.authorize_ingest_publish(_stream_key text, _client_ip text, _protocol text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.backfill_envelope_encryption(p_kek text, p_kek_version smallint, p_limit integer) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.check_csp_anomaly() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.claim_agent_relay_tasks(_agent_id uuid, _max integer) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.claim_monitoring_center_dispatches(_worker text, _limit integer) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cleanup_api_usage_logs() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cleanup_edge_cache() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cleanup_old_test_events() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.close_expired_test_sessions() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.close_stale_dwell_sessions() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.collab_emit_notifications() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.collab_expire_invitations(p_now timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.collab_network_bootstrap() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.collab_purge_entries(p_now timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.collab_purge_notifications(p_now timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.detect_stale_ingest_publishers() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.enqueue_alert_for_rules() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.enqueue_monitoring_center_event(_account_id uuid, _event_kind text, _zone_code text, _camera_id uuid, _payload jsonb, _at timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.evaluate_abandoned_episode_alerts(p_now timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.evaluate_admission_backlog_alerts(p_now timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.evaluate_admission_reconcile_alerts(p_now timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.evaluate_admission_trend_alerts(p_now timestamp with time zone, p_window integer, cadence_minutes integer) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.evaluate_deliverability_alerts(p_now timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.evaluate_dwell_alerts(_threshold_seconds integer) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.evaluate_vehicle_recurrence(_window_minutes integer, _min_passes integer) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.execute_camera_schedules() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.expire_agent_relay_tasks() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.expire_device_remote_commands() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.fanout_alert_notifications() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_role() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.mark_ingest_unpublish(_stream_key text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.match_collab_plate(_network_id uuid, _reader_org uuid, _plate text, _confidence numeric, _camera_id uuid, _at timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.prune_connectivity_resolution_telemetry() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.prune_cron_watchdog_escalations() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.prune_cron_watchdog_runs() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.prune_edge_function_error_audit() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.prune_preview_telemetry_events() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.purge_admission_ledger(p_retention_days integer, p_batch_cap integer, p_now timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.purge_admission_reconcile_snapshots(p_retention_days integer, p_batch_cap integer, p_anchor_keep integer, p_now timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.purge_agent_discoveries(_retention_days integer) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.purge_agent_relay_tasks(_retention_days integer) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.purge_alarm_recurrence_episodes(p_now timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.purge_bandwidth_samples() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.purge_cron_job_run_details(p_days integer) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.purge_dispatch_suppressions(p_retention_days integer, p_batch_cap integer, p_anchor_per_condition integer, p_now timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.purge_timelapse_snapshots() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.reap_agent_relay_leases() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.reap_monitoring_center_leases(_at timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.record_admission_reconcile_snapshot(p_now timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.record_dwell_observation(_user_id uuid, _camera_id uuid, _zone_id uuid, _track_key text, _confidence numeric, _observed_at timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.record_onvif_event(p_user_id uuid, p_camera_id uuid, p_subscription_id uuid, p_topic text, p_source_token text, p_device_utc_time text, p_dedup_key text, p_property_operation text, p_data jsonb) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.replace_user_role(_target_user_id uuid, _new_role app_role, _admin_id uuid) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.revoke_collab_entry(_entry_id uuid, _org_id uuid) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.rewrap_camera_vault_kek(p_old_kek text, p_new_kek text, p_from_version smallint, p_to_version smallint, p_limit integer) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.rotate_camera_dek(p_camera_id uuid, p_kek text, p_kek_version smallint) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.rotate_camera_vault_key(old_key text, new_key text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.set_camera_credentials_v2(p_camera_id uuid, p_stream_url text, p_kek text, p_kek_version smallint) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.settle_monitoring_center_dispatch(_dispatch_id uuid, _ok boolean, _error text, _at timestamp with time zone) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.share_collab_plate(_network_id uuid, _org_id uuid, _plate text, _severity integer, _reason text, _ttl_days integer) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.sweep_device_remote_commands(p_now timestamp with time zone, p_limit integer) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.tick_timelapse_capture() FROM anon, PUBLIC;

COMMIT;

-- ROLLBACK:
-- Reverter significa devolver a superficie exposta (nao recomendado). Se for
-- mesmo necessario, conceder novamente apenas o que for indispensavel:
--   GRANT EXECUTE ON FUNCTION public.cleanup_edge_cache() TO anon;