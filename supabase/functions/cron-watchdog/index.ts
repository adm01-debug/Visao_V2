// VISÃO — Watchdog de agendamentos pg_cron.
// Verifica falhas recentes por job e dispara alerta no Telegram, com dedup em memória.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { assertCronSecret } from '../_shared/cronGuard.ts';
import { createLogger } from '../_shared/logger.ts';

const log = createLogger('cron-watchdog');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DEDUP_MS = 60 * 60 * 1000; // 1h por job
const lastAlertPerJob = new Map<string, number>();

const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

interface CronJob {
  jobid: number;
  jobname: string;
  schedule: string;
  active: boolean;
  last_run: string | null;
  last_status: string | null;
  last_message: string | null;
  failure_count_24h: number;
  success_count_24h: number;
}

/**
 * Menor intervalo entre duas execucoes de uma expressao cron de 5 campos.
 * Usado para dimensionar o limite de "sem execucao": um job semanal nao pode
 * ser cobrado com a mesma janela de um job de dois em dois minutos.
 */
function cronIntervalMinutes(schedule: string): number {
  const [minF, hourF, domF, , dowF] = schedule.trim().split(/\s+/);
  if (!minF || !hourF || domF === undefined || dowF === undefined) return 180;

  const passo = (f: string): number => {
    // Aceita `*/5`, `5-59/5` e `7/5` — o formato `*` inicial estava de fora e
    // fazia todo job `*/N` cair no limite de uma execucao por hora.
    const m = f.match(/^(?:\*|\d+)(?:-\d+)?\/(\d+)$/);
    return m ? Number(m[1]) : 1;
  };
  const minP = passo(minF);
  const horaP = passo(hourF);
  if (minP > 1) return minP;
  if (horaP > 1) return horaP * 60;

  // Campo de dia restrito a um valor => dispara no maximo uma vez por semana/mes.
  if (domF !== '*' || dowF !== '*') return 7 * 24 * 60;
  // Campo de hora restrito a um valor => uma vez por dia.
  if (hourF !== '*') return 24 * 60;
  // Minuto aberto, em lista ou em faixa dispara varias vezes por hora.
  if (minF === '*' || minF.includes(',') || /^\d+-\d+$/.test(minF)) return 1;
  // Minuto fixo com hora aberta: uma vez por hora.
  return 60;
}
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  const guard = assertCronSecret(req, corsHeaders);
  if (guard) return guard;

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const TELEGRAM_BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN');
  const TELEGRAM_CHAT_ID = Deno.env.get('TELEGRAM_CHAT_ID');

  const url = new URL(req.url);
  const minFailures = Math.max(1, Math.min(100, Number(url.searchParams.get('min') ?? '2')));
  const staleMinutes = Math.max(
    5,
    Math.min(24 * 60, Number(url.searchParams.get('stale') ?? '180'))
  );
  const force = url.searchParams.get('force') === '1';

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);

  try {
    const { data, error } = await supabase.rpc('list_cron_jobs_service');
    if (error) throw error;

    const jobs = (data ?? []) as CronJob[];
    const now = Date.now();
    const problems: Array<{ job: CronJob; reason: string }> = [];

    for (const j of jobs) {
      if (!j.active) continue;
      // Acumular falhas em 24h nao significa que o job esta quebrado agora: um
      // incidente ja corrigido deixa o contador alto por um dia inteiro e o
      // alerta fica repetindo um problema que nao existe mais.
      //
      // Um job so e problema quando:
      //  (a) a ULTIMA execucao falhou e isso e recente — o job esta quebrado
      //      neste momento; ou
      //  (b) a taxa de falha em 24h e sustentada — nao e um tropeco isolado,
      //      e o job falha em boa parte das execucoes.
      //
      // O item (a) tem limite de tempo de proposito: se a ultima execucao
      // falhou ha horas, o job ja rodou de novo com sucesso e o incidente
      // passou — continuar alertando seria ruido.
      const ultimaFalhou = (j.last_status ?? '').toLowerCase() === 'failed';
      const minutosDesdeUltima = j.last_run
        ? (now - new Date(j.last_run).getTime()) / 60_000
        : Number.POSITIVE_INFINITY;
      const intervaloMin = cronIntervalMinutes(j.schedule);
      const falhaAtual = ultimaFalhou && minutosDesdeUltima <= Math.max(intervaloMin * 2, 30);
      // Job diario que falha as 3h so roda de novo no dia seguinte: entre a falha
      // e a proxima janela ele esta quebrado e precisa continuar alertando. Sem
      // isso, o limite de tempo de `falhaAtual` silenciava o problema por ~22h.
      const falhaPendente = ultimaFalhou && minutosDesdeUltima < intervaloMin;

      const execucoes24h = j.failure_count_24h + j.success_count_24h;
      const taxaFalha = execucoes24h > 0 ? j.failure_count_24h / execucoes24h : 0;
      const falhaSustentada = j.failure_count_24h >= Math.max(minFailures, 5) && taxaFalha >= 0.25;

      if (falhaAtual || falhaSustentada || falhaPendente) {
        problems.push({
          job: j,
          reason: falhaAtual
            ? `ultima execucao falhou ha ${Math.round(minutosDesdeUltima)}min`
            : falhaPendente
              ? `falhou e nao roda de novo ha ${Math.round(minutosDesdeUltima)}min`
              : `${j.failure_count_24h} de ${execucoes24h} execucoes falharam em 24h`,
        });
        continue;
      }
      if (j.last_run) {
        const ageMin = minutosDesdeUltima;
        // Um job diario, semanal ou mensal nao fica "sumido" so porque passou
        // 180min: o limite nunca pode ser menor que o proprio intervalo do job.
        const limiteMin = Math.max(staleMinutes, cronIntervalMinutes(j.schedule) * 1.5);
        if (ageMin > limiteMin) {
          problems.push({
            job: j,
            reason: `sem execução há ${Math.round(ageMin)}min`,
          });
        }
      }
    }

    const alerts: string[] = [];
    let dedupSkipped = 0;

    for (const p of problems) {
      const key = `${p.job.jobname}::${p.reason.split(' ')[0]}`;
      const last = lastAlertPerJob.get(key) ?? 0;
      if (!force && now - last < DEDUP_MS) {
        dedupSkipped++;
        continue;
      }
      lastAlertPerJob.set(key, now);
      alerts.push(
        `• <b>${p.job.jobname}</b> — ${p.reason}` +
          (p.job.last_status ? ` (último status: ${p.job.last_status})` : '')
      );
    }

    let delivered = false;
    let deliveryError: string | null = null;

    if (alerts.length > 0 && TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
      const text =
        `🚨 <b>VISÃO — Watchdog do agendador</b>\n\n` +
        alerts.join('\n') +
        `\n\nJanela: 24h · falhas mín.: ${minFailures} · stale: ${staleMinutes}min`;
      const resp = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      });
      delivered = resp.ok;
      if (!resp.ok) deliveryError = `telegram_${resp.status}`;
    }

    const details = problems.map((p) => ({
      jobname: p.job.jobname,
      reason: p.reason,
      last_status: p.job.last_status,
      failure_count_24h: p.job.failure_count_24h,
    }));

    try {
      await supabase.from('cron_watchdog_runs').insert({
        jobs_total: jobs.length,
        problems: problems.length,
        alerts_sent: alerts.length,
        dedup_skipped: dedupSkipped,
        delivered,
        delivery_error: deliveryError,
        min_failures: minFailures,
        stale_minutes: staleMinutes,
        details,
      });
    } catch (persistErr) {
      log.error(
        String(
          JSON.stringify({
            level: 'warn',
            fn: 'cron-watchdog',
            msg: 'persist_failed',
            error: persistErr instanceof Error ? persistErr.message : String(persistErr),
          })
        )
      );
    }

    log.info(
      String(
        JSON.stringify({
          level: 'info',
          fn: 'cron-watchdog',
          msg: 'evaluated',
          jobs_total: jobs.length,
          problems: problems.length,
          alerts_sent: alerts.length,
          dedup_skipped: dedupSkipped,
          delivered,
          delivery_error: deliveryError,
        })
      )
    );

    return json({
      ok: true,
      jobs_total: jobs.length,
      problems: problems.length,
      alerts_sent: alerts.length,
      dedup_skipped: dedupSkipped,
      delivered,
      delivery_error: deliveryError,
      details,
    });
  } catch (e) {
    log.error(
      String(
        JSON.stringify({
          level: 'error',
          fn: 'cron-watchdog',
          error: e instanceof Error ? e.message : String(e),
        })
      )
    );
    return json({ ok: false, error: e instanceof Error ? e.message : 'unknown' }, 500);
  }
});
