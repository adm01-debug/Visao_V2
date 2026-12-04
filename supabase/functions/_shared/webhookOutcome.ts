/**
 * Veredito de uma rodada de entrega de webhook.
 *
 * `fetchWithTimeout` (`_shared/timeout.ts`) resolve em 4xx/5xx — só lança em
 * timeout ou erro de rede. Por isso `send-alert-notification` respondia
 * `success: true` quando a receptora devolvia 500, e também quando TODAS as
 * URLs eram descartadas pelo filtro anti-SSRF e nenhuma entrega acontecia.
 * Aqui o veredito fica em um só lugar, puro e testável.
 */

export interface VeredictoDeWebhook {
  success: boolean;
  delivered: number;
  rejected: number;
  error?: string;
}

export function vereditoDeWebhook(args: {
  /** Quantas URLs responderam 2xx. */
  entregues: number;
  /** Status não-2xx recebidos, já rotulados (ex.: `http_500`). */
  naoAceitas: readonly string[];
  /** URLs descartadas antes do envio pelo filtro de destino. */
  recusadas: readonly string[];
}): VeredictoDeWebhook {
  const { entregues, naoAceitas, recusadas } = args;
  const motivos = [...naoAceitas, ...recusadas];
  const veredito: VeredictoDeWebhook = {
    success: entregues > 0 && naoAceitas.length === 0,
    delivered: entregues,
    rejected: recusadas.length,
  };
  if (motivos.length > 0) veredito.error = motivos.join(',');
  return veredito;
}
