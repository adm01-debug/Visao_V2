/**
 * N-058 (E058) — o gatilho de `event_alerts` grava a fila de e-mail em
 * `notification_dispatches` com status `pending`, mas nenhuma edge lia essa
 * fila: o destinatario cadastrado em "Notificacoes de Incidentes" nunca
 * recebia nada sem alguem clicar.
 *
 * Esta edge e a leitora da fila:
 *  - pega ate 20 pendentes de e-mail por rodada, mais antigas primeiro;
 *  - pendencia com mais de 24 h vira `skipped` (aviso velho nao ajuda e
 *    entope a fila);
 *  - envia com o template de alerta e grava `sent`/`sent_at` ou `failed` com
 *    o motivo;
 *  - sem `RESEND_API_KEY` responde 503 e NAO mexe em nada: a fila espera a
 *    chave chegar.
 *
 * Idempotencia: so linhas ainda `pending` sao enviadas e a transicao de
 * status e condicional (`eq('status','pending')`), entao duas rodadas
 * simultaneas nao mandam o mesmo e-mail duas vezes.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { assertCronSecret } from '../_shared/cronGuard.ts';
import { createLogger } from '../_shared/logger.ts';
import { configDeEnvioDeEmail } from '../_shared/emailRemetente.ts';
import { renderAlertEmail } from '../_shared/emailTemplates.ts';
import { fetchWithTimeout, DEFAULT_TIMEOUTS } from '../_shared/timeout.ts';

const log = createLogger('notification-email-dispatch');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-cron-secret',
};

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const LOTE = 20;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

interface LinhaDaFila {
  id: string;
  subject: string;
  message: string;
  destination: string;
  severity: string;
  camera_name: string | null;
  created_at: string;
  alert_id: string;
}

import { destinatarioValido, IDADE_MAXIMA_H, vencida } from './regras.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const guard = assertCronSecret(req, corsHeaders);
  if (guard) return guard;

  const config = configDeEnvioDeEmail((k) => Deno.env.get(k));
  if (!config.apiKey) {
    // Fila intacta: quando a chave chegar, tudo o que ainda for util sai.
    log.warn('RESEND_API_KEY ausente — fila de e-mail preservada');
    return json({ ok: false, error: 'email_not_configured', pendentes: null }, 503);
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);
  const agora = new Date();

  const { data: linhas, error } = await supabase
    .from('notification_dispatches')
    .select('id, subject, message, destination, severity, camera_name, created_at, alert_id')
    .eq('channel', 'email')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(LOTE);

  if (error) {
    log.error('leitura da fila falhou', { error: error.message });
    return json({ ok: false, error: 'fila_indisponivel' }, 500);
  }

  const fila = (linhas ?? []) as LinhaDaFila[];
  const resumo = { analisadas: fila.length, sent: 0, failed: 0, skipped: 0, restantes: 0 };

  for (const item of fila) {
    if (vencida(item.created_at, agora)) {
      const { error: e } = await supabase
        .from('notification_dispatches')
        .update({ status: 'skipped', error: `vencida (> ${IDADE_MAXIMA_H}h)`, sent_at: null })
        .eq('id', item.id)
        .eq('status', 'pending');
      if (!e) resumo.skipped++;
      continue;
    }

    if (!destinatarioValido(item.destination)) {
      const { error: e } = await supabase
        .from('notification_dispatches')
        .update({ status: 'failed', error: 'destinatario_invalido' })
        .eq('id', item.id)
        .eq('status', 'pending');
      if (!e) resumo.failed++;
      continue;
    }

    const email = renderAlertEmail({
      severity: item.severity,
      cameraName: item.camera_name ?? 'Camera',
      type: 'incidente',
      message: item.message,
      timestamp: item.created_at,
    });

    try {
      const r = await fetchWithTimeout(
        'https://api.resend.com/emails',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${config.apiKey}`,
            'Content-Type': 'application/json',
            // Mesma linha nunca gera dois e-mails no provedor.
            'Idempotency-Key': item.id,
          },
          body: JSON.stringify({
            from: config.remetente,
            reply_to: config.responderPara,
            to: [item.destination],
            subject: item.subject || email.subject,
            html: email.html,
            text: email.text,
          }),
        },
        DEFAULT_TIMEOUTS.external_api
      );

      if (r.ok) {
        const { error: e } = await supabase
          .from('notification_dispatches')
          .update({ status: 'sent', sent_at: new Date().toISOString(), error: null })
          .eq('id', item.id)
          .eq('status', 'pending');
        if (e) log.warn('marcar sent falhou', { id: item.id, error: e.message });
        else resumo.sent++;
      } else {
        const motivo = (await r.text().catch(() => '')).slice(0, 500);
        await supabase
          .from('notification_dispatches')
          .update({ status: 'failed', error: `resend ${r.status}: ${motivo}` })
          .eq('id', item.id)
          .eq('status', 'pending');
        resumo.failed++;
        log.warn('resend recusou', { id: item.id, status: r.status });
      }
    } catch (err) {
      const motivo = err instanceof Error ? err.message : 'erro desconhecido';
      await supabase
        .from('notification_dispatches')
        .update({ status: 'failed', error: motivo.slice(0, 500) })
        .eq('id', item.id)
        .eq('status', 'pending');
      resumo.failed++;
      log.warn('envio lancou', { id: item.id, motivo });
    }
  }

  const { count } = await supabase
    .from('notification_dispatches')
    .select('id', { count: 'exact', head: true })
    .eq('channel', 'email')
    .eq('status', 'pending');
  resumo.restantes = count ?? 0;

  log.info('rodada concluida', resumo);
  return json({ ok: true, ...resumo });
});
