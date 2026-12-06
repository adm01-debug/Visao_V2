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
// POST.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { requireAuth, isAdmin } from '../_shared/auth.ts';
import { createLogger } from '../_shared/logger.ts';
import { fetchWithTimeout, DEFAULT_TIMEOUTS } from '../_shared/timeout.ts';
import { signWebhook } from '../_shared/webhookHmac.ts';
import { redactWebhookUrl } from '../_shared/redactWebhookUrl.ts';
import { montarRegistroDeEntrega, gravarEntregasDeWebhook } from '../_shared/webhookDeliveryLog.ts';

const log = createLogger('webhook-test');

/** Eventos que o teste aceita. Espelha os eventos de docs/WEBHOOKS.md. */
const EVENTOS_VALIDOS = new Set(['alert.created', 'ping']);

const json = (payload: unknown, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  });

/**
 * Mesma barreira do envio real: só http(s) externo, sem loopback, metadata de
 * nuvem nem faixa privada. Sem isso o endpoint de teste viraria um SSRF
 * autenticado — o admin testaria com sucesso algo que nunca poderia sair.
 */
export function urlPermitida(url: URL): { ok: true } | { ok: false; motivo: string } {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, motivo: 'protocolo_nao_http' };
  }
  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || host === '::1') return { ok: false, motivo: 'host_local' };
  const partes = host.split('.');
  if (partes.length === 4) {
    const a = parseInt(partes[0]);
    const b = parseInt(partes[1]);
    if (
      a === 127 ||
      a === 10 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return { ok: false, motivo: 'host_privado' };
    }
  }
  return { ok: true };
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405, corsHeaders);
  }

  let usuario;
  try {
    usuario = await requireAuth(req);
  } catch {
    return json({ error: 'Unauthorized' }, 401, corsHeaders);
  }
  if (!isAdmin(usuario)) {
    return json({ error: 'Forbidden: admin only' }, 403, corsHeaders);
  }

  let corpo: { url?: unknown; event?: unknown };
  try {
    corpo = await req.json();
  } catch {
    return json({ error: 'JSON invalido' }, 400, corsHeaders);
  }

  const url = typeof corpo.url === 'string' ? corpo.url.trim() : '';
  if (!url) return json({ error: 'url e obrigatoria' }, 400, corsHeaders);

  const event = typeof corpo.event === 'string' ? corpo.event : 'ping';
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

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (supabaseUrl && serviceKey) {
    const admin = createClient(supabaseUrl, serviceKey);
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
