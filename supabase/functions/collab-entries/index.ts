/**
 * Onda 127 `collab-entries`: compartilhar e revogar placas na rede colaborativa.
 *
 * Por que existe: `share_collab_plate` e `revoke_collab_entry` são `service_role`
 * apenas, de propósito. Expostas a `authenticated`, a rotina viraria oráculo de
 * placas — bastava testar hashes para descobrir o acervo das outras
 * organizações. A tela precisa escrever, então a escrita passa por aqui:
 *
 *  1. `verify_jwt = true` no config (assinatura validada pela plataforma).
 *  2. `getUser()` revalida a sessão e o `orgId` do corpo precisa estar entre as
 *     organizações do chamador (`collab_user_orgs`), senão 403.
 *  3. A escrita usa service role, mas só depois da checagem acima; toda a
 *     decisão de política (membro ativo, severidade, TTL, cota) continua no
 *     banco — esta função não reimplementa regra de negócio.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCors } from '../_shared/cors.ts';
import { checkRateLimit, RATE_LIMITS } from '../_shared/rateLimiter.ts';
import { createLogger } from '../_shared/logger.ts';

const log = createLogger('collab-entries');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const json = (body: unknown, status: number, req: Request) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
  });

const asUuid = (value: unknown): string | null =>
  typeof value === 'string' && UUID_RE.test(value) ? value.toLowerCase() : null;

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== 'POST') {
    return json({ error: 'method_not_allowed' }, 405, req);
  }

  const ipLimit = checkRateLimit(req, RATE_LIMITS.standard, 'collab-entries', getCorsHeaders(req));
  if (!ipLimit.allowed) return ipLimit.response;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ error: 'invalid_json' }, 400, req);
  }

  const action = body.action;
  const networkId = asUuid(body.networkId);
  const orgId = asUuid(body.orgId);
  if (action !== 'share' && action !== 'revoke') {
    return json({ error: 'unsupported_action' }, 400, req);
  }
  if (!networkId || !orgId) {
    return json({ error: 'invalid_arguments' }, 400, req);
  }

  const url = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const authorization = req.headers.get('Authorization') ?? '';

  // Cliente do chamador: é ele quem prova quem é e quais organizações alcança.
  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
  });
  const { data: authData, error: authError } = await caller.auth.getUser();
  if (authError || !authData?.user) {
    return json({ error: 'unauthorized' }, 401, req);
  }

  const { data: orgRows, error: orgError } = await caller.rpc('collab_user_orgs', {
    _user_id: authData.user.id,
  });
  if (orgError) {
    return json({ error: 'organization_lookup_failed' }, 500, req);
  }
  const callerOrgs = (orgRows ?? []).map((row: unknown) =>
    typeof row === 'string' ? row.toLowerCase() : ''
  );
  if (!callerOrgs.includes(orgId)) {
    return json({ error: 'not_authorized' }, 403, req);
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  if (action === 'share') {
    const plate = typeof body.plate === 'string' ? body.plate : '';
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    const severity = Number(body.severity);
    const ttlDays =
      body.ttlDays === null || body.ttlDays === undefined ? null : Number(body.ttlDays);

    if (!plate) return json({ accepted: false, rejection: 'invalid_plate' }, 200, req);
    if (!reason) return json({ accepted: false, rejection: 'missing_reason' }, 200, req);
    if (!Number.isInteger(severity)) {
      return json({ accepted: false, rejection: 'severity_out_of_range' }, 200, req);
    }
    if (ttlDays !== null && !Number.isInteger(ttlDays)) {
      return json({ accepted: false, rejection: 'ttl_out_of_range' }, 200, req);
    }

    const { data, error } = await admin.rpc('share_collab_plate', {
      _network_id: networkId,
      _org_id: orgId,
      _plate: plate,
      _severity: severity,
      _reason: reason,
      _ttl_days: ttlDays,
    });
    if (error) {
      log.error('collab_entries.share_failed', { detalhe: error.message });
      return json({ accepted: false, rejection: 'edge_unavailable' }, 200, req);
    }
    const row = (Array.isArray(data) ? data[0] : data) as {
      accepted?: boolean;
      entry_id?: string;
      rejection?: string | null;
    } | null;
    return json(
      {
        accepted: row?.accepted === true,
        entryId: row?.entry_id ?? null,
        rejection: row?.rejection ?? null,
      },
      200,
      req
    );
  }

  const entryId = asUuid(body.entryId);
  if (!entryId) return json({ error: 'invalid_arguments' }, 400, req);

  const { data, error } = await admin.rpc('revoke_collab_entry', {
    _entry_id: entryId,
    _org_id: orgId,
  });
  if (error) {
    log.error('collab_entries.revoke_failed', { detalhe: error.message });
    return json({ revoked: false, error: 'edge_unavailable' }, 200, req);
  }
  return json({ revoked: data === true }, 200, req);
});
