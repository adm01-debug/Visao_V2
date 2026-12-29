// Camera Credentials Vault — Onda Fortress 2 + 5 + 6
// Ações: store | unpublish | reveal | audit | migrate_batch | rotate_key | rotate_dek | rewrap_kek | backfill_envelope | stats
// Toda ação é auditada em public.camera_vault_audit (append-only) — Onda 6.
import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { z } from 'https://deno.land/x/zod@v3.23.8/mod.ts';
import { getCorsHeaders, handleCors } from '../_shared/cors.ts';
import { checkRateLimit, RATE_LIMITS } from '../_shared/rateLimiter.ts';
import { createLogger } from '../_shared/logger.ts';
import { adicionarCaminho, lerConfigMediamtx, removerCaminho } from '../_shared/mediamtxClient.ts';

const registro = createLogger('camera-credentials-vault');

const VAULT_KEY = Deno.env.get('CAMERA_VAULT_KEY') ?? '';
const KEK_V1 = Deno.env.get('CAMERA_VAULT_KEK_V1') ?? '';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('store'),
    camera_id: z.string().uuid(),
    stream_url: z.string().min(4).max(2048),
  }),
  z.object({ action: z.literal('reveal'), camera_id: z.string().uuid() }),
  z.object({ action: z.literal('unpublish'), camera_id: z.string().uuid() }),
  z.object({
    action: z.literal('store_ptz'),
    camera_id: z.string().uuid(),
    password: z.string().max(512),
  }),
  z.object({ action: z.literal('audit') }),
  z.object({
    action: z.literal('migrate_batch'),
    limit: z.number().int().min(1).max(200).default(50),
  }),
  z.object({ action: z.literal('rotate_key'), new_key: z.string().min(16).max(512) }),
  z.object({ action: z.literal('rotate_dek'), camera_id: z.string().uuid() }),
  z.object({
    action: z.literal('rewrap_kek'),
    new_kek: z.string().min(16).max(512),
    from_version: z.number().int().min(0).max(255).default(1),
    to_version: z.number().int().min(1).max(255),
    limit: z.number().int().min(1).max(1000).default(200),
  }),
  z.object({
    action: z.literal('backfill_envelope'),
    limit: z.number().int().min(1).max(500).default(100),
  }),
  z.object({ action: z.literal('stats') }),
]);

const j = (payload: unknown, status: number, cors: Record<string, string>) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });

/**
 * E144/N-012: cadastrar a camera basta para ela tocar. Depois de guardar a
 * credencial, o caminho `cam_<id>` e publicado no servidor de video e a camera
 * recebe o HLS dele em `substream_url` (sem usuario nem senha na URL).
 *
 * O servidor fora do ar NAO desfaz o cadastro: devolvemos `published: false` e a
 * tela oferece "Tentar de novo".
 */
interface ResultadoPublicacao {
  published: boolean;
  substream_url: string | null;
  motivo?: string;
}

function origemDoStream(streamUrl: string, streamKey: string | null): string {
  if (/^rtmp:/i.test(streamUrl) || /^srt:/i.test(streamUrl)) {
    // A chave de ingest nunca vai ao navegador; o caminho puxa do proprio MediaMTX.
    return streamKey ? `rtmp://localhost/ingest/${streamKey}` : streamUrl;
  }
  return streamUrl;
}

async function publicarCamera(
  admin: SupabaseClient,
  cameraId: string,
  streamUrl: string,
  streamKey: string | null
): Promise<ResultadoPublicacao> {
  const cfg = lerConfigMediamtx();
  if (!cfg) return { published: false, substream_url: null, motivo: 'media_server_unconfigured' };

  const caminho = `cam_${cameraId}`;
  const aberto = await adicionarCaminho(cfg, caminho, origemDoStream(streamUrl, streamKey));
  if (!aberto.ok) {
    log('warn', 'publicar_camera_falhou', { camera_id: cameraId, status: aberto.status });
    return { published: false, substream_url: null, motivo: 'media_server_unavailable' };
  }

  const base = (Deno.env.get('MEDIAMTX_HLS_BASE') || '').trim().replace(/\/$/, '');
  if (!base) return { published: true, substream_url: null, motivo: 'hls_base_unconfigured' };

  const substreamUrl = `${base}/${caminho}/index.m3u8`;
  const { error } = await admin
    .from('cameras')
    .update({
      substream_url: substreamUrl,
      substream_enabled: true,
      substream_protocol: 'hls',
    })
    .eq('id', cameraId);
  if (error) {
    log('error', 'publicar_camera_update_falhou', { camera_id: cameraId });
    return { published: false, substream_url: null, motivo: 'camera_update_failed' };
  }
  return { published: true, substream_url: substreamUrl };
}

const log = (level: 'info' | 'warn' | 'error', msg: string, meta: Record<string, unknown> = {}) => {
  // never log keys/passwords
  registro[level](msg, meta);
};

// Onda 6 — log imutável em public.camera_vault_audit
interface VaultAuditInput {
  // `ReturnType<typeof createClient>` colapsa GenericSchema para `never`
  // quando o SupabaseClient vem de import remoto (Deno sem import map).
  admin: { from: (table: string) => any };
  actor_id: string | null;
  actor_role: string | null;
  action: string;
  camera_id?: string | null;
  kek_version_from?: number | null;
  kek_version_to?: number | null;
  affected_rows?: number | null;
  success: boolean;
  error_code?: string | null;
  ip?: string | null;
  user_agent?: string | null;
  metadata?: Record<string, unknown>;
}
async function logVaultAudit(input: VaultAuditInput): Promise<void> {
  try {
    await input.admin.from('camera_vault_audit').insert({
      actor_id: input.actor_id,
      actor_role: input.actor_role,
      action: input.action,
      camera_id: input.camera_id ?? null,
      kek_version_from: input.kek_version_from ?? null,
      kek_version_to: input.kek_version_to ?? null,
      affected_rows: input.affected_rows ?? null,
      success: input.success,
      error_code: input.error_code ?? null,
      ip: input.ip ?? null,
      user_agent: input.user_agent ?? null,
      metadata: input.metadata ?? {},
    });
  } catch (err) {
    log('error', 'vault_audit_insert_failed', {
      err: (err as Error).message,
      action: input.action,
    });
  }
}

/**
 * Camera com credencial embutida no stream_url, lida com service_role.
 *
 * Nao usa audit_cameras_embedded_credentials(): aquela funcao filtra por
 * `user_id = auth.uid() OR has_role(auth.uid(), 'admin')`, e esta edge chama
 * com service_role, sem JWT, logo auth.uid() e NULL e o retorno e sempre 0
 * linha. Ela tambem devolve o stream_url MASCARADO e nao devolve user_id, que
 * sao exatamente os dois campos de que `audit` e `migrate_batch` precisam.
 *
 * Com o cliente service_role o RLS e dispensado, entao a leitura direta da
 * tabela devolve o que falta. O escopo por usuario e aplicado aqui, para quem
 * nao e admin.
 */
const CREDENCIAL_NO_URL = /:\/\/[^/@]+:[^/@]*@/;

function mascara(url: string): string {
  return url.replace(/:\/\/[^/@]+@/, '://***@');
}

async function camerasComCredencialEmbutida(
  admin: SupabaseClient,
  opts: { escopoUserId: string | null }
): Promise<Array<{ camera_id: string; name: string; user_id: string; stream_url: string }>> {
  let q = admin
    .from('cameras')
    .select('id, name, user_id, stream_url')
    .not('stream_url', 'is', null)
    .like('stream_url', '%@%');
  if (opts.escopoUserId) q = q.eq('user_id', opts.escopoUserId);

  const { data, error } = await q;
  if (error) throw error;

  return (
    (data ?? []) as Array<{
      id: string;
      name: string;
      user_id: string;
      stream_url: string;
    }>
  )
    .filter((c) => CREDENCIAL_NO_URL.test(c.stream_url))
    .map((c) => ({ camera_id: c.id, name: c.name, user_id: c.user_id, stream_url: c.stream_url }));
}

Deno.serve(async (req) => {
  const cors = getCorsHeaders(req);
  const pre = handleCors(req);
  if (pre) return pre;

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || null;
  const user_agent = req.headers.get('user-agent') ?? null;

  if (!VAULT_KEY || VAULT_KEY.length < 16) {
    log('error', 'CAMERA_VAULT_KEY missing or too short');
    return j({ error: 'vault_key_not_configured' }, 500, cors);
  }

  const rl = checkRateLimit(req, RATE_LIMITS.sensitive, 'camera-vault', cors);
  if (!rl.allowed) return rl.response;

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return j({ error: 'invalid_json' }, 400, cors);
  }

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success)
    return j({ error: 'validation_failed', details: parsed.error.flatten() }, 400, cors);
  const body = parsed.data;

  const authHeader = req.headers.get('Authorization') ?? '';
  const admin = createClient(SUPABASE_URL, SERVICE_KEY);

  let userId: string | null = null;
  let userRole: string | null = null;
  if (body.action !== 'reveal') {
    const anon = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: u, error: uerr } = await anon.auth.getUser();
    if (uerr || !u.user) {
      await logVaultAudit({
        admin,
        actor_id: null,
        actor_role: null,
        action: String(body.action ?? 'unknown'),
        success: false,
        error_code: 'unauthorized',
        ip,
        user_agent,
      });
      return j({ error: 'unauthorized' }, 401, cors);
    }
    userId = u.user.id;
    const { data: r } = await admin
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle();
    userRole = (r?.role ?? null) as string | null;
  }

  const auditBase = { admin, actor_id: userId, actor_role: userRole, ip, user_agent };
  const denyAdmin = async (action: string): Promise<Response | null> => {
    if (userRole !== 'admin') {
      await logVaultAudit({
        ...auditBase,
        action,
        success: false,
        error_code: 'forbidden_admin_only',
      });
      return j({ error: 'forbidden_admin_only' }, 403, cors);
    }
    return null;
  };
  // A checagem de dono dentro de `set_camera_credentials` e `set_ptz_password` é inerte
  // aqui: a RPC roda pelo client `service_role`, onde `auth.uid()` é NULL, então
  // `owner <> auth.uid()` vira NULL e o RAISE nunca dispara (medido em produção).
  // Por isso o dono é conferido na função, antes de gravar.
  const denyNotOwner = async (action: string, cameraId: string): Promise<Response | null> => {
    const { data: dono, error: donoErr } = await admin
      .from('cameras')
      .select('user_id')
      .is('archived_at', null)
      .eq('id', cameraId)
      .maybeSingle();
    if (donoErr) throw donoErr;
    const recusa = !dono
      ? { error_code: 'camera_not_found', status: 404 }
      : dono.user_id !== userId && userRole !== 'admin'
        ? { error_code: 'forbidden_not_owner', status: 403 }
        : null;
    if (!recusa) return null;
    await logVaultAudit({
      ...auditBase,
      action,
      success: false,
      error_code: recusa.error_code,
      camera_id: cameraId,
    });
    return j({ error: recusa.error_code }, recusa.status, cors);
  };
  const denyKek = async (action: string): Promise<Response | null> => {
    if (!KEK_V1 || KEK_V1.length < 16) {
      await logVaultAudit({
        ...auditBase,
        action,
        success: false,
        error_code: 'kek_not_configured',
      });
      return j({ error: 'kek_not_configured' }, 500, cors);
    }
    return null;
  };

  try {
    switch (body.action) {
      case 'audit': {
        const achadas = await camerasComCredencialEmbutida(admin, {
          escopoUserId: userRole === 'admin' ? null : userId,
        });
        await logVaultAudit({
          ...auditBase,
          action: 'audit',
          success: true,
          affected_rows: achadas.length,
        });
        // A credencial nunca sai daqui em texto puro.
        return j(
          {
            ok: true,
            cameras: achadas.map((c) => ({
              camera_id: c.camera_id,
              name: c.name,
              user_id: c.user_id,
              stream_url_masked: mascara(c.stream_url),
            })),
          },
          200,
          cors
        );
      }

      case 'store': {
        const denied = await denyNotOwner('store', body.camera_id);
        if (denied) return denied;

        const { data, error } = await admin.rpc('set_camera_credentials', {
          _camera_id: body.camera_id,
          _url: body.stream_url,
          _key: VAULT_KEY,
        });
        if (error) throw error;

        const { data: camera } = await admin
          .from('cameras')
          .select('stream_key')
          .eq('id', body.camera_id)
          .maybeSingle();
        const publicacao = await publicarCamera(
          admin,
          body.camera_id,
          body.stream_url,
          (camera?.stream_key as string | null) ?? null
        );

        await logVaultAudit({
          ...auditBase,
          action: 'store',
          success: true,
          camera_id: body.camera_id,
        });
        return j({ ok: true, credential_id: data, ...publicacao }, 200, cors);
      }

      case 'unpublish': {
        // E144: camera excluida nao pode continuar publicada no servidor de video.
        const denied = await denyNotOwner('unpublish', body.camera_id);
        if (denied) return denied;
        const cfg = lerConfigMediamtx();
        let removed = false;
        if (cfg) {
          const r = await removerCaminho(cfg, `cam_${body.camera_id}`);
          removed = r.ok;
        }
        await logVaultAudit({
          ...auditBase,
          action: 'unpublish',
          success: true,
          camera_id: body.camera_id,
        });
        return j({ ok: true, removed }, 200, cors);
      }

      case 'migrate_batch': {
        const denied = await denyAdmin('migrate_batch');
        if (denied) return denied;
        // Antes vinha de audit_cameras_embedded_credentials(), que devolvia 0
        // linha para service_role e mascarava o stream_url: o loop abaixo
        // cifraria '***' em vez da credencial.
        const list = (await camerasComCredencialEmbutida(admin, { escopoUserId: null })).slice(
          0,
          body.limit
        );
        let migrated = 0,
          failed = 0;
        for (const row of list) {
          const { error } = await admin.rpc('set_camera_credentials', {
            _camera_id: row.camera_id,
            _url: row.stream_url,
            _key: VAULT_KEY,
          });
          if (error) failed++;
          else migrated++;
        }
        await logVaultAudit({
          ...auditBase,
          action: 'migrate_batch',
          success: failed === 0,
          affected_rows: migrated,
          metadata: { failed, total: list.length },
        });
        return j({ ok: true, migrated, failed, total: list.length }, 200, cors);
      }

      case 'rotate_key': {
        const denied = await denyAdmin('rotate_key');
        if (denied) return denied;
        const { data, error } = await admin.rpc('rotate_camera_vault_key', {
          old_key: VAULT_KEY,
          new_key: body.new_key,
        });
        if (error) throw error;
        const rotated = (data as Array<{ rotated_count: number }>)[0]?.rotated_count ?? 0;
        await logVaultAudit({
          ...auditBase,
          action: 'rotate_key',
          success: true,
          affected_rows: rotated,
        });
        return j({ ok: true, result: data }, 200, cors);
      }

      case 'reveal': {
        if (authHeader !== `Bearer ${SERVICE_KEY}`) {
          await logVaultAudit({
            ...auditBase,
            actor_role: 'service_role_required',
            action: 'reveal',
            success: false,
            error_code: 'service_role_required',
            camera_id: body.camera_id,
          });
          return j({ error: 'service_role_required' }, 403, cors);
        }
        const { data, error } = await admin.rpc('get_camera_stream_url', {
          _camera_id: body.camera_id,
          _key: VAULT_KEY,
        });
        if (error) throw error;
        await logVaultAudit({
          ...auditBase,
          actor_role: 'service_role',
          action: 'reveal',
          success: true,
          camera_id: body.camera_id,
        });
        return j({ ok: true, stream_url: data }, 200, cors);
      }

      case 'store_ptz': {
        const denied = await denyNotOwner('store_ptz', body.camera_id);
        if (denied) return denied;
        // Senha PTZ nunca vai para `camera_ptz_config` em claro: o RPC cifra com
        // envelope (DEK + KEK) igual ao cofre de stream. N-017.
        if (!KEK_V1 || KEK_V1.length < 16) {
          return j({ error: 'kek_not_configured' }, 500, cors);
        }
        const { error } = await admin.rpc('set_ptz_password', {
          p_camera_id: body.camera_id,
          p_password: body.password,
          p_kek: KEK_V1,
          p_kek_version: 1,
        });
        if (error) {
          return j({ error: 'store_ptz_failed', detail: error.message }, 400, cors);
        }
        await logVaultAudit({
          ...auditBase,
          action: 'store_ptz',
          success: true,
          camera_id: body.camera_id,
        });
        return j({ ok: true }, 200, cors);
      }

      case 'stats': {
        const { data, error } = await admin.rpc('envelope_encryption_stats');
        if (error) throw error;
        await logVaultAudit({ ...auditBase, action: 'stats', success: true });
        return j({ ok: true, stats: (data as unknown[])[0] ?? data }, 200, cors);
      }

      case 'rotate_dek': {
        const d1 = await denyAdmin('rotate_dek');
        if (d1) return d1;
        const d2 = await denyKek('rotate_dek');
        if (d2) return d2;
        const { data, error } = await admin.rpc('rotate_camera_dek', {
          p_camera_id: body.camera_id,
          p_kek: KEK_V1,
          p_kek_version: 1,
        });
        if (error) throw error;
        await logVaultAudit({
          ...auditBase,
          action: 'rotate_dek',
          success: true,
          camera_id: body.camera_id,
          kek_version_to: 1,
          affected_rows: data ? 1 : 0,
        });
        return j({ ok: true, rotated: data }, 200, cors);
      }

      case 'rewrap_kek': {
        const d1 = await denyAdmin('rewrap_kek');
        if (d1) return d1;
        const d2 = await denyKek('rewrap_kek');
        if (d2) return d2;
        const { data, error } = await admin.rpc('rewrap_camera_vault_kek', {
          p_old_kek: KEK_V1,
          p_new_kek: body.new_kek,
          p_from_version: body.from_version,
          p_to_version: body.to_version,
          p_limit: body.limit,
        });
        if (error) throw error;
        const row = (data as Array<{ rewrapped_count: number; remaining: number }>)[0];
        await logVaultAudit({
          ...auditBase,
          action: 'rewrap_kek',
          success: true,
          kek_version_from: body.from_version,
          kek_version_to: body.to_version,
          affected_rows: row?.rewrapped_count ?? 0,
          metadata: { remaining: row?.remaining ?? null },
        });
        return j({ ok: true, result: data }, 200, cors);
      }

      case 'backfill_envelope': {
        const d1 = await denyAdmin('backfill_envelope');
        if (d1) return d1;
        const d2 = await denyKek('backfill_envelope');
        if (d2) return d2;
        const { data, error } = await admin.rpc('backfill_envelope_encryption', {
          p_kek: KEK_V1,
          p_kek_version: 1,
          p_limit: body.limit,
        });
        if (error) throw error;
        const row = (data as Array<{ migrated: number; remaining: number; failed: number }>)[0];
        await logVaultAudit({
          ...auditBase,
          action: 'backfill_envelope',
          success: (row?.failed ?? 0) === 0,
          kek_version_to: 1,
          affected_rows: row?.migrated ?? 0,
          metadata: { remaining: row?.remaining ?? null, failed: row?.failed ?? null },
        });
        return j({ ok: true, result: data }, 200, cors);
      }
    }
  } catch (err) {
    const errMsg = (err as Error).message ?? 'unknown';
    await logVaultAudit({
      ...auditBase,
      action: String(body.action ?? 'unknown'),
      success: false,
      error_code: errMsg.slice(0, 200),
    });
    log('error', 'handler_error', { err: errMsg, action: body.action });
    return j({ error: 'internal_error', detail: errMsg }, 500, cors);
  }
});
