/**
 * Onda 127 — leitura de `collab_entries`/`collab_matches` para a tela.
 *
 * A placa nunca volta do banco: o que é gravado é `plate_hash = HMAC(chave da
 * rede, placa canônica)`. Esta camada traduz o que a tela pode dizer sem
 * transformar a rede em oráculo de placas (ver
 * `.lovable/memory/features/collab-plate-network.md`).
 */

export const ENTRY_SEVERITY_LABEL: Record<number, string> = {
  2: 'Baixa',
  3: 'Média',
  4: 'Alta',
  5: 'Crítica',
};

export const entrySeverityLabel = (severity: number): string =>
  ENTRY_SEVERITY_LABEL[severity] ?? `Nível ${severity}`;

/**
 * Motivo das recusas de `share_collab_plate`. São os mesmos textos do banco —
 * traduzir aqui evita que a tela invente autoridade sobre a rotina.
 */
const REJECTION_MESSAGE: Record<string, string> = {
  invalid_plate: 'Placa inválida: use os 7 caracteres da placa, sem espaços nem hífen.',
  member_not_active:
    'Sua organização não está ativa nesta rede (convite pendente ou participação suspensa).',
  severity_out_of_range: 'A severidade precisa ficar entre 2 (baixa) e 5 (crítica).',
  ttl_out_of_range: 'A validade precisa ficar entre 1 e 180 dias.',
  quota_exceeded: 'Sua organização atingiu o limite de 5.000 placas compartilhadas ativas.',
  missing_reason: 'Escreva o motivo do compartilhamento — a rede audita cada envio.',
  not_authorized: 'Sua sessão não tem acesso a esta organização.',
  edge_unavailable: 'Não foi possível falar com o serviço de compartilhamento. Tente de novo.',
};

export const describeShareRejection = (rejection: string | null | undefined): string =>
  (rejection && REJECTION_MESSAGE[rejection]) ||
  'O compartilhamento foi recusado pela rotina da rede.';

export interface SharedEntryRow {
  id: string;
  severity: number;
  reason: string;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
}

export type EntryState = 'active' | 'revoked' | 'expired';

/** Estado é derivado do relógio da tela; `expires_at` vencido não é "ativa". */
export function entryState(entry: SharedEntryRow, now: Date = new Date()): EntryState {
  if (entry.revoked_at) return 'revoked';
  return new Date(entry.expires_at).getTime() <= now.getTime() ? 'expired' : 'active';
}

export const ENTRY_STATE_LABEL: Record<EntryState, string> = {
  active: 'Ativa',
  revoked: 'Revogada',
  expired: 'Expirada',
};

/** Quantas entradas ainda contam para a cota (`maxActiveEntriesPerOrg`). */
export function countActiveEntries(entries: SharedEntryRow[], now: Date = new Date()): number {
  return entries.filter((entry) => entryState(entry, now) === 'active').length;
}

/** "3 dias", "5 horas", "12 minutos" — sem datas absolutas para não confundir fuso. */
export function describeRemaining(expiresAt: string, now: Date = new Date()): string {
  const ms = new Date(expiresAt).getTime() - now.getTime();
  if (ms <= 0) return 'já expirou';
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours} h`;
  return `${Math.floor(hours / 24)} dias`;
}
