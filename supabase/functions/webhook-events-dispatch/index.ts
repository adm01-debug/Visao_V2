/**
 * VISÃO — N-185: despacha os eventos de webhook que nascem no banco.
 *
 * `send-alert-notification` só envia o que chega por HTTP. Reconhecimento,
 * zona, status de câmera e gravação acontecem dentro do banco (edges e
 * rotinas), então não havia quem chamasse a entrega: o catálogo de
 * docs/WEBHOOKS.md ficava sem nenhum evento além de `alert.created`.
 *
 * Esta edge roda por cron, lê o que mudou desde o último curso e chama
 * `send-alert-notification` com `event` + `payload`. Assinatura, histórico
 * (`webhook_deliveries`) e retry (`webhook_retry_queue`) seguem no caminho
 * único já existente — sem segunda implementação de entrega.
 *
 * Cursor: `webhook_event_cursor` (uma linha por fonte). Sem cursor não há
 * rajada histórica: a primeira execução só grava a marca d'água.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { createLogger } from '../_shared/logger.ts';
import { assertCronSecret } from '../_shared/cronGuard.ts';
import { enviarWebhookDeEvento } from '../_shared/webhookEventDispatch.ts';
import {
  eventoDeCameraStatus,
  eventoDeGravacao,
  eventoDeReconhecimento,
  eventoDeZona,
  montarEnvelope,
} from '../_shared/webhookEvents.ts';

const log = createLogger('webhook-events-dispatch');

/** Teto por fonte por execução: cron de minuto em minuto não pode virar rajada. */
const LOTE = 100;

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

async function lerCursor(source: string): Promise<string | null> {
  const { data } = await admin
    .from('webhook_event_cursor')
    .select('last_seen_at')
    .eq('source', source)
    .maybeSingle();
  return (data as { last_seen_at: string } | null)?.last_seen_at ?? null;
}

async function gravarCursor(source: string, lastSeenAt: string | null): Promise<void> {
  if (!lastSeenAt) return;
  const { error } = await admin
    .from('webhook_event_cursor')
    .upsert({ source, last_seen_at: lastSeenAt, updated_at: new Date().toISOString() });
  if (error) log.warn('Falha ao gravar cursor', { source, erro: error.message });
}

/** Janela: do cursor até agora. Sem cursor, apenas grava a marca d'água. */
async function janela(source: string): Promise<string | null> {
  const ate = new Date().toISOString();
  const desde = await lerCursor(source);
  if (!desde) {
    await gravarCursor(source, ate);
    return null;
  }
  return desde;
}

type Linha = Record<string, unknown>;

/**
 * Percorre as linhas de uma fonte, monta o envelope com o construtor do
 * catálogo e entrega pelo caminho único. Avança o cursor linha a linha para
 * que uma falha no meio não repita o já enviado.
 */
async function despacharFonte(
  source: string,
  carregar: (desde: string, ate: string) => Promise<Linha[]>,
  montar: (linha: Linha) => {
    event: string;
    user_id: string | null;
    data: Record<string, unknown> & { timestamp: string };
  } | null,
  colunaDoCursor: string
): Promise<number | string> {
  const ate = new Date().toISOString();
  const desde = await janela(source);
  if (!desde) return 0;

  const linhas = await carregar(desde, ate);
  let enviados = 0;
  let visto = desde;
  for (const linha of linhas) {
    const montado = montar(linha);
    const marca = (linha[colunaDoCursor] as string) ?? null;
    if (montado) {
      const ok = await enviarWebhookDeEvento(admin, {
        event: montado.event,
        userId: montado.user_id,
        envelope: montarEnvelope(montado.event as never, montado.data, {
          timestamp: montado.data.timestamp,
        }),
      });
      if (ok) enviados += 1;
    }
    if (marca) visto = marca;
  }
  await gravarCursor(source, visto);
  return enviados;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const naoAutorizado = assertCronSecret(req, corsHeaders);
  if (naoAutorizado) return naoAutorizado;

  const fontes: Array<() => Promise<number | string>> = [
    () =>
      despacharFonte(
        'recognition_logs',
        async (desde, ate) => {
          const { data } = await admin
            .from('recognition_logs')
            .select(
              'id, camera_id, person_id, user_id, confidence, recognized, liveness_score, spoof_detected, model_version, timestamp'
            )
            .gt('timestamp', desde)
            .lte('timestamp', ate)
            .order('timestamp', { ascending: true })
            .limit(LOTE);
          return (data ?? []) as Linha[];
        },
        (r) => {
          const evento = eventoDeReconhecimento({
            logId: String(r.id),
            cameraId: (r.camera_id as string) ?? null,
            personId: (r.person_id as string) ?? null,
            confidence: r.confidence === null ? null : Number(r.confidence),
            recognized: r.recognized === true,
            livenessScore: r.liveness_score === null ? null : Number(r.liveness_score),
            spoofDetected: (r.spoof_detected as boolean) ?? null,
            modelVersion: (r.model_version as string) ?? null,
            occurredAt: (r.timestamp as string) ?? null,
          });
          return { event: evento.event, user_id: (r.user_id as string) ?? null, data: evento.data };
        },
        'timestamp'
      ),

    () =>
      despacharFonte(
        'zone_events',
        async (desde, ate) => {
          const { data } = await admin
            .from('zone_events')
            .select('id, zone_id, user_id, event_type, detected_objects, timestamp')
            .gt('timestamp', desde)
            .lte('timestamp', ate)
            .order('timestamp', { ascending: true })
            .limit(LOTE);
          return (data ?? []) as Linha[];
        },
        (r) => {
          const evento = eventoDeZona({
            zoneEventId: String(r.id),
            zoneId: String(r.zone_id),
            eventType: String(r.event_type),
            detectedObjects: r.detected_objects ?? null,
            occurredAt: (r.timestamp as string) ?? null,
          });
          return { event: evento.event, user_id: (r.user_id as string) ?? null, data: evento.data };
        },
        'timestamp'
      ),

    () =>
      despacharFonte(
        'camera_events',
        async (desde, ate) => {
          const { data } = await admin
            .from('camera_events')
            .select('id, camera_id, event_type, occurred_at, created_by, metadata')
            .gt('occurred_at', desde)
            .lte('occurred_at', ate)
            .order('occurred_at', { ascending: true })
            .limit(LOTE);
          return (data ?? []) as Linha[];
        },
        (r) => {
          const meta = (r.metadata as Record<string, unknown> | null) ?? {};
          const evento = eventoDeCameraStatus({
            cameraId: String(r.camera_id),
            cameraName: (meta.cameraName as string) ?? null,
            status: String(r.event_type),
            motivo: (meta.motivo as string) ?? null,
            occurredAt: (r.occurred_at as string) ?? null,
          });
          return {
            event: evento.event,
            user_id: (r.created_by as string) ?? null,
            data: evento.data,
          };
        },
        'occurred_at'
      ),

    () =>
      despacharFonte(
        'video_clips',
        async (desde, ate) => {
          // Uma linha por clipe: nasce com `file_url` nulo (gravação em curso)
          // e o arquivo aparece no update. O cursor acompanha altas por
          // `created_at`; clipe já concluído no insert emite só `stopped`.
          const { data } = await admin
            .from('video_clips')
            .select('id, camera_id, user_id, file_url, duration, status, created_at')
            .gt('created_at', desde)
            .lte('created_at', ate)
            .order('created_at', { ascending: true })
            .limit(LOTE);
          return (data ?? []) as Linha[];
        },
        (r) => {
          const concluido = Boolean(r.file_url);
          const evento = eventoDeGravacao(concluido ? 'stopped' : 'started', {
            recordingId: String(r.id),
            cameraId: (r.camera_id as string) ?? null,
            fileUrl: (r.file_url as string) ?? null,
            durationMs: r.duration === null ? null : Math.round(Number(r.duration) * 1000),
            motivo: concluido ? null : ((r.status as string) ?? null),
            occurredAt: (r.created_at as string) ?? null,
          });
          return { event: evento.event, user_id: (r.user_id as string) ?? null, data: evento.data };
        },
        'created_at'
      ),
  ];

  const nomes = ['recognition_logs', 'zone_events', 'camera_events', 'video_clips'];
  const resultado: Record<string, number | string> = {};
  for (let i = 0; i < fontes.length; i++) {
    const nome = nomes[i];
    try {
      resultado[nome] = await fontes[i]();
    } catch (err) {
      // Uma fonte quebrada não impede as outras de rodar.
      resultado[nome] = `erro: ${err instanceof Error ? err.message : 'desconhecido'}`;
      log.error(`Falha ao despachar ${nome}`, { erro: err instanceof Error ? err.message : err });
    }
  }

  return new Response(JSON.stringify({ ok: true, enviados: resultado }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    status: 200,
  });
});
