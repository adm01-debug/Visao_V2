/**
 * N-052 (E057) — de quem e o chat que falou com o bot.
 *
 * Antes desta camada o bot so conhecia `TELEGRAM_CHAT_ID` do servidor: um bot
 * para o projeto inteiro, respondendo contagem de cameras e alertas de todos
 * os donos. Agora o chat e resolvido em `telegram_user_settings` e o token vem
 * de `telegram_credential_para_envio` do dono; a variavel do projeto continua
 * valendo como alternativa para instalacao sem usuario.
 */

/** Interface minima para nao amarrar os testes ao cliente do Supabase. */
export interface ClienteDeDono {
  from(tabela: string): {
    select(colunas: string): {
      eq(
        coluna: string,
        valor: string
      ): {
        maybeSingle(): PromiseLike<{
          data: Record<string, unknown> | null;
          error: { message: string } | null;
        }>;
      };
    };
  };
  // deno-lint-ignore no-explicit-any
  rpc(fn: string, args: Record<string, unknown>): any;
}

export interface DonoDoChat {
  /** Dono encontrado. `null` = chat desconhecido, nao responder nada. */
  userId: string | null;
  chatId: string;
  /** Bot que recebeu o update (`<botId>:<token>`). */
  token: string | null;
  /** Como o dono e o token foram descobertos — util para log e diagnostico. */
  origem: 'casa_telegram_user_settings' | 'variavel_do_projeto' | 'nenhuma';
}

/** `123456:ABC…` -> `123456`; null quando o formato nao e de token de bot. */
export function botIdDoToken(token: string | null | undefined): string | null {
  const id = (token ?? '').split(':')[0] ?? '';
  return /^\d{6,}$/.test(id) ? id : null;
}

/**
 * O bot que recebeu a chamada e o mesmo do token? Um bot conhecido em outro
 * botId nao pode falar pelo dono (evita token de um bot responder por outro).
 */
export function tokenServeParaBot(
  token: string | null | undefined,
  botId: string | null | undefined
): boolean {
  if (!token || !botId) return false;
  if (!/^\d{6,}$/.test(botId)) return false;
  return token.startsWith(`${botId}:`);
}

function tokenDeCredencial(credencial: unknown): string | null {
  const linha = Array.isArray(credencial) ? credencial[0] : credencial;
  const token = (linha as { bot_token?: unknown } | null)?.bot_token;
  return typeof token === 'string' && token.length > 0 ? token : null;
}

/**
 * Resolve o dono do chat do update.
 *
 * Ordem:
 *  1. chat cadastrado pela tela (`telegram_user_settings.chat_id`) + token do
 *     vault desse dono;
 *  2. chat do projeto (`TELEGRAM_CHAT_ID` recebido como `chatDoProjeto`) +
 *     token do projeto (`TELEGRAM_BOT_TOKEN`).
 *
 * Chat que nao esta em nenhum dos dois devolve `userId: null` e nada e enviado.
 */
export async function donoDoChat(
  admin: ClienteDeDono,
  chatId: string | number,
  opcoes: {
    tokenDoProjeto?: string | null;
    chatDoProjeto?: string | null;
    botId?: string | null;
  } = {}
): Promise<DonoDoChat> {
  const chat = String(chatId);
  const botId = opcoes.botId ?? null;

  const { data, error } = await admin
    .from('telegram_user_settings')
    .select('user_id, chat_id')
    .eq('chat_id', chat)
    .maybeSingle();

  if (!error && data && typeof data.user_id === 'string') {
    const { data: credencial } = await admin.rpc('telegram_credential_para_envio', {
      p_user_id: data.user_id,
    });
    const doVault = tokenDeCredencial(credencial);
    const token = tokenServeParaBot(doVault, botId) ? doVault : null;
    return { userId: data.user_id, chatId: chat, token, origem: 'casa_telegram_user_settings' };
  }
  if (error) {
    console.warn('[telegramDono] leitura de telegram_user_settings falhou', error.message);
  }

  const chatProjeto = opcoes.chatDoProjeto ?? null;
  const tokenProjeto = opcoes.tokenDoProjeto ?? null;
  if (chatProjeto && chatProjeto === chat && tokenServeParaBot(tokenProjeto, botId)) {
    return {
      userId: null,
      chatId: chat,
      token: tokenProjeto,
      origem: 'variavel_do_projeto',
    };
  }

  return { userId: null, chatId: chat, token: null, origem: 'nenhuma' };
}

/**
 * O bot esta ativo para este diagnostico? Ativo quando ha token que serve para
 * o botId — do vault do dono OU da variavel do projeto.
 */
export function botAtivo(
  tokenDoVault: string | null | undefined,
  tokenDoProjeto: string | null | undefined,
  botId: string | null | undefined
): boolean {
  return tokenServeParaBot(tokenDoVault, botId) || tokenServeParaBot(tokenDoProjeto, botId);
}
