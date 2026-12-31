import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { claimsDoToken } from '../_shared/auth.ts';
import { sendTelegramSchema, validateInput } from '../_shared/validation.ts';
import { RATE_LIMITS, checkRateLimitPersistente } from '../_shared/rateLimiter.ts';
import { createLogger } from '../_shared/logger.ts';
import { withIdempotency } from '../_shared/idempotency.ts';
import { fetchWithTimeout, DEFAULT_TIMEOUTS } from '../_shared/timeout.ts';
import {
  isTestModeActive,
  buildTestModeResponse,
  recordTestModeSuppression,
} from '../_shared/testMode.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const log = createLogger('send-telegram');

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const rl = await checkRateLimitPersistente(
    req,
    RATE_LIMITS.sensitive,
    'send-telegram',
    corsHeaders,
    (r) => claimsDoToken(r.headers.get('Authorization')).then((c) => c?.sub ?? null)
  );
  if (!rl.allowed) return rl.response;

  try {
    const rawBody = await req.json();
    const validation = validateInput(sendTelegramSchema, rawBody, corsHeaders);
    if (!validation.success) return validation.response;

    const { botToken: tokenDoCorpo, chatId, message, photo, testContext } = validation.data;
    const parseMode = validation.data.parseMode ?? 'HTML';
    const idempotencyKey = req.headers.get('x-idempotency-key');

    /**
     * E056 — o token não vive mais no navegador. Quando o corpo não traz
     * `botToken`, o servidor usa o do vault do próprio usuário logado.
     */
    let botToken = tokenDoCorpo?.trim() ?? '';
    if (!botToken) {
      const claims = await claimsDoToken(req.headers.get('Authorization'));
      const userId = claims?.sub ?? null;
      if (!userId) {
        return new Response(JSON.stringify({ success: false, error: 'unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const url = Deno.env.get('SUPABASE_URL');
      const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
      if (!url || !key) {
        return new Response(JSON.stringify({ success: false, error: 'servidor_sem_credencial' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const admin = createClient(url, key, { auth: { persistSession: false } });
      const { data: credencial } = await admin.rpc('telegram_credential_para_envio', {
        p_user_id: userId,
      });
      const linha = Array.isArray(credencial) ? credencial[0] : credencial;
      botToken = linha?.bot_token ?? '';
      if (!botToken) {
        return new Response(
          JSON.stringify({ success: false, error: 'bot_token_ausente_no_servidor' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Short-circuit dry-run: se o escopo estiver em modo teste, não chama a
    // API do Telegram e devolve resposta sintética marcada como suprimida.
    if (testContext?.userId && (await isTestModeActive(testContext))) {
      log.info('Test mode active — suppressing Telegram send', { chatId, scope: testContext });
      await recordTestModeSuppression({
        ctx: testContext,
        sourceFunction: 'send-telegram',
        channels: ['telegram'],
        traceId: req.headers.get('x-request-id'),
        payloadSummary: {
          chatId,
          parseMode,
          hasPhoto: Boolean(photo),
          messagePreview: message?.slice(0, 200) ?? null,
          messageLength: message?.length ?? 0,
        },
      });
      const payload = buildTestModeResponse(testContext, ['telegram']);
      return new Response(JSON.stringify({ success: true, messageId: null, ...payload }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'x-test-mode': '1' },
      });
    }

    const { data: responseData, fromCache } = await withIdempotency(idempotencyKey, async () => {
      log.info('Sending Telegram message', { chatId });

      let response;
      if (photo) {
        const formData = new FormData();
        formData.append('chat_id', chatId);
        formData.append('caption', message);
        formData.append('parse_mode', parseMode);

        if (photo.startsWith('http')) {
          formData.append('photo', photo);
        } else if (photo.startsWith('data:image')) {
          const base64Data = photo.split(',')[1];
          const binaryString = atob(base64Data);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: 'image/jpeg' });
          formData.append('photo', blob, 'snapshot.jpg');
        }

        response = await fetchWithTimeout(
          `https://api.telegram.org/bot${botToken}/sendPhoto`,
          { method: 'POST', body: formData },
          DEFAULT_TIMEOUTS.webhook
        );
      } else {
        response = await fetchWithTimeout(
          `https://api.telegram.org/bot${botToken}/sendMessage`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text: message,
              parse_mode: parseMode,
            }),
          },
          DEFAULT_TIMEOUTS.webhook
        );
      }

      const result = await response.json();

      if (!result.ok) {
        throw new Error(result.description || 'Failed to send message');
      }

      return { success: true, messageId: result.result.message_id };
    });

    if (fromCache) {
      log.info('Telegram response served from idempotency cache', { idempotencyKey });
    } else {
      log.info('Message sent successfully', { messageId: responseData.messageId });
    }

    return new Response(JSON.stringify(responseData), {
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
        'x-idempotency-cache': fromCache ? 'HIT' : 'MISS',
      },
    });
  } catch (error) {
    log.error('Unhandled error', { error: error instanceof Error ? error.message : 'Unknown' });
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
