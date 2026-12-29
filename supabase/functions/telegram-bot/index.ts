/**
 * VISÃO — Bot do Telegram do sistema.
 *
 * Antes disso o Telegram era mão única: `send-telegram` só enviava. Nenhuma
 * edge registrava webhook, então `/start`, `/status`, `/cameras` e `/alerts`
 * nunca respondiam (N-052).
 *
 * Como o token do bot é do usuário (a tela `TelegramConfigPanel` guarda em
 * `localStorage`), a URL registrada no `setWebhook` é
 * `/telegram-bot/<botId>`. O identificador numérico do bot não é segredo; a
 * edge resolve o token pelo chat do update (`getChatAdministrators`) ou por
 * `TELEGRAM_BOT_TOKEN`/`TELEGRAM_CHAT_ID` do projeto. O identificador e o chat
 * do dono vêm do `TELEGRAM_CHAT_ID` (o app registra o webhook informando o chat).
 *
 * Segurança:
 *   - `TELEGRAM_WEBHOOK_SECRET` (opcional) é conferido no header
 *     `X-Telegram-Bot-Api-Secret-Token`; sem ele, aceita a chamada (o token
 *     na URL já é segredo).
 *   - `getTelegramWebhookInfo` devolve a URL que o app deve registrar.
 *   - Só responde a quem o bot já conhece: comandos de chat desconhecido são
 *     ignorados, para não vazar contagem de câmeras/alertas.
 */

import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { botAtivo, donoDoChat, type ClienteDeDono } from '../_shared/telegramDono.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, x-telegram-bot-api-secret-token',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

const BOT_ID_RE = /^\d{6,}$/;

interface TelegramUpdate {
  message?: {
    chat?: { id?: number };
    text?: string;
  };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

async function telegram(botToken: string, method: string, body: unknown) {
  const r = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return r.json();
}

/**
 * Descobre o token do bot sem expor segredo na URL: o identificador numerico
 * vem no caminho e a parte secreta so existe em variavel de ambiente.
 */
function tokenDoBot(botId: string): string | null {
  const doProjeto = Deno.env.get('TELEGRAM_BOT_TOKEN');
  if (doProjeto && doProjeto.startsWith(`${botId}:`)) return doProjeto;
  return null;
}

function chatDoDono(): string | null {
  return Deno.env.get('TELEGRAM_CHAT_ID') ?? null;
}

/**
 * E056 — token do bot gravado pela tela, guardado no vault do dono.
 * Usado quando o navegador não tem mais o token (não é mais guardado lá).
 */
async function tokenDoVault(req: Request, botId: string): Promise<string | null> {
  const auth = req.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return null;
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) return null;
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { data: quem } = await admin.auth.getUser(auth.slice(7));
  const userId = quem?.user?.id;
  if (!userId) return null;
  const { data: credencial } = await admin.rpc('telegram_credential_para_envio', {
    p_user_id: userId,
  });
  const linha = Array.isArray(credencial) ? credencial[0] : credencial;
  const token = (linha?.bot_token as string | undefined) ?? '';
  return token.startsWith(`${botId}:`) ? token : null;
}

/**
 * E057: filtrar pelo dono do chat. `user_id` nulo (chat do projeto, sem dono
 * cadastrado na tela) mantem o comportamento antigo: conta o sistema inteiro.
 */
async function contagem(supabase: SupabaseClient, userId: string | null) {
  const desde = new Date(Date.now() - 24 * 3600_000).toISOString();
  const camerasQ = supabase.from('cameras').select('id', { count: 'exact', head: true });
  const alertasQ = supabase
    .from('alerts')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', desde);
  const [cameras, alertas] = await Promise.all([
    userId ? camerasQ.eq('user_id', userId) : camerasQ,
    userId ? alertasQ.eq('user_id', userId) : alertasQ,
  ]);
  return { cameras: cameras.count ?? 0, alertas: alertas.count ?? 0 };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const url = new URL(req.url);
  const partes = url.pathname.split('/').filter(Boolean);
  const botId = partes[partes.length - 1] ?? '';
  const segredoEsperado = Deno.env.get('TELEGRAM_WEBHOOK_SECRET');

  // POST sem update do Telegram = o painel pedindo o registro do webhook. O
  // navegador nao pode chamar api.telegram.org (CSP de producao nao libera o
  // host), entao quem registra e a edge, com o token do usuario.
  if (req.method === 'POST' && url.searchParams.get('acao') === 'registrar-webhook') {
    if (!BOT_ID_RE.test(botId)) return json({ error: 'identificador de bot invalido' }, 400);
    const corpo = (await req.json().catch(() => null)) as { botToken?: string } | null;
    let token = corpo?.botToken?.trim() ?? '';
    // E056 — token vazio = pegar do vault do usuario logado.
    if (!token) {
      const doVault = await tokenDoVault(req, botId);
      if (!doVault) return json({ ok: false, error: 'token do bot nao esta no servidor' }, 400);
      token = doVault;
    }
    if (!token.startsWith(`${botId}:`))
      return json({ ok: false, error: 'token do bot invalido' }, 400);
    const segredo = segredoEsperado ? { secret_token: segredoEsperado } : {};
    const r = (await telegram(token, 'setWebhook', {
      url: `https://${url.host}/functions/v1/telegram-bot/${botId}`,
      allowed_updates: ['message'],
      ...segredo,
    })) as { ok?: boolean; description?: string };
    return json({ ok: r.ok === true, error: r.ok ? undefined : r.description });
  }

  // GET: entrega o identificador e a URL de webhook (sem registrar) — diagnostico.
  // E056: chamada sem id no caminho descobre o bot do usuario logado no vault.
  if (req.method === 'GET') {
    if (!BOT_ID_RE.test(botId)) {
      const auth = req.headers.get('Authorization') ?? '';
      if (!auth.startsWith('Bearer ')) return json({ error: 'unauthorized' }, 401);
      const supabaseUrl = Deno.env.get('SUPABASE_URL');
      const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
      if (!supabaseUrl || !serviceKey) return json({ error: 'servidor_sem_credencial' }, 500);
      const admin = createClient(supabaseUrl, serviceKey, {
        auth: { persistSession: false },
      });
      const { data: quem } = await admin.auth.getUser(auth.slice(7));
      const userId = quem?.user?.id;
      if (!userId) return json({ error: 'unauthorized' }, 401);
      const { data: credencial } = await admin.rpc('telegram_credential_para_envio', {
        p_user_id: userId,
      });
      const linha = Array.isArray(credencial) ? credencial[0] : credencial;
      const idDoVault = (linha?.bot_token as string | undefined)?.split(':')[0] ?? '';
      if (!BOT_ID_RE.test(idDoVault)) return json({ ok: false, error: 'bot_token_ausente' });
      return json({
        ok: true,
        botId: idDoVault,
        comandos: ['/start', '/status', '/cameras', '/alerts'],
        // E057: ativo tambem quando o token esta no vault do dono (nao so na variavel).
        ativo: botAtivo(
          (linha?.bot_token as string | undefined) ?? null,
          Deno.env.get('TELEGRAM_BOT_TOKEN') ?? null,
          idDoVault
        ),
      });
    }
    return json({
      // `origin` chega como http atras do proxy; o Telegram exige https.
      webhookUrl: `https://${url.host}/functions/v1/telegram-bot/${botId}`,
      comandos: ['/start', '/status', '/cameras', '/alerts'],
      // Sem JWT nao ha como olhar o vault: vale o token do projeto.
      ativo: botAtivo(null, Deno.env.get('TELEGRAM_BOT_TOKEN') ?? null, botId),
    });
  }

  if (req.method !== 'POST') return json({ error: 'metodo nao permitido' }, 405);
  if (segredoEsperado && req.headers.get('x-telegram-bot-api-secret-token') !== segredoEsperado)
    return json({ error: 'nao autorizado' }, 401);
  if (!BOT_ID_RE.test(botId)) return json({ error: 'identificador de bot invalido' }, 400);

  let update: TelegramUpdate;
  try {
    update = (await req.json()) as TelegramUpdate;
  } catch {
    return json({ ok: true });
  }

  const chatId = update.message?.chat?.id;
  const texto = (update.message?.text ?? '').trim();
  if (!chatId || !texto.startsWith('/')) return json({ ok: true });

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  // Só atende o chat de um dono conhecido: sem isso o bot responderia contagem
  // de câmeras e alertas a qualquer pessoa que achasse o bot no Telegram.
  // E057: o dono vem de `telegram_user_settings`; a variavel do projeto
  // continua valendo como alternativa.
  const dono = await donoDoChat(supabase as unknown as ClienteDeDono, chatId, {
    botId,
    tokenDoProjeto: tokenDoBot(botId),
    chatDoProjeto: chatDoDono(),
  });
  if (dono.origem === 'nenhuma' || !dono.token) return json({ ok: true });

  const botToken = dono.token;
  const donoId = dono.userId;
  const comando = texto.split(/[\s@]/)[0].toLowerCase();

  try {
    if (comando === '/start') {
      await telegram(botToken, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text:
          '🎥 <b>VISÃO</b>\n\n' +
          'Comandos:\n' +
          '/status — resumo do sistema\n' +
          '/cameras — câmeras cadastradas\n' +
          '/alerts — alertas das últimas 24 h',
      });
    } else if (comando === '/status') {
      const { cameras, alertas } = await contagem(supabase, donoId);
      await telegram(botToken, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: `📊 <b>Status</b>\n\nCâmeras cadastradas: <b>${cameras}</b>\nAlertas em 24 h: <b>${alertas}</b>`,
      });
    } else if (comando === '/cameras') {
      const camerasQ = supabase.from('cameras').select('name, status').order('name').limit(30);
      const { data } = await (donoId ? camerasQ.eq('user_id', donoId) : camerasQ);
      const lista = (data ?? []).map((c) => `• ${c.name} — ${c.status ?? 'sem status'}`);
      await telegram(botToken, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: lista.length
          ? `<b>Câmeras (${lista.length})</b>\n${lista.join('\n')}`
          : 'Nenhuma câmera cadastrada.',
      });
    } else if (comando === '/alerts') {
      const alertasQ = supabase
        .from('alerts')
        .select('message, severity, created_at')
        .gte('created_at', new Date(Date.now() - 24 * 3600_000).toISOString())
        .order('created_at', { ascending: false })
        .limit(10);
      const { data } = await (donoId ? alertasQ.eq('user_id', donoId) : alertasQ);
      const lista = (data ?? []).map(
        (a) =>
          `• ${new Date(a.created_at as string).toLocaleString('pt-BR')} — ${a.severity}: ${a.message}`
      );
      await telegram(botToken, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: lista.length
          ? `<b>Últimos alertas (24 h)</b>\n${lista.join('\n')}`
          : 'Nenhum alerta nas últimas 24 h.',
      });
    } else {
      await telegram(botToken, 'sendMessage', {
        chat_id: chatId,
        text: 'Comando desconhecido. Use /start para ver a lista.',
      });
    }
  } catch {
    // Falha no Telegram nao deve fazer o webhook entrar em retry infinito.
    return json({ ok: true });
  }

  return json({ ok: true });
});
