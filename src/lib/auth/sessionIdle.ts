/**
 * Regra de expiração de sessão por inatividade (N-157).
 *
 * Antes existia `sessionManager.ts`, removido sem substituto: `VITE_SESSION_TIMEOUT`
 * ficou declarado no ambiente e sem uso, então um posto de vigilância aberto
 * ficava logado para sempre. A regra mora aqui, pura, para ser testada sem DOM.
 */

/** Teto de espera do `beforeunload` síncrono não existe; 0 desliga a regra. */
export const DEFAULT_SESSION_IDLE_MINUTES = 30;

/** Atividade que renova o prazo: teclado, mouse, toque e rolagem. */
export const IDLE_ACTIVITY_EVENTS = [
  'mousedown',
  'keydown',
  'touchstart',
  'scroll',
  'pointerdown',
] as const;

/**
 * Lê `VITE_SESSION_TIMEOUT` em **minutos**. Valor ausente, não numérico ou
 * menor que 1 desliga a regra (devolve 0) em vez de derrubar a sessão de imediato.
 */
export function parseIdleTimeoutMinutes(raw: string | undefined | null): number {
  if (raw === null || raw === undefined || raw.trim() === '') return 0;
  const minutes = Number(raw);
  if (!Number.isFinite(minutes) || minutes <= 0) return 0;
  return Math.min(Math.max(Math.round(minutes), 1), 24 * 60);
}

/**
 * Minutos restantes até a sessão expirar. Negativo = já expirou; `Infinity`
 * quando a regra está desligada (timeout 0), para nunca avisar falso.
 */
export function idleMinutesLeft(
  lastActivityAt: number,
  now: number,
  timeoutMinutes: number
): number {
  if (!Number.isFinite(timeoutMinutes) || timeoutMinutes <= 0) return Infinity;
  const elapsedMinutes = (now - lastActivityAt) / 60_000;
  return timeoutMinutes - elapsedMinutes;
}

/**
 * Aviso de `warningMinutes` antes do fim, para o operador ter chance de
 * continuar. `false` quando a regra está desligada ou quando o prazo é tão
 * curto que o aviso cairia antes do primeiro minuto útei.
 */
export function shouldWarnIdle(
  lastActivityAt: number,
  now: number,
  timeoutMinutes: number,
  warningMinutes: number
): boolean {
  if (timeoutMinutes <= 0) return false;
  const left = idleMinutesLeft(lastActivityAt, now, timeoutMinutes);
  if (left <= 0) return false;
  return left <= Math.min(warningMinutes, timeoutMinutes);
}

/** Texto de contagem regressiva: `4:32`, `0:09`, `12` (sem minutos) → `0:12`. */
export function formatIdleCountdown(secondsLeft: number): string {
  const safe = Math.max(0, Math.floor(secondsLeft));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return minutes + ':' + String(seconds).padStart(2, '0');
}
