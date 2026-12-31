/**
 * VISÃO — health check (público, sem auth)
 * Retorna status resumido do sistema para monitoramento externo (Pingdom, UptimeRobot).
 * Nunca expõe secrets, IDs de usuário ou dados de negócio.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';
import { withTimeout, TimeoutError } from '../_shared/timeout.ts';
import { estadoDoLimitePersistente } from '../_shared/rateLimiter.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

// Rate limit muito simples: 60 req/min por IP (evita abuso, ainda permite polling agressivo)
const DB_PROBE_TIMEOUT_MS = 3_000;
const TELEMETRY_TIMEOUT_MS = 1_200;

const store = new Map<string, { count: number; resetAt: number }>();
function rateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = store.get(ip);
  if (!entry || now > entry.resetAt) {
    store.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  entry.count++;
  return entry.count <= 60;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (!rateLimit(ip)) {
    return new Response(JSON.stringify({ error: 'rate_limited' }), {
      status: 429,
      headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': '60' },
    });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    const t0 = Date.now();
    // Sem timeout o /health pendura junto com o pooler e só responde no limite da
    // plataforma (observado: 503 após 91 s em 08/12/2026). Monitoramento externo
    // precisa de resposta rápida para acionar o alerta.
    const healthCall = await withTimeout(
      supabase.rpc('system_health') as unknown as Promise<{ data: unknown; error: unknown }>,
      DB_PROBE_TIMEOUT_MS,
      'system_health'
    ).catch((err: unknown) => {
      if (err instanceof TimeoutError) return { data: null, error: { message: 'timeout' } };
      throw err;
    });
    const { data, error } = healthCall as { data: unknown; error: { message?: string } | null };
    const latency = Date.now() - t0;
    const timedOut = error?.message === 'timeout';

    if (error) {
      return new Response(
        JSON.stringify({
          status: 'unhealthy',
          error: 'db_unreachable',
          ...(timedOut ? { timeout: true } : {}),
          latency_ms: latency,
          checked_at: new Date().toISOString(),
        }),
        {
          status: 503,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Wave 24: last circuit-breaker transitions in the last 15 min.
    let circuits: Array<Record<string, unknown>> = [];
    try {
      const since = new Date(Date.now() - 15 * 60_000).toISOString();
      const telemetry = await withTimeout(
        supabase
          .from('query_telemetry')
          .select('query_type, severity, metadata, created_at')
          .eq('operation', 'circuit_transition')
          .gte('created_at', since)
          .order('created_at', { ascending: false })
          .limit(20) as unknown as Promise<{ data: unknown[] | null }>,
        TELEMETRY_TIMEOUT_MS,
        'query_telemetry'
      );
      circuits = (telemetry.data ?? []) as Array<Record<string, unknown>>;
    } catch {
      /* observability must not break /health */
    }

    const status = (data as { status?: string })?.status ?? 'unknown';
    const anyOpen = circuits.some((c) => (c.query_type as string) === 'circuit:open');
    const finalStatus = status === 'unhealthy' ? 'unhealthy' : anyOpen ? 'degraded' : status;
    const httpStatus = finalStatus === 'unhealthy' ? 503 : 200;
    return new Response(
      JSON.stringify({
        ...(data as object),
        status: finalStatus,
        circuits: { recent_transitions: circuits, any_open: anyOpen },
        // E115: `memoria` quer dizer limite por instancia, nao por usuario — a
        // funcao `consume_rate_limit` nao esta em producao (medido em 31/12).
        rate_limit_persistente: estadoDoLimitePersistente(),
        latency_ms: latency,
        version: 'v24',
      }),
      {
        status: httpStatus,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        status: 'unhealthy',
        error: 'internal',
        message: (err as Error).message,
        checked_at: new Date().toISOString(),
      }),
      {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
