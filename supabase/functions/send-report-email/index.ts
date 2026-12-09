// VISAO — N-056: e-mail consolidado de situacao (template `tmpl_report_v1`).
//
// O `docs/INTEGRATIONS.md` previa um template de relatorio; ate aqui o unico
// e-mail que saia era o de alerta. Sem este envio, "como esta o sistema hoje?"
// so tinha resposta olhando o painel — nada chegava na caixa de entrada de quem
// acompanha a operacao.
//
// Regras:
// - disparada por cron (`verify_jwt = false`) e protegida por `assertCronSecret`;
// - le com service_role, so agregados: nenhum dado de camera ou pessoa sai;
// - todo texto interpolado no HTML passa por `escapeHtml` dentro do template;
// - sem `RESEND_API_KEY` ou destinatario, responde 503 explicando o que falta,
//   em vez de fingir sucesso.
import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { assertCronSecret } from '../_shared/cronGuard.ts';
import { renderReportEmail } from '../_shared/emailTemplates.ts';
import {
  destaquesDoRelatorio,
  normalizarJanela,
  resumirAlertas,
  resumirCameras,
  resumirEntregas,
  rotuloPeriodo,
} from '../_shared/reportAggregation.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const log = (level: 'info' | 'warn' | 'error', msg: string, extra: Record<string, unknown> = {}) =>
  console.log(JSON.stringify({ level, fn: 'send-report-email', msg, ...extra }));

/** Conta alertas da janela e separa por severidade. */
async function contarAlertas(
  supabase: SupabaseClient,
  desdeIso: string
): Promise<{ total: number; bySeverity: Record<string, number> }> {
  const { data, error } = await supabase
    .from('alerts')
    .select('severity')
    .gte('timestamp', desdeIso)
    .limit(50000);

  if (error) {
    log('warn', 'falha_ao_contar_alertas', { err: error.message });
    return { total: 0, bySeverity: {} };
  }

  return resumirAlertas((data ?? []).map((linha) => (linha as { severity?: unknown }).severity));
}

/** Conta cameras por estado operacional (`online` conta como disponivel). */
async function contarCameras(supabase: SupabaseClient): Promise<{
  total: number;
  online: number;
  offline: number;
}> {
  const { data, error } = await supabase.from('cameras').select('status').limit(50000);
  if (error) {
    log('warn', 'falha_ao_contar_cameras', { err: error.message });
    return { total: 0, online: 0, offline: 0 };
  }
  return resumirCameras((data ?? []).map((linha) => (linha as { status?: unknown }).status));
}

/** Conta despachos das centrais de monitoramento na janela. */
async function contarEntregas(
  supabase: SupabaseClient,
  desdeIso: string
): Promise<{ sent: number; failed: number; pending: number }> {
  const { data, error } = await supabase
    .from('monitoring_center_dispatches')
    .select('status')
    .gte('created_at', desdeIso)
    .limit(50000);
  if (error) {
    log('warn', 'falha_ao_contar_despachos', { err: error.message });
    return { sent: 0, failed: 0, pending: 0 };
  }
  return resumirEntregas((data ?? []).map((linha) => (linha as { status?: unknown }).status));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  const guard = assertCronSecret(req, corsHeaders);
  if (guard) return guard;

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
  const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
  const destinatario = Deno.env.get('REPORT_EMAIL_TO') ?? Deno.env.get('MAINTENANCE_ALERT_EMAIL');
  const remetente = Deno.env.get('REPORT_EMAIL_FROM') ?? 'VISAO <onboarding@resend.dev>';

  if (!SUPABASE_URL || !SERVICE_ROLE) {
    log('error', 'credenciais_do_banco_ausentes');
    return json({ ok: false, error: 'service_unavailable' }, 500);
  }
  if (!RESEND_API_KEY || !destinatario) {
    log('warn', 'email_nao_configurado', {
      tem_chave: Boolean(RESEND_API_KEY),
      tem_destinatario: Boolean(destinatario),
    });
    return json(
      {
        ok: false,
        error: 'email_not_configured',
        faltando: [
          ...(RESEND_API_KEY ? [] : ['RESEND_API_KEY']),
          ...(destinatario ? [] : ['REPORT_EMAIL_TO ou MAINTENANCE_ALERT_EMAIL']),
        ],
      },
      503
    );
  }

  // Overrides opcionais para teste manual: { window_hours, dry_run }
  let janelaHoras = normalizarJanela(undefined);
  let dryRun = false;
  if (req.method === 'POST') {
    try {
      const corpo = await req.json();
      janelaHoras = normalizarJanela(corpo?.window_hours);
      dryRun = Boolean(corpo?.dry_run);
    } catch {
      /* corpo vazio e o caso normal do cron */
    }
  }

  const agora = new Date();
  const desdeIso = new Date(agora.getTime() - janelaHoras * 3600_000).toISOString();
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);

  const [cameras, alertas, entregas] = await Promise.all([
    contarCameras(supabase),
    contarAlertas(supabase, desdeIso),
    contarEntregas(supabase, desdeIso),
  ]);

  const periodLabel = rotuloPeriodo(janelaHoras);
  const destaques = destaquesDoRelatorio({ cameras, entregas });

  const email = renderReportEmail({
    periodLabel,
    generatedAt: agora.toISOString(),
    camerasTotal: cameras.total,
    camerasOnline: cameras.online,
    camerasOffline: cameras.offline,
    alertsTotal: alertas.total,
    alertsBySeverity: alertas.bySeverity,
    deliveries: entregas,
    highlights: destaques,
  });

  const resumo = {
    templateId: email.templateId,
    periodLabel,
    cameras,
    alerts: { total: alertas.total, bySeverity: alertas.bySeverity },
    deliveries: entregas,
  };

  if (dryRun) {
    log('info', 'ensaio_sem_envio', resumo);
    return json({ ok: true, dryRun: true, ...resumo });
  }

  const resposta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: remetente,
      to: [destinatario],
      subject: email.subject,
      html: email.html,
      text: email.text,
    }),
  });

  if (!resposta.ok) {
    const detalhe = await resposta.text();
    log('error', 'resend_recusou', { status: resposta.status, detalhe: detalhe.slice(0, 300) });
    return json({ ok: false, error: 'resend_failed', status: resposta.status, resumo }, 502);
  }

  const corpoResposta = (await resposta.json().catch(() => ({}))) as { id?: string };
  log('info', 'relatorio_enviado', { ...resumo, resendId: corpoResposta.id });
  return json({ ok: true, resendId: corpoResposta.id ?? null, ...resumo });
});
