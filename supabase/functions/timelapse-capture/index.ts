/**
 * VIS?O ? Edge Function `timelapse-capture`
 *
 * Consome as marca??es de `timelapse_configs.last_capture_at` que
 * `tick_timelapse_capture()` grava a cada minuto e transforma em imagem.
 *
 * Antes desta fun??o o job s? avan?ava o hor?rio da ?ltima captura e nenhum
 * processo do reposit?rio gravava snapshot: a tela `/timelapse` prometia
 * imagens e v?deo di?rio e nunca entregava nada.
 *
 * A imagem sai do `GetSnapshotUri` do perfil de m?dia ONVIF da c?mera (o
 * caminho padr?o de c?mera IP: o equipamento serve um JPEG autenticado por HTTP
 * sem precisar de MediaMTX nem de ffmpeg no caminho quente).
 *
 * Autoriza??o: c?pia do contrato de `onvif-event-puller` ? chave de servi?o ou
 * o segredo do agendador em `internal_cron_secrets`. Usu?rio final n?o aciona.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import { corsHeaders } from '../_shared/cors.ts';
import { soapCall, wsseHeader } from '../_shared/onvifSoap.ts';
import { resolvePtzPassword } from '../_shared/ptzSecret.ts';

const FN = 'timelapse-capture';
const BUCKET = 'camera-snapshots';
const DEFAULT_BATCH = 20;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function j(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/** Extrai `<tag>texto</tag>` sem depender de namespaces vari?veis do fabricante. */
function tagValue(xml: string, localName: string): string | null {
  const re = new RegExp(
    `<(?:[A-Za-z0-9]+:)?${localName}>([\\s\\S]*?)</(?:[A-Za-z0-9]+:)?${localName}>`
  );
  const m = re.exec(xml);
  return m?.[1] ? m[1].trim() : null;
}

function xmlEscape(v: string): string {
  return v.replace(/[<>&'"]/g, (c) =>
    c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '&' ? '&amp;' : c === "'" ? '&apos;' : '&quot;'
  );
}

type ConfigRow = {
  id: string;
  user_id: string;
  camera_id: string;
  capture_interval_minutes: number;
  last_capture_at: string | null;
  timezone: string;
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return j({ error: 'method_not_allowed' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const admin = createClient(supabaseUrl, service);

  const bearer = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  let authorized = bearer !== '' && bearer === service;
  if (!authorized) {
    const presented = (req.headers.get('x-internal-secret') ?? '').trim();
    if (presented !== '') {
      const { data: secretRow } = await admin
        .from('internal_cron_secrets')
        .select('secret')
        .eq('name', 'timelapse_capture')
        .maybeSingle();
      const expected = String(secretRow?.secret ?? '');
      authorized = expected !== '' && presented === expected;
    }
  }
  if (!authorized) return j({ error: 'forbidden' }, 403);

  const body: { limit?: number; config_id?: string; force?: boolean } = await req
    .json()
    .catch(() => ({}));
  const batch = Math.min(100, Math.max(1, Number(body.limit ?? DEFAULT_BATCH) || DEFAULT_BATCH));

  /**
   * A marca??o em `last_capture_at` ? o "recibo" do tick. S? capturamos quando
   * j? existe snapshot para essa marca??o, sen?o cada disparo gravaria de novo a
   * mesma janela.
   */
  let query = admin
    .from('timelapse_configs')
    .select(
      'id, user_id, camera_id, capture_interval_minutes, last_capture_at, timezone, cameras!inner(archived_at)'
    )
    .eq('enabled', true)
    .is('cameras.archived_at', null)
    .not('last_capture_at', 'is', null)
    .order('last_capture_at', { ascending: true })
    .limit(batch);
  if (body.config_id) query = query.eq('id', body.config_id);
  const { data: configs, error: cfgErr } = await query;
  if (cfgErr) return j({ error: 'query_failed' }, 500);

  const rows = (configs ?? []) as ConfigRow[];
  const summary = {
    processed: 0,
    captured: 0,
    skipped: 0,
    failed: 0,
    reasons: {} as Record<string, number>,
  };
  const nota = (r: string) => {
    summary.reasons[r] = (summary.reasons[r] ?? 0) + 1;
  };

  if (rows.length === 0) return j({ ok: true, ...summary });

  const ids = rows.map((r) => r.id);
  const { data: jaCapturados } = await admin
    .from('timelapse_snapshots')
    .select('config_id, captured_at')
    .in('config_id', ids);
  const recibo = new Set(
    (jaCapturados ?? []).map(
      (s) => `${s.config_id}|${new Date(s.captured_at as string).toISOString()}`
    )
  );

  for (const cfg of rows) {
    summary.processed++;
    const marca = new Date(cfg.last_capture_at as string).toISOString();
    if (!body.force && recibo.has(`${cfg.id}|${marca}`)) {
      summary.skipped++;
      nota('already_captured');
      continue;
    }

    const { data: ptz } = await admin
      .from('camera_ptz_config')
      .select('endpoint, port, username, password_encrypted')
      .eq('camera_id', cfg.camera_id)
      .maybeSingle();
    const endpoint = String(ptz?.endpoint ?? '').trim();
    if (!endpoint) {
      summary.failed++;
      nota('no_onvif_endpoint');
      continue;
    }
    const port = Number(ptz?.port ?? 80) || 80;

    const password = await resolvePtzPassword(
      admin,
      cfg.camera_id,
      ptz?.password_encrypted ?? null
    ).catch(() => {
      summary.failed++;
      nota('password_unavailable');
      return null;
    });
    if (password === null) continue;
    const username = String(ptz?.username ?? '');

    /* ------------------- 1. GetSnapshotUri do perfil ONVIF ------------- */
    let snapshotUrl = '';
    try {
      const header = await wsseHeader(username, password);
      const media2 = `http://${endpoint}:${port}/onvif/media2_service`;
      const media1 = `http://${endpoint}:${port}/onvif/media_service`;

      let perfil: string | null = null;
      for (const url of [media2, media1]) {
        const profiles = await soapCall(url, header, '<trt:GetProfiles/>');
        const m = /<[A-Za-z0-9]+:Profiles[^>]*token="([^"]+)"/.exec(profiles.text);
        if (m?.[1]) {
          perfil = m[1];
          break;
        }
      }
      if (perfil) {
        // A Media2 usa GetSnapshotUri sob o namespace do servi?o de imagem; a
        // Media1 usa o mesmo nome em trt. Tentamos as duas.
        for (const url of [media2, media1]) {
          const snap = await soapCall(
            url,
            header,
            `<trt:GetSnapshotUri><trt:ProfileToken>${xmlEscape(perfil)}</trt:ProfileToken></trt:GetSnapshotUri>`
          );
          const uri = tagValue(snap.text, 'Uri');
          if (uri && /^https?:\/\//i.test(uri)) {
            snapshotUrl = uri;
            break;
          }
        }
      }
    } catch {
      // segue para o fallback abaixo
    }

    if (!snapshotUrl) {
      // Fallback do fabricante: muitos servem /onvif-http/snapshot ou /snapshot.jpg.
      snapshotUrl = `http://${endpoint}:${port}/onvif-http/snapshot`;
    }

    /* ------------------------ 2. baixar o JPEG ------------------------ */
    const imagem = await (async () => {
      const basic = btoa(`${username}:${password}`);
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), 10_000);
      const res = await fetch(snapshotUrl, {
        headers: { Authorization: `Basic ${basic}` },
        signal: ac.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        summary.failed++;
        nota(`snapshot_http_${res.status}`);
        return null;
      }
      const buf = new Uint8Array(await res.arrayBuffer());
      if (buf.byteLength === 0 || buf.byteLength > MAX_IMAGE_BYTES) {
        summary.failed++;
        nota(buf.byteLength === 0 ? 'snapshot_empty' : 'snapshot_too_large');
        return null;
      }
      // Sniff: garante que veio imagem e nao uma pagina de erro do equipamento.
      const isJpeg = buf[0] === 0xff && buf[1] === 0xd8;
      const isPng = buf[0] === 0x89 && buf[1] === 0x50;
      if (!isJpeg && !isPng) {
        summary.failed++;
        nota('snapshot_not_image');
        return null;
      }
      return { bytes: buf, contentType: isPng ? 'image/png' : 'image/jpeg' };
    })().catch(() => {
      summary.failed++;
      nota('snapshot_fetch_failed');
      return null;
    });
    if (!imagem) continue;
    const { bytes, contentType } = imagem;

    /* --------------------- 3. storage + registro ---------------------- */
    const stamp = marca.replace(/[:.]/g, '-');
    const ext = contentType === 'image/png' ? 'png' : 'jpg';
    const storagePath = `${cfg.user_id}/${cfg.camera_id}/${cfg.id}/${stamp}.${ext}`;
    const { error: upErr } = await admin.storage
      .from(BUCKET)
      .upload(storagePath, bytes, { contentType, upsert: true });
    if (upErr) {
      summary.failed++;
      nota('upload_failed');
      continue;
    }

    const { error: insErr } = await admin.from('timelapse_snapshots').insert({
      user_id: cfg.user_id,
      config_id: cfg.id,
      camera_id: cfg.camera_id,
      storage_path: storagePath,
      captured_at: marca,
    });
    if (insErr) {
      // 23505 = o indice unico (config, marcacao) ja tem a linha: outra
      // execucao do mesmo minuto gravou primeiro, nao e falha.
      if (insErr.code === '23505') {
        summary.skipped++;
        nota('already_captured');
      } else {
        summary.failed++;
        nota('insert_failed');
      }
      continue;
    }

    summary.captured++;
    recibo.add(`${cfg.id}|${marca}`);
  }

  return j({ ok: true, function: FN, ...summary });
});
