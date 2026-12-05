/**
 * frame-producer â€” alimenta o pipeline de visao sem depender de aba aberta.
 *
 * N-074: `process-frame` (deteccao, zonas, regras de perimetro/permanencia) nunca
 * rodava porque ninguem enviava frames â€” a deteccao so acontecia no navegador com
 * a pagina aberta. Esta edge puxa o snapshot da camera (mesmo caminho ONVIF de
 * `timelapse-capture`) e chama `process-frame` para as cameras ativas.
 *
 * Auth: service key ou `x-internal-secret` (internal_cron_secrets.frame_producer).
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { soapCall, wsseHeader } from '../_shared/onvifSoap.ts';
import { resolvePtzPassword } from '../_shared/ptzSecret.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-internal-secret',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const MAX_CAMERAS = 5;

type SnapshotResult = { ok: true; bytes: Uint8Array; mime: string } | { ok: false; reason: string };

function sniff(bytes: Uint8Array): string | null {
  if (bytes.length < 4) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
    return 'image/png';
  return null;
}

async function baixarSnapshot(
  url: string,
  username?: string,
  password?: string
): Promise<SnapshotResult> {
  const headers: Record<string, string> = { Accept: 'image/jpeg, image/png' };
  if (username) {
    const token = btoa(`${username}:${password ?? ''}`);
    headers.Authorization = `Basic ${token}`;
  }
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return { ok: false, reason: `http_${res.status}` };
    const buf = new Uint8Array(await res.arrayBuffer());
    const mime = sniff(buf);
    if (!mime) return { ok: false, reason: 'nao_e_imagem' };
    return { ok: true, bytes: buf, mime };
  } catch (e) {
    return { ok: false, reason: (e as Error).name === 'TimeoutError' ? 'timeout' : 'fetch_falhou' };
  }
}

/** Resolve a URI de snapshot pelo ONVIF: Media2 primeiro, Media1 como fallback. */
async function uriDeSnapshot(
  endpoint: string,
  profileToken: string | undefined,
  username: string,
  password: string
): Promise<string | null> {
  const tentativas = [
    {
      action: 'http://www.onvif.org/ver20/media/wsdl/GetSnapshotUri',
      body: `<GetSnapshotUri xmlns="http://www.onvif.org/ver20/media/wsdl"><ProfileToken>${profileToken ?? ''}</ProfileToken></GetSnapshotUri>`,
    },
    {
      action: 'http://www.onvif.org/ver10/media/wsdl/GetSnapshotUri',
      body: `<GetSnapshotUri xmlns="http://www.onvif.org/ver10/media/wsdl"><ProfileToken>${profileToken ?? ''}</ProfileToken></GetSnapshotUri>`,
    },
  ];
  for (const t of tentativas) {
    const r = await soapCall(endpoint, await wsseHeader(username, password), t.body, 6000);
    if (!r.ok) continue;
    const m = /<[^>]*MediaUri>([^<]+)<\/[^>]*MediaUri>/i.exec(r.text ?? '');
    if (m?.[1]) return m[1].replace(/&amp;/g, '&').trim();
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    {
      auth: { persistSession: false },
    }
  );

  // Auth: service key OU segredo interno do cron.
  const auth = req.headers.get('Authorization') ?? '';
  const ehServiceKey = auth === `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`;
  let autorizado = ehServiceKey;
  if (!autorizado) {
    const enviado = req.headers.get('x-internal-secret');
    if (enviado) {
      const { data } = await admin
        .from('internal_cron_secrets')
        .select('secret')
        .eq('name', 'frame_producer')
        .maybeSingle();
      autorizado = !!data?.secret && data.secret === enviado;
    }
  }
  if (!autorizado) return json({ error: 'unauthorized' }, 401);

  let limite = MAX_CAMERAS;
  let cameraIdFiltro: string | null = null;
  try {
    const body = await req.json();
    if (typeof body?.limit === 'number') limite = Math.min(Math.max(body.limit, 1), MAX_CAMERAS);
    if (typeof body?.cameraId === 'string') cameraIdFiltro = body.cameraId;
  } catch {
    // corpo vazio = defaults
  }

  // Cameras cadastradas. A URL de stream nao e lida aqui: `stream_url` e
  // service_role only (gate check-no-plain-rtsp) e o frame sai pela URI ONVIF
  // ou pela URL ja revelada pelo cofre em `camera_ptz_config.endpoint`.
  let query = admin.from('cameras').select('id, name, user_id').limit(limite);
  if (cameraIdFiltro) query = query.eq('id', cameraIdFiltro);

  const { data: cameras, error: camErr } = await query;
  if (camErr) return json({ ok: false, error: camErr.message }, 500);

  const processUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/process-frame`;
  const resultados: Array<Record<string, unknown>> = [];

  for (const cam of cameras ?? []) {
    const base = { camera_id: cam.id, name: cam.name };

    // Credenciais do cofre (se houver).
    const { data: cfg } = await admin
      .from('camera_ptz_config')
      .select('username, password_encrypted, endpoint, port')
      .eq('camera_id', cam.id)
      .maybeSingle();

    let username = cfg?.username ?? undefined;
    let password: string | undefined;
    if (cfg?.password_encrypted) {
      try {
        password = await resolvePtzPassword(admin, cam.id, cfg.password_encrypted);
      } catch {
        // sem senha resolve: tenta sem auth (cameras abertas na LAN)
      }
    }

    // 1. URI ONVIF pelo endpoint do cofre; 2. endpoint HTTP direto de camada
    //    unica (snapshot servido sob a mesma credencial).
    let snap: SnapshotResult = { ok: false, reason: 'sem_fonte' };
    if (cfg?.endpoint) {
      const endpoint = cfg.endpoint.replace(/\/$/, '');
      const uri = await uriDeSnapshot(endpoint, undefined, username ?? '', password ?? '');
      snap = uri
        ? await baixarSnapshot(uri, username, password)
        : await baixarSnapshot(endpoint, username, password);
    }

    if (!snap.ok) {
      resultados.push({ ...base, status: 'sem_frame', reason: snap.reason });
      continue;
    }

    // btoa em blocos evita estourar o stack com imagens grandes.
    let binario = '';
    const CHUNK = 0x8000;
    for (let i = 0; i < snap.bytes.length; i += CHUNK) {
      binario += String.fromCharCode(...snap.bytes.subarray(i, i + CHUNK));
    }
    const imageBase64 = btoa(binario);

    try {
      const res = await fetch(processUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
        },
        body: JSON.stringify({
          cameraId: cam.id,
          organizationId: cam.user_id,
          imageBase64,
        }),
        signal: AbortSignal.timeout(45000),
      });
      const texto = await res.text();
      resultados.push({
        ...base,
        status: res.ok ? 'processado' : 'process_frame_falhou',
        http: res.status,
        resposta: texto.slice(0, 200),
      });
    } catch (e) {
      resultados.push({ ...base, status: 'process_frame_erro', reason: (e as Error).message });
    }
  }

  return json({
    ok: true,
    cameras: cameras?.length ?? 0,
    processadas: resultados.filter((r) => r.status === 'processado').length,
    resultados,
  });
});
