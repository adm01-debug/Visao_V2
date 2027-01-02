// VISÃO — Public REST API v1
// Ondas 43-47+49 consolidadas: read-only + controle + URLs assinadas + filtros + health/status + webhooks HMAC
// Auth: JWT do usuário ou API Key de integrador (N-182); a RLS vale nos dois. CORS
// restrito. Rate-limit por IP/endpoint.

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCors } from '../_shared/cors.ts';
import { checkRateLimit, RATE_LIMITS } from '../_shared/rateLimiter.ts';
import { securityHeaders } from '../_shared/securityHeaders.ts';
import { extrairApiKey, resolverApiKey } from '../_shared/apiKeys.ts';
import {
  acknowledgeAlertSchema,
  armDisarmSchema,
  createCameraSchema,
  compareFacesApiSchema,
  createPersonSchema,
  createRecordingSchema,
  createZoneSchema,
  panicSchema,
  parseBody,
  identifyFaceSchema,
  triggerAlertSchema,
  updateCameraSchema,
  updatePersonSchema,
  updateZoneSchema,
} from '../_shared/publicApiSchemas.ts';

// N-184: escrita pela API v1. Colunas explícitas — `stream_url` é service_role
// only e nunca pode voltar para o integrador.
const CAMERA_COLUNAS_PUBLICAS =
  'id,name,location,status,type,version,latitude,longitude,created_at,updated_at,thumbnail,stream_status';
const ZONE_COLUNAS_PUBLICAS = 'id,camera_id,name,type,points,color,is_active,created_at';
// N-178: `face_encoding` e `encoding_*` sao dados biometricos — nunca saem pela API.
const PERSON_COLUNAS_PUBLICAS =
  'id,name,role,department,photo_url,is_active,list_type,notes,created_at,updated_at';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

// ============ Whitelists (SQL-injection prevention) ============
const EVENTS_FILTERABLE = new Set(['severity', 'status', 'camera_id']);
const EVENTS_ORDERABLE = new Set(['triggered_at', 'acknowledged_at', 'severity']);
const CAMERAS_FILTERABLE = new Set(['status', 'stream_status', 'location']);
const ALERTS_FILTERABLE = new Set(['severity', 'type', 'camera_id', 'is_read']);
const PEOPLE_FILTERABLE = new Set(['list_type', 'role', 'department', 'is_active']);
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

  // N-182: chave de integrador (`vsk_...`) em `X-Api-Key` ou no Bearer.
  const apiKey = extrairApiKey(req);
  if (apiKey) {
    const resolvida = await resolverApiKey(apiKey);
    if (!resolvida.ok) {
      return {
        error: apiError('UNAUTHORIZED', `Unauthorized: ${resolvida.motivo}`, 401, cors),
      };
    }
    // Cliente criado com a sessao do dono da chave: a RLS continua valendo,
    // que e o que separa os dados de um cliente dos de outro.
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${resolvida.chave.accessToken}` } },
    });
    return { supabase, userId: resolvida.chave.userId };
  }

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

// N-438: o trabalho pesado de comparacao facial vive na edge `compare-faces`.
// A API v1 so orquestra (candidatos, limiar, envelope) — duplicar o prompt e o
// provedor aqui criaria duas verdades sobre o mesmo modelo.
type ComparacaoFacial =
  | { ok: true; similarity: number; matched: boolean; confidence: number }
  | { ok: false; error: string };

async function invokeCompareFaces(params: {
  sourceImage: string;
  targetImage: string;
  threshold: number;
  timeoutMs?: number;
}): Promise<ComparacaoFacial> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), params.timeoutMs ?? 20_000);
  try {
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? SUPABASE_ANON_KEY;
    const res = await fetch(`${SUPABASE_URL}/functions/v1/compare-faces`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({
        sourceImage: params.sourceImage,
        targetImage: params.targetImage,
        threshold: params.threshold,
      }),
    });
    const body = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      error?: string;
      result?: { similarity?: number; matched?: boolean; confidence?: number };
    };
    if (!res.ok || !body.success || !body.result) {
      return {
        ok: false,
        error: typeof body.error === 'string' ? body.error : `compare-faces HTTP ${res.status}`,
      };
    }
    const similarity = Number(body.result.similarity);
    if (!Number.isFinite(similarity)) {
      return { ok: false, error: 'compare-faces devolveu similaridade invalida' };
    }
    return {
      ok: true,
      similarity,
      matched: Boolean(body.result.matched) || similarity >= params.threshold,
      confidence: Number.isFinite(Number(body.result.confidence))
        ? Number(body.result.confidence)
        : Math.round(similarity * 100),
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'falha ao chamar compare-faces' };
  } finally {
    clearTimeout(timer);
  }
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

  // N-182: com `public-api` em verify_jwt=false (necessario para a API Key), o
  // gateway deixa de ser a porta; a autenticacao (JWT ou chave) roda em
  // `authenticate()`. Nenhum cron chama esta edge — `/v1/health` e publico.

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

    // ============ POST /v1/cameras (N-184) ============
    if (path === '/v1/cameras' && method === 'POST') {
      const raw = await req.json().catch(() => ({}));
      const parsed = parseBody(createCameraSchema, raw);
      if ('error' in parsed) return wrap(json(parsed.error, 400, cors));
      const { data, error } = await supabase
        .from('cameras')
        .insert({
          ...parsed.data,
          user_id: userId,
          latitude: parsed.data.latitude ?? null,
          longitude: parsed.data.longitude ?? null,
        })
        .select(CAMERA_COLUNAS_PUBLICAS)
        .maybeSingle();
      if (error) throw error;
      return wrap(json({ data }, 201, cors));
    }

    // ============ PATCH /v1/cameras/:id (N-184) ============
    const camEditMatch = path.match(/^\/v1\/cameras\/([0-9a-f-]{36})$/i);
    if (camEditMatch && method === 'PATCH') {
      const raw = await req.json().catch(() => ({}));
      const parsed = parseBody(updateCameraSchema, raw);
      if ('error' in parsed) return wrap(json(parsed.error, 400, cors));
      const { version, ...campos } = parsed.data;
      let q = supabase
        .from('cameras')
        .update(campos)
        .eq('id', camEditMatch[1])
        .select(CAMERA_COLUNAS_PUBLICAS);
      // Controle otimista: o trigger `trg_cameras_bump_version` incrementa
      // `version` a cada update, então comparar evita sobrescrever edição alheia.
      if (version !== undefined) q = q.eq('version', version);
      const { data, error } = await q.maybeSingle();
      if (error) throw error;
      if (!data) {
        return wrap(
          json({ error: 'Camera not found, without access or version conflict' }, 409, cors)
        );
      }
      return wrap(json({ data }, 200, cors));
    }

    // ============ DELETE /v1/cameras/:id (N-184) ============
    if (camEditMatch && method === 'DELETE') {
      const { data, error } = await supabase
        .from('cameras')
        .select('id')
        .eq('id', camEditMatch[1])
        .maybeSingle();
      if (error) throw error;
      if (!data) return wrap(json({ error: 'Camera not found or not accessible' }, 404, cors));
      // Arquiva: o banco não devolve a linha, por isso a leitura vem antes.
      const { error: deleteError } = await supabase.from('cameras').delete().eq('id', data.id);
      if (deleteError) throw deleteError;
      return wrap(json({ data: { id: data.id, deleted: true } }, 200, cors));
    }

    // ============ GET /v1/recordings (N-184) ============
    if (path === '/v1/recordings' && method === 'GET') {
      const parsedRange = {
        from: url.searchParams.get('start_date') ?? url.searchParams.get('from') ?? undefined,
        to: url.searchParams.get('end_date') ?? url.searchParams.get('to') ?? undefined,
      };
      const cameraId = url.searchParams.get('camera_id');
      if (cameraId && !UUID_RX.test(cameraId))
        return wrap(json({ error: 'camera_id deve ser UUID' }, 400, cors));
      let q = supabase
        .from('video_clips')
        .select('id,camera_id,start_time,end_time,duration,status,thumbnail_url,created_at', {
          count: 'exact',
        })
        .order('start_time', { ascending: false });
      if (cameraId) q = q.eq('camera_id', cameraId);
      if (parsedRange.from) q = q.gte('start_time', parsedRange.from);
      if (parsedRange.to) q = q.lte('start_time', parsedRange.to);
      const { data, error, count } = await q;
      if (error) throw error;
      return wrap(json({ data, meta: { total: count ?? 0 } }, 200, cors));
    }

    // ============ POST /v1/recordings (N-184) ============
    if (path === '/v1/recordings' && method === 'POST') {
      const raw = await req.json().catch(() => ({}));
      const parsed = parseBody(createRecordingSchema, raw);
      if ('error' in parsed) return wrap(json(parsed.error, 400, cors));
      const { data: cam } = await supabase
        .from('cameras')
        .select('id')
        .eq('id', parsed.data.camera_id)
        .maybeSingle();
      if (!cam) return wrap(json({ error: 'Camera not found or not accessible' }, 404, cors));
      const inicio = new Date(parsed.data.start_time).getTime();
      const fim = new Date(parsed.data.end_time).getTime();
      if (fim <= inicio) {
        return wrap(json({ error: 'end_time deve ser posterior a start_time' }, 400, cors));
      }
      const { data, error } = await supabase
        .from('video_clips')
        .insert({
          camera_id: parsed.data.camera_id,
          user_id: userId,
          file_url: parsed.data.file_url,
          start_time: parsed.data.start_time,
          end_time: parsed.data.end_time,
          duration: parsed.data.duration ?? Math.round((fim - inicio) / 1000),
          thumbnail_url: parsed.data.thumbnail_url ?? null,
          status: 'ready',
        })
        .select('id,camera_id,start_time,end_time,duration,status,thumbnail_url,created_at')
        .maybeSingle();
      if (error) throw error;
      return wrap(json({ data }, 201, cors));
    }

    // ============ DELETE /v1/recordings/:id (N-184) ============
    const recMatch = path.match(/^\/v1\/recordings\/([0-9a-f-]{36})$/i);
    if (recMatch && method === 'DELETE') {
      const { data, error } = await supabase
        .from('video_clips')
        .delete()
        .eq('id', recMatch[1])
        .select('id')
        .maybeSingle();
      if (error) throw error;
      if (!data) return wrap(json({ error: 'Recording not found or not accessible' }, 404, cors));
      return wrap(json({ data: { id: data.id, deleted: true } }, 200, cors));
    }

    // ============ GET /v1/zones (N-184) ============
    if (path === '/v1/zones' && method === 'GET') {
      let q = supabase
        .from('zones')
        .select(ZONE_COLUNAS_PUBLICAS, { count: 'exact' })
        .order('created_at', { ascending: false });
      const cameraId = url.searchParams.get('camera_id');
      if (cameraId) {
        if (!UUID_RX.test(cameraId))
          return wrap(json({ error: 'camera_id deve ser UUID' }, 400, cors));
        q = q.eq('camera_id', cameraId);
      }
      const { data, error, count } = await q;
      if (error) throw error;
      return wrap(json({ data, meta: { total: count ?? 0 } }, 200, cors));
    }

    // ============ POST /v1/zones (N-184) ============
    if (path === '/v1/zones' && method === 'POST') {
      const raw = await req.json().catch(() => ({}));
      const parsed = parseBody(createZoneSchema, raw);
      if ('error' in parsed) return wrap(json(parsed.error, 400, cors));
      // A câmera precisa ser visível para o token (RLS de `cameras`).
      const { data: cam } = await supabase
        .from('cameras')
        .select('id')
        .eq('id', parsed.data.camera_id)
        .maybeSingle();
      if (!cam) return wrap(json({ error: 'Camera not found or not accessible' }, 404, cors));
      const { data, error } = await supabase
        .from('zones')
        .insert({
          camera_id: parsed.data.camera_id,
          user_id: userId,
          name: parsed.data.name,
          type: parsed.data.type,
          points: parsed.data.points,
          color: parsed.data.color ?? null,
          is_active: parsed.data.is_active ?? true,
        })
        .select(ZONE_COLUNAS_PUBLICAS)
        .maybeSingle();
      if (error) throw error;
      return wrap(json({ data }, 201, cors));
    }

    // ============ PATCH / DELETE /v1/zones/:id (N-184) ============
    const zoneMatch = path.match(/^\/v1\/zones\/([0-9a-f-]{36})$/i);
    if (zoneMatch && method === 'PATCH') {
      const raw = await req.json().catch(() => ({}));
      const parsed = parseBody(updateZoneSchema, raw);
      if ('error' in parsed) return wrap(json(parsed.error, 400, cors));
      const { data, error } = await supabase
        .from('zones')
        .update(parsed.data)
        .eq('id', zoneMatch[1])
        .select(ZONE_COLUNAS_PUBLICAS)
        .maybeSingle();
      if (error) throw error;
      if (!data) return wrap(json({ error: 'Zone not found or not accessible' }, 404, cors));
      return wrap(json({ data }, 200, cors));
    }

    if (zoneMatch && method === 'DELETE') {
      const { data, error } = await supabase
        .from('zones')
        .select('id')
        .eq('id', zoneMatch[1])
        .maybeSingle();
      if (error) throw error;
      if (!data) return wrap(json({ error: 'Zone not found or not accessible' }, 404, cors));
      // Arquiva: o banco não devolve a linha, por isso a leitura vem antes.
      const { error: deleteError } = await supabase.from('zones').delete().eq('id', data.id);
      if (deleteError) throw deleteError;
      return wrap(json({ data: { id: data.id, deleted: true } }, 200, cors));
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
          supabase
            .from('rules')
            .select('id', { head: true, count: 'exact' })
            .eq('is_active', true)
            .is('archived_at', null),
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

    // ============ GET /v1/people (N-178) ============
    if (path === '/v1/people' && method === 'GET') {
      const parsed = parseFilters(url, PEOPLE_FILTERABLE, new Set(['created_at', 'name']));
      if ('error' in parsed) {
        return wrap(apiError('VALIDATION_ERROR', parsed.error, 400, cors));
      }
      const offset = (parsed.page - 1) * parsed.limit;
      let q = supabase
        .from('registered_persons')
        .select(PERSON_COLUNAS_PUBLICAS, { count: 'exact' })
        .range(offset, offset + parsed.limit - 1);
      // Cadastro arquivado não é pessoa reconhecível: só ativo aparece na listagem.
      q = q.eq('is_active', true);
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

    // ============ POST /v1/people (N-178) ============
    if (path === '/v1/people' && method === 'POST') {
      const raw = await req.json().catch(() => ({}));
      const parsed = parseBody(createPersonSchema, raw);
      if ('error' in parsed) return wrap(json(parsed.error, 400, cors));
      const { data, error } = await supabase
        .from('registered_persons')
        .insert({ ...parsed.data, user_id: userId })
        .select(PERSON_COLUNAS_PUBLICAS)
        .maybeSingle();
      if (error) throw error;
      return wrap(json({ data }, 201, cors));
    }

    // ============ GET/PATCH/DELETE /v1/people/:id (N-178) ============
    const personMatch = path.match(/^\/v1\/people\/([0-9a-f-]{36})$/i);
    if (personMatch && method === 'GET') {
      const { data, error } = await supabase
        .from('registered_persons')
        .select(PERSON_COLUNAS_PUBLICAS)
        .eq('id', personMatch[1])
        .maybeSingle();
      if (error) throw error;
      if (!data) return wrap(json({ error: 'Person not found or not accessible' }, 404, cors));
      return wrap(json({ data }, 200, cors));
    }
    if (personMatch && method === 'PATCH') {
      const raw = await req.json().catch(() => ({}));
      const parsed = parseBody(updatePersonSchema, raw);
      if ('error' in parsed) return wrap(json(parsed.error, 400, cors));
      const { data, error } = await supabase
        .from('registered_persons')
        .update(parsed.data)
        .eq('id', personMatch[1])
        .select(PERSON_COLUNAS_PUBLICAS)
        .maybeSingle();
      if (error) throw error;
      if (!data) return wrap(json({ error: 'Person not found or not accessible' }, 404, cors));
      return wrap(json({ data }, 200, cors));
    }
    if (personMatch && method === 'DELETE') {
      const { data, error } = await supabase
        .from('registered_persons')
        .select('id')
        .eq('id', personMatch[1])
        .maybeSingle();
      if (error) throw error;
      if (!data) return wrap(json({ error: 'Person not found or not accessible' }, 404, cors));
      // Arquiva: o banco não devolve a linha, por isso a leitura vem antes.
      const { error: deleteError } = await supabase
        .from('registered_persons')
        .delete()
        .eq('id', data.id);
      if (deleteError) throw deleteError;
      return wrap(json({ data: { id: data.id, deleted: true } }, 200, cors));
    }

    // ============ GET/DELETE /v1/alerts/:id (N-177) ============
    const alertByIdMatch = path.match(/^\/v1\/alerts\/([0-9a-f-]{36})$/i);
    if (alertByIdMatch && method === 'GET') {
      const { data, error } = await supabase
        .from('alerts')
        .select('*')
        .eq('id', alertByIdMatch[1])
        .maybeSingle();
      if (error) throw error;
      if (!data) return wrap(json({ error: 'Alert not found or not accessible' }, 404, cors));
      return wrap(json({ data }, 200, cors));
    }
    if (alertByIdMatch && method === 'DELETE') {
      const { data, error } = await supabase
        .from('alerts')
        .select('id')
        .eq('id', alertByIdMatch[1])
        .maybeSingle();
      if (error) throw error;
      if (!data) return wrap(json({ error: 'Alert not found or not accessible' }, 404, cors));
      // Arquiva: o banco não devolve a linha, por isso a leitura vem antes.
      const { error: deleteError } = await supabase.from('alerts').delete().eq('id', data.id);
      if (deleteError) throw deleteError;
      return wrap(json({ data: { id: data.id, deleted: true } }, 200, cors));
    }

    // ============ POST /v1/recognition/identify (N-438) ============
    if (path === '/v1/recognition/identify' && method === 'POST') {
      const raw = await req.json().catch(() => ({}));
      const parsed = parseBody(identifyFaceSchema, raw);
      if ('error' in parsed) return wrap(json(parsed.error, 400, cors));
      const threshold = parsed.data.threshold ?? 0.6;
      const limit = parsed.data.limit ?? 5;
      // So quem tem foto serve de alvo. Sem candidato, a resposta honesta e
      // lista vazia — nao existe match fabricado (biometria e dado sensivel).
      const { data: candidatos, error: errCandidatos } = await supabase
        .from('registered_persons')
        .select('id,name,photo_url')
        .eq('is_active', true)
        .not('photo_url', 'is', null)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (errCandidatos) throw errCandidatos;
      if (!candidatos?.length) {
        return wrap(json({ data: { matches: [], candidates_evaluated: 0, threshold } }, 200, cors));
      }
      const origem = parsed.data.image_base64 ?? parsed.data.image_url!;
      const avaliados: Array<{
        person_id: string;
        name: string;
        similarity: number;
        confidence: number;
      }> = [];
      let falha: string | null = null;
      for (const c of candidatos) {
        const r = await invokeCompareFaces({
          sourceImage: origem,
          targetImage: c.photo_url as string,
          threshold,
        });
        if (!r.ok) {
          falha = r.error;
          break;
        }
        avaliados.push({
          person_id: c.id,
          name: c.name,
          similarity: r.similarity,
          confidence: r.confidence,
        });
      }
      if (falha) {
        return wrap(
          apiError('PROVIDER_UNAVAILABLE', 'Reconhecimento facial indisponivel', 503, cors, {
            detail: falha,
          })
        );
      }
      const matches = avaliados
        .filter((m) => m.similarity >= threshold)
        .sort((a, b) => b.similarity - a.similarity);
      return wrap(
        json({ data: { matches, candidates_evaluated: candidatos.length, threshold } }, 200, cors)
      );
    }

    // ============ POST /v1/recognition/compare (N-438) ============
    if (path === '/v1/recognition/compare' && method === 'POST') {
      const raw = await req.json().catch(() => ({}));
      const parsed = parseBody(compareFacesApiSchema, raw);
      if ('error' in parsed) return wrap(json(parsed.error, 400, cors));
      const threshold = parsed.data.threshold ?? 0.6;
      const imagem1 = parsed.data.image1_base64 ?? parsed.data.image1!;
      const imagem2 = parsed.data.image2_base64 ?? parsed.data.image2!;
      const r = await invokeCompareFaces({
        sourceImage: imagem1,
        targetImage: imagem2,
        threshold,
      });
      if (!r.ok) {
        return wrap(
          apiError('PROVIDER_UNAVAILABLE', 'Reconhecimento facial indisponivel', 503, cors, {
            detail: r.error,
          })
        );
      }
      return wrap(
        json(
          {
            data: {
              similarity: r.similarity,
              match: r.similarity >= threshold,
              confidence: r.confidence,
              threshold,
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
