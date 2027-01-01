/**
 * VISÃO — Bot do Telegram do sistema.
 *
 * Antes disso o Telegram era mão única: `send-telegram` só enviava. Nenhuma
 * edge registrava webhook, então `/start`, `/status`, `/cameras` e `/alerts`
 * nunca respondiam (N-052).
 *
 * O robô é de quem o cadastrou na tela `TelegramConfigPanel`: token no cofre e
 * chat em `telegram_user_settings`. A URL registrada no `setWebhook` é
 * `/telegram-bot/<botId>`; o identificador numérico não é segredo.
 *
 * Segurança:
 *   - Só responde quando robô e chat são da mesma conta, e só com o que essa
 *     conta vê com o próprio login (`donoDoRobo`). O resto é ignorado.
 *   - `TELEGRAM_WEBHOOK_SECRET` (opcional) é conferido no header
 *     `X-Telegram-Bot-Api-Secret-Token`.
 */

import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { donoDoRobo } from '../_shared/donoDoRobo.ts';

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
 * E056 — token do robô que a conta logada guardou no cofre, com o chat dela.
 * `null` sem login; vazio quando falta o token ou o chat.
 */
async function tokenDaConta(req: Request): Promise<string | null> {
  const auth = req.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return null;
  const admin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    { auth: { persistSession: false } }
  );
  const { data: quem } = await admin.auth.getUser(auth.slice(7));
  const userId = quem?.user?.id;
  if (!userId) return null;
  const { data: credencial } = await admin.rpc('telegram_credential_para_envio', {
    p_user_id: userId,
  });
  const linha = Array.isArray(credencial) ? credencial[0] : credencial;
  return (linha?.bot_token as string | undefined) ?? '';
}

async function contagem(supabase: SupabaseClient, dono: string) {
  const [cameras, alertas] = await Promise.all([
    supabase
      .from('cameras')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', dono)
      .is('archived_at', null),
    supabase
      .from('alerts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', dono)
      .is('archived_at', null)
      .gte('created_at', new Date(Date.now() - 24 * 3600_000).toISOString()),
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
      const doVault = await tokenDaConta(req);
      if (!doVault?.startsWith(`${botId}:`))
        return json({ ok: false, error: 'token do bot nao esta no servidor' }, 400);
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

  // GET: diz à conta logada qual é o robô dela, a URL de webhook e se ele já responde.
  // E056: chamada sem id no caminho descobre o robô pelo cofre.
  if (req.method === 'GET') {
    const token = await tokenDaConta(req);
    if (token === null) return json({ error: 'unauthorized' }, 401);
    const meu = token.split(':')[0];
    const id = BOT_ID_RE.test(botId) ? botId : meu;
    if (!BOT_ID_RE.test(id)) return json({ ok: false, error: 'bot_token_ausente' });
    return json({
      ok: true,
      botId: id,
      // `origin` chega como http atras do proxy; o Telegram exige https.
      webhookUrl: `https://${url.host}/functions/v1/telegram-bot/${id}`,
      comandos: ['/start', '/status', '/cameras', '/alerts'],
      ativo: id === meu,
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

  const comando = texto.split(/[\s@]/)[0].toLowerCase();
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  try {
    const robo = await donoDoRobo(supabase, botId, String(chatId));
    if (!robo) return json({ ok: true });
    const { userId: dono, token: botToken } = robo;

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
      const { cameras, alertas } = await contagem(supabase, dono);
      await telegram(botToken, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: `📊 <b>Status</b>\n\nCâmeras cadastradas: <b>${cameras}</b>\nAlertas em 24 h: <b>${alertas}</b>`,
      });
    } else if (comando === '/cameras') {
      const { data } = await supabase
        .from('cameras')
        .select('name, status')
        .eq('user_id', dono)
        .is('archived_at', null)
        .order('name')
        .limit(30);
      const lista = (data ?? []).map((c) => `• ${c.name} — ${c.status ?? 'sem status'}`);
      await telegram(botToken, 'sendMessage', {
        chat_id: chatId,
        parse_mode: 'HTML',
        text: lista.length
          ? `<b>Câmeras (${lista.length})</b>\n${lista.join('\n')}`
          : 'Nenhuma câmera cadastrada.',
      });
    } else if (comando === '/alerts') {
      const { data } = await supabase
        .from('alerts')
        .select('message, severity, created_at')
        .eq('user_id', dono)
        .is('archived_at', null)
        .gte('created_at', new Date(Date.now() - 24 * 3600_000).toISOString())
        .order('created_at', { ascending: false })
        .limit(10);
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
    // Falha de leitura ou do Telegram nao deve fazer o webhook entrar em retry infinito.
    return json({ ok: true });
  }

  return json({ ok: true });
});
