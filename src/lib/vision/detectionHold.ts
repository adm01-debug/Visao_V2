/**
 * Hold da ultima deteccao com marca de idade (N-114).
 *
 * O overlay some quando a inferencia atrasa, producindo piscada. Segurar a
 * ultima leitura e melhor UX — desde que a idade apareca, senao vira leitura
 * fantasma. Este modulo e puro: recebe a lista nova e o instante, devolve a
 * lista a desenhar e a idade de cada item.
 */

export interface DeteccaoSustentada<T> {
  /** Item que estava na lista nova. */
  leitura: T;
  /** Idade em ms: 0 quando veio da ultima lista recebida. */
  idadeMs: number;
  /** True quando a deteccao e de um ciclo anterior (hold). */
  sustentada: boolean;
}

export const HOLD_MAX_PADRAO_MS = 5_000;

/**
 * Mantem a ultima lista recebida viva ate `holdMaxMs`.
 *
 * @param anterior  lista do ciclo anterior (vazia se nunca houve leitura)
 * @param nova      lista do ciclo atual — `null` significa "ainda nao chegou resposta"
 * @param desdeMs   instante em que `anterior` foi recebida
 * @param agoraMs   instante atual
 */
export function sustentarDeteccoes<T>(
  anterior: T[],
  nova: T[] | null,
  desdeMs: number,
  agoraMs: number,
  holdMaxMs: number = HOLD_MAX_PADRAO_MS
): DeteccaoSustentada<T>[] {
  if (nova && nova.length > 0) {
    return nova.map((leitura) => ({ leitura, idadeMs: 0, sustentada: false }));
  }

  if (!anterior || anterior.length === 0) return [];

  const idadeMs = Math.max(0, agoraMs - desdeMs);
  if (idadeMs > holdMaxMs) return [];

  return anterior.map((leitura) => ({ leitura, idadeMs, sustentada: true }));
}

/** Idade legivel para o rotulo: "<1s", "3s", "1m 5s". */
export function rotuloIdade(idadeMs: number): string {
  const seg = Math.max(0, Math.round(idadeMs / 1000));
  if (seg < 1) return '<1s';
  if (seg < 60) return `${seg}s`;
  const min = Math.floor(seg / 60);
  const resto = seg % 60;
  return resto === 0 ? `${min}m` : `${min}m ${resto}s`;
}

/** Opacidade decrescente conforme a leitura envelhece: nunca abaixo de 0.35. */
export function opacidadeDaIdade(idadeMs: number, holdMaxMs: number = HOLD_MAX_PADRAO_MS): number {
  if (idadeMs <= 0) return 1;
  const fracao = Math.min(1, idadeMs / Math.max(1, holdMaxMs));
  return Math.max(0.35, 1 - fracao * 0.65);
}
