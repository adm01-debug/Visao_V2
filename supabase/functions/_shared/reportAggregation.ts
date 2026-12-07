/**
 * Agregacoes do relatorio diario (N-056, `tmpl_report_v1`).
 *
 * A edge so coleta as colunas cruas; a conta e o texto saem daqui, para poder
 * testar a regra sem rede nem banco. Regras que o painel ja usa:
 * - camera `online` conta como disponivel; qualquer outro estado (inclusive
 *   `unknown`) conta como fora;
 * - despacho `delivered` conta como enviado; `failed` como falha; o resto
 *   (`pending`, `claimed`) como fila;
 * - alerta sem severidade reconhecida cai em `medium`, igual ao template.
 */

const JANELA_PADRAO_HORAS = 24;
const JANELA_MINIMA_HORAS = 1;
const JANELA_MAXIMA_HORAS = 168;

export function normalizarJanela(valor: unknown): number {
  if (valor === null || valor === undefined || valor === '') return JANELA_PADRAO_HORAS;
  const bruto = Number(valor);
  if (!Number.isFinite(bruto)) return JANELA_PADRAO_HORAS;
  return Math.min(JANELA_MAXIMA_HORAS, Math.max(JANELA_MINIMA_HORAS, Math.trunc(bruto)));
}

export function rotuloPeriodo(janelaHoras: number): string {
  return janelaHoras === 24 ? 'ultimas 24 horas' : `ultimas ${janelaHoras} horas`;
}

export interface ResumoCameras {
  total: number;
  online: number;
  offline: number;
}

export function resumirCameras(statuses: readonly unknown[]): ResumoCameras {
  const total = statuses.length;
  const online = statuses.filter(
    (status) => String(status ?? '').toLowerCase() === 'online'
  ).length;
  return { total, online, offline: total - online };
}

export interface ResumoEntregas {
  sent: number;
  failed: number;
  pending: number;
}

export function resumirEntregas(statuses: readonly unknown[]): ResumoEntregas {
  const balde: ResumoEntregas = { sent: 0, failed: 0, pending: 0 };
  for (const status of statuses) {
    const chave = String(status ?? '').toLowerCase();
    if (chave === 'delivered') balde.sent += 1;
    else if (chave === 'failed') balde.failed += 1;
    else balde.pending += 1;
  }
  return balde;
}

export interface ResumoAlertas {
  total: number;
  bySeverity: Record<string, number>;
}

export function resumirAlertas(severidades: readonly unknown[]): ResumoAlertas {
  const bySeverity: Record<string, number> = {};
  for (const severidade of severidades) {
    const chave = String(severidade ?? 'medium').toLowerCase() || 'medium';
    bySeverity[chave] = (bySeverity[chave] ?? 0) + 1;
  }
  return { total: severidades.length, bySeverity };
}

/** Destaques que valem a pena ir no topo do e-mail; vazio = nada urgente. */
export function destaquesDoRelatorio(input: {
  cameras: ResumoCameras;
  entregas: ResumoEntregas;
}): string[] {
  const destaques: string[] = [];
  if (input.cameras.offline > 0) {
    destaques.push(`${input.cameras.offline} camera(s) fora do ar neste momento`);
  }
  if (input.entregas.failed > 0) {
    destaques.push(`${input.entregas.failed} entrega(s) de central falharam na janela`);
  }
  if (input.entregas.pending > 0) {
    destaques.push(`${input.entregas.pending} evento(s) de central ainda na fila`);
  }
  return destaques;
}
