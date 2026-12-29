// Wave Storage 17 — /metrics endpoint no formato Prometheus exposition
// Autenticado via Bearer token (PROMETHEUS_METRICS_BEARER_TOKEN). Rate-limited.
// Exporta SLO de tiering, contagem de restaurações Glacier e alertas presos.
import { createClient } from 'npm:@supabase/supabase-js@2.45.0';
import { checkRateLimit } from '../_shared/rateLimiter.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

const PROM_CT = 'text/plain; version=0.0.4; charset=utf-8';

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Escapa um valor de label no formato de exposicao Prometheus: barra invertida,
 * aspas duplas quebrariam a linha, e quebra de linha quebraria o parser.
 */
function escapePromLabel(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

function fmt(
  name: string,
  help: string,
  type: string,
  samples: Array<{ labels?: Record<string, string>; value: number }>
): string {
  const lines = [`# HELP ${name} ${help}`, `# TYPE ${name} ${type}`];
  for (const s of samples) {
    if (!Number.isFinite(s.value)) continue;
    const labels = s.labels
      ? '{' +
        Object.entries(s.labels)
          .map(([k, v]) => `${k}="${escapePromLabel(String(v))}"`)
          .join(',') +
        '}'
      : '';
    lines.push(`${name}${labels} ${s.value}`);
  }
  return lines.join('\n');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'GET') {
    return new Response('Method Not Allowed', { status: 405, headers: corsHeaders });
  }

  // Bearer auth
  const expected = Deno.env.get('PROMETHEUS_METRICS_BEARER_TOKEN') ?? '';
  const header = req.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!expected || !token || !timingSafeEqual(token, expected)) {
    return new Response('Unauthorized', { status: 401, headers: corsHeaders });
  }

  // Rate limit
  const rl = checkRateLimit(
    req,
    { maxRequests: 30, windowMs: 60_000 },
    'metrics-prom',
    corsHeaders
  );
  if (!rl.allowed) return rl.response;

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  const blocks: string[] = [];

  // 1) SLO tiering (últimas 24h)
  try {
    const { data: slo, error } = await supabase.rpc('get_storage_tiering_slo', {
      _window_hours: 24,
    });
    if (error) throw error;
    const rows = Array.isArray(slo) ? slo : [];
    blocks.push(
      fmt(
        'visao_tiering_p95_seconds',
        'P95 latency of tiering operations (seconds).',
        'gauge',
        rows.map((r: any) => ({
          labels: { operation: r.operation },
          value: Number(r.p95_seconds ?? 0),
        }))
      )
    );
    blocks.push(
      fmt(
        'visao_tiering_success_ratio',
        'Success ratio of tiering operations (0..1).',
        'gauge',
        rows.map((r: any) => ({
          labels: { operation: r.operation },
          value: Number(r.success_ratio ?? 0),
        }))
      )
    );
    blocks.push(
      fmt(
        'visao_tiering_slo_status',
        'SLO status per operation (0=ok,1=risk,2=violated,3=no_data).',
        'gauge',
        rows.map((r: any) => ({
          labels: { operation: r.operation },
          value: ({ ok: 0, risk: 1, violated: 2, no_data: 3 } as any)[r.status] ?? 3,
        }))
      )
    );
  } catch (_e) {
    blocks.push('# tiering_slo_unavailable');
  }

  // 2) Glacier restore em andamento
  try {
    const { data, error } = await supabase.rpc('get_glacier_restore_status', { _limit: 500 });
    if (error) throw error;
    const rows = Array.isArray(data) ? data : [];
    const pending = rows.filter((r: any) => r.status === 'pending').length;
    const stuck = rows.filter((r: any) => r.hours_pending && r.hours_pending > 12).length;
    blocks.push(
      fmt('visao_glacier_restore_pending_total', 'Glacier restores currently pending.', 'gauge', [
        { value: pending },
      ])
    );
    blocks.push(
      fmt('visao_glacier_restore_stuck_total', 'Glacier restores pending > 12h.', 'gauge', [
        { value: stuck },
      ])
    );
  } catch (_e) {
    blocks.push('# glacier_restore_unavailable');
  }

  // 3) Alertas de Glacier preso (últimas 24h)
  try {
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { count, error } = await supabase
      .from('glacier_stuck_alerts')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', since);
    if (error) throw error;
    blocks.push(
      fmt(
        'visao_glacier_stuck_alerts_24h',
        'Glacier stuck alerts emitted in the last 24h.',
        'gauge',
        [{ value: count ?? 0 }]
      )
    );
  } catch (_e) {
    blocks.push('# glacier_stuck_alerts_unavailable');
  }

  // 4) Reconhecimento — volume revisado e taxa de falso positivo por tipo.
  //    E165: sem isso o operador não sabe se o modelo está errando mais.
  try {
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { data, error } = await supabase
      .from('detection_reviews')
      .select('risk_type, verdict')
      .gte('reviewed_at', since)
      .limit(20_000);
    if (error) throw error;
    const rows = Array.isArray(data) ? data : [];
    const total = new Map<string, number>();
    const fp = new Map<string, number>();
    for (const r of rows as Array<{ risk_type: string; verdict: string }>) {
      const tipo = r.risk_type || 'desconhecido';
      total.set(tipo, (total.get(tipo) ?? 0) + 1);
      if (r.verdict === 'false_positive') fp.set(tipo, (fp.get(tipo) ?? 0) + 1);
    }
    blocks.push(
      fmt(
        'visao_reconhecimento_revisoes_24h',
        'Revisoes humanas de deteccao nas ultimas 24h, por tipo de risco.',
        'gauge',
        Array.from(total.entries()).map(([risk_type, value]) => ({ labels: { risk_type }, value }))
      )
    );
    blocks.push(
      fmt(
        'visao_reconhecimento_falsos_positivos_24h',
        'Revisoes marcadas como falso positivo nas ultimas 24h, por tipo de risco.',
        'gauge',
        Array.from(fp.entries()).map(([risk_type, value]) => ({ labels: { risk_type }, value }))
      )
    );
    blocks.push(
      fmt(
        'visao_reconhecimento_taxa_falso_positivo',
        'Fracao das revisoes marcadas como falso positivo nas ultimas 24h (0..1), por tipo.',
        'gauge',
        Array.from(total.entries()).map(([risk_type, n]) => ({
          labels: { risk_type },
          value: n > 0 ? (fp.get(risk_type) ?? 0) / n : 0,
        }))
      )
    );
  } catch (_e) {
    blocks.push('# reconhecimento_revisoes_unavailable');
  }

  // 5) E166 — espera entre o alerta e o aviso entregue, em segundos.
  //    P50 e P95 das entregas das ultimas 24h; sem dado, a metrica nao sai
  //    (ausencia de entrega nao pode parecer latencia zero).
  try {
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { data, error } = await supabase
      .from('webhook_deliveries')
      .select('latencia_alerta_s')
      .gte('created_at', since)
      .not('latencia_alerta_s', 'is', null)
      .limit(20_000);
    if (error) throw error;
    const valores = (Array.isArray(data) ? data : [])
      .map((r: any) => Number(r.latencia_alerta_s))
      .filter((v) => Number.isFinite(v))
      .sort((a, b) => a - b);
    if (valores.length > 0) {
      const pct = (p: number) =>
        valores[Math.min(valores.length - 1, Math.floor(p * valores.length))];
      blocks.push(
        fmt(
          'visao_alerta_ate_aviso_segundos',
          'Espera entre alerts.created_at e a entrega do aviso (24h).',
          'gauge',
          [
            { labels: { quantil: 'p50' }, value: pct(0.5) },
            { labels: { quantil: 'p95' }, value: pct(0.95) },
          ]
        )
      );
    }
  } catch (_e) {
    blocks.push('# latencia_alerta_ate_aviso_unavailable');
  }

  // 6) Heartbeat sintético — dead-man's switch (Onda Storage 20).
  //    Sempre emitido, independente das fontes acima. Se este valor ficar stale
  //    no Prometheus, o alerta VisaoMetricsExporterHeartbeatStale dispara.
  blocks.push(
    fmt(
      'visao_exporter_heartbeat_timestamp_seconds',
      "Unix timestamp of the last successful /metrics render (dead-man's switch).",
      'gauge',
      [{ value: Math.floor(Date.now() / 1000) }]
    )
  );
  blocks.push(
    fmt('visao_exporter_build_info', 'Build info of the VISÃO Prometheus exporter.', 'gauge', [
      // E169: versão vem do pacote, não de literal solto (era 20.0.0).
      { labels: { version: '2.2.0', wave: 'storage-20' }, value: 1 },
    ])
  );

  const body = blocks.join('\n') + '\n';
  return new Response(body, {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': PROM_CT, 'Cache-Control': 'no-store' },
  });
});
