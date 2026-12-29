// ingest-auth — Onda 124.
// Webhook chamado pelo servidor de mídia (MediaMTX) nos hooks de publish/unpublish.
// Autoriza o envio de vídeo empurrado pela câmera a partir da chave de publicação,
// sem exigir abertura de portas na rede do cliente.
//
// Contrato:
//   POST { action: "publish" | "unpublish", stream_key, protocol?, client_ip? }
//   200 { allowed: true, camera_id }  -> MediaMTX libera o publisher
//   403 { allowed: false, reason }    -> MediaMTX derruba a conexão
//
//   POST { action: "read", path, protocol?, client_ip? }
//   + header `x-visao-leitura: <JWT da sessão>`   -> E142/N-033
//   200 { allowed: true, camera_id }  -> MediaMTX libera a leitura
//   401/403 { allowed: false, reason } -> MediaMTX nega o vídeo
//
// Segurança: a rota é pública para o servidor de mídia, mas a de publicação
// exige o segredo compartilhado `INGEST_WEBHOOK_SECRET` no header
// `x-ingest-secret`. A de leitura NÃO usa o segredo (quem lê é o navegador) e
// sim o JWT da sessão, validado pelo Auth do Supabase; a decisão fica em
// `public.authorize_stream_read`, service_role only.

import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  getContractVersion,
  parseJsonBody,
  validateVersionedPayload,
} from '../_shared/contractValidation.ts';
import {
  IngestAuthSchemaV1,
  IngestAuthSchemaV2,
  StreamReadSchema,
} from '../_shared/webhookSchemas.ts';
import { createLogger } from '../_shared/logger.ts';

const log = createLogger('ingest-auth');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-ingest-secret, x-visao-leitura, x-api-version, x-contract-version',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const j = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

/** Comparação em tempo constante para não vazar o segredo por timing. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** `x-visao-leitura` traz o JWT da sessao do navegador (E142/N-033). */
const HEADER_LEITURA = 'x-visao-leitura';

async function tratarLeitura(
  req: Request,
  bruto: { action?: unknown }
): Promise<Response> {
  const validacao = StreamReadSchema.safeParse(bruto);
  if (!validacao.success) {
    return j({ allowed: false, reason: 'invalid_payload' }, 400);
  }
  const payload = validacao.data;

  const token = req.headers.get(HEADER_LEITURA)?.trim() ?? '';
  if (!token) {
    return j({ allowed: false, reason: 'missing_token' }, 401);
  }

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } }
  );

  // O JWT e validado pelo Auth: assinatura, emissor e expiracao.
  const { data: usuario, error: erroAuth } = await admin.auth.getUser(token);
  if (erroAuth || !usuario?.user?.id) {
    log.warn(
      String(
        JSON.stringify({
          level: 'warn',
          msg: 'stream_read_token_invalido',
          motivo: erroAuth?.message ?? 'sem_usuario',
          ts: new Date().toISOString(),
        })
      )
    );
    return j({ allowed: false, reason: 'invalid_token' }, 401);
  }

  const { data, error } = await admin.rpc('authorize_stream_read', {
    _path: payload.path,
    _sub: usuario.user.id,
  });
  if (error) {
    log.error(
      String(JSON.stringify({ level: 'error', msg: 'stream_read_falhou', detalhe: error.message }))
    );
    return j({ allowed: false, reason: 'internal_error' }, 500);
  }

  const veredito = (data ?? { allowed: false, reason: 'no_verdict' }) as {
    allowed: boolean;
    reason?: string;
    camera_id?: string;
  };

  log.info(
    String(
      JSON.stringify({
        level: veredito.allowed ? 'info' : 'warn',
        msg: 'stream_read_decision',
        allowed: veredito.allowed,
        reason: veredito.reason ?? null,
        camera_id: veredito.camera_id ?? null,
        path: payload.path,
        ts: new Date().toISOString(),
      })
    )
  );

  return j(veredito, veredito.allowed ? 200 : 403);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return j({ error: 'method_not_allowed' }, 405);

  // Parse body with size guard (ingest payloads are small — 10KB limit).
  const bodyResult = await parseJsonBody(req, 10_000, corsHeaders);
  if (!bodyResult.success) return bodyResult.response;

  if (bodyResult.data === null) {
    return j({ allowed: false, reason: 'invalid_json' }, 400);
  }

  // ── E142/N-033: leitura pelo navegador (sem segredo de publicação) ────────
  const bruto = bodyResult.data as { action?: unknown } | null;
  if (bruto?.action === 'read') {
    return await tratarLeitura(req, bruto);
  }

  const expectedSecret = Deno.env.get('INGEST_WEBHOOK_SECRET');
  if (!expectedSecret) {
    log.error(String(JSON.stringify({ level: 'error', msg: 'INGEST_WEBHOOK_SECRET ausente' })));
    return j({ allowed: false, reason: 'misconfigured' }, 500);
  }
  const provided = req.headers.get('x-ingest-secret') ?? '';
  if (!safeEqual(provided, expectedSecret)) {
    return j({ allowed: false, reason: 'unauthorized' }, 401);
  }

  // Validate against versioned schema (V1/V2 with backward compatibility).
  const version = getContractVersion(req);
  const validation = validateVersionedPayload(
    { v1: IngestAuthSchemaV1, v2: IngestAuthSchemaV2 },
    bodyResult.data,
    version,
    corsHeaders
  );
  if (!validation.success) return validation.response;

  const payload = validation.data;
  // Default action to "publish" for backward compat with MediaMTX clients
  // that may omit the field (schema requires it, but we keep the fallback at the DB level).
  const action = payload.action;
  const streamKey = payload.stream_key.trim().toLowerCase();
  const protocol = payload.protocol ?? 'rtmp_push';
  const clientIp = payload.client_ip?.trim().slice(0, 64) || null;

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } }
  );

  try {
    if (action === 'unpublish') {
      const { data, error } = await admin.rpc('mark_ingest_unpublish', {
        _stream_key: streamKey,
      });
      if (error) throw new Error(error.message);
      return j({ ok: Boolean((data as { ok?: boolean } | null)?.ok) });
    }

    const { data, error } = await admin.rpc('authorize_ingest_publish', {
      _stream_key: streamKey,
      _client_ip: clientIp,
      _protocol: protocol,
    });
    if (error) throw new Error(error.message);

    const verdict = (data ?? { allowed: false, reason: 'no_verdict' }) as {
      allowed: boolean;
      reason?: string;
      camera_id?: string;
    };

    // Log estruturado sem a chave: auditoria sem vazar credencial.
    log.info(
      String(
        JSON.stringify({
          level: verdict.allowed ? 'info' : 'warn',
          msg: 'ingest_publish_decision',
          allowed: verdict.allowed,
          reason: verdict.reason ?? null,
          camera_id: verdict.camera_id ?? null,
          key_prefix: streamKey.slice(0, 6),
          contract_version: validation.version,
          ts: new Date().toISOString(),
        })
      )
    );

    return j(verdict, verdict.allowed ? 200 : 403);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    log.error(String(JSON.stringify({ level: 'error', msg: 'ingest_auth_failed', detail })));
    return j({ allowed: false, reason: 'internal_error' }, 500);
  }
});
