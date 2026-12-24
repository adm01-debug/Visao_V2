/**
 * Portabilidade dos dados do titular — N-171 da auditoria (LGPD art. 18, V).
 *
 * `src/components/security/AccountDeletionCard.tsx:82` diz ao usuário
 * "Exporte antes o que precisar guardar" — e **não havia exportação nenhuma**.
 * Instrução morta numa tela de LGPD é pior que ausência de instrução: o titular
 * acredita que tem a opção.
 *
 * A lista abaixo é a MESMA que `public.delete_user_data` apaga
 * (`supabase/migrations/20261127140000_delete_user_data_lgpd_storage_e_trilha.sql`),
 * com as mesmas colunas de dono. Essa paridade é o ponto: exportar menos do que
 * se apaga é dizer ao titular que ele levou tudo quando não levou, e é
 * exatamente o que um teste deste repositório passa a cobrar — ele lê o SQL da
 * migration e compara com esta lista.
 *
 * Gerado desta migration em 2026-12-02. Ao mexer em `delete_user_data`,
 * ajuste aqui no MESMO PR; o teste de paridade falha se esquecer.
 */

export interface TabelaDoTitular {
  /** Nome em `public`. */
  tabela: string;
  /** Colunas que identificam o dono. Mais de uma = filtro com OR. */
  colunas: readonly string[];
}

/** Teto de linhas por tabela numa exportação. */
export const LIMITE_POR_TABELA = 5000;

/** Tamanho da página na leitura paginada. */
export const PAGINA = 1000;

export const TABELAS_DO_TITULAR: readonly TabelaDoTitular[] = [
  { tabela: 'admission_ledger_windows', colunas: ['user_id'] },
  { tabela: 'agent_discoveries', colunas: ['user_id'] },
  { tabela: 'agent_healing_actions', colunas: ['user_id'] },
  { tabela: 'agent_relay_tasks', colunas: ['user_id'] },
  { tabela: 'alarm_schemes', colunas: ['user_id'] },
  { tabela: 'alerts', colunas: ['user_id'] },
  { tabela: 'api_usage_logs', colunas: ['user_id'] },
  { tabela: 'behavior_analyses', colunas: ['user_id'] },
  { tabela: 'camera_schedule_runs', colunas: ['user_id'] },
  { tabela: 'cameras', colunas: ['user_id'] },
  { tabela: 'collab_notification_reads', colunas: ['user_id'] },
  { tabela: 'collab_notification_silences', colunas: ['user_id'] },
  { tabela: 'connectivity_resolution_telemetry', colunas: ['user_id'] },
  { tabela: 'detection_reviews', colunas: ['user_id'] },
  { tabela: 'device_registrations', colunas: ['user_id'] },
  { tabela: 'device_remote_commands', colunas: ['user_id'] },
  { tabela: 'dry_run_report_snapshots', colunas: ['user_id'] },
  { tabela: 'face_recognition_configs', colunas: ['user_id'] },
  { tabela: 'firmware_fingerprint_events', colunas: ['user_id'] },
  { tabela: 'local_agents', colunas: ['user_id'] },
  { tabela: 'model_thresholds', colunas: ['user_id'] },
  { tabela: 'monitor_groups', colunas: ['user_id'] },
  { tabela: 'monitoring_center_accounts', colunas: ['user_id'] },
  { tabela: 'monitoring_center_dispatches', colunas: ['user_id'] },
  { tabela: 'notification_configs', colunas: ['user_id'] },
  { tabela: 'notification_dispatches', colunas: ['user_id'] },
  { tabela: 'notification_recipients', colunas: ['user_id'] },
  { tabela: 'nvr_recording_downloads', colunas: ['user_id'] },
  { tabela: 'nvrs', colunas: ['user_id'] },
  { tabela: 'organization_members', colunas: ['user_id'] },
  { tabela: 'panic_events', colunas: ['user_id'] },
  { tabela: 'plate_detections', colunas: ['user_id'] },
  { tabela: 'ppe_configs', colunas: ['user_id'] },
  { tabela: 'ppe_violations', colunas: ['acknowledged_by'] },
  { tabela: 'ppe_zones', colunas: ['user_id'] },
  { tabela: 'preview_telemetry_events', colunas: ['user_id'] },
  { tabela: 'productivity_metric_preferences', colunas: ['user_id'] },
  { tabela: 'profiles', colunas: ['user_id'] },
  { tabela: 'ptz_preflight_runs', colunas: ['user_id'] },
  { tabela: 'query_telemetry', colunas: ['user_id'] },
  { tabela: 'recognition_logs', colunas: ['user_id'] },
  { tabela: 'registered_persons', colunas: ['user_id'] },
  { tabela: 'registered_plates', colunas: ['user_id'] },
  { tabela: 'rtsp_preview_sessions', colunas: ['user_id'] },
  { tabela: 'rules', colunas: ['user_id'] },
  { tabela: 'site_plans', colunas: ['user_id'] },
  { tabela: 'test_mode_sessions', colunas: ['created_by', 'user_id'] },
  { tabela: 'test_mode_suppressions', colunas: ['user_id'] },
  { tabela: 'user_capability_grants', colunas: ['user_id'] },
  { tabela: 'user_filter_preferences', colunas: ['user_id'] },
  { tabela: 'user_roles', colunas: ['user_id'] },
  { tabela: 'vehicles', colunas: ['user_id'] },
  { tabela: 'wizard_telemetry', colunas: ['user_id'] },
  { tabela: 'zone_events', colunas: ['user_id'] },
] as const;

/** Nomes das tabelas, para conferência rápida. */
export const NOMES_DAS_TABELAS: readonly string[] = TABELAS_DO_TITULAR.map((t) => t.tabela);

/**
 * Filtro `or` do PostgREST para as colunas de dono de uma tabela.
 * Uma coluna devolve `null` — o chamador usa `.eq()`, que é mais direto.
 */
export function filtroDeDono(t: TabelaDoTitular, userId: string): string | null {
  if (t.colunas.length <= 1) return null;
  return t.colunas.map((c) => `${c}.eq.${userId}`).join(',');
}
