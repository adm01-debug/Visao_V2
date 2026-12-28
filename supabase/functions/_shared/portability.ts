/**
 * O que a pessoa leva ao pedir a cópia dos próprios dados (LGPD, art. 18): só o que é DELA.
 *
 * A conta guarda também dado de outras pessoas e do sistema: rosto, placa, reconhecimento,
 * destinatário de aviso, endereço de câmera, chave de equipamento. Nada disso sai. Por isso a
 * lista é de colunas permitidas, uma a uma: tabela ou coluna nova só entra se alguém a puser aqui.
 */
export interface DadosDaPessoa {
  /** Nome em `public`. O dono é sempre `user_id`. */
  tabela: string;
  /** Colunas que saem. */
  colunas: readonly string[];
}

/** Teto de linhas por tabela. */
export const LIMITE_POR_TABELA = 1000;

export const DADOS_DA_PESSOA: readonly DadosDaPessoa[] = [
  { tabela: 'profiles', colunas: ['full_name', 'created_at', 'updated_at'] },
  { tabela: 'user_roles', colunas: ['role', 'created_at'] },
  { tabela: 'organization_members', colunas: ['role', 'created_at'] },
  {
    tabela: 'user_capability_grants',
    colunas: ['capability', 'effect', 'expires_at', 'revoked_at', 'created_at'],
  },
  {
    tabela: 'notification_configs',
    colunas: [
      'name',
      'enabled',
      'channels',
      'severity_filter',
      'cooldown_minutes',
      'schedule_enabled',
      'schedule_start_time',
      'schedule_end_time',
      'schedule_days',
      'created_at',
    ],
  },
  { tabela: 'collab_notification_silences', colunas: ['silenced_kinds', 'silenced_until'] },
  {
    tabela: 'productivity_metric_preferences',
    colunas: ['event_types', 'window_start', 'window_end', 'weekdays', 'severities', 'created_at'],
  },
  {
    tabela: 'panic_events',
    colunas: [
      'user_name',
      'user_email',
      'user_phone',
      'latitude',
      'longitude',
      'location_address',
      'resolved',
      'resolved_at',
      'created_at',
    ],
  },
] as const;
