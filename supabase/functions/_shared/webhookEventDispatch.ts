// N-185: entrega de um evento de webhook para os destinos do usuário.
//
// O envio em si continua em `send-alert-notification` (assinatura HMAC,
// historico em `webhook_deliveries`, fila `webhook_retry_queue`). Este modulo
// so resolve QUEM recebe e monta a chamada, para que o despacho por cron
// (`webhook-events-dispatch`) e qualquer emissor futuro compartilhem a regra.

/** Cliente mínimo: só leitura de `notification_configs` é usada. */
export interface ClienteDeConfiguracoes {
  from: (tabela: string) => {
    select: (colunas: string) => {
      eq: (
        coluna: string,
        valor: string
      ) => {
        eq: (
          coluna: string,
          valor: string | boolean
        ) => PromiseLike<{ data: unknown[] | null; error: unknown }>;
      };
    };
  };
}

interface LinhaDeConfig {
  channels?: string[] | null;
  webhook_urls?: string[] | null;
  enabled?: boolean | null;
}

/**
 * URLs de webhook habilitadas para o usuário. Só configuração `enabled` com o
 * canal `webhook` ligado conta: cadastrar a URL sem ligar o canal não deve
 * mandar evento nenhum.
 */
export async function webhooksDoUsuario(
  cliente: ClienteDeConfiguracoes,
  userId: string
): Promise<string[]> {
  const { data } = await cliente
    .from('notification_configs')
    .select('webhook_urls, channels, enabled')
    .eq('user_id', userId)
    .eq('enabled', true);

  const urls = new Set<string>();
  for (const linha of (data ?? []) as LinhaDeConfig[]) {
    // O filtro de `enabled` também é feito no banco; repetir aqui impede que
    // um cliente sem `.eq('enabled', true)` devolva configuração desligada.
    if (linha.enabled === false) continue;
    if (!(linha.channels ?? []).includes('webhook')) continue;
    for (const url of linha.webhook_urls ?? []) {
      if (typeof url === 'string' && url.length > 0) urls.add(url);
    }
  }
  return [...urls];
}

/** Corpo aceito por `send-alert-notification` para um evento não-alerta. */
export function corpoDaNotificacao(args: {
  event: string;
  envelope: { timestamp?: string; data?: Record<string, unknown> };
  webhookUrls: string[];
}): Record<string, unknown> {
  const dados = args.envelope.data ?? {};
  const identificador =
    dados.logId ?? dados.zoneEventId ?? dados.cameraId ?? dados.recordingId ?? args.event;
  return {
    // `alertId` é obrigatório no schema da edge e serve de chave de
    // idempotência; eventos que não vêm de alerta usam o id do próprio evento.
    alertId: `evt-${String(identificador)}-${args.event}`,
    event: args.event,
    payload: dados,
    type: String(dados.type ?? args.event),
    severity: String(dados.severity ?? 'low'),
    message: String(dados.message ?? `Evento ${args.event}`),
    cameraName: String(dados.cameraName ?? 'Câmera'),
    timestamp: args.envelope.timestamp ?? new Date().toISOString(),
    channels: ['webhook'],
    recipients: { webhookUrls: args.webhookUrls },
  };
}

/**
 * Entrega o evento. Retorna `false` quando não há destino ou quando a edge
 * recusa — quem chama decide se registra o cursor mesmo assim.
 */
export async function enviarWebhookDeEvento(
  cliente: ClienteDeConfiguracoes,
  args: {
    event: string;
    userId: string | null;
    envelope: { timestamp?: string; data?: Record<string, unknown> };
    supabaseUrl?: string;
    serviceKey?: string;
    fetchImpl?: typeof fetch;
  }
): Promise<boolean> {
  if (!args.userId) return false;
  const urls = await webhooksDoUsuario(cliente, args.userId);
  if (urls.length === 0) return false;

  const base = args.supabaseUrl ?? Deno.env.get('SUPABASE_URL') ?? '';
  const chave = args.serviceKey ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!base || !chave) return false;

  const enviar = args.fetchImpl ?? fetch;
  try {
    const resposta = await enviar(`${base}/functions/v1/send-alert-notification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${chave}`,
      },
      body: JSON.stringify(
        corpoDaNotificacao({ event: args.event, envelope: args.envelope, webhookUrls: urls })
      ),
    });
    return resposta.ok;
  } catch {
    return false;
  }
}
