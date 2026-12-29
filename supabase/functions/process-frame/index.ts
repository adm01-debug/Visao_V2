/**
 * VISÃO — process-frame
 *
 * Pipeline de detecção por câmera:
 *   frame/recorte → provedor de visão (seam visionProvider) → camera_events + event_detections
 *                → avalia camera_detection_rules → event_alerts (com cooldown)
 *
 * Body:
 * {
 *   cameraId: string,
 *   organizationId: string,
 *   imageBase64?: string,          // sem prefixo data:
 *   imageUrl?: string,
 *   occurredAt?: string,           // ISO; default now
 *   eventType?: string,            // default 'person_detected'
 *   source?: string                // default 'ai'
 * }
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { recusaPorDono } from '../_shared/donoDoRecurso.ts';
import { veioDoServidor } from '../_shared/destinatarios.ts';
import { checkRateLimit, RATE_LIMITS } from '../_shared/rateLimiter.ts';
import { createLogger } from '../_shared/logger.ts';
import { fetchWithRetry } from '../_shared/retry.ts';
import { isBoxInZone, normalizeGeometry } from '../_shared/zoneMatcher.ts';
import {
  resolverProvedorDeVisao,
  provedorAusente,
  headersDoProvedor,
} from '../_shared/visionProvider.ts';

const log = createLogger('process-frame');

interface Detection {
  label: string;
  category?: string;
  confidence: number;
  bbox?: { x: number; y: number; width: number; height: number };
  attributes?: Record<string, unknown>;
}

type MaskPolygon = [number, number][];

/** Ray casting em coordenadas normalizadas 0..1 -- mesmo algoritmo da UI. */
function pontoNoPoligono(poly: MaskPolygon, x: number, y: number): boolean {
  if (!Array.isArray(poly) || poly.length < 3) return false;
  let dentro = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i] ?? [0, 0];
    const [xj, yj] = poly[j] ?? [0, 0];
    const yiMaior = yi > y;
    const yjMaior = yj > y;
    const denominador = yj - yi === 0 ? Number.EPSILON : yj - yi;
    if (yiMaior !== yjMaior && x < ((xj - xi) * (y - yi)) / denominador + xi) {
      dentro = !dentro;
    }
  }
  return dentro;
}

/**
 * Aplica as mascaras de movimento da camera (tela `/motion-masks`).
 *
 * Espelha `public.point_triggers_motion`: poligono `exclude` descarta a deteccao
 * cujo centro cai dentro; se houver algum `include`, so passa quem cai em pelo
 * menos um deles. Sem mascara ativa, tudo passa. Antes nenhuma edge consultava a
 * tabela e a area excluida continuava gerando alerta.
 */
function filtrarPorMascaras(
  dets: Detection[],
  masks: { mode: string; polygon: unknown }[]
): Detection[] {
  if (masks.length === 0) return dets;
  const temInclude = masks.some((m) => m.mode === 'include');
  return dets.filter((d) => {
    const b = d.bbox;
    const cx = b ? b.x + b.width / 2 : 0.5;
    const cy = b ? b.y + b.height / 2 : 0.5;
    let emExclude = false;
    let emInclude = false;
    for (const m of masks) {
      const poly = (Array.isArray(m.polygon) ? m.polygon : []) as MaskPolygon;
      if (!pontoNoPoligono(poly, cx, cy)) continue;
      if (m.mode === 'include') emInclude = true;
      else emExclude = true;
    }
    if (emExclude) return false;
    if (temInclude) return emInclude;
    return true;
  });
}

interface Rule {
  id: string;
  name: string;
  target_labels: string[];
  target_categories: string[];
  min_confidence: number;
  min_count: number;
  zone_id: string | null;
  active_days: number[];
  active_from: string | null;
  active_to: string | null;
  alert_severity: 'low' | 'medium' | 'high' | 'critical';
  alert_title_template: string;
  cooldown_seconds: number;
}

const DETECTION_PROMPT = `You are a computer vision system. Analyze the image and list detected objects/people.
Respond ONLY with strict JSON:
{
  "detections": [
    { "label": "person", "category": "person|vehicle|object|animal", "confidence": 0-1,
      "bbox": {"x":0-1,"y":0-1,"width":0-1,"height":0-1} }
  ]
}`;

function withinTimeWindow(rule: Rule, at: Date): boolean {
  const dow = at.getUTCDay();
  if (!rule.active_days.includes(dow)) return false;
  if (!rule.active_from || !rule.active_to) return true;
  const hhmm = at.toISOString().substring(11, 16);
  const from = rule.active_from.substring(0, 5);
  const to = rule.active_to.substring(0, 5);
  return from <= to ? hhmm >= from && hhmm <= to : hhmm >= from || hhmm <= to;
}

function ruleMatches(rule: Rule, dets: Detection[], at: Date): Detection[] {
  if (!withinTimeWindow(rule, at)) return [];
  const matched = dets.filter((d) => {
    if (d.confidence < rule.min_confidence) return false;
    const labelOk =
      rule.target_labels.length === 0 || rule.target_labels.includes(d.label.toLowerCase());
    const catOk =
      rule.target_categories.length === 0 ||
      (d.category ? rule.target_categories.includes(d.category.toLowerCase()) : false);
    return labelOk && catOk;
  });
  return matched.length >= rule.min_count ? matched : [];
}

function renderTitle(template: string, ctx: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => ctx[k] ?? `{${k}}`);
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const rl = checkRateLimit(req, RATE_LIMITS.ai, 'process-frame', corsHeaders);
  if (!rl.allowed) return rl.response;

  const done = log.time('process-frame');
  try {
    const body = await req.json();
    const {
      cameraId,
      organizationId,
      imageBase64,
      imageUrl,
      occurredAt,
      eventType = 'person_detected',
      source = 'ai',
    } = body ?? {};

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!SUPABASE_URL || !SERVICE_KEY) {
      return new Response(JSON.stringify({ error: 'server misconfigured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Auth antes de validar o corpo: nao entrega a forma do contrato a quem nao
    // tem credencial.
    //
    // N-074: o `frame-producer` (servidor, cron) chama esta edge com a
    // service_role, nao com o token de um usuario. Antes este bloco exigia JWT
    // de usuario sem excecao, entao `auth.getUser(<service_role>)` falhava e o
    // servidor levava 401 sempre - a deteccao nunca rodava. Chamada do servidor
    // pula so a checagem de token; as checagens de permissao abaixo continuam,
    // com o dono informado no corpo (`organizationId`), que o proprio servidor
    // tira de `cameras.user_id`.
    const chamadaDoServidor = veioDoServidor(req);
    let userId: string | null = null;
    if (!chamadaDoServidor) {
      const authHeader = req.headers.get('Authorization');
      if (!authHeader) {
        return new Response(JSON.stringify({ error: 'unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const userClient = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_ANON_KEY')!, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: userData, error: userErr } = await userClient.auth.getUser();
      if (userErr || !userData.user) {
        return new Response(JSON.stringify({ error: 'unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      userId = userData.user.id;
    } else {
      userId = organizationId;
    }

    if (!cameraId || !organizationId || (!imageBase64 && !imageUrl)) {
      return new Response(
        JSON.stringify({ error: 'cameraId, organizationId and image are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const provedor = resolverProvedorDeVisao();
    if (provedorAusente(provedor)) {
      log.error(provedor.erro, { detalhe: provedor.detalhe });
      return new Response(JSON.stringify({ error: provedor.detalhe }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    const { data: membership } = await admin
      .from('organization_members')
      .select('id')
      .eq('organization_id', organizationId)
      .eq('user_id', userId)
      .maybeSingle();
    if (!membership) {
      return new Response(JSON.stringify({ error: 'not a member of organization' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const recusa = await recusaPorDono(admin, 'cameras', cameraId, userId);
    if (recusa) {
      return new Response(JSON.stringify({ error: recusa.error }), {
        status: recusa.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 1) Chamar IA
    const imageContent = imageBase64
      ? { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }
      : { type: 'image_url', image_url: { url: imageUrl } };

    const aiRes = await fetchWithRetry(provedor.endpoint, {
      method: 'POST',
      headers: headersDoProvedor(provedor),
      body: JSON.stringify({
        model: provedor.modelo,
        messages: [
          { role: 'system', content: DETECTION_PROMPT },
          { role: 'user', content: [{ type: 'text', text: 'Detect objects.' }, imageContent] },
        ],
        response_format: { type: 'json_object' },
      }),
    });
    if (!aiRes.ok) {
      const text = await aiRes.text();
      log.error('ai gateway error', { status: aiRes.status, text: text.substring(0, 200) });
      return new Response(JSON.stringify({ error: 'ai_gateway_failed', status: aiRes.status }), {
        status: aiRes.status === 429 ? 429 : 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const aiJson = await aiRes.json();
    let parsed: { detections?: Detection[] } = {};
    try {
      parsed = JSON.parse(aiJson.choices?.[0]?.message?.content ?? '{}');
    } catch {
      parsed = {};
    }
    const deteccoesValidas = (parsed.detections ?? []).filter(
      (d): d is Detection => !!d && typeof d.label === 'string' && typeof d.confidence === 'number'
    );

    // Mascaras de movimento: leitura tolerante -- sem tabela ou sem permissao a
    // deteccao segue o curso normal (nao vale derrubar o frame por causa disto).
    let mascaras: { mode: string; polygon: unknown }[] = [];
    try {
      const { data: rows } = await admin
        .from('motion_masks')
        .select('mode, polygon')
        .eq('camera_id', cameraId)
        .eq('enabled', true);
      mascaras = rows ?? [];
    } catch (err) {
      log.warn('motion_masks_read_failed', {
        err: err instanceof Error ? err.message : String(err),
      });
    }
    const detections = filtrarPorMascaras(deteccoesValidas, mascaras);
    if (mascaras.length > 0) {
      log.info('motion_masks_applied', {
        masks: mascaras.length,
        descartadas: deteccoesValidas.length - detections.length,
      });
    }

    const at = occurredAt ? new Date(occurredAt) : new Date();

    // As caixas das detecções vão no próprio evento: hoje `event_detections.bbox`
    // é a única cópia, e quem lê o evento não tem como desenhar a caixa sobre o
    // snapshot sem uma segunda consulta. Gravado normalizado (0..1), como sai do
    // `analyze-image`. Recuperado do PR #409, que ficou fechado sem merge.
    const boxesParaEvento = detections
      .filter((d) => d.bbox)
      .map((d) => ({
        label: d.label,
        category: d.category ?? null,
        confidence: Math.max(0, Math.min(1, d.confidence)),
        bbox: d.bbox,
      }));

    // 2) Inserir camera_event
    const { data: eventRow, error: evErr } = await admin
      .from('camera_events')
      .insert({
        organization_id: organizationId,
        camera_id: cameraId,
        event_type: eventType,
        occurred_at: at.toISOString(),
        source,
        snapshot_url: imageUrl ?? null,
        metadata: {
          detection_count: detections.length,
          ...(boxesParaEvento.length > 0 ? { detection_boxes: boxesParaEvento } : {}),
        },
        created_by: userId,
      })
      .select('id')
      .single();
    if (evErr || !eventRow) {
      log.error('insert event failed', { err: evErr?.message });
      return new Response(
        JSON.stringify({ error: 'persist_event_failed', details: evErr?.message }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }
    const eventId = eventRow.id;

    // 3) Inserir detections
    if (detections.length > 0) {
      await admin.from('event_detections').insert(
        detections.map((d) => ({
          event_id: eventId,
          organization_id: organizationId,
          label: d.label.toLowerCase(),
          category: d.category?.toLowerCase() ?? null,
          confidence: Math.max(0, Math.min(1, d.confidence)),
          bbox: d.bbox ?? null,
          model_name: provedor.modelo,
          attributes: d.attributes ?? {},
        }))
      );
    }

    // 3.1) Detecção de pessoas FORA das áreas permitidas (zonas type='safe')
    //      Gera zone_events (event_type='person_out_of_allowed_area') + event_alerts com dedup.
    const outOfAreaOccurrences: Array<{
      label: string;
      confidence: number;
      bbox: NonNullable<Detection['bbox']>;
    }> = [];
    try {
      const { data: cameraOwner } = await admin
        .from('cameras')
        .select('user_id')
        .eq('id', cameraId)
        .maybeSingle();
      const ownerId = cameraOwner?.user_id as string | undefined;

      const { data: allowedZonesRaw } = await admin
        .from('zones')
        .select('id, name, is_active, points, type')
        .eq('camera_id', cameraId)
        .eq('is_active', true)
        .in('type', ['safe']);

      const allowedZones = (allowedZonesRaw ?? [])
        .map((z) => ({ ...z, geometry: normalizeGeometry(z.points) }))
        .filter(
          (z) =>
            z.geometry &&
            (z.geometry.shape === 'polygon' ||
              z.geometry.shape === 'rectangle' ||
              z.geometry.shape === 'circle')
        );

      if (ownerId && allowedZones.length > 0) {
        const personDets = detections.filter(
          (d) =>
            !!d.bbox &&
            (d.label.toLowerCase() === 'person' || d.category?.toLowerCase() === 'person')
        );
        for (const d of personDets) {
          const inside = allowedZones.some((z) => isBoxInZone(d.bbox!, z.geometry!));
          if (!inside)
            outOfAreaOccurrences.push({ label: d.label, confidence: d.confidence, bbox: d.bbox! });
        }

        if (outOfAreaOccurrences.length > 0) {
          await admin.from('zone_events').insert(
            outOfAreaOccurrences.map((occ) => ({
              zone_id: null,
              user_id: ownerId,
              event_type: 'person_out_of_allowed_area',
              detected_objects: [
                {
                  label: occ.label,
                  confidence: occ.confidence,
                  bbox: occ.bbox,
                  camera_id: cameraId,
                  event_id: eventId,
                },
              ],
              timestamp: at.toISOString(),
            }))
          );

          // Alerta agregado por câmera com cooldown de 60s
          const bucket = Math.floor(at.getTime() / 1000 / 60);
          const dedupKey = `out_of_area:${cameraId}:${bucket}`;
          const top = outOfAreaOccurrences.reduce((a, b) => (a.confidence >= b.confidence ? a : b));
          await admin.from('event_alerts').upsert(
            {
              organization_id: organizationId,
              event_id: eventId,
              camera_id: cameraId,
              title: `Pessoa fora da área permitida`,
              description: `${outOfAreaOccurrences.length} pessoa(s) detectada(s) fora das ${allowedZones.length} zona(s) permitida(s) da câmera (confiança máx. ${(top.confidence * 100).toFixed(1)}%).`,
              severity: 'high' as const,
              status: 'open',
              triggered_at: at.toISOString(),
              dedup_key: dedupKey,
              metadata: {
                kind: 'person_out_of_allowed_area',
                occurrences: outOfAreaOccurrences.length,
                allowed_zone_ids: allowedZones.map((z) => z.id),
              },
            },
            { onConflict: 'organization_id,dedup_key', ignoreDuplicates: true }
          );
        }
      }
    } catch (err) {
      log.warn('out_of_area_detection_failed', {
        err: err instanceof Error ? err.message : String(err),
      });
    }

    // 3.1.1) Permanencia (dwell): alimenta public.dwell_sessions via RPC
    //        record_dwell_observation. O cron ja fecha sessoes orfas e avalia os
    //        alertas de permanencia; sem este produtor a tabela ficava vazia.
    try {
      const { data: dwellOwner } = await admin
        .from('cameras')
        .select('user_id')
        .eq('id', cameraId)
        .maybeSingle();
      const dwellUserId = dwellOwner?.user_id as string | undefined;

      const dwellPersonDets = detections.filter(
        (d) =>
          !!d.bbox && (d.label.toLowerCase() === 'person' || d.category?.toLowerCase() === 'person')
      );

      if (dwellUserId && dwellPersonDets.length > 0) {
        // So zonas geometricas (as mesmas que o matcher sabe avaliar).
        const { data: dwellZonesRaw } = await admin
          .from('zones')
          .select('id, points')
          .eq('camera_id', cameraId)
          .eq('is_active', true);
        const dwellZones = (dwellZonesRaw ?? [])
          .map((z) => ({ id: z.id as string, geometry: normalizeGeometry(z.points) }))
          .filter((z) => z.geometry !== null);

        // Chave de rastreamento: a mesma pessoa aparece em varios quadros. Como o
        // provedor de visao atual nao devolve ID de track, usamos a celula espacial
        // (grade 10x10 sobre o quadro). E deterministica e nao depende de estado
        // entre invocacoes, que e o contrato da RPC. Quando o provedor passar a
        // devolver `track_id`, ele entra aqui no lugar da celula.
        const trackKeyOf = (
          bbox: { x: number; y: number; width: number; height: number },
          attributes?: Record<string, unknown>
        ) => {
          const explicit = attributes?.track_id;
          if (typeof explicit === 'string' && explicit.trim().length > 0) return explicit.trim();
          const cx = Math.max(0, Math.min(0.999, bbox.x + bbox.width / 2));
          const cy = Math.max(0, Math.min(0.999, bbox.y + bbox.height / 2));
          return `cell-${Math.floor(cx * 10)}-${Math.floor(cy * 10)}`;
        };

        for (const det of dwellPersonDets) {
          const bbox = det.bbox!;
          const zone = dwellZones.find((z) => isBoxInZone(bbox, z.geometry!));
          await admin.rpc('record_dwell_observation', {
            _user_id: dwellUserId,
            _camera_id: cameraId,
            _zone_id: zone?.id ?? null,
            _track_key: trackKeyOf(bbox, det.attributes),
            _confidence: Math.max(0, Math.min(1, det.confidence)),
            _observed_at: at.toISOString(),
          });
        }
      }
    } catch (err) {
      log.warn('dwell_observation_failed', {
        err: err instanceof Error ? err.message : String(err),
      });
    }

    // 3.2) Alertas noturnos: atividade suspeita e risco de arrombamento
    //      Janela noturna padrão (America/Sao_Paulo): 19:00–06:00.
    //      Heurísticas:
    //        (a) Pessoa detectada à noite → suspicious_night_activity (medium)
    //        (b) Objetos de arrombamento (pé-de-cabra, escada, máscara, capuz,
    //            martelo, alicate, lanterna, etc.) OU pessoa em zona
    //            restricted/danger → break_in_risk (critical)
    //        (c) ≥3 eventos de pessoa nos últimos 10 min → loitering_at_night (high)
    const nightAlerts: Array<{
      kind: string;
      severity: 'medium' | 'high' | 'critical';
      title: string;
      description: string;
      extra?: Record<string, unknown>;
    }> = [];
    try {
      // 4) Carregar câmera + regras ativas (movido acima do bloco noturno para usar cameraName)
      const spHour = Number(
        new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/Sao_Paulo',
          hour: '2-digit',
          hour12: false,
        }).format(at)
      );
      const isNight = spHour >= 19 || spHour < 6;

      if (isNight) {
        const { data: cameraForNight } = await admin
          .from('cameras')
          .select('name')
          .eq('id', cameraId)
          .maybeSingle();
        const camName = cameraForNight?.name ?? 'câmera';

        const personDets = detections.filter(
          (d) => d.label.toLowerCase() === 'person' || d.category?.toLowerCase() === 'person'
        );
        const BURGLARY_KEYWORDS = [
          'crowbar',
          'pé-de-cabra',
          'pe-de-cabra',
          'ladder',
          'escada',
          'mask',
          'máscara',
          'mascara',
          'balaclava',
          'hoodie',
          'capuz',
          'hammer',
          'martelo',
          'bolt cutter',
          'alicate',
          'climbing',
          'escalada',
          'escalando',
          'breaking',
          'arrombamento',
          'flashlight',
          'lanterna',
          'knife',
          'faca',
          'weapon',
          'arma',
        ];
        const suspiciousObjectDets = detections.filter((d) => {
          const label = d.label.toLowerCase();
          return d.confidence >= 0.4 && BURGLARY_KEYWORDS.some((k) => label.includes(k));
        });

        const { data: restrictedZonesRaw } = await admin
          .from('zones')
          .select('id, name, is_active, points, type')
          .eq('camera_id', cameraId)
          .eq('is_active', true)
          .in('type', ['restricted', 'danger']);
        const restrictedZones = (restrictedZonesRaw ?? [])
          .map((z) => ({ ...z, geometry: normalizeGeometry(z.points) }))
          .filter((z) => !!z.geometry);
        const personInRestricted = personDets.some(
          (d) => !!d.bbox && restrictedZones.some((z) => isBoxInZone(d.bbox!, z.geometry!))
        );

        if (personDets.length > 0) {
          const top = personDets.reduce((a, b) => (a.confidence >= b.confidence ? a : b));
          nightAlerts.push({
            kind: 'suspicious_night_activity',
            severity: 'medium',
            title: `Atividade noturna suspeita em ${camName}`,
            description: `${personDets.length} pessoa(s) detectada(s) durante o período noturno (${spHour}h — confiança máx. ${(top.confidence * 100).toFixed(1)}%).`,
            extra: { person_count: personDets.length, hour_local: spHour },
          });
        }

        if (suspiciousObjectDets.length > 0 || (personDets.length > 0 && personInRestricted)) {
          const reasons: string[] = [];
          if (suspiciousObjectDets.length > 0) {
            reasons.push(
              `objeto(s) suspeito(s): ${suspiciousObjectDets.map((d) => d.label).join(', ')}`
            );
          }
          if (personInRestricted) reasons.push('pessoa em zona restrita/perigosa');
          nightAlerts.push({
            kind: 'break_in_risk',
            severity: 'critical',
            title: `⚠️ Risco de arrombamento em ${camName}`,
            description: `Padrão de invasão detectado à noite (${spHour}h): ${reasons.join('; ')}.`,
            extra: {
              suspicious_objects: suspiciousObjectDets.map((d) => ({
                label: d.label,
                confidence: d.confidence,
              })),
              person_in_restricted: personInRestricted,
              hour_local: spHour,
            },
          });
        }

        if (personDets.length > 0) {
          const since = new Date(at.getTime() - 10 * 60 * 1000).toISOString();
          const { count: recentCount } = await admin
            .from('camera_events')
            .select('id', { count: 'exact', head: true })
            .eq('camera_id', cameraId)
            .gte('occurred_at', since);
          if ((recentCount ?? 0) >= 3) {
            nightAlerts.push({
              kind: 'loitering_at_night',
              severity: 'high',
              title: `Permanência prolongada à noite em ${camName}`,
              description: `${recentCount} evento(s) de pessoa nos últimos 10 minutos durante o período noturno.`,
              extra: { recent_events: recentCount, window_minutes: 10, hour_local: spHour },
            });
          }
        }

        for (const na of nightAlerts) {
          const cooldownSec = na.severity === 'critical' ? 120 : na.severity === 'high' ? 300 : 600;
          const bucket = Math.floor(at.getTime() / 1000 / cooldownSec);
          const dedupKey = `${na.kind}:${cameraId}:${bucket}`;
          await admin.from('event_alerts').upsert(
            {
              organization_id: organizationId,
              event_id: eventId,
              camera_id: cameraId,
              title: na.title,
              description: na.description,
              severity: na.severity,
              status: 'open',
              triggered_at: at.toISOString(),
              dedup_key: dedupKey,
              metadata: { kind: na.kind, ...(na.extra ?? {}) },
            },
            { onConflict: 'organization_id,dedup_key', ignoreDuplicates: true }
          );
        }
      }
    } catch (err) {
      log.warn('night_alerts_failed', { err: err instanceof Error ? err.message : String(err) });
    }

    // 4) Carregar câmera + regras ativas
    const [{ data: camera }, { data: rules }] = await Promise.all([
      admin.from('cameras').select('name').eq('id', cameraId).maybeSingle(),
      admin
        .from('camera_detection_rules')
        .select(
          'id,name,target_labels,target_categories,min_confidence,min_count,zone_id,active_days,active_from,active_to,alert_severity,alert_title_template,cooldown_seconds'
        )
        .eq('organization_id', organizationId)
        .eq('camera_id', cameraId)
        .eq('enabled', true),
    ]);

    const cameraName = camera?.name ?? 'câmera';
    const alertsCreated: string[] = [];

    // 5) Avaliar regras + cooldown via dedup_key
    for (const rule of (rules ?? []) as Rule[]) {
      const matched = ruleMatches(rule, detections, at);
      if (matched.length === 0) continue;

      const cooldownBucket =
        rule.cooldown_seconds > 0
          ? Math.floor(at.getTime() / 1000 / rule.cooldown_seconds)
          : at.getTime();
      const dedupKey = `${rule.id}:${cameraId}:${cooldownBucket}`;

      const top = matched.reduce((a, b) => (a.confidence >= b.confidence ? a : b));
      const title = renderTitle(rule.alert_title_template, {
        label: top.label,
        camera: cameraName,
        rule: rule.name,
      });

      const { data: alertRow, error: alertErr } = await admin
        .from('event_alerts')
        .upsert(
          {
            organization_id: organizationId,
            event_id: eventId,
            camera_id: cameraId,
            title,
            description: `Regra "${rule.name}" acionada (${matched.length} detecção(ões), confiança ${(top.confidence * 100).toFixed(1)}%)`,
            severity: rule.alert_severity,
            status: 'open',
            triggered_at: at.toISOString(),
            dedup_key: dedupKey,
            metadata: {
              rule_id: rule.id,
              matched_count: matched.length,
              top_label: top.label,
              top_confidence: top.confidence,
            },
          },
          { onConflict: 'organization_id,dedup_key', ignoreDuplicates: true }
        )
        .select('id')
        .maybeSingle();

      if (alertErr) {
        log.warn('alert upsert error', { rule: rule.id, err: alertErr.message });
        continue;
      }
      if (alertRow?.id) alertsCreated.push(alertRow.id);
    }
    // 6) `cameras.detected_people` e `cameras.alerts_count` nao tinham
    //      escritor no servidor (so o seed antigo). Sem isto o painel e o
    //      relatorio continuavam mostrando numero zero fixo mesmo com
    //      deteccao real acontecendo. Falha aqui nao derruba o frame.
    try {
      const pessoas = detections.filter(
        (d) => d.label.toLowerCase() === 'person' || d.category?.toLowerCase() === 'person'
      ).length;
      const { data: camAtual } = await admin
        .from('cameras')
        .select('alerts_count')
        .eq('id', cameraId)
        .maybeSingle();
      await admin
        .from('cameras')
        .update({
          detected_people: pessoas,
          last_activity: at.toISOString(),
          alerts_count: (camAtual?.alerts_count ?? 0) + alertsCreated.length,
        })
        .eq('id', cameraId);
    } catch (err) {
      log.warn('camera_counters_update_failed', {
        err: err instanceof Error ? err.message : String(err),
      });
    }

    done();
    return new Response(
      JSON.stringify({
        success: true,
        eventId,
        detectionCount: detections.length,
        rulesEvaluated: rules?.length ?? 0,
        alertsCreated,
        outOfAreaOccurrences: outOfAreaOccurrences.length,
        nightAlerts: nightAlerts.map((n) => n.kind),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    log.error('unhandled', { err: err instanceof Error ? err.message : String(err) });
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'unknown_error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
