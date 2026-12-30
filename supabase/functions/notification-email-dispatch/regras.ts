/**
 * Regras puras da leitura da fila de e-mail (E058) — separadas para poder
 * testar sem subir a edge.
 */

/** Pendencia mais velha que isso nao ajuda mais: vira `skipped`. */
export const IDADE_MAXIMA_H = 24;

/** Uma pendencia velha demais nao deve ser enviada: vira `skipped`. */
export function vencida(createdAt: string, agora: Date = new Date()): boolean {
  const t = Date.parse(createdAt);
  if (!Number.isFinite(t)) return true;
  return agora.getTime() - t > IDADE_MAXIMA_H * 3600_000;
}

/** Destinatario aproveitavel? Registro de fila com e-mail invalido e `failed`. */
export function destinatarioValido(destino: unknown): destino is string {
  return typeof destino === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(destino.trim());
}
