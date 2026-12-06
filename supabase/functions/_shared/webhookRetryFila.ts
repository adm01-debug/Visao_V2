// N-187: enfileirar entregas que falharam para reenvio com backoff.
//
// Separado da politica pura (`webhookRetry.ts`) para que a decisao de retry
// tenha teste sem banco.

import {
  HEADER_TENTATIVA,
  justificaRetry,
  MAX_TENTATIVAS,
  proximaTentativaEm,
} from './webhookRetry.ts';
import type { RegistroDeEntrega } from './webhookDeliveryLog.ts';

export interface ItemFilaRetry {
  webhook_url: string;
  event: string;
  payload: string;
  assinatura: string | null;
  alert_id: string | null;
  trace_id: string | null;
  tentativa: number;
  proxima_tentativa_em: string;
  ultimo_status: number | null;
  ultimo_erro: string | null;
}

/**
 * Converte os registros da primeira tentativa em itens de fila.
 *
 * `payload` e o corpo exato enviado e `assinatura` o HMAC dele: o reenvio
 * repete os mesmos bytes, entao a assinatura continua valida e a receptora
 * pode deduplicar pelo trace.
 */
export function montarItensDeRetry(args: {
  registros: RegistroDeEntrega[];
  payload: string;
  assinatura: string | null;
  agora?: Date;
}): ItemFilaRetry[] {
  const agora = args.agora ?? new Date();
  const itens: ItemFilaRetry[] = [];
  for (const registro of args.registros) {
    // `refused` nunca chegou a sair; `delivered` nao precisa repetir.
    if (registro.status === 'delivered' || registro.status === 'refused') continue;
    const tentativa = 1;
    if (!justificaRetry({ status: registro.status, httpStatus: registro.http_status, tentativa })) {
      continue;
    }
    itens.push({
      webhook_url: registro.webhook_url,
      event: registro.event,
      payload: args.payload,
      assinatura: args.assinatura,
      alert_id: registro.alert_id,
      trace_id: registro.trace_id,
      tentativa,
      proxima_tentativa_em: proximaTentativaEm(tentativa, agora).toISOString(),
      ultimo_status: registro.http_status,
      ultimo_erro: registro.motivo,
    });
  }
  return itens;
}

/** Cabecalhos do reenvio, mantendo a assinatura calculada na origem. */
export function cabecalhosDeRetry(
  assinatura: string | null,
  tentativa: number
): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    ...(assinatura ? { 'X-VISAO-Signature': assinatura } : {}),
    [HEADER_TENTATIVA]: String(tentativa),
  };
}

export { MAX_TENTATIVAS };
