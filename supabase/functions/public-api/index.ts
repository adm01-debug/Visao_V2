// VISÃO — Public REST API v1
// Ondas 43-47+49 consolidadas: read-only + controle + URLs assinadas + filtros + health/status + webhooks HMAC
// Auth: JWT do usuário (RLS aplicada). CORS restrito. Rate-limit por IP/endpoint.

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCors } from '../_shared/cors.ts';
import { checkRateLimit, RATE_LIMITS } from '../_shared/rateLimiter.ts';
import { securityHeaders } from '../_shared/securityHeaders.ts';
import {
  acknowledgeAlertSchema,
  armDisarmSchema,
  panicSchema,
  parseBody,
  triggerAlertSchema,
} from '../_shared/publicApiSchemas.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

// ============ Whitelists (SQL-injection prevention) ============
const EVENTS_FILTERABLE = new Set(['severity', 'status', 'camera_id']);
const EVENTS_ORDERABLE = new Set(['triggered_at', 'acknowledged_at', 'severity']);
const CAMERAS_FILTERABLE = new Set(['status', 'stream_status', 'location']);
const ALERTS_FILTERABLE = new Set(['severity', 'type', 'camera_id', 'is_read']);
// N-200: a tabela real e `video_clips`; so status/camera_id sao filtravelis de
// forma barata (tem indice ou cardinalidade baixa). `file_url` sai na resposta
// como caminho do bucket, nunca como URL assinada — assinar em lote faria uma
// chamada de storage por linha.
const RECORDINGS_FIELDS =
  'id,camera_id,start_time,end_time,duration,file_url,thumbnail_url,status,created_at';
const RECORDINGS_FILTERABLE = new Set(['status', 'camera_id']);
const RECORDINGS_ORDERABLE = new Set(['start_time', 'created_at', 'duration']);
const MAX_SIGNED_URL_TTL = 604800; // 7 dias
const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(body: unknown, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...securityHeaders(),
      ...cors,
      'Content-Type': 'application/json',
      'X-API-Version': '1',
    },
  });
}

interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

/** Envelope de erro documentado em docs/API_CONVENTIONS.md. */
function apiError(
  code: string,
  message: string,
  status: number,
  cors: Record<string, string>,
  details?: unknown
): Response {
  const error: ApiError = { code, message };
  if (details !== undefined) error.details = details;
  return json({ error }, status, cors);
}

interface Filters {
  page: number;
  limit: number;
  from?: string;
  to?: string;
  order?: { column: string; ascending: boolean };
  where: Record<string, string>;
}

function parseFilters(
  url: URL,
  filterableSet: Set<string>,
  orderableSet: Set<string>
): Filters | { error: string } {
  const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(url.searchParams.get('limit') ?? '20', 10) || 20)
  );

  const where: Record<string, string> = {};
  const filterRaw = url.searchParams.get('filter');
  if (filterRaw) {
    // formato: "campo:valor,campo:valor"
    for (const part of filterRaw.split(',')) {
      const [col, ...rest] = part.split(':');
      const val = rest.join(':');
      if (!col || !val) return { error: `filter mal formatado: ${part}` };
      if (!filterableSet.has(col)) {
        return { error: `campo não filtrável: ${col}` };
      }
      if (val.length > 128) {
        return { error: `valor de filtro excede 128 chars` };
      }
      if (col.endsWith('_id') && !UUID_RX.test(val)) {
        return { error: `${col} deve ser UUID` };
      }
      where[col] = val;
    }
  }
  // Compat: aceitar camera_id/severity soltos
  for (const legacy of ['camera_id', 'severity', 'status', 'type']) {
    const v = url.searchParams.get(legacy);
    if (v && filterableSet.has(legacy)) where[legacy] = v;
  }

  let order: Filters['order'];
  const orderRaw = url.searchParams.get('order');
  if (orderRaw) {
    const ascending = !orderRaw.startsWith('-');
    const column = ascending ? orderRaw : orderRaw.slice(1);
    if (!orderableSet.has(column)) {
      return { error: `coluna não ordenável: ${column}` };
    }
    order = { column, ascending };
  }

  return {
    page,
    limit,
    // N-199: o contrato publicado usa `start_date`/`end_date`; `from`/`to`
    // continuam aceitos para quem ja integrou.
    from: url.searchParams.get('from') ?? url.searchParams.get('start_date') ?? undefined,
    to: url.searchParams.get('to') ?? url.searchParams.get('end_date') ?? undefined,
    where,
    order,
  };
}

function applyWhere<T>(q: T, where: Record<string, string>): T {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let cur: any = q;
  for (const [k, v] of Object.entries(where)) cur = cur.eq(k, v);
  return cur;
}

async function authenticate(
  req: Request
): Promise<{ supabase: SupabaseClient; userId: string } | { error: Response }> {
  const cors = getCorsHeaders(req);
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return {
      error: apiError('UNAUTHORIZED', 'Unauthorized: missing Bearer token', 401, cors),
    };
  }
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const token = authHeader.replace('Bearer ', '');
  const { data: claims, error } = await supabase.auth.getClaims(token);
  if (error || !claims?.claims?.sub) {
    return {
      error: apiError('UNAUTHORIZED', 'Unauthorized: invalid token', 401, cors),
    };
  }
  return { supabase, userId: claims.claims.sub as string };
}

// Fire-and-forget usage logging (não bloqueia resposta)
function logUsageAsync(params: {
  userId: string | null;
  method: string;
  path: string;
  status: number;
  latencyMs: number;
  ipHash: string | null;
}): void {
  try {
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!serviceKey) return;
    const admin = createClient(SUPABASE_URL, serviceKey, {
      auth: { persistSession: false },
    });
    const group = params.path.replace(/[0-9a-f-]{36}/gi, ':id').slice(0, 64);
    // Não aguardamos (fire-and-forget)
    admin
      .from('api_usage_logs')
      .insert({
        user_id: params.userId,
        method: params.method,
        path: params.path.slice(0, 512),
        endpoint_group: group,
        status: params.status,
        latency_ms: params.latencyMs,
        ip_hash: params.ipHash,
        api_version: 'v1',
      })
      .then(
        () => {},
        () => {}
      ); // silent
  } catch {
    /* nunca deixar telemetria falhar a request */
  }
}

async function hashIp(ip: string): Promise<string> {
  const data = new TextEncoder().encode(ip + '|visao-salt-v1');
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf))
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req: Request) => {
  const startedAt = Date.now();
  const preflight = handleCors(req);
  if (preflight) return preflight;
  const cors = getCorsHeaders(req);

  const url = new URL(req.url);
  const path = url.pathname.replace(/^.*?(\/v1\/)/, '$1');
  const method = req.method;
  const ipRaw = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const ipHash = await hashIp(ipRaw);

  const finish = (res: Response, userId: string | null): Response => {
    logUsageAsync({
      userId,
      method,
      path,
      status: res.status,
      latencyMs: Date.now() - startedAt,
      ipHash,
    });
    return res;
  };

  // ============ Rota pública: /v1/health ============
  if (path === '/v1/health' && method === 'GET') {
    return finish(
      json(
        {
          status: 'ok',
          version: '1.0.0',
          timestamp: new Date().toISOString(),
        },
        200,
        cors
      ),
      null
    );
  }

  // Rate-limit por endpoint (panic é mais restritivo)
  const rlConfig =
    path.includes('/panic') || path.includes('/trigger-alert')
      ? RATE_LIMITS.sensitive
      : RATE_LIMITS.standard;
  const rl = checkRateLimit(req, rlConfig, `public-api:${path}`, cors);
  if (!rl.allowed) return finish(rl.response, null);

  const auth = await authenticate(req);
  if ('error' in auth) return finish(auth.error, null);
  const { supabase, userId } = auth;

  const wrap = (res: Response): Response => finish(res, userId);

  try {
    // ============ /v1/status (autenticado) ============
    if (path === '/v1/status' && method === 'GET') {
      const { count: camerasCount } = await supabase
        .from('cameras')
        .select('id', { count: 'exact', head: true });
      return wrap(
        json(
          {
            status: 'healthy',
            user_id: userId,
            cameras_visible: camerasCount ?? 0,
            rate_limit: { remaining: rl.remaining, resetAt: rl.resetAt },
            api_version: '1.0.0',
          },
          200,
          cors
        )
      );
    }

    // ============ GET /v1/cameras ============
    if (path === '/v1/cameras' && method === 'GET') {
      const parsed = parseFilters(url, CAMERAS_FILTERABLE, new Set(['created_at', 'name']));
      if ('error' in parsed) {
        return wrap(apiError('VALIDATION_ERROR', parsed.error, 400, cors));
      }
      const offset = (parsed.page - 1) * parsed.limit;
      let q = supabase
        .from('cameras')
        // Colunas explícitas: `stream_url` é service_role only (Wave Fortress 3),
        // e `.select('*')` mandava a URL crua do cofre para o integrador.
        .select('id,name,location,status,type,created_at,updated_at,thumbnail,stream_status', {
          count: 'exact',
        })
        .range(offset, offset + parsed.limit - 1);
      q = applyWhere(q, parsed.where);
      q = parsed.order
        ? q.order(parsed.order.column, { ascending: parsed.order.ascending })
        : q.order('created_at', { ascending: false });
      const { data, error, count } = await q;
      if (error) throw error;
      return wrap(
        json(
          {
            data,
            meta: {
              total: count ?? 0,
              page: parsed.page,
              limit: parsed.limit,
              hasMore: (count ?? 0) > offset + parsed.limit,
            },
          },
          200,
          cors
        )
      );
    }

    // ============ GET /v1/cameras/:id ============
    const camMatch = path.match(/^\/v1\/cameras\/([0-9a-f-]{36})$/i);
    if (camMatch && method === 'GET') {
      const { data, error } = await supabase
        .from('cameras')
        .select(
          'id,name,location,status,type,created_at,updated_at,thumbnail,stream_status,last_activity'
        )
        .eq('id', camMatch[1])
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        return wrap(apiError('NOT_FOUND', 'Camera not found', 404, cors));
      }
      return wrap(json({ data }, 200, cors));
    }

    // ============ POST /v1/cameras/:id/arm | /disarm  (Onda 44 + 57) ============
    const armMatch = path.match(/^\/v1\/cameras\/([0-9a-f-]{36})\/(arm|disarm)$/i);
    if (armMatch && method === 'POST') {
      const [, camId, action] = armMatch;
      const raw = await req.json().catch(() => ({}));
      const parsed = parseBody(armDisarmSchema, raw);
      if ('error' in parsed) return wrap(json(parsed.error, 400, cors));
      const reason = parsed.data.reason ?? null;
      if (action === 'disarm' && !reason) {
        return wrap(json({ error: "Campo 'reason' obrigatório para disarm" }, 400, cors));
      }
      const { data: cam, error: cErr } = await supabase
        .from('cameras')
        .select('id,user_id')
        .eq('id', camId)
        .maybeSingle();
      if (cErr) throw cErr;
      if (!cam) {
        return wrap(apiError('NOT_FOUND', 'Camera not found', 404, cors));
      }
      const { data, error } = await supabase
        .from('arm_disarm_states')
        .upsert(
          {
            camera_id: camId,
            user_id: userId,
            is_armed: action === 'arm',
            reason,
            armed_at: action === 'arm' ? new Date().toISOString() : null,
            disarmed_at: action === 'disarm' ? new Date().toISOString() : null,
          },
          { onConflict: 'camera_id' }
        )
        .select()
        .maybeSingle();
      if (error) throw error;
      return wrap(json({ data, action }, 200, cors));
    }

    // ============ POST /v1/alerts/:id/acknowledge (Onda 44 + 57) ============
    const ackMatch = path.match(/^\/v1\/alerts\/([0-9a-f-]{36})\/acknowledge$/i);
    if (ackMatch && method === 'POST') {
      const alertId = ackMatch[1];
      const raw = await req.json().catch(() => ({}));
      const parsed = parseBody(acknowledgeAlertSchema, raw);
      if ('error' in parsed) return wrap(json(parsed.error, 400, cors));
      // N-196: le o estado antes de escrever. Sem isso o `acknowledged_at` era
      // sobrescrito a cada chamada e `idempotent` saia sempre true.
      const { data: atual, error: aErr } = await supabase
        .from('event_alerts')
        .select('id,status,acknowledged_at')
        .eq('id', alertId)
        .maybeSingle();
      if (aErr) throw aErr;
      if (!atual) {
        return wrap(apiError('NOT_FOUND', 'Alert not found or not accessible', 404, cors));
      }

      const jaConfirmado = atual.status === 'acknowledged' || atual.acknowledged_at !== null;
      if (jaConfirmado) {
        const { data, error } = await supabase
          .from('event_alerts')
          .select()
          .eq('id', alertId)
          .maybeSingle();
        if (error) throw error;
        return wrap(json({ data, idempotent: true }, 200, cors));
      }

      const { data, error } = await supabase
        .from('event_alerts')
        .update({
          status: 'acknowledged',
          acknowledged_at: new Date().toISOString(),
          acknowledged_by: userId,
        })
        .eq('id', alertId)
        .is('acknowledged_at', null)
        .select()
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        return wrap(apiError('NOT_FOUND', 'Alert not found or not accessible', 404, cors));
      }
      return wrap(json({ data, idempotent: false }, 200, cors));
    }

    // ============ POST /v1/panic (Onda 44 + 57) ============
    if (path === '/v1/panic' && method === 'POST') {
      const raw = await req.json().catch(() => ({}));
      const parsed = parseBody(panicSchema, raw);
      if ('error' in parsed) return wrap(json(parsed.error, 400, cors));
      const description = parsed.data.message ?? 'Panic acionado via API';
      const cameraId = parsed.data.camera_id ?? null;
      const { data, error } = await supabase
        .from('panic_events')
        .insert({
          user_id: userId,
          camera_id: cameraId,
          description,
          source: 'api_v1',
          triggered_at: new Date().toISOString(),
          latitude: parsed.data.latitude ?? null,
          longitude: parsed.data.longitude ?? null,
        })
        .select()
        .maybeSingle();
      if (error) throw error;
      return wrap(json({ data }, 201, cors));
    }

    // ============ POST /v1/trigger-alert (N-189) ============
    // Alerta manual vindo de integração externa (botão/webhook/SDK).
    if (path === '/v1/trigger-alert' && method === 'POST') {
      const raw = await req.json().catch(() => ({}));
      const parsed = parseBody(triggerAlertSchema, raw);
      if ('error' in parsed) return wrap(json(parsed.error, 400, cors));
      const { camera_id, camera_name, type, severity, message, thumbnail, occurred_at } =
        parsed.data;

      let resolvedName = camera_name ?? null;
      if (camera_id) {
        const { data: cam, error: camErr } = await supabase
          .from('cameras')
          .select('id,name')
          .eq('id', camera_id)
          .maybeSingle();
        if (camErr) throw camErr;
        if (!cam) {
          return wrap(apiError('NOT_FOUND', 'Camera not found or not accessible', 404, cors));
        }
        resolvedName = cam.name;
      }

      const { data, error } = await supabase
        .from('alerts')
        .insert({
          user_id: userId,
          camera_id: camera_id ?? null,
          camera_name: resolvedName,
          type,
          severity,
          message,
          thumbnail: thumbnail ?? null,
          timestamp: occurred_at ?? new Date().toISOString(),
          is_read: false,
          is_test: false,
        })
        .select()
        .maybeSingle();
      if (error) throw error;
      return wrap(json({ data }, 201, cors));
    }

    // ============ GET /v1/clips/:id/url  (Onda 44 — signed URL) ============
    const clipMatch = path.match(/^\/v1\/clips\/([0-9a-f-]{36})\/url$/i);
    if (clipMatch && method === 'GET') {
      const ttl = Math.min(
        MAX_SIGNED_URL_TTL,
        Math.max(60, parseInt(url.searchParams.get('ttl') ?? '3600', 10) || 3600)
      );
      const { data: clip, error: cErr } = await supabase
        .from('video_clips')
        .select('id,file_url')
        .eq('id', clipMatch[1])
        .maybeSingle();
      if (cErr) throw cErr;
      if (!clip?.file_url) {
        return wrap(apiError('NOT_FOUND', 'Clip not found', 404, cors));
      }

      // N-194: `video_clips` nao tem `storage_path`. Quando o `file_url` ja e um
      // link absoluto (CDN/Storage publico) devolve ele; quando e caminho do
      // bucket `recordings`, assina.
      if (/^https?:\/\//i.test(clip.file_url)) {
        return wrap(
          json({ data: { url: clip.file_url, expires_in: null, signed: false } }, 200, cors)
        );
      }
      const storagePath = clip.file_url.replace(/^\/+/, '').replace(/^recordings\//, '');
      const { data: signed, error: sErr } = await supabase.storage
        .from('recordings')
        .createSignedUrl(storagePath, ttl);
      if (sErr) throw sErr;
      return wrap(
        json({ data: { url: signed.signedUrl, expires_in: ttl, signed: true } }, 200, cors)
      );
    }

    // ============ GET /v1/events ============
    if (path === '/v1/events' && method === 'GET') {
      const parsed = parseFilters(url, EVENTS_FILTERABLE, EVENTS_ORDERABLE);
      if ('error' in parsed) {
        return wrap(apiError('VALIDATION_ERROR', parsed.error, 400, cors));
      }
      const offset = (parsed.page - 1) * parsed.limit;
      let q = supabase
        .from('event_alerts')
        .select('id,event_id,camera_id,severity,status,triggered_at,acknowledged_at,description', {
          count: 'exact',
        })
        .range(offset, offset + parsed.limit - 1);
      if (parsed.from) q = q.gte('triggered_at', parsed.from);
      if (parsed.to) q = q.lte('triggered_at', parsed.to);
      q = applyWhere(q, parsed.where);
      q = parsed.order
        ? q.order(parsed.order.column, { ascending: parsed.order.ascending })
        : q.order('triggered_at', { ascending: false });
      const { data, error, count } = await q;
      if (error) throw error;
      return wrap(
        json(
          {
            data,
            meta: {
              total: count ?? 0,
              page: parsed.page,
              limit: parsed.limit,
              hasMore: (count ?? 0) > offset + parsed.limit,
            },
          },
          200,
          cors
        )
      );
    }

    // ============ GET /v1/events/count ============
    if (path === '/v1/events/count' && method === 'GET') {
      const parsed = parseFilters(url, EVENTS_FILTERABLE, EVENTS_ORDERABLE);
      if ('error' in parsed) {
        return wrap(apiError('VALIDATION_ERROR', parsed.error, 400, cors));
      }
      let q = supabase.from('event_alerts').select('id', {
        count: 'exact',
        head: true,
      });
      if (parsed.from) q = q.gte('triggered_at', parsed.from);
      if (parsed.to) q = q.lte('triggered_at', parsed.to);
      q = applyWhere(q, parsed.where);
      const { count, error } = await q;
      if (error) throw error;
      return wrap(json({ data: { count: count ?? 0 } }, 200, cors));
    }

    // ============ GET /v1/events/summary (Onda 45) ============
    if (path === '/v1/events/summary' && method === 'GET') {
      const parsed = parseFilters(url, EVENTS_FILTERABLE, EVENTS_ORDERABLE);
      if ('error' in parsed) {
        return wrap(apiError('VALIDATION_ERROR', parsed.error, 400, cors));
      }
      let q = supabase.from('event_alerts').select('severity,status');
      if (parsed.from) q = q.gte('triggered_at', parsed.from);
      if (parsed.to) q = q.lte('triggered_at', parsed.to);
      q = applyWhere(q, parsed.where);
      const { data, error } = await q;
      if (error) throw error;
      const bySeverity: Record<string, number> = {};
      const byStatus: Record<string, number> = {};
      for (const row of data ?? []) {
        const sev = String(row.severity ?? 'unknown');
        const st = String(row.status ?? 'unknown');
        bySeverity[sev] = (bySeverity[sev] ?? 0) + 1;
        byStatus[st] = (byStatus[st] ?? 0) + 1;
      }
      return wrap(
        json(
          {
            data: {
              total: data?.length ?? 0,
              by_severity: bySeverity,
              by_status: byStatus,
              window: { from: parsed.from ?? null, to: parsed.to ?? null },
            },
          },
          200,
          cors
        )
      );
    }

    // ============ N-200: GET /v1/recordings ============
    // A tabela real e `video_clips` (nao existe `recordings` no schema). O
    // contrato expoe o nome que o guia usa e traduz para a coluna real, como
    // ja acontece com `acknowledged` -> `is_read` em /v1/alerts.
    if (path === '/v1/recordings' && method === 'GET') {
      const parsed = parseFilters(url, RECORDINGS_FILTERABLE, RECORDINGS_ORDERABLE);
      if ('error' in parsed) {
        return wrap(apiError('VALIDATION_ERROR', parsed.error, 400, cors));
      }
      const offset = (parsed.page - 1) * parsed.limit;
      let q = supabase
        .from('video_clips')
        .select(RECORDINGS_FIELDS, { count: 'exact' })
        .range(offset, offset + parsed.limit - 1);
      if (parsed.from) q = q.gte('start_time', parsed.from);
      if (parsed.to) q = q.lte('start_time', parsed.to);
      q = applyWhere(q, parsed.where);
      q = parsed.order
        ? q.order(parsed.order.column, { ascending: parsed.order.ascending })
        : q.order('start_time', { ascending: false });
      const { data, error, count } = await q;
      if (error) throw error;
      return wrap(
        json(
          {
            data,
            meta: {
              total: count ?? 0,
              page: parsed.page,
              limit: parsed.limit,
              hasMore: (count ?? 0) > offset + parsed.limit,
            },
          },
          200,
          cors
        )
      );
    }

    // ============ N-200: GET /v1/recordings/:id/url ============
    const recUrlMatch = path.match(/^\/v1\/recordings\/([0-9a-f-]{36})\/url$/i);
    if (recUrlMatch && method === 'GET') {
      const ttl = Math.min(
        MAX_SIGNED_URL_TTL,
        Math.max(60, parseInt(url.searchParams.get('ttl') ?? '3600', 10) || 3600)
      );
      const { data: clip, error: rErr } = await supabase
        .from('video_clips')
        .select('id,file_url')
        .eq('id', recUrlMatch[1])
        .maybeSingle();
      if (rErr) throw rErr;
      if (!clip?.file_url) {
        return wrap(apiError('NOT_FOUND', 'Recording not found', 404, cors));
      }
      if (/^https?:\/\//i.test(clip.file_url)) {
        return wrap(
          json({ data: { url: clip.file_url, expires_in: null, signed: false } }, 200, cors)
        );
      }
      const storagePath = clip.file_url.replace(/^\/+/, '').replace(/^recordings\//, '');
      const { data: signed, error: sErr } = await supabase.storage
        .from('recordings')
        .createSignedUrl(storagePath, ttl);
      if (sErr) throw sErr;
      return wrap(
        json({ data: { url: signed.signedUrl, expires_in: ttl, signed: true } }, 200, cors)
      );
    }

    // ============ N-200: DELETE /v1/recordings/:id ============
    // Apaga a linha e o objeto do bucket. A RLS de `video_clips` so permite
    // DELETE do proprio dono, entao um id alheio devolve 404 sem vazar
    // existencia. O objeto e removido depois da linha: se o storage falhar a
    // resposta diz `storage_deleted: false` e o arquivo orfao fica para a
    // rotina diaria de retencao, em vez de sumir o indice com o blob vivo.
    const recDelMatch = path.match(/^\/v1\/recordings\/([0-9a-f-]{36})$/i);
    if (recDelMatch && method === 'DELETE') {
      const { data: clip, error: dErr } = await supabase
        .from('video_clips')
        .select('id,file_url')
        .eq('id', recDelMatch[1])
        .maybeSingle();
      if (dErr) throw dErr;
      if (!clip) {
        return wrap(apiError('NOT_FOUND', 'Recording not found', 404, cors));
      }
      const { error: delErr } = await supabase
        .from('video_clips')
        .delete()
        .eq('id', recDelMatch[1]);
      if (delErr) throw delErr;
      let storageDeleted = false;
      const raw = clip.file_url ?? '';
      if (raw && !/^https?:\/\//i.test(raw)) {
        const storagePath = raw.replace(/^\/+/, '').replace(/^recordings\//, '');
        const { error: rmErr } = await supabase.storage.from('recordings').remove([storagePath]);
        storageDeleted = !rmErr;
      }
      return wrap(
        json(
          {
            data: {
              id: recDelMatch[1],
              deleted: true,
              storage_deleted: storageDeleted,
            },
          },
          200,
          cors
        )
      );
    }

    // ============ N-201: GET /v1/analytics/{dashboard,alerts,recognition} ============
    const analyticsMatch = path.match(/^\/v1\/analytics\/(dashboard|alerts|recognition)$/);
    if (analyticsMatch && method === 'GET') {
      const windowDays = Math.min(
        365,
        Math.max(1, parseInt(url.searchParams.get('days') ?? '7', 10) || 7)
      );
      const since = new Date(Date.now() - windowDays * 86_400_000).toISOString();
      const bucket = url.searchParams.get('group_by') === 'hour' ? 'hour' : 'day';
      const trunc = bucket === 'hour' ? 'hour' : 'day';

      if (analyticsMatch[1] === 'alerts') {
        // Uma consulta so, agregando no banco: trazer 24 mil alertas para contar
        // no edge estouraria memoria e tempo. `analytics_alerts_series` devolve
        // dia + severidade + total, e o resumo por severidade sai do mesmo dado.
        const { data, error } = await supabase.rpc('analytics_alerts_series', {
          p_since: since,
          p_bucket: trunc,
        });
        if (error) throw error;
        const rows = (data ?? []) as Array<{ bucket: string; severity: string; total: number }>;
        const bySeverity: Record<string, number> = {};
        for (const r of rows) {
          bySeverity[r.severity] = (bySeverity[r.severity] ?? 0) + r.total;
        }
        return wrap(
          json(
            {
              data: {
                window_days: windowDays,
                bucket,
                series: rows,
                totals: {
                  by_severity: bySeverity,
                  total: Object.values(bySeverity).reduce((a, b) => a + b, 0),
                },
              },
            },
            200,
            cors
          )
        );
      }

      if (analyticsMatch[1] === 'recognition') {
        // `recognition_logs` e por evento e pode ter muitas linhas: usa a RPC
        // agregadora pelos mesmos motivos de `alerts`.
        const { data, error } = await supabase.rpc('analytics_recognition_series', {
          p_since: since,
          p_bucket: trunc,
        });
        if (error) throw error;
        return wrap(
          json({ data: { window_days: windowDays, bucket, series: data ?? [] } }, 200, cors)
        );
      }

      // dashboard: contagens exatas por tabela (head:true nao transfere linhas).
      const [{ count: cameras }, { count: activeAlerts }, { count: zones }, { count: rules }] =
        await Promise.all([
          supabase.from('cameras').select('id', { head: true, count: 'exact' }),
          supabase.from('alerts').select('id', { head: true, count: 'exact' }).eq('is_read', false),
          supabase.from('zones').select('id', { head: true, count: 'exact' }),
          supabase.from('rules').select('id', { head: true, count: 'exact' }).eq('is_active', true),
        ]);
      const { data: recentAlerts, error: raErr } = await supabase
        .from('alerts')
        .select('id,type,severity,camera_name,created_at')
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(10);
      if (raErr) throw raErr;
      return wrap(
        json(
          {
            data: {
              window_days: windowDays,
              counts: {
                cameras: cameras ?? 0,
                zones: zones ?? 0,
                active_rules: rules ?? 0,
                unread_alerts: activeAlerts ?? 0,
              },
              recent_alerts: recentAlerts ?? [],
            },
          },
          200,
          cors
        )
      );
    }

    // ============ GET /v1/alerts ============
    if (path === '/v1/alerts' && method === 'GET') {
      const parsed = parseFilters(url, ALERTS_FILTERABLE, new Set(['created_at']));
      if ('error' in parsed) {
        return wrap(apiError('VALIDATION_ERROR', parsed.error, 400, cors));
      }
      // N-195: `alerts` nao tem `acknowledged`; o equivalente e `is_read=false`.
      // Traduz o nome do doc para a coluna real em vez de recusar o filtro.
      const acknowledgedRaw = url.searchParams.get('acknowledged');
      if (acknowledgedRaw !== null) {
        const acknowledged = !/^(false|0|nao|no)$/i.test(acknowledgedRaw.trim());
        parsed.where.is_read = String(acknowledged);
      }
      const offset = (parsed.page - 1) * parsed.limit;
      let q = supabase
        .from('alerts')
        .select('*', { count: 'exact' })
        .range(offset, offset + parsed.limit - 1);
      if (parsed.from) q = q.gte('created_at', parsed.from);
      if (parsed.to) q = q.lte('created_at', parsed.to);
      q = applyWhere(q, parsed.where);
      q = parsed.order
        ? q.order(parsed.order.column, { ascending: parsed.order.ascending })
        : q.order('created_at', { ascending: false });
      const { data, error, count } = await q;
      if (error) throw error;
      return wrap(
        json(
          {
            data,
            meta: {
              total: count ?? 0,
              page: parsed.page,
              limit: parsed.limit,
              hasMore: (count ?? 0) > offset + parsed.limit,
            },
          },
          200,
          cors
        )
      );
    }

    return wrap(apiError('NOT_FOUND', 'Not found', 404, cors, { path, method }));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return wrap(
      apiError(
        'INTERNAL_ERROR',
        'Internal error',
        500,
        cors,
        Deno.env.get(`ENVIRONMENT`) === `development` ? message : undefined
      )
    );
  }
});
