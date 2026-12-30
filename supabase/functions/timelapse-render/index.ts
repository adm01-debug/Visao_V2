/**
 * VIS?O ? Edge Function `timelapse-render`
 *
 * Monta o v?deo di?rio do timelapse a partir dos snapshots que
 * `timelapse-capture` grava em `camera-snapshots`. Sem esta fun??o a tela
 * `/timelapse` listava "v?deos recentes" e nunca tinha um.
 *
 * Entrada: `{ config_id?, date?, limit? }`. Para cada configura??o ativa, pega
 * os snapshots do dia (fuso da configura??o), converte em MP4 com ffmpeg.wasm
 * na taxa `fps` da configura??o, sobe para `camera-snapshots` em `timelapse/` e
 * registra em `timelapse_videos`.
 *
 * ffmpeg.wasm ? single-thread e o runtime de edge tem heap modesto, por isso
 * MAX_FRAMES limita o lote: 1 frame por segundo vira a dura??o real do v?deo.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import { corsHeaders } from '../_shared/cors.ts';

const BUCKET = 'camera-snapshots';
const MAX_FRAMES = 300;
const DEFAULT_BATCH = 3;

function j(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function carregarFfmpeg() {
  const mod = await import('https://esm.sh/@ffmpeg/ffmpeg@0.12.15?bundle');
  const util = await import('https://esm.sh/@ffmpeg/util@0.12.2?bundle');
  const ffmpeg = new mod.FFmpeg();
  const coreBase = 'https://esm.sh/@ffmpeg/core@0.12.6/dist/esm';
  await ffmpeg.load({
    coreURL: await util.toBlobURL(`${coreBase}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await util.toBlobURL(`${coreBase}/ffmpeg-core.wasm`, 'application/wasm'),
  });
  return ffmpeg;
}

/** Data local (fuso da config) no formato YYYY-MM-DD. */
function dataLocal(configTz: string): string {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: configTz || 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(new Date());
}

type Cfg = { id: string; user_id: string; camera_id: string; fps: number; timezone: string };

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
        .eq('name', 'timelapse_render')
        .maybeSingle();
      const expected = String(secretRow?.secret ?? '');
      authorized = expected !== '' && presented === expected;
    }
  }
  if (!authorized) return j({ error: 'forbidden' }, 403);

  const body: { config_id?: string; date?: string; limit?: number } = await req
    .json()
    .catch(() => ({}));

  let q = admin
    .from('timelapse_configs')
    .select('id, user_id, camera_id, fps, timezone, cameras!inner(archived_at)')
    .eq('enabled', true)
    .is('cameras.archived_at', null)
    .limit(Math.min(20, Math.max(1, Number(body.limit ?? DEFAULT_BATCH) || DEFAULT_BATCH)));
  if (body.config_id) q = q.eq('id', body.config_id);
  const { data: cfgs, error: cfgErr } = await q;
  if (cfgErr) return j({ error: 'query_failed' }, 500);

  const summary = {
    configs: 0,
    rendered: 0,
    skipped: 0,
    failed: 0,
    reasons: {} as Record<string, number>,
  };
  const nota = (r: string) => {
    summary.reasons[r] = (summary.reasons[r] ?? 0) + 1;
  };

  for (const cfg of (cfgs ?? []) as Cfg[]) {
    summary.configs++;
    const dia = body.date || dataLocal(cfg.timezone);

    // J? existe v?deo pronto para o dia? Nao regrava.
    const { data: existente } = await admin
      .from('timelapse_videos')
      .select('id, status')
      .eq('config_id', cfg.id)
      .eq('video_date', dia)
      .maybeSingle();
    if (existente && (existente.status === 'ready' || existente.status === 'processing')) {
      summary.skipped++;
      nota(`video_${existente.status}`);
      continue;
    }

    // Janela do dia no fuso da configura??o.
    const inicio = new Date(`${dia}T00:00:00-03:00`);
    const fim = new Date(inicio.getTime() + 24 * 60 * 60 * 1000);

    const { data: snaps } = await admin
      .from('timelapse_snapshots')
      .select('storage_path, captured_at')
      .eq('config_id', cfg.id)
      .gte('captured_at', inicio.toISOString())
      .lt('captured_at', fim.toISOString())
      .order('captured_at', { ascending: true })
      .limit(MAX_FRAMES);

    const frames = snaps ?? [];
    if (frames.length < 2) {
      summary.skipped++;
      nota('insufficient_frames');
      continue;
    }

    const videoPath = `${cfg.user_id}/${cfg.camera_id}/${cfg.id}/timelapse/${dia}.mp4`;
    const linhaId = existente?.id ?? null;
    if (linhaId) {
      await admin.from('timelapse_videos').update({ status: 'processing' }).eq('id', linhaId);
    } else {
      await admin.from('timelapse_videos').insert({
        user_id: cfg.user_id,
        config_id: cfg.id,
        camera_id: cfg.camera_id,
        video_date: dia,
        storage_path: videoPath,
        frame_count: frames.length,
        status: 'processing',
      });
    }

    try {
      const ffmpeg = await carregarFfmpeg();
      for (let i = 0; i < frames.length; i++) {
        const { data: blob, error: dlErr } = await admin.storage
          .from(BUCKET)
          .download(frames[i].storage_path);
        if (dlErr || !blob) throw new Error('snapshot_download_failed');
        const bytes = new Uint8Array(await blob.arrayBuffer());
        await ffmpeg.writeFile(`f${String(i).padStart(4, '0')}.jpg`, bytes);
      }
      const fps = Math.max(1, Math.min(30, cfg.fps || 24));
      await ffmpeg.exec([
        '-framerate',
        String(fps),
        '-i',
        'f%04d.jpg',
        '-vf',
        // Largura par obrigatoria para o yuv420p do H.264.
        'scale=trunc(iw/2)*2:trunc(ih/2)*2',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-preset',
        'veryfast',
        '-crf',
        '23',
        '-movflags',
        '+faststart',
        'out.mp4',
      ]);
      const out = (await ffmpeg.readFile('out.mp4')) as Uint8Array;
      if (out.byteLength === 0) throw new Error('empty_output');

      const { error: upErr } = await admin.storage
        .from(BUCKET)
        .upload(videoPath, new Blob([out], { type: 'video/mp4' }), {
          contentType: 'video/mp4',
          upsert: true,
        });
      if (upErr) throw new Error('upload_failed');

      await admin
        .from('timelapse_videos')
        .update({
          status: 'ready',
          frame_count: frames.length,
          duration_seconds: Number((frames.length / fps).toFixed(2)),
        })
        .eq('config_id', cfg.id)
        .eq('video_date', dia);

      await admin
        .from('timelapse_configs')
        .update({ last_render_at: new Date().toISOString() })
        .eq('id', cfg.id);

      summary.rendered++;
      for (let i = 0; i < frames.length; i++) {
        await ffmpeg.deleteFile(`f${String(i).padStart(4, '0')}.jpg`).catch(() => {});
      }
      await ffmpeg.deleteFile('out.mp4').catch(() => {});
    } catch (err) {
      summary.failed++;
      nota(err instanceof Error ? err.message : 'render_failed');
      await admin
        .from('timelapse_videos')
        .update({ status: 'failed' })
        .eq('config_id', cfg.id)
        .eq('video_date', dia);
    }
  }

  return j({ ok: true, ...summary });
});
