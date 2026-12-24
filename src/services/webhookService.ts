// N-188 — histórico de entregas de webhook.
//
// docs/WEBHOOKS.md:152-169 documentava `webhookService.getLogs(webhookId, opts)`
// apontando para `api.visao.app/webhooks/test` (sem esquema de propósito: o
// host não existe e não pode entrar na allowlist de CSP)
// (a API pública real é a edge `public-api`). Aqui o serviço fala com o
// Supabase de verdade: lê `webhook_deliveries` e chama a edge `webhook-test`.
//
// A tabela não guarda id de webhook: a configuração de destino é uma lista de
// URLs em `notification_configs.webhook_urls`, não uma entidade com id. Então
// `getLogs` filtra pela URL informada — o parâmetro `webhookId` do doc passa a
// ser a URL de destino, que é o que identifica a entrega na prática.

import { supabase } from '@/integrations/supabase/client';

export type StatusEntrega = 'delivered' | 'rejected_by_target' | 'refused' | 'error';

export interface EntregaDeWebhook {
  id: string;
  webhookUrl: string;
  event: string;
  status: StatusEntrega;
  httpStatus: number | null;
  motivo: string | null;
  assinado: boolean;
  alertId: string | null;
  traceId: string | null;
  duracaoMs: number | null;
  createdAt: string;
}

export interface OpcoesDeLog {
  limit?: number;
  status?: StatusEntrega;
  desde?: string;
}

export const LIMITE_PADRAO = 50;
export const LIMITE_MAXIMO = 200;

/** Normaliza o limite: inteiro, entre 1 e LIMITE_MAXIMO, com padrão seguro. */
export function normalizarLimite(valor?: number): number {
  if (valor === undefined || !Number.isFinite(valor)) return LIMITE_PADRAO;
  const inteiro = Math.floor(valor);
  if (inteiro < 1) return 1;
  return Math.min(inteiro, LIMITE_MAXIMO);
}

/** Só http(s): o que não for URL de webhook nunca chegou a sair do sistema. */
export function urlDeWebhookValida(valor: string): boolean {
  try {
    const url = new URL(valor.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Rótulo curto para a UI: host + início do caminho, sem credenciais. */
export function rotuloDoWebhook(valor: string): string {
  try {
    const url = new URL(valor.trim());
    return `${url.host}${url.pathname}`.slice(0, 60);
  } catch {
    return valor.slice(0, 60);
  }
}

const TRADUCAO_STATUS: Record<StatusEntrega, string> = {
  delivered: 'Entregue',
  rejected_by_target: 'Recusado pelo destino',
  refused: 'Bloqueado pelo sistema',
  error: 'Falha de rede',
};

export function descreverStatus(status: StatusEntrega): string {
  return TRADUCAO_STATUS[status] ?? status;
}

/**
 * Histórico de entregas, mais recente primeiro.
 * `webhookId` é a URL de destino (ver cabeçalho do arquivo).
 */
export async function getLogs(
  webhookUrl: string,
  opcoes: OpcoesDeLog = {}
): Promise<EntregaDeWebhook[]> {
  let consulta = supabase
    .from('webhook_deliveries')
    .select('*')
    .eq('webhook_url', webhookUrl.trim())
    .order('created_at', { ascending: false })
    .limit(normalizarLimite(opcoes.limit));

  if (opcoes.status) consulta = consulta.eq('status', opcoes.status);
  if (opcoes.desde) consulta = consulta.gte('created_at', opcoes.desde);

  const { data, error } = await consulta;
  if (error) throw new Error(error.message);
  return (data ?? []).map((linha) => ({
    id: linha.id,
    webhookUrl: linha.webhook_url,
    event: linha.event,
    status: linha.status as StatusEntrega,
    httpStatus: linha.http_status,
    motivo: linha.motivo,
    assinado: linha.assinado,
    alertId: linha.alert_id,
    traceId: linha.trace_id,
    duracaoMs: linha.duracao_ms,
    createdAt: linha.created_at,
  }));
}

export interface ResultadoDoTeste {
  success: boolean;
  status: StatusEntrega;
  httpStatus: number | null;
  duracaoMs: number;
  assinado: boolean;
  urlRedigida: string;
  resposta: string | null;
  error: string | null;
  aviso?: string;
}

/** Dispara um evento de teste real para a URL informada (edge `webhook-test`). */
export async function testarWebhook(
  url: string,
  event: 'ping' | 'alert.created' = 'ping'
): Promise<ResultadoDoTeste> {
  if (!urlDeWebhookValida(url)) {
    throw new Error('Informe uma URL http(s) válida.');
  }
  const { data, error } = await supabase.functions.invoke('webhook-test', {
    body: { url: url.trim(), event },
  });
  // A edge responde 502 quando a receptora recusa; o corpo ainda traz o
  // relatório completo, que é mais útil que a mensagem genérica do cliente.
  if (error && !data) throw new Error(error.message);
  return data as ResultadoDoTeste;
}

export const webhookService = { getLogs, testarWebhook };

export default webhookService;
