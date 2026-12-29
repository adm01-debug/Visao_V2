/**
 * VISÃO — Edge Function `rtsp-preview`
 *
 * Cria/estende/encerra sessões efêmeras de prévia HLS para RTSP.
 * Retorna apenas URLs HLS assinadas — nunca ecoa credenciais RTSP.
 *
 * Limites:
 *  - Duração inicial 60s, extend +60s, máximo 240s total.
 *  - Rate limit 30 req/min por usuário.
 *  - Requer JWT autenticado.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';
import { rtspPreviewSchema } from '../_shared/equipmentSchemas.ts';
import { validateInput } from '../_shared/validation.ts';
import { recusaPorDono } from '../_shared/donoDoRecurso.ts';
import { adicionarCaminho, lerConfigMediamtx, removerCaminho } from '../_shared/mediamtxClient.ts';
import { createLogger } from '../_shared/logger.ts';

const log = createLogger('rtsp-preview');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_TOTAL_SECONDS = 240;
const DEFAULT_SECONDS = 60;
const EXTEND_SECONDS = 60;

const rl = new Map<string, { count: number; resetAt: number }>();
function rateLimit(key: string, limit = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const e = rl.get(key);
  if (!e || now > e.resetAt) {
    rl.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  e.count++;
  return e.count <= limit;
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'content-type': 'application/json' },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const enc = new TextEncoder().encode(input);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Base HLS do MediaMTX. `null` quando o servidor de video nao foi configurado
 * neste ambiente -- nesse caso nao existe previa HLS para entregar e nenhuma
 * URL deve ser inventada.
 */
function hlsBase(): string | null {
  const base = (Deno.env.get('MEDIAMTX_HLS_BASE') || '').trim().replace(/\/$/, '');
  return base || null;
}

function buildHlsUrl(base: string, pathName: string): string {
  return `${base}/${pathName}/index.m3u8`;
}

/**
 * E143/N-042: o caminho `prev_<id>` existe no servidor de video, entao cada
 * sessao expirada que ficou para tras precisa ser removida la tambem — senao o
 * MediaMTX acumula caminhos de cameras que ninguem mais assiste.
 */
/** Forma minima do cliente usada pelos helpers que varrem sessoes expiradas. */
type SupabaseClientLike = {
  from: (tabela: string) => {
    select: (colunas: string) => {
      lt: (
        coluna: string,
        valor: string
      ) => { limit: (n: number) => PromiseLike<{ data: unknown[] | null }> };
    };
    delete: () => { eq: (coluna: string, valor: string) => PromiseLike<unknown> };
  };
};

async function limparCaminhosExpirados(supabase: SupabaseClientLike): Promise<void> {
  const cfg = lerConfigMediamtx();
  if (!cfg) return;
  const { data: expiradas } = await supabase
    .from('rtsp_preview_sessions')
    .select('id, path_name')
    .lt('expires_at', new Date().toISOString())
    .limit(20);
  for (const sessao of expiradas ?? []) {
    const nome = String((sessao as { path_name?: string }).path_name ?? '');
    if (!nome) continue;
    const remocao = await removerCaminho(cfg, nome);
    if (remocao.ok) {
      await supabase
        .from('rtsp_preview_sessions')
        .delete()
        .eq('id', (sessao as { id: string }).id);
    }
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
  const authHeader = req.headers.get('Authorization') || '';
  if (!authHeader) return json(401, { error: 'unauthorized' });

  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData?.user) return json(401, { error: 'unauthorized' });
  const userId = userData.user.id;

  if (!rateLimit(userId)) return json(429, { error: 'rate_limited' });

  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return json(400, { error: 'invalid_json' });
  }
  const entrada = validateInput(rtspPreviewSchema, corpo, corsHeaders);
  if (!entrada.success) return entrada.response;
  const body = entrada.data as Record<string, unknown>;

  const action = String(body.action || '');

  if (action === 'start') {
    // Falha antes de criar sessao: sem servidor de video a sessao nasceria
    // orfa e o cliente receberia um HLS quebrado.
    const base = hlsBase();
    if (!base) return json(503, { error: 'media_server_not_configured' });
    const mtx = lerConfigMediamtx();
    if (!mtx) return json(503, { error: 'media_server_not_configured' });
    let rtspUrl = String(body.rtspUrl || '');
    const cameraId = String(body.camera_id || '');
    // Câmera já cadastrada: o browser não tem a URL RTSP (fica só no cofre).
    // Resolve server-side via resolve-camera-url (service_role only) — nunca
    // ecoada ao cliente, só usada aqui para abrir a sessão efêmera.
    if (!rtspUrl && cameraId) {
      const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
      if (!serviceKey) return json(500, { error: 'service_role_not_configured' });
      try {
        const recusa = await recusaPorDono(
          createClient(supabaseUrl, serviceKey),
          'cameras',
          cameraId,
          userId
        );
        if (recusa) return json(recusa.status, { error: recusa.error });
      } catch {
        return json(500, { error: 'owner_check_failed' });
      }
      try {
        const resolved = await fetch(`${supabaseUrl}/functions/v1/resolve-camera-url`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${serviceKey}`, 'content-type': 'application/json' },
          body: JSON.stringify({ camera_id: cameraId, purpose: 'preview' }),
        });
        if (resolved.ok) {
          const resolvedJson = (await resolved.json()) as { url?: string };
          if (typeof resolvedJson.url === 'string') rtspUrl = resolvedJson.url;
        }
      } catch {
        // segue para a validação abaixo, que devolve invalid_rtsp_url
      }
    }
    if (!rtspUrl.startsWith('rtsp://')) return json(400, { error: 'invalid_rtsp_url' });
    const pathName = `prev_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
    const rtspHash = await sha256Hex(rtspUrl);
    const expiresAt = new Date(Date.now() + DEFAULT_SECONDS * 1000).toISOString();
    const { data, error } = await supabase
      .from('rtsp_preview_sessions')
      .insert({
        user_id: userId,
        path_name: pathName,
        rtsp_url_hash: rtspHash,
        expires_at: expiresAt,
      })
      .select('id')
      .single();
    if (error) return json(500, { error: 'session_create_failed' });

    // E143/N-042: sem este passo o caminho nao existe no MediaMTX e o HLS
    // devolvido abaixo responde 404 para sempre.
    const abertura = await adicionarCaminho(mtx, pathName, rtspUrl);
    if (!abertura.ok) {
      log.error(
        JSON.stringify({
          msg: 'preview_path_not_created',
          status: abertura.status,
          motivo: abertura.motivo ?? null,
        })
      );
      // Sessao sem caminho e sessao orfa: apaga antes de responder.
      await supabase.from('rtsp_preview_sessions').delete().eq('id', data.id);
      return json(502, { error: 'media_server_unavailable' });
    }

    // Best effort: nao atrasa a resposta do instalador.
    void limparCaminhosExpirados(supabase);

    return json(200, {
      sessionId: data.id,
      hlsUrl: buildHlsUrl(base, pathName),
      expiresAt,
    });
  }

  if (action === 'extend') {
    const sessionId = String(body.sessionId || '');
    const seconds = Math.min(EXTEND_SECONDS, Number(body.seconds) || EXTEND_SECONDS);
    if (!sessionId) return json(400, { error: 'session_id_required' });
    const { data: existing, error: selErr } = await supabase
      .from('rtsp_preview_sessions')
      .select('id, created_at, expires_at')
      .eq('id', sessionId)
      .maybeSingle();
    if (selErr || !existing) return json(404, { error: 'session_not_found' });
    const createdAtMs = new Date(existing.created_at).getTime();
    const newExpiresMs = new Date(existing.expires_at).getTime() + seconds * 1000;
    if (newExpiresMs - createdAtMs > MAX_TOTAL_SECONDS * 1000) {
      return json(400, { error: 'max_duration_exceeded' });
    }
    const newExpires = new Date(newExpiresMs).toISOString();
    const { error: updErr } = await supabase
      .from('rtsp_preview_sessions')
      .update({ expires_at: newExpires, updated_at: new Date().toISOString() })
      .eq('id', sessionId);
    if (updErr) return json(500, { error: 'extend_failed' });
    return json(200, { sessionId, expiresAt: newExpires });
  }

  if (action === 'stop') {
    const sessionId = String(body.sessionId || '');
    if (!sessionId) return json(400, { error: 'session_id_required' });
    // E143/N-042: apaga o caminho no servidor de video antes de perder o nome.
    const { data: sessao } = await supabase
      .from('rtsp_preview_sessions')
      .select('id, path_name')
      .eq('id', sessionId)
      .eq('user_id', userId)
      .maybeSingle();
    const caminho = String((sessao as { path_name?: string } | null)?.path_name ?? '');
    const mtx = lerConfigMediamtx();
    if (mtx && caminho) {
      const remocao = await removerCaminho(mtx, caminho);
      if (!remocao.ok) {
        log.warn(JSON.stringify({ msg: 'preview_path_not_removed', status: remocao.status }));
      }
    }
    await supabase.from('rtsp_preview_sessions').delete().eq('id', sessionId);
    return json(200, { sessionId, stopped: true });
  }

  return json(400, { error: 'unknown_action' });
});
