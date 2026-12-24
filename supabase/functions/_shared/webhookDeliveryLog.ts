// N-188: registro do historico de entregas de webhook.
//
// docs/WEBHOOKS.md:152-169 documentava `webhookService.getLogs(...)`, mas nao
// existia tabela nem gravacao: o laco de webhook em `send-alert-notification`
// so contava os status em memoria e os descartava. Aqui a entrega vira linha em
// `public.webhook_deliveries`, que e o que o `getLogs` do cliente le.
//
// A URL e sempre gravada redigida (`redactWebhookUrl`): o token do webhook e a
// credencial de escrita no canal de destino.

import { redactWebhookUrl } from './redactWebhookUrl.ts';

export type StatusEntrega = 'delivered' | 'rejected_by_target' | 'refused' | 'error';

export interface RegistroDeEntrega {
  webhook_url: string;
  event: string;
  status: StatusEntrega;
  http_status: number | null;
  motivo: string | null;
  assinado: boolean;
  alert_id: string | null;
  trace_id: string | null;
  duracao_ms: number | null;
}

/** Linha pronta para inserir, com a URL ja sem credenciais. */
export function montarRegistroDeEntrega(args: {
  url: string;
  event: string;
  status: StatusEntrega;
  httpStatus?: number | null;
  motivo?: string | null;
  assinado?: boolean;
  alertId?: string | null;
  traceId?: string | null;
  duracaoMs?: number | null;
}): RegistroDeEntrega {
  return {
    webhook_url: String(redactWebhookUrl(args.url)),
    event: args.event,
    status: args.status,
    http_status: args.httpStatus ?? null,
    motivo: args.motivo ?? null,
    assinado: args.assinado ?? false,
    alert_id: args.alertId ?? null,
    trace_id: args.traceId ?? null,
    duracao_ms: args.duracaoMs ?? null,
  };
}

/** Traduz o status HTTP da receptora no veredito gravado. */
export function statusDaResposta(ok: boolean, httpStatus: number): StatusEntrega {
  if (ok) return 'delivered';
  // 4xx/5xx: a receptora existiu e recusou — diferente de URL barrada pelo
  // proprio sistema, que e 'refused'.
  return httpStatus > 0 ? 'rejected_by_target' : 'error';
}

/**
 * Grava as entregas. Nunca lanca: um erro de log nao pode derrubar o envio do
 * alerta, que ja aconteceu de fato.
 */
export async function gravarEntregasDeWebhook(
  // Cliente Supabase tipado como mínimo: so `.from().insert()` é usado.
  cliente: {
    from: (tabela: string) => {
      // PostgrestFilterBuilder: entaoavel, nao um Promise completo.
      insert: (linhas: unknown) => PromiseLike<{ error: unknown }>;
    };
  },
  registros: RegistroDeEntrega[]
): Promise<{ gravados: number; erro: string | null }> {
  if (registros.length === 0) return { gravados: 0, erro: null };
  try {
    const { error } = await cliente.from('webhook_deliveries').insert(registros);
    if (error) {
      const msg =
        typeof error === 'object' && error && 'message' in error
          ? String((error as { message: unknown }).message)
          : String(error);
      return { gravados: 0, erro: msg };
    }
    return { gravados: registros.length, erro: null };
  } catch (err) {
    return { gravados: 0, erro: err instanceof Error ? err.message : String(err) };
  }
}
