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
  contagemIndisponivel,
  type Contagem,
  destaquesDoRelatorio,
  normalizarJanela,
  pedePeriodoMensal,
  periodoMensalAnterior,
  rotuloPeriodo,
  totalDasContagens,
  valorContagem,
  variacaoPercentual,
} from '../_shared/reportAggregation.ts';
import { SEVERITY_LABELS } from '../_shared/emailTemplates.ts';
import { createLogger } from '../_shared/logger.ts';

const log = createLogger('send-report-email');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

// Adaptador fino: o Logger compartilhado ja mascara segredo e dado pessoal (E039).
const logEvento = (
  level: 'info' | 'warn' | 'error',
  msg: string,
  meta: Record<string, unknown> = {}
) => log[level](msg, meta);

/** Uma contagem exata no banco; erro vira "indisponivel", nunca zero. */
async function contarExato(
  supabase: SupabaseClient,
  tabela: string,
  coluna: string,
  valor: string | null,
  desdeColuna?: { coluna: string; desdeIso: string; ateIso?: string }
): Promise<Contagem> {
  let query = supabase.from(tabela).select(coluna, { count: 'exact', head: true });
  if (valor !== null) query = query.eq(coluna, valor);
  if (desdeColuna) query = query.gte(desdeColuna.coluna, desdeColuna.desdeIso);
  if (desdeColuna?.ateIso) query = query.lt(desdeColuna.coluna, desdeColuna.ateIso);
  const { count, error } = await query;
  if (error) {
    logEvento('warn', 'falha_ao_contar', { tabela, coluna, valor, err: error.message });
    return contagemIndisponivel(error.message);
  }
  if (typeof count !== 'number') return contagemIndisponivel('contagem ausente na resposta');
  return { disponivel: true, valor: count };
}

/** Conta alertas da janela e separa por severidade. */
async function contarAlertas(
  supabase: SupabaseClient,
  desdeIso: string,
  ateIso?: string
): Promise<{ total: Contagem; bySeverity: Partial<Record<string, Contagem>> }> {
  const janela = { coluna: 'timestamp', desdeIso, ateIso };
  const severidades = Object.keys(SEVERITY_LABELS);
  const [total, ...porSeveridade] = await Promise.all([
    contarExato(supabase, 'alerts', 'severity', null, janela),
    ...severidades.map((sev) => contarExato(supabase, 'alerts', 'severity', sev, janela)),
  ]);
  const bySeverity: Partial<Record<string, Contagem>> = {};
  severidades.forEach((sev, i) => {
    bySeverity[sev] = porSeveridade[i];
  });
  // Total do cabecalho: o proprio count(*) da tabela; se ele falhar, a soma
  // por severidade so vale quando todos abriram.
  return { total: total.disponivel ? total : totalDasContagens(porSeveridade), bySeverity };
}

/** Conta cameras por estado operacional (`online` conta como disponivel). */
async function contarCameras(supabase: SupabaseClient): Promise<{
  total: Contagem;
  online: Contagem;
  offline: Contagem;
}> {
  const [total, online] = await Promise.all([
    contarExato(supabase, 'cameras', 'status', null),
    contarExato(supabase, 'cameras', 'status', 'online'),
  ]);
  if (!total.disponivel || !online.disponivel) {
    return { total, online, offline: totalDasContagens([contagemIndisponivel('total ou online')]) };
  }
  const offline: Contagem = {
    disponivel: true,
    valor: Math.max(0, total.valor - online.valor),
  };
  return { total, online, offline };
}

/** Conta despachos das centrais de monitoramento na janela. */
async function contarEntregas(
  supabase: SupabaseClient,
  desdeIso: string,
  ateIso?: string
): Promise<{ sent: Contagem; failed: Contagem; pending: Contagem }> {
  const janela = { coluna: 'created_at', desdeIso, ateIso };
  const [enviados, falhas, pendentes, naFila] = await Promise.all([
    contarExato(supabase, 'monitoring_center_dispatches', 'status', 'delivered', janela),
    contarExato(supabase, 'monitoring_center_dispatches', 'status', 'failed', janela),
    contarExato(supabase, 'monitoring_center_dispatches', 'status', 'pending', janela),
    contarExato(supabase, 'monitoring_center_dispatches', 'status', 'claimed', janela),
  ]);
  return { sent: enviados, failed: falhas, pending: totalDasContagens([pendentes, naFila]) };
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
    logEvento('error', 'credenciais_do_banco_ausentes');
    return json({ ok: false, error: 'service_unavailable' }, 500);
  }
  // Ensaio primeiro: `dry_run` nao envia nada, entao falta de chave ou de
  // destinatario nao pode impedir a conferencia das contagens (E061).
  let ensaio = false;
  if (req.method === 'POST') {
    try {
      ensaio = Boolean((await req.clone().json())?.dry_run);
    } catch {
      /* corpo vazio e o caso normal do cron */
    }
  }
  if ((!RESEND_API_KEY || !destinatario) && !ensaio) {
    logEvento('warn', 'email_nao_configurado', {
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

  // Overrides opcionais para teste manual: { periodo, window_hours, dry_run }
  let janelaHoras = normalizarJanela(undefined);
  let mensal = false;
  let dryRun = false;
  if (req.method === 'POST') {
    try {
      const corpo = await req.json();
      mensal = pedePeriodoMensal(corpo?.periodo);
      janelaHoras = normalizarJanela(corpo?.window_hours);
      dryRun = Boolean(corpo?.dry_run);
    } catch {
      /* corpo vazio e o caso normal do cron */
    }
  }

  const agora = new Date();
  // E061: "mensal" fecha o mes anterior inteiro (horario de Brasilia) e compara
  // com o mes retrasado; sem isso, o relatorio so sabia falar em horas.
  const fechamento = mensal ? periodoMensalAnterior(agora) : null;
  const desdeIso =
    fechamento?.desdeIso ?? new Date(agora.getTime() - janelaHoras * 3600_000).toISOString();
  const ateIso = fechamento?.ateIso;
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);

  const [cameras, alertas, entregas, comparacao] = await Promise.all([
    contarCameras(supabase),
    contarAlertas(supabase, desdeIso, ateIso),
    contarEntregas(supabase, desdeIso, ateIso),
    fechamento
      ? contarAlertas(supabase, fechamento.comparacaoDesdeIso, fechamento.comparacaoAteIso)
      : Promise.resolve(null),
  ]);

  const periodLabel = fechamento?.rotulo ?? rotuloPeriodo(janelaHoras);
  const mesAnterior = fechamento ? periodoMensalAnterior(new Date(fechamento.desdeIso)) : null;
  const comparison =
    fechamento && comparacao
      ? {
          periodLabel: mesAnterior?.rotulo ?? 'mes anterior',
          alertsTotal: valorContagem(comparacao.total),
          alertsVariationPct: variacaoPercentual(
            valorContagem(alertas.total) ?? 0,
            valorContagem(comparacao.total) ?? 0
          ),
        }
      : undefined;
  const destaques = destaquesDoRelatorio({
    cameras: {
      total: valorContagem(cameras.total) ?? 0,
      online: valorContagem(cameras.online) ?? 0,
      offline: valorContagem(cameras.offline) ?? 0,
    },
    entregas: {
      sent: valorContagem(entregas.sent) ?? 0,
      failed: valorContagem(entregas.failed) ?? 0,
      pending: valorContagem(entregas.pending) ?? 0,
    },
  });

  const email = renderReportEmail({
    periodLabel,
    generatedAt: agora.toISOString(),
    camerasTotal: valorContagem(cameras.total),
    camerasOnline: valorContagem(cameras.online),
    camerasOffline: valorContagem(cameras.offline),
    alertsTotal: valorContagem(alertas.total),
    alertsBySeverity: Object.fromEntries(
      Object.entries(alertas.bySeverity).map(([sev, c]) => [sev, valorContagem(c as Contagem)])
    ),
    deliveries: {
      sent: valorContagem(entregas.sent),
      failed: valorContagem(entregas.failed),
      pending: valorContagem(entregas.pending),
    },
    highlights: destaques,
    comparison,
  });

  const resumo = {
    templateId: email.templateId,
    periodLabel,
    ...(fechamento
      ? {
          periodo: 'mensal',
          referencia: fechamento.referencia,
          de: fechamento.desdeIso,
          ate: fechamento.ateIso,
          comparacao: comparison,
        }
      : {}),
    cameras,
    alerts: { total: alertas.total, bySeverity: alertas.bySeverity },
    deliveries: entregas,
    contagensIndisponiveis: [
      ['cameras.total', cameras.total],
      ['cameras.online', cameras.online],
      ['cameras.offline', cameras.offline],
      ['alerts.total', alertas.total],
      ...Object.entries(alertas.bySeverity).map(
        ([sev, c]) => [`alerts.${sev}`, c as Contagem] as const
      ),
      ['deliveries.sent', entregas.sent],
      ['deliveries.failed', entregas.failed],
      ['deliveries.pending', entregas.pending],
      ...(comparacao ? ([['comparacao.total', comparacao.total]] as const) : []),
    ]
      .filter(([, c]) => !(c as Contagem).disponivel)
      .map(([nome]) => nome),
  };

  if (dryRun) {
    logEvento('info', 'ensaio_sem_envio', resumo);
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
    logEvento('error', 'resend_recusou', {
      status: resposta.status,
      detalhe: detalhe.slice(0, 300),
    });
    return json({ ok: false, error: 'resend_failed', status: resposta.status, resumo }, 502);
  }

  const corpoResposta = (await resposta.json().catch(() => ({}))) as { id?: string };
  logEvento('info', 'relatorio_enviado', { ...resumo, resendId: corpoResposta.id });
  return json({ ok: true, resendId: corpoResposta.id ?? null, ...resumo });
});
