// N-187: politica de retry de webhook.
//
// docs/WEBHOOKS.md:81-96 especifica 5 tentativas com espera de 1m, 5m, 15m e
// 1h. O envio vivia so dentro do request de `send-alert-notification`, que nao
// tem como dormir uma hora, entao a falha era descartada. Aqui ficam a tabela
// de espera puras — o agendamento e o reenvio vivem em `_shared/webhookRetryFila.ts`
// e na edge `webhook-retry`.

/** Espera entre tentativas, em minutos: 1m, 5m, 15m, 1h. */
export const ESPERAS_RETRY_MINUTOS = [1, 5, 15, 60] as const;

/** Total de tentativas = a original + as 4 de retry. */
export const MAX_TENTATIVAS = ESPERAS_RETRY_MINUTOS.length + 1;

export const HEADER_TENTATIVA = 'X-Visao-Delivery-Attempt';

/**
 * Status HTTP que merecem nova tentativa: falha transitoria da receptora ou
 * do caminho ate ela. 4xx (exceto 408 e 429) significa que o payload ou a
 * credencial estao errados — repetir nao resolve e so gera ruido.
 */
export function statusJustificaRetry(httpStatus: number): boolean {
  if (httpStatus === 408 || httpStatus === 429) return true;
  return httpStatus >= 500;
}

/**
 * Decide se a entrega entra na fila.
 *
 * - `error` (timeout/erro de rede): sim, o destino pode estar de volta logo.
 * - `rejected_by_target` com 5xx/408/429: sim.
 * - `rejected_by_target` com 4xx: nao.
 * - `delivered` / `refused`: nao (refused e barrado pelo proprio sistema).
 */
export function justificaRetry(args: {
  status: 'delivered' | 'rejected_by_target' | 'refused' | 'error';
  httpStatus?: number | null;
  tentativa: number;
}): boolean {
  if (args.tentativa >= MAX_TENTATIVAS) return false;
  if (args.status === 'error') return true;
  if (args.status === 'rejected_by_target') {
    return statusJustificaRetry(args.httpStatus ?? 0);
  }
  return false;
}

/** Momento da proxima tentativa a partir de agora. `tentativa` e 1-based. */
export function proximaTentativaEm(tentativa: number, agora: Date = new Date()): Date {
  const indice = Math.min(Math.max(tentativa, 1), ESPERAS_RETRY_MINUTOS.length) - 1;
  const minutos = ESPERAS_RETRY_MINUTOS[indice] ?? 60;
  return new Date(agora.getTime() + minutos * 60_000);
}
