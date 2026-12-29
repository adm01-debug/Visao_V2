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

/**
 * E061 — fechamento mensal. A janela e o mes civil anterior inteiro no horario
 * de Brasilia (UTC-3, sem horario de verao desde 2019), do primeiro dia 00:00
 * ate o ultimo dia 23:59:59.999. Como o corte e feito em UTC-3, virar o mes em
 * Brasilia virar o mes no banco nao muda nada.
 */
export const FUSO_BRASILIA_MS = -3 * 3600_000;

const MESES = [
  'janeiro',
  'fevereiro',
  'marco',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

export interface PeriodoMensal {
  /** Primeiro instante do mes, em ISO/UTC. */
  desdeIso: string;
  /** Ultimo instante do mes (inclusive), em ISO/UTC. */
  ateIso: string;
  /** Primeiro instante do mes anterior ao fechado, em ISO/UTC. */
  comparacaoDesdeIso: string;
  comparacaoAteIso: string;
  /** "novembro de 2026" */
  rotulo: string;
  /** Ano e mes do fechamento, para conferencia: "2026-11". */
  referencia: string;
}

/** Mes civil anterior a `agora`, no calendario de Brasilia. */
export function periodoMensalAnterior(agora: Date): PeriodoMensal {
  const local = new Date(agora.getTime() + FUSO_BRASILIA_MS);
  const ano = local.getUTCFullYear();
  const mes = local.getUTCMonth();
  // `Date.UTC(ano, mes, 1)` aceita mes negativo e ano menor que 100 de forma
  // correta: o mes -1 vira dezembro do ano anterior.
  const inicioFechado = Date.UTC(ano, mes - 1, 1);
  const inicioSeguinte = Date.UTC(ano, mes, 1);
  const inicioComparacao = Date.UTC(ano, mes - 2, 1);
  const emIso = (utcMeiaNoite: number) =>
    new Date(utcMeiaNoite - FUSO_BRASILIA_MS).toISOString();
  const fechado = new Date(inicioFechado);
  return {
    desdeIso: emIso(inicioFechado),
    ateIso: new Date(inicioSeguinte - FUSO_BRASILIA_MS - 1).toISOString(),
    comparacaoDesdeIso: emIso(inicioComparacao),
    comparacaoAteIso: new Date(inicioFechado - FUSO_BRASILIA_MS - 1).toISOString(),
    rotulo: `${MESES[fechado.getUTCMonth()]} de ${fechado.getUTCFullYear()}`,
    referencia: `${fechado.getUTCFullYear()}-${String(fechado.getUTCMonth() + 1).padStart(2, '0')}`,
  };
}

/** "mensal" no corpo pede fechamento do mes anterior; o resto segue a janela em horas. */
export function pedePeriodoMensal(valor: unknown): boolean {
  return typeof valor === 'string' && valor.trim().toLowerCase() === 'mensal';
}

/** Variacao percentual arredondada; sem base no mes anterior, nao inventa numero. */
export function variacaoPercentual(atual: number, anterior: number): number | null {
  if (!Number.isFinite(atual) || !Number.isFinite(anterior) || anterior <= 0) return null;
  return Math.round(((atual - anterior) / anterior) * 1000) / 10;
}

/** Resultado de uma contagem no banco: numero ou falha explicita. */
export type Contagem = { disponivel: true; valor: number } | { disponivel: false; erro: string };

export function contagemIndisponivel(motivo: string): Contagem {
  return { disponivel: false, erro: motivo || 'erro de leitura' };
}

/** Rotulo usado no e-mail quando a contagem falhou: nunca vira zero. */
export const CONTAGEM_INDISPONIVEL = 'nao foi possivel ler';

export function rotuloContagem(contagem: Contagem): string {
  return contagem.disponivel ? String(contagem.valor) : CONTAGEM_INDISPONIVEL;
}

export function valorContagem(contagem: Contagem): number | null {
  return contagem.disponivel ? contagem.valor : null;
}

/**
 * Soma contagens exatas (uma por grupo). Se qualquer grupo falhar, o total
 * tambem fica indisponivel: somar os que abriram esconderia o pedaco que nao
 * foi lido.
 */
export function totalDasContagens(contagens: readonly Contagem[]): Contagem {
  const falha = contagens.find((c) => !c.disponivel);
  if (falha && !falha.disponivel) return contagemIndisponivel(falha.erro);
  return {
    disponivel: true,
    valor: contagens.reduce((soma, c) => soma + (c.disponivel ? c.valor : 0), 0),
  };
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
