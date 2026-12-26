/**
 * Sink de métricas de tela (Web Vitals, chunks grandes, features prontas).
 *
 * Por que existe: a tabela `web_vitals_events` só aceita escrita de sessão
 * autenticada. O navegador, porém, envia a métrica em qualquer rota — inclusive
 * depois de um logout ou antes do login — e um POST recusado deixa erro no
 * console, o que quebra o contrato "console limpo" verificado pelo E2E em 33
 * rotas. Esta função é o único caminho de escrita: aceita o corpo, valida o
 * formato e grava com service role. Sempre responde 202, então um dado ruim
 * nunca vira barulho na tela do usuário.
 *
 * Não guarda nada sensível: `detail` é truncado e o `user_id` vem da própria
 * tabela (`auth.uid()`), não do corpo.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCors } from '../_shared/cors.ts';
import { checkRateLimit, RATE_LIMITS } from '../_shared/rateLimiter.ts';
import { createLogger } from '../_shared/logger.ts';

const log = createLogger('perf-metrics-sink');

const KINDS = new Set(['web-vital', 'chunk', 'feature']);

const responder = (status: number, req: Request) =>
  new Response(JSON.stringify({ ok: status < 400 }), {
    status,
    headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  const preflight = handleCors(req);
  if (preflight) return preflight;

  if (req.method !== 'POST') return responder(405, req);

  const rl = checkRateLimit(req, RATE_LIMITS.standard, 'perf-metrics', getCorsHeaders(req));
  if (!rl.allowed) return responder(202, req);

  let corpo: Record<string, unknown>;
  try {
    corpo = await req.json();
  } catch {
    return responder(400, req);
  }

  const kind = typeof corpo.kind === 'string' ? corpo.kind : '';
  const name = typeof corpo.name === 'string' ? corpo.name.trim().slice(0, 200) : '';
  if (!KINDS.has(kind) || !name) return responder(400, req);

  const value =
    typeof corpo.value === 'number' && Number.isFinite(corpo.value) ? corpo.value : null;
  const detail = corpo.detail === null || corpo.detail === undefined ? null : corpo.detail;
  const detailJson = detail ? JSON.stringify(detail).slice(0, 4000) : null;

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } }
  );

  const { error } = await admin.from('web_vitals_events').insert({
    kind,
    name,
    value,
    detail: detailJson ? JSON.parse(detailJson) : null,
  });

  if (error) {
    log.error('perf-metrics-sink: falha ao gravar', { detalhe: error.message });
    return responder(202, req);
  }

  return responder(202, req);
});
