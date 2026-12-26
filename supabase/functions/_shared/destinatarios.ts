/**
 * E037 (N-160): quem recebe o aviso passa a ser decidido no servidor.
 *
 * Antes, `send-alert-notification` e `send-telegram` aceitavam o destinatario
 * do corpo da requisicao. Quem chamasse a edge com o proprio login podia
 * mandar e-mail para qualquer endereco, ou mandar Telegram por um bot que nao
 * e o do sistema - e, pior, o aviso saia por conta de quem chamou, nao da
 * configuracao que o dono cadastrou em Notificacoes.
 *
 * Regra agora:
 * - Chamada com `SUPABASE_SERVICE_ROLE_KEY` (regras, saude de camera, cron,
 *   webhook): contrato antigo, o corpo manda. E o servidor falando com o
 *   servidor.
 * - Chamada com JWT: o corpo NAO decide destinatario. Lemos
 *   `notification_configs` (linhas do usuario com o canal ligado) e, no caso
 *   do Telegram, o chat id do `telegram_user_settings`.
 */
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

export type CanalDeAviso = 'email' | 'telegram' | 'whatsapp' | 'sms' | 'webhook' | 'push';

export interface DestinatariosDoUsuario {
  emails: string[];
  phones: string[];
  webhookUrls: string[];
  telegram: { chatId: string; botToken: string } | null;
  /** Canais que o usuario configurou de fato; o resto e ignorado. */
  canaisLigados: CanalDeAviso[];
  /** true quando o usuario nao tem nenhuma configuracao ligada. */
  semConfiguracao: boolean;
}

export function clienteDeServico(): SupabaseClient | null {
  const url = Deno.env.get('SUPABASE_URL');
  const chave = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !chave) return null;
  return createClient(url, chave, { auth: { persistSession: false } });
}

/** A requisicao veio do proprio servidor (cron, outra edge, webhook)? */
export function veioDoServidor(req: Request): boolean {
  const autorizacao = req.headers.get('Authorization') ?? '';
  const chave = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!chave || !autorizacao.startsWith('Bearer ')) return false;
  return autorizacao.slice(7).trim() === chave;
}

/** Devolve o id do usuario do JWT, ou null. */
export async function usuarioDoToken(req: Request): Promise<string | null> {
  const autorizacao = req.headers.get('Authorization') ?? '';
  if (!autorizacao.startsWith('Bearer ')) return null;
  const cliente = clienteDeServico();
  if (!cliente) return null;
  try {
    const { data, error } = await cliente.auth.getUser(autorizacao.slice(7).trim());
    if (error) return null;
    return data?.user?.id ?? null;
  } catch {
    return null;
  }
}

function semVazios(lista: unknown): string[] {
  if (!Array.isArray(lista)) return [];
  return lista.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
}

/**
 * Le a configuracao do usuario e devolve **somente** destinatarios cadastrados.
 * Lista vazia significa "nao ha para quem mandar", nunca "mande para todos".
 */
export async function destinatariosDoUsuario(userId: string): Promise<DestinatariosDoUsuario> {
  const vazio: DestinatariosDoUsuario = {
    emails: [],
    phones: [],
    webhookUrls: [],
    telegram: null,
    canaisLigados: [],
    semConfiguracao: true,
  };
  const cliente = clienteDeServico();
  if (!cliente) return vazio;

  const { data: configs } = await cliente
    .from('notification_configs')
    .select('channels, email_recipients, phone_recipients, webhook_urls')
    .eq('user_id', userId)
    .eq('enabled', true);

  if (!configs || configs.length === 0) return vazio;

  const emails = new Set<string>();
  const phones = new Set<string>();
  const webhooks = new Set<string>();
  const ligados = new Set<CanalDeAviso>();

  for (const c of configs as Array<Record<string, unknown>>) {
    for (const canal of semVazios(c.channels)) ligados.add(canal as CanalDeAviso);
    for (const e of semVazios(c.email_recipients)) emails.add(e);
    for (const p of semVazios(c.phone_recipients)) phones.add(p);
    for (const w of semVazios(c.webhook_urls)) webhooks.add(w);
  }

  let telegram: { chatId: string; botToken: string } | null = null;
  if (ligados.has('telegram')) {
    const { data } = await cliente.rpc('telegram_credential_para_envio', {
      p_user_id: userId,
    });
    const linha = Array.isArray(data) ? data[0] : data;
    if (linha?.bot_token && linha?.chat_id) {
      telegram = { botToken: String(linha.bot_token), chatId: String(linha.chat_id) };
    }
  }

  return {
    emails: [...emails],
    phones: [...phones],
    webhookUrls: [...webhooks],
    telegram,
    canaisLigados: [...ligados],
    semConfiguracao: ligados.size === 0,
  };
}
