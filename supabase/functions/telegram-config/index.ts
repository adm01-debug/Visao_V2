/**
 * VISÃO - telegram-config
 *
 * Guarda no servidor a configuração do bot do Telegram do usuário, para que ela
 * não exista só no localStorage de quem abriu a tela (N-055).
 *
 * GET  -> { ok, chatId, sendPhotos }  (o token NUNCA volta para o navegador)
 * POST -> { ok, chatId }              (grava token no vault, chat id e filtros)
 *                                     (token vazio = mantém o token já salvo)
 *
 * Autorização: `auth.getUser()` com o JWT do próprio dono; `user_id` vem sempre
 * do JWT, nunca do corpo. O cron (service_role) lê o token por
 * `public.telegram_credential_para_envio(uuid)`, que é a única função que
 * decifra o vault.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { corsHeaders } from '../_shared/cors.ts';
import { telegramConfigSchema } from '../_shared/adminSchemas.ts';
import { validateInput } from '../_shared/validation.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const VAULT_FN = 'telegram_bot_token_user';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const NOME_CONFIG = 'Telegram';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'GET' && req.method !== 'POST') {
    return json({ ok: false, error: 'method_not_allowed' }, 405);
  }

  const auth = req.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return json({ ok: false, error: 'unauthorized' }, 401);

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false },
  });
  const { data: quem, error: erroAuth } = await admin.auth.getUser(auth.slice(7));
  const userId = quem?.user?.id;
  if (erroAuth || !userId) return json({ ok: false, error: 'unauthorized' }, 401);

  const { data: existente, error: erroSelect } = await admin
    .from('notification_configs')
    .select('id, enabled, severity_filter')
    .eq('user_id', userId)
    .contains('channels', ['telegram'])
    .maybeSingle();
  if (erroSelect) return json({ ok: false, error: erroSelect.message }, 500);

  if (req.method === 'GET') {
    const { data: chatId } = await admin.rpc('telegram_chat_id_do_usuario', {
      p_user_id: userId,
    });
    const { data: credencial } = await admin.rpc('telegram_credential_para_envio', {
      p_user_id: userId,
    });
    const linha = Array.isArray(credencial) ? credencial[0] : credencial;
    return json({
      ok: true,
      configured: Boolean(existente),
      enabled: existente?.enabled ?? false,
      chatId: (chatId as string | null) ?? '',
      sendPhotos: true,
      /** Só o fato de existir token; o valor nunca sai do servidor (E056). */
      hasToken: Boolean(linha?.bot_token),
    });
  }

  let corpo: Record<string, unknown>;
  try {
    const bruto = await req.json();
    const validado = validateInput(telegramConfigSchema, bruto, corsHeaders);
    if (!validado.success) return json({ ok: false, error: 'invalid_json' }, 400);
    corpo = validado.data as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const botToken = typeof corpo.botToken === 'string' ? corpo.botToken.trim() : '';
  const chatId = typeof corpo.chatId === 'string' ? corpo.chatId.trim() : '';
  const enabled = corpo.enabled === true;
  const alertTypes = Array.isArray(corpo.alertTypes)
    ? corpo.alertTypes.filter((t): t is string => typeof t === 'string')
    : undefined;

  /**
   * E056 — token vazio no POST significa "manter o que já está no vault".
   * A tela nunca mostra o token de volta, então salvar chat id ou filtros sem
   * redigitar o token precisa continuar funcionando.
   */
  if (botToken && !/^\d{6,}:[A-Za-z0-9_-]{20,}$/.test(botToken)) {
    return json({ ok: false, error: 'bot_token_invalido' }, 400);
  }
  if (!/^-?\d{4,20}$/.test(chatId) && !/^@[A-Za-z0-9_]{4,32}$/.test(chatId)) {
    return json({ ok: false, error: 'chat_id_invalido' }, 400);
  }

  if (botToken) {
    const { error: erroVault } = await admin.rpc('guardar_telegram_token', {
      p_user_id: userId,
      p_nome: VAULT_FN,
      p_token: botToken,
    });
    if (erroVault) return json({ ok: false, error: `vault: ${erroVault.message}` }, 500);
  } else {
    // Sem token novo: exigir que já exista um salvo, senão o aviso nunca sai.
    const { data: salvo } = await admin.rpc('telegram_credential_para_envio', {
      p_user_id: userId,
    });
    const linha = Array.isArray(salvo) ? salvo[0] : salvo;
    if (!linha?.bot_token) {
      return json({ ok: false, error: 'bot_token_ausente' }, 400);
    }
  }

  const linhas = {
    user_id: userId,
    name: NOME_CONFIG,
    enabled,
    channels: ['telegram'],
    severity_filter: alertTypes?.length ? alertTypes : ['blacklist', 'critical', 'high'],
    updated_at: new Date().toISOString(),
  };

  const { error: erroUpsert } = existente
    ? await admin.from('notification_configs').update(linhas).eq('id', existente.id)
    : await admin.from('notification_configs').insert(linhas);
  if (erroUpsert) return json({ ok: false, error: erroUpsert.message }, 500);

  const { error: erroChat } = await admin.rpc('guardar_telegram_chat', {
    p_user_id: userId,
    p_chat_id: chatId,
  });
  if (erroChat) return json({ ok: false, error: erroChat.message }, 500);

  return json({ ok: true, chatId, enabled });
});
