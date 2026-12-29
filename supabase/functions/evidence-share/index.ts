// N-084 (Onda 192) — compartilhamento efemero e assinado de exportacao probatoria.
//
// Regra inviolavel (docs/reverse/sim-next-1.26-delta.md:50): "Link de
// compartilhamento e efemero e assinado; nunca URL publica de balde."
//
// Por isso nao existe objeto publico em storage. Existe este endpoint:
//   { action: "create", export_id, recipient_label, purpose?, ttl_minutes?, max_uses? }
//       -> { url, token, expires_at, ... }   (exige JWT + capability)
//   { action: "revoke", link_id }            (exige JWT; so o dono)
//   { action: "redeem", token }              (sem JWT; e o proprio link)
//
// O que o destinatario recebe:
//   - o manifesto selado, re-verificado NO SERVIDOR antes de sair (link para
//     prova quebrada e pior que link nenhum);
//   - uma marca d'agua nominal: quem recebeu, quando recebeu e quantos usos
//     restam. Ela fica FORA do manifesto porque `transformations` entra no
//     `rootHash` (custodyManifest.ts:500-503) — escrever ali invalidaria o selo.
//
// O token e `id.secret`, e o que vai ao banco e so o SHA-256 do token inteiro.

import { createClient } from 'npm:@supabase/supabase-js@2';
import { verifyManifest, type CustodyManifest } from '../_shared/custodyManifest.ts';
import { createLogger } from '../_shared/logger.ts';
import { evidenceShareSchema } from '../_shared/adminSchemas.ts';
import { validateInput } from '../_shared/validation.ts';

const log = createLogger('evidence-share');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const j = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const SYSTEM_VERSION = 'visao/192';
const DEFAULT_TTL_MINUTES = 24 * 60;
const MAX_TTL_MINUTES = 7 * 24 * 60;
const DEFAULT_MAX_USES = 3;
const MIN_SECRET_LEN = 32;

/* ---------------- criptografia ---------------- */

const enc = new TextEncoder();

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomHex(byteLength: number): string {
  return toHex(crypto.getRandomValues(new Uint8Array(byteLength)));
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return toHex(new Uint8Array(digest));
}

/** HMAC-SHA-256 do segredo sobre o id publico. Impede forjar link sem o segredo. */
async function signLinkId(secret: string, linkId: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(linkId));
  return toHex(new Uint8Array(mac));
}

/** Comparacao em tempo constante — `===` vazaria o prefixo correto por timing. */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SECRET_RE = /^[0-9a-f]{64}$/;

/* ---------------- validacao ---------------- */

interface CreatePayload {
  export_id: string;
  recipient_label: string;
  purpose: string | null;
  ttl_minutes: number;
  max_uses: number;
}

function parseCreate(
  body: Record<string, unknown>
): { ok: true; value: CreatePayload } | { ok: false; error: string; detail?: string } {
  const exportId = body.export_id;
  if (typeof exportId !== 'string' || exportId.trim() === '') {
    return { ok: false, error: 'invalid_export_id' };
  }

  const labelRaw = body.recipient_label;
  if (typeof labelRaw !== 'string') {
    return {
      ok: false,
      error: 'invalid_recipient_label',
      detail: 'Informe quem vai receber o link.',
    };
  }
  const recipientLabel = labelRaw.trim();
  if (recipientLabel.length < 2 || recipientLabel.length > 120) {
    return { ok: false, error: 'invalid_recipient_label', detail: 'Use de 2 a 120 caracteres.' };
  }

  let purpose: string | null = null;
  if (body.purpose !== undefined && body.purpose !== null) {
    if (typeof body.purpose !== 'string') return { ok: false, error: 'invalid_purpose' };
    purpose = body.purpose.trim().slice(0, 500) || null;
  }

  const ttlRaw = body.ttl_minutes ?? DEFAULT_TTL_MINUTES;
  if (!Number.isInteger(ttlRaw)) return { ok: false, error: 'invalid_ttl' };
  const ttl = ttlRaw as number;
  if (ttl < 5 || ttl > MAX_TTL_MINUTES) {
    return { ok: false, error: 'invalid_ttl', detail: 'De 5 minutos a 7 dias.' };
  }

  const usesRaw = body.max_uses ?? DEFAULT_MAX_USES;
  if (!Number.isInteger(usesRaw)) return { ok: false, error: 'invalid_max_uses' };
  const uses = usesRaw as number;
  if (uses < 1 || uses > 100) {
    return { ok: false, error: 'invalid_max_uses', detail: 'De 1 a 100 acessos.' };
  }

  return {
    ok: true,
    value: {
      export_id: exportId,
      recipient_label: recipientLabel,
      purpose,
      ttl_minutes: ttl,
      max_uses: uses,
    },
  };
}

/* ---------------- servidor ---------------- */

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return j({ error: 'method_not_allowed' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const shareSecret = Deno.env.get('SHARE_LINK_SECRET') ?? '';

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return j({ error: 'malformed_body' }, 400);
    }
    const validado = validateInput(evidenceShareSchema, body, corsHeaders);
    if (!validado.success) {
      // `redeem` e publico: o formato do link vem antes de qualquer regra.
      return validado.response;
    }
    body = validado.data;
    const obj = (body ?? {}) as Record<string, unknown>;
    const action = typeof obj.action === 'string' ? obj.action : 'create';

    /* ======================= redeem (destinatario) ======================= */
    if (action === 'redeem') {
      // Sem segredo configurado nao ha link valido: falhar fechado.
      if (shareSecret.length < MIN_SECRET_LEN) {
        return j({ error: 'sharing_disabled' }, 503);
      }

      const token = typeof obj.token === 'string' ? obj.token.trim() : '';
      const [linkId, secret] = token.split('.');
      if (!linkId || !secret || !UUID_RE.test(linkId) || !SECRET_RE.test(secret)) {
        return j({ error: 'invalid_link' }, 400);
      }

      const expectedMac = await signLinkId(shareSecret, linkId.toLowerCase());
      if (!timingSafeEqual(expectedMac, secret)) {
        return j({ error: 'invalid_link' }, 400);
      }

      const admin = createClient(supabaseUrl, service);
      const tokenHash = await sha256Hex(`${linkId.toLowerCase()}.${secret}`);

      const { data: consumed, error: consumeErr } = await admin.rpc('consume_evidence_share_link', {
        _token_hash: tokenHash,
      });
      if (consumeErr) return j({ error: 'redemption_failed', detail: consumeErr.message }, 500);
      const result = consumed as {
        ok?: boolean;
        reason?: string;
        export_id?: string;
        recipient_label?: string;
        remaining_uses?: number;
      } | null;
      if (!result?.ok) {
        // Mesma resposta para expirado, revogado e esgotado: distinguir abriria
        // oraculo para quem estivesse tentando tokens.
        return j({ error: 'link_unusable' }, 410);
      }

      const exportId = result.export_id ?? '';
      const { data: row, error: rowErr } = await admin
        .from('evidence_exports')
        .select('export_id, root_hash, sealed_at, manifest')
        .eq('export_id', exportId)
        .maybeSingle();
      if (rowErr) return j({ error: 'export_lookup_failed', detail: rowErr.message }, 500);
      if (!row) return j({ error: 'export_not_found' }, 404);

      const manifest = row.manifest as unknown as CustodyManifest;
      const verification = await verifyManifest(manifest);
      if (!verification.intact || manifest.rootHash !== row.root_hash) {
        return j(
          {
            error: 'seal_broken',
            detail: 'A exportação guardada não confere com o próprio selo.',
            first_broken_index: verification.firstBrokenIndex,
          },
          409
        );
      }

      const redeemedAtUtc = new Date().toISOString();
      return j({
        export_id: row.export_id,
        sealed_at: row.sealed_at,
        manifest,
        // Marca d'agua nominal: fora do selo, e rotulada como tal.
        watermark: {
          recipient: result.recipient_label ?? null,
          redeemed_at_utc: redeemedAtUtc,
          remaining_uses: result.remaining_uses ?? null,
          notice:
            'Cópia nominal emitida por link efêmero. A procedência não é afetada; ' +
            'a marca não faz parte do selo — confira pelo manifesto.',
        },
        issued_at_utc: redeemedAtUtc,
        source_system: SYSTEM_VERSION,
      });
    }

    /* ======================= acoes autenticadas ======================= */
    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient = createClient(supabaseUrl, anon, {
      global: { headers: { Authorization: authHeader } },
    });
    const admin = createClient(supabaseUrl, service);

    const {
      data: { user },
    } = await userClient.auth.getUser();
    if (!user) return j({ error: 'unauthenticated' }, 401);

    const { data: caps, error: capsErr } = await admin.rpc('effective_capabilities', {
      _user_id: user.id,
    });
    if (capsErr) return j({ error: 'capability_lookup_failed', detail: capsErr.message }, 500);
    const capList: string[] = Array.isArray(caps) ? (caps as string[]) : [];
    if (!capList.includes('recordings.export')) {
      return j({ error: 'missing_capability', capability: 'recordings.export' }, 403);
    }

    /* ---------------- revoke ---------------- */
    if (action === 'revoke') {
      const linkId = typeof obj.link_id === 'string' ? obj.link_id : '';
      if (!UUID_RE.test(linkId)) return j({ error: 'invalid_link_id' }, 400);

      // UPDATE sob RLS do chamador: link de outra pessoa nao existe para ele.
      const { data: updated, error: updErr } = await userClient
        .from('evidence_share_links')
        .update({ revoked_at: new Date().toISOString() })
        .eq('id', linkId)
        .is('revoked_at', null)
        .select('id, revoked_at')
        .maybeSingle();
      if (updErr) return j({ error: 'revoke_failed', detail: updErr.message }, 500);
      if (!updated) return j({ error: 'link_not_found' }, 404);
      return j({ id: updated.id, revoked_at: updated.revoked_at });
    }

    if (action !== 'create') return j({ error: 'unknown_action' }, 400);

    /* ---------------- create ---------------- */
    if (shareSecret.length < MIN_SECRET_LEN) {
      return j(
        {
          error: 'sharing_disabled',
          detail: 'O servidor não tem SHARE_LINK_SECRET configurado; nenhum link pode ser emitido.',
        },
        503
      );
    }

    const parsed = parseCreate(obj);
    if (!parsed.ok) return j({ error: parsed.error, detail: parsed.detail }, 400);
    const input = parsed.value;

    // Leitura sob RLS: exportacao de outra pessoa devolve 404, nunca "existe
    // mas nao e sua" (isso ja seria vazamento de existencia).
    const { data: exportRow } = await userClient
      .from('evidence_exports')
      .select('export_id, root_hash, sealed_at, manifest')
      .eq('export_id', input.export_id)
      .maybeSingle();
    if (!exportRow) return j({ error: 'export_not_found' }, 404);

    // Nao se distribui link para prova quebrada.
    const manifest = exportRow.manifest as unknown as CustodyManifest;
    const verification = await verifyManifest(manifest);
    if (!verification.intact || manifest.rootHash !== exportRow.root_hash) {
      return j(
        {
          error: 'seal_broken',
          detail: 'A exportação guardada não confere com o próprio selo.',
          first_broken_index: verification.firstBrokenIndex,
        },
        409
      );
    }

    const linkId = crypto.randomUUID().toLowerCase();
    const secret = randomHex(32);
    const token = `${linkId}.${secret}`;
    const tokenHash = await sha256Hex(token);
    const expiresAt = new Date(Date.now() + input.ttl_minutes * 60_000).toISOString();

    // INSERT sob RLS do chamador: a politica confere `user_id = auth.uid()` e
    // que a exportacao e dele. Autoria nunca vem do corpo.
    const { data: inserted, error: insErr } = await userClient
      .from('evidence_share_links')
      .insert({
        user_id: user.id,
        export_id: input.export_id,
        token_hash: tokenHash,
        recipient_label: input.recipient_label,
        purpose: input.purpose,
        expires_at: expiresAt,
        max_uses: input.max_uses,
      })
      .select('id, expires_at, max_uses, recipient_label')
      .single();
    if (insErr || !inserted) {
      return j({ error: 'create_failed', detail: insErr?.message ?? 'insert vazio' }, 500);
    }

    // O token volta UMA vez. A tabela guarda so o hash; perdido, cria outro.
    const base = Deno.env.get('SHARE_LINK_BASE_URL') ?? req.headers.get('Origin') ?? supabaseUrl;
    const url = `${base.replace(/\/+$/, '')}/share/evidence/${token}`;

    return j(
      {
        id: inserted.id,
        url,
        token,
        export_id: input.export_id,
        recipient_label: inserted.recipient_label,
        expires_at: inserted.expires_at,
        max_uses: inserted.max_uses,
        note: 'O token aparece uma única vez e não pode ser recuperado — guarde ou envie agora.',
        source_system: SYSTEM_VERSION,
      },
      201
    );
  } catch (e) {
    log.error('evidence-share falhou', { detalhe: e });
    return j({ error: 'internal_error', detail: String(e) }, 500);
  }
});
