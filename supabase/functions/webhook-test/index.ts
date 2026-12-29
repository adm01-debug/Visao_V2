// N-188 — POST /webhooks/test
//
// docs/WEBHOOKS.md:150-156 documentava um endpoint de teste de webhook, mas
// nenhuma edge o servia. A unica forma de testar era disparar notificacao de
// alerta inteira (`send-alert-notification`), o que sujava o historico de
// alertas com entradas ficticias chamadas 'test-<epoch>'.
//
// Aqui o teste manda exatamente o mesmo formato de corpo e a mesma assinatura
// HMAC do envio real (event, data, X-VISAO-Signature), para que a receptora
// possa validar de verdade — e grava o resultado em webhook_deliveries, do
// mesmo jeito que o envio real, para aparecer no getLogs.
//
// Autenticacao: so admin. Um usuario comum nao decide para onde o servidor faz
// POST. Esta funcao tem verify_jwt=false (precisa do preflight OPTIONS sem
// Authorization), entao a checagem de assinatura do JWT fica inteiramente a
// cargo do codigo abaixo — por isso usa auth.getUser() (valida a assinatura
// contra o GoTrue) + user_roles, o mesmo padrao de admin-users/fleet-health/
// camera-ptz-control, em vez do requireAuth/isAdmin de _shared/auth.ts, que
// so decodifica o payload em base64 sem verificar assinatura.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { createLogger } from '../_shared/logger.ts';
import { fetchWithTimeout, DEFAULT_TIMEOUTS } from '../_shared/timeout.ts';
import { signWebhook } from '../_shared/webhookHmac.ts';
import { urlPermitida } from '../_shared/webhookUrlGuard.ts';
import { redactWebhookUrl } from '../_shared/redactWebhookUrl.ts';
import { montarRegistroDeEntrega, gravarEntregasDeWebhook } from '../_shared/webhookDeliveryLog.ts';
import { webhookTestSchema } from '../_shared/adminSchemas.ts';
import { validateInput } from '../_shared/validation.ts';

const log = createLogger('webhook-test');

/** Eventos que o teste aceita. Espelha os eventos de docs/WEBHOOKS.md. */
const EVENTOS_VALIDOS = new Set(['alert.created', 'ping']);

const json = (payload: unknown, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  });

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405, corsHeaders);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'Unauthorized' }, 401, corsHeaders);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !anonKey || !serviceKey) {
    log.error('credenciais de servico ausentes');
    return json({ error: 'server misconfigured' }, 500, corsHeaders);
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
  } = await userClient.auth.getUser();
  if (!user) return json({ error: 'Unauthorized' }, 401, corsHeaders);

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { data: roles } = await admin.from('user_roles').select('role').eq('user_id', user.id);
  const souAdmin = (roles ?? []).some((r: { role: string }) => r.role === 'admin');
  if (!souAdmin) {
    return json({ error: 'Forbidden: admin only' }, 403, corsHeaders);
  }

  const usuario = { id: user.id };

  let corpo: { url: string; event: string };
  try {
    const bruto = await req.json();
    const validado = validateInput(webhookTestSchema, bruto, corsHeaders);
    if (!validado.success) {
      const faltouUrl = !bruto?.url || (typeof bruto.url === 'string' && !bruto.url.trim());
      return json(
        {
          error: faltouUrl
            ? 'url e obrigatoria'
            : validado.response.status === 400
              ? 'JSON invalido'
              : 'JSON invalido',
        },
        400,
        corsHeaders
      );
    }
    const dados = validado.data as { url: string; event?: string };
    corpo = { url: dados.url, event: dados.event ?? 'ping' };
  } catch {
    return json({ error: 'JSON invalido' }, 400, corsHeaders);
  }

  const url = corpo.url;
  const event = corpo.event ?? 'ping';
  if (!EVENTOS_VALIDOS.has(event)) {
    return json(
      { error: `event invalido: use ${[...EVENTOS_VALIDOS].join(' ou ')}` },
      400,
      corsHeaders
    );
  }

  let destino: URL;
  try {
    destino = new URL(url);
  } catch {
    return json({ error: 'url invalida' }, 400, corsHeaders);
  }

  const permitida = urlPermitida(destino);
  if (!permitida.ok) {
    return json(
      { error: `url recusada: ${permitida.motivo}`, motivo: permitida.motivo },
      400,
      corsHeaders
    );
  }

  // Corpo no formato do envio real, para a receptora exercitar a mesma
  // validacao. `test: true` deixa o consumidor descartar sem confundir com um
  // alerta de verdade.
  const corpoWebhook = JSON.stringify({
    event,
    test: true,
    data: {
      message: 'Teste de webhook enviado pelo painel do VISÃO.',
      requestedBy: usuario.id,
      timestamp: new Date().toISOString(),
    },
  });

  const segredo = Deno.env.get('WEBHOOK_SIGNING_SECRET');
  const assinatura = segredo ? await signWebhook(segredo, corpoWebhook) : null;

  const t0 = Date.now();
  let statusHttp: number | null = null;
  let ok = false;
  let erro: string | null = null;
  let respostaTexto: string | null = null;

  try {
    const resposta = await fetchWithTimeout(
      destino.toString(),
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(assinatura ? { 'X-VISAO-Signature': assinatura } : {}),
        },
        body: corpoWebhook,
      },
      DEFAULT_TIMEOUTS.webhook
    );
    statusHttp = resposta.status;
    ok = resposta.ok;
    // Trecho do que a receptora respondeu: e o que diz ao dono POR QUE falhou.
    // O corpo dela pode ser qualquer coisa, entao fica limitado e so como texto.
    respostaTexto = (await resposta.text().catch(() => '')).slice(0, 500);
  } catch (err) {
    erro = err instanceof Error ? err.message : String(err);
  }

  const duracaoMs = Date.now() - t0;
  const status = ok ? 'delivered' : statusHttp === null ? 'error' : 'rejected_by_target';

  const registro = montarRegistroDeEntrega({
    url: destino.toString(),
    event,
    status,
    httpStatus: statusHttp,
    motivo: erro ?? (ok ? null : `http_${statusHttp}`),
    assinado: Boolean(assinatura),
    traceId: `test-${usuario.id}`,
    duracaoMs,
  });

  const urlAdmin = Deno.env.get('SUPABASE_URL');
  const chaveAdmin = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (urlAdmin && chaveAdmin) {
    const admin = createClient(urlAdmin, chaveAdmin);
    await gravarEntregasDeWebhook(admin, [registro]);
  }

  const resultado = {
    success: ok,
    status,
    httpStatus: statusHttp,
    duracaoMs,
    assinado: Boolean(assinatura),
    urlRedigida: redactWebhookUrl(destino.toString()),
    resposta: respostaTexto,
    error: erro,
    aviso: assinatura
      ? undefined
      : 'WEBHOOK_SIGNING_SECRET ausente: o teste saiu sem X-VISAO-Signature.',
  };

  if (!ok) {
    log.warn('Teste de webhook nao confirmado', {
      status,
      httpStatus: statusHttp,
      traceId: registro.trace_id,
    });
  }

  return json(resultado, ok ? 200 : 502, corsHeaders);
});
