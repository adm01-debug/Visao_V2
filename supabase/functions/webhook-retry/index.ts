// N-187 — drenagem da fila de retry de webhook.
//
// docs/WEBHOOKS.md:81-96 promete 5 tentativas (1m / 5m / 15m / 1h). O envio
// vive em `send-alert-notification`, que nao pode dormir uma hora: a falha era
// descartada. Ali a entrega que falha entra em `webhook_retry_queue`; aqui ela
// e reenviada no vencimento e, se falhar de novo, reagendada com a proxima
// espera. Na ultima tentativa a linha vira `esgotado`.
//
// Disparo por pg_cron a cada minuto (`webhook-retry-tick`).
// Autenticacao: `x-cron-secret` (RETENTION_SECRET) ou service_role.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { createLogger } from '../_shared/logger.ts';
import { fetchWithTimeout, DEFAULT_TIMEOUTS } from '../_shared/timeout.ts';
import { signWebhook } from '../_shared/webhookHmac.ts';
import {
  montarRegistroDeEntrega,
  gravarEntregasDeWebhook,
  latenciaDoAlerta,
} from '../_shared/webhookDeliveryLog.ts';
import { cabecalhosDeRetry } from '../_shared/webhookRetryFila.ts';
import { MAX_TENTATIVAS, justificaRetry, proximaTentativaEm } from '../_shared/webhookRetry.ts';
import { assertSafeWebhookUrl } from '../_shared/webhookUrlGuard.ts';

const log = createLogger('webhook-retry');

const LOTE = 20;

const json = (payload: unknown, status: number) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

interface LinhaFila {
  id: string;
  webhook_url: string;
  event: string;
  payload: string;
  assinatura: string | null;
  alert_id: string | null;
  trace_id: string | null;
  tentativa: number;
}

function autorizado(req: Request): boolean {
  const secret = Deno.env.get('RETENTION_SECRET') ?? '';
  if (!secret) return true; // retrocompativel: sem segredo a guarda fica desligada
  return req.headers.get('x-cron-secret') === secret;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok');
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!autorizado(req)) return json({ error: 'unauthorized' }, 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) return json({ error: 'supabase_env_ausente' }, 500);

  const admin = createClient(supabaseUrl, serviceKey);
  const agora = new Date();

  const { data: pendentes, error: erroLeitura } = await admin
    .from('webhook_retry_queue')
    .select('id,webhook_url,event,payload,assinatura,alert_id,trace_id,tentativa')
    .eq('estado', 'pendente')
    .lte('proxima_tentativa_em', agora.toISOString())
    .order('proxima_tentativa_em', { ascending: true })
    .limit(LOTE);

  if (erroLeitura) {
    log.error('Falha ao ler a fila de retry', { erro: erroLeitura.message });
    return json({ error: 'fila_indisponivel' }, 500);
  }

  const linhas = (pendentes ?? []) as LinhaFila[];
  if (linhas.length === 0) return json({ processados: 0 }, 200);

  // E166: instante em que cada alerta nasceu, lido de uma vez (a fila so tem o
  // id). Sem isso o reenvio nao teria como medir a espera do operador.
  const idsDeAlerta = Array.from(
    new Set(linhas.map((l) => l.alert_id).filter((id): id is string => Boolean(id)))
  );
  const nascimentoPorAlerta = new Map<string, string>();
  if (idsDeAlerta.length > 0) {
    const { data: alertas } = await admin
      .from('alerts')
      .select('id,created_at')
      .in('id', idsDeAlerta);
    for (const a of (alertas ?? []) as Array<{ id: string; created_at: string | null }>) {
      if (a.created_at) nascimentoPorAlerta.set(a.id, a.created_at);
    }
  }

  const segredoAssinatura = Deno.env.get('WEBHOOK_SIGNING_SECRET') ?? '';
  const registros: Parameters<typeof gravarEntregasDeWebhook>[1] = [];
  let entregues = 0;
  let reagendados = 0;
  let esgotados = 0;

  for (const linha of linhas) {
    const tentativa = linha.tentativa + 1;
    const barreira = assertSafeWebhookUrl(linha.webhook_url);
    if (barreira) {
      await admin
        .from('webhook_retry_queue')
        .update({
          estado: 'cancelado',
          ultimo_erro: barreira,
          atualizado_em: new Date().toISOString(),
        })
        .eq('id', linha.id);
      registros.push(
        montarRegistroDeEntrega({
          url: linha.webhook_url,
          event: linha.event,
          status: 'refused',
          motivo: barreira,
          assinado: Boolean(linha.assinatura),
          alertId: linha.alert_id,
          traceId: linha.trace_id,
        })
      );
      continue;
    }

    // A assinatura cobre os bytes originais; so e recalculada quando a primeira
    // tentativa saiu sem segredo e o segredo passou a existir depois.
    const assinatura =
      linha.assinatura ??
      (segredoAssinatura ? await signWebhook(segredoAssinatura, linha.payload) : null);

    const t0 = Date.now();
    let status: 'delivered' | 'rejected_by_target' | 'error' = 'error';
    let httpStatus: number | null = null;
    let motivo: string | null;
    try {
      const resposta = await fetchWithTimeout(
        linha.webhook_url,
        {
          method: 'POST',
          headers: cabecalhosDeRetry(assinatura, tentativa),
          body: linha.payload,
        },
        DEFAULT_TIMEOUTS.webhook
      );
      httpStatus = resposta.status;
      status = resposta.ok ? 'delivered' : 'rejected_by_target';
      motivo = resposta.ok ? null : `http_${resposta.status}`;
    } catch (err) {
      motivo = err instanceof Error ? err.message : 'erro_de_rede';
    }

    registros.push(
      montarRegistroDeEntrega({
        url: linha.webhook_url,
        event: linha.event,
        status,
        httpStatus,
        motivo,
        assinado: Boolean(assinatura),
        alertId: linha.alert_id,
        traceId: linha.trace_id,
        duracaoMs: Date.now() - t0,
        // E166: o reenvio tambem conta a espera desde o alerta — para o
        // operador, o aviso so chegou quando este POST deu certo.
        latenciaAlertaS: latenciaDoAlerta(
          linha.alert_id ? (nascimentoPorAlerta.get(linha.alert_id) ?? null) : null
        ),
      })
    );

    if (status === 'delivered') {
      entregues += 1;
      await admin
        .from('webhook_retry_queue')
        .update({
          estado: 'entregue',
          tentativa,
          ultimo_status: httpStatus,
          ultimo_erro: null,
          atualizado_em: new Date().toISOString(),
        })
        .eq('id', linha.id);
      continue;
    }

    if (justificaRetry({ status, httpStatus, tentativa })) {
      reagendados += 1;
      await admin
        .from('webhook_retry_queue')
        .update({
          tentativa,
          proxima_tentativa_em: proximaTentativaEm(tentativa).toISOString(),
          ultimo_status: httpStatus,
          ultimo_erro: motivo,
          atualizado_em: new Date().toISOString(),
        })
        .eq('id', linha.id);
    } else {
      esgotados += 1;
      await admin
        .from('webhook_retry_queue')
        .update({
          estado: 'esgotado',
          tentativa: Math.min(tentativa, MAX_TENTATIVAS),
          ultimo_status: httpStatus,
          ultimo_erro: motivo,
          atualizado_em: new Date().toISOString(),
        })
        .eq('id', linha.id);
    }
  }

  const gravacao = await gravarEntregasDeWebhook(admin, registros);
  if (gravacao.erro) log.warn('Historico de retry nao gravado', { erro: gravacao.erro });

  log.info('Drenagem concluida', {
    processados: linhas.length,
    entregues,
    reagendados,
    esgotados,
  });
  return json({ processados: linhas.length, entregues, reagendados, esgotados }, 200);
});
