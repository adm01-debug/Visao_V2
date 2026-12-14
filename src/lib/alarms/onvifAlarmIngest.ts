/**
 * Onda 178-187 — canal de entrada do subsistema de episódios.
 *
 * As ondas 178/181/182 entregaram a régua (`alarmAggregation`), a ponte
 * (`alarmEpisodeBridge`) e a fila (`episodeCommandQueue`), mas nenhuma delas
 * tinha produtor: `applySourceReport` nunca recebia um reporte, a ponte nunca
 * traduzia transição e `alarm_recurrence_episodes` ficava vazia.
 *
 * Este módulo é o elo que faltava. Traduz `onvif_event_deliveries` — que já
 * carrega o carimbo **do equipamento** (`device_utc_time`) e a origem
 * (`camera_id`) — em `SourceReport` e roda a cadeia inteira:
 *
 *   admissão (`admitEvent`) → agregação (`applySourceReport`) → ponte
 *   (`bridgeAggregation`) → comandos de episódio
 *
 * Os comandos vão para a fila durável e chegam às RPCs
 * `record_alarm_episode_open` / `record_alarm_episode_close`.
 *
 * Invariantes deste módulo:
 *
 * 1. **Tópico desconhecido não é adivinhado.** A tabela cobre apenas tópicos
 *    ONVIF cujo significado é inequívoco; o resto vira `unmapped_topic` e
 *    aparece na tela, para alguém acrescentar com conhecimento de causa.
 * 2. **Estado ambíguo não vira alarme.** Só um `SimpleItem` booleano explícito
 *    (`State`, `LogicalState`, `Value`…) decide `active`/`clear`.
 * 3. **Carimbo é do equipamento.** Sem `device_utc_time` legível o fato é
 *    descartado — usar o relógio do navegador inventaria a hora do disparo.
 * 4. **Nada é reprocessado.** O `watermark` de `received_at` garante que um
 *    mesmo entrega só entra na régua uma vez; reprocessar geraria abertura e
 *    fechamento repetidos que o servidor recusa como carimbo retrocedido.
 * 5. **Puro.** Sem DOM, sem rede, sem relógio próprio: mesma entrada, mesma
 *    saída.
 */

import {
  applySourceReport,
  emptyEpisode,
  type AlarmRule,
  type AlarmSchedule,
  type EpisodeState,
  type IgnoreReason,
} from './alarmAggregation';
import { bridgeAggregation, type EpisodeCommand } from './alarmEpisodeBridge';
import {
  emptyRecurrenceLedger,
  type RecurrenceLedger,
  type RecurrenceSeverity,
} from './alarmRecurrence';
import { admitEvent, type AdmissionScheme } from './eventAdmission';
import type { AlarmEventType } from './alarmScheme';

/* ------------------------------------------------------------------ *
 * Tópicos ONVIF → evento do catálogo
 * ------------------------------------------------------------------ */

export interface OnvifTopicRule {
  /** Cauda normalizada do tópico (`VideoSource/MotionAlarm`). */
  readonly suffix: string;
  readonly eventType: AlarmEventType;
}

/**
 * Correspondência declarada entre tópicos ONVIF e o catálogo de eventos.
 *
 * Só entram aqui tópicos cuja semântica é a mesma coisa que o evento do
 * catálogo. Correspondência aproximada ("parece a mesma coisa") ficaria pior
 * que a ausência: produziria alarme no canal errado.
 */
export const ONVIF_TOPIC_RULES: readonly OnvifTopicRule[] = [
  { suffix: 'VideoSource/MotionAlarm', eventType: 'motion_detection' },
  { suffix: 'RuleEngine/CellMotionDetector/Motion', eventType: 'motion_detection' },
  { suffix: 'RuleEngine/MotionRegionDetector/Motion', eventType: 'motion_detection' },
  { suffix: 'RuleEngine/TamperDetector/Tamper', eventType: 'tampering' },
  { suffix: 'VideoSource/Tamper', eventType: 'tampering' },
  { suffix: 'VideoSource/GlobalSceneChange/ImagingService', eventType: 'scene_change' },
  { suffix: 'VideoSource/SignalLoss', eventType: 'video_loss' },
  { suffix: 'Device/HardwareFailure/StorageFailure', eventType: 'disk_error' },
  { suffix: 'Device/Trigger/DigitalInput', eventType: 'external_alarm' },
  { suffix: 'AudioAnalytics/Audio/DetectedSound', eventType: 'audio_detection' },
  { suffix: 'RuleEngine/LineDetector/Crossed', eventType: 'tripwire' },
  { suffix: 'RuleEngine/FieldDetector/ObjectsInside', eventType: 'intrusion' },
  { suffix: 'RuleEngine/FaceDetector/FaceDetected', eventType: 'face_detected' },
];

/**
 * Reduz o tópico à sua cauda canônica.
 *
 * Fabricantes mandam a mesma coisa de três formas: `tns1:VideoSource/MotionAlarm`
 * (dialeto ConcreteSet), a URI completa
 * `http://www.onvif.org/ver10/topics/topicns/VideoSource/MotionAlarm` e com
 * seletor de instância `RuleEngine/CellMotionDetector[Motion]/Motion`. As três
 * precisam casar com a mesma regra.
 */
export function normalizeOnvifTopic(topic: unknown): string {
  if (typeof topic !== 'string') return '';
  return topic
    .replace(/\[[^\]]*\]/g, '')
    .trim()
    .replace(/^[A-Za-z0-9_.-]+:/, '')
    .toLowerCase();
}

export function onvifTopicToEventType(topic: unknown): AlarmEventType | null {
  const normalized = normalizeOnvifTopic(topic);
  if (normalized === '') return null;
  for (const rule of ONVIF_TOPIC_RULES) {
    const suffix = rule.suffix.toLowerCase();
    if (normalized === suffix || normalized.endsWith(`/${suffix}`)) return rule.eventType;
  }
  return null;
}

/* ------------------------------------------------------------------ *
 * Estado da origem
 * ------------------------------------------------------------------ */

const TRUE_WORDS = new Set([
  'true',
  '1',
  'on',
  'active',
  'opened',
  'triggered',
  'detected',
  'alarm',
  'yes',
]);

const FALSE_WORDS = new Set([
  'false',
  '0',
  'off',
  'inactive',
  'closed',
  'idle',
  'normal',
  'clear',
  'no',
]);

/** `SimpleItem` que os fabricantes usam para carregar o booleano do evento. */
const STATE_KEYS = [
  'state',
  'logicalstate',
  'alarmstate',
  'alarm',
  'active',
  'ismotion',
  'istamper',
  'detected',
  'value',
];

/**
 * Extrai `active`/`clear` dos `SimpleItem` do bloco `Data`.
 *
 * Devolve `null` — nunca um palpite — quando nenhum item carrega um booleano
 * reconhecível. `PropertyOperation = Deleted` significa que a configuração
 * saiu do equipamento, não que o alarme cessou: também é `null`.
 */
export function onvifReportState(
  data: Record<string, unknown> | null | undefined,
  propertyOperation: string | null = null
): 'active' | 'clear' | null {
  if (propertyOperation === 'Deleted') return null;
  if (!data || typeof data !== 'object') return null;

  const lowered = new Map<string, string>();
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string') lowered.set(key.toLowerCase(), value.trim().toLowerCase());
  }

  for (const key of STATE_KEYS) {
    const raw = lowered.get(key);
    if (raw === undefined) continue;
    if (TRUE_WORDS.has(raw)) return 'active';
    if (FALSE_WORDS.has(raw)) return 'clear';
  }
  return null;
}

/** Carimbo do equipamento em epoch ms; `null` se ilegível. */
export function parseDeviceStamp(value: unknown): number | null {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const parsed = Date.parse(value.trim());
  return Number.isFinite(parsed) ? parsed : null;
}

/* ------------------------------------------------------------------ *
 * Entrada
 * ------------------------------------------------------------------ */

export type IngestSkipCode =
  /** Tópico sem correspondência declarada no catálogo. */
  | 'unmapped_topic'
  /** `Data` sem booleano reconhecível (ou evento `Deleted`). */
  | 'unknown_state'
  /** `device_utc_time` ilegível — sem carimbo do equipamento não há fato. */
  | 'bad_stamp'
  /** Entrega sem `camera_id`. */
  | 'no_source'
  /** Nenhum esquema vigia este evento nesta origem agora. */
  | 'not_admitted';

export interface IngestDelivery {
  readonly id: string;
  readonly cameraId: string | null;
  readonly topic: string | null;
  readonly propertyOperation: string | null;
  readonly deviceUtcTime: string | null;
  readonly data: Record<string, unknown> | null;
  /** `received_at` em epoch ms — base do watermark. */
  readonly receivedAt: number;
}

export interface IngestScheme {
  readonly id: string;
  readonly enabled: boolean;
  readonly eventType: string;
  readonly sourceIds: readonly string[];
  readonly missingSourceIds?: readonly string[];
  readonly schedule?: AlarmSchedule | null;
  readonly health?: 'ok' | 'inconsistent' | 'inoperative';
  /** Severidade registrada na abertura; ausente = `medium`. */
  readonly severity?: RecurrenceSeverity;
}

export interface IngestState {
  readonly states: Readonly<Record<string, EpisodeState>>;
  readonly ledgers: Readonly<Record<string, RecurrenceLedger>>;
  /** Maior `received_at` já considerado; `null` = nada processado ainda. */
  readonly watermark: number | null;
}

export interface DeliveryOutcome {
  readonly deliveryId: string;
  /** Tópico normalizado; é o que o operador precisa para mapear o que falta. */
  readonly topic: string | null;
  readonly sourceId: string | null;
  readonly eventType: AlarmEventType | null;
  /** O fato entrou na régua (mesmo que a transição não mude o episódio). */
  readonly accepted: boolean;
  readonly reason: IngestSkipCode | null;
  /** Séries tocadas por esta entrega. */
  readonly seriesKeys: readonly string[];
  readonly ignored: readonly { readonly seriesKey: string; readonly reason: IgnoreReason }[];
}

export interface IngestSummary {
  readonly deliveries: number;
  readonly accepted: number;
  readonly commands: number;
  readonly byReason: Readonly<Record<IngestSkipCode, number>>;
  readonly byIgnoreReason: Readonly<Record<string, number>>;
}

export interface IngestResult {
  readonly commands: readonly EpisodeCommand[];
  readonly state: IngestState;
  readonly outcomes: readonly DeliveryOutcome[];
  readonly summary: IngestSummary;
}

export interface IngestInput {
  readonly deliveries: readonly IngestDelivery[];
  readonly schemes: readonly IngestScheme[];
  readonly state?: IngestState | null;
  /** Deslocamento local em minutos (ex.: -180 para Brasília). */
  readonly tzOffsetMinutes?: number;
  /** Severidade padrão quando o esquema não declara uma. */
  readonly severity?: RecurrenceSeverity;
  /** Sobrepõe o watermark persistido (testes e reprocessamento explícito). */
  readonly watermark?: number | null;
}

const DEFAULT_SEVERITY: RecurrenceSeverity = 'medium';

const SKIP_CODES: readonly IngestSkipCode[] = [
  'unmapped_topic',
  'unknown_state',
  'bad_stamp',
  'no_source',
  'not_admitted',
];

const norm = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

const isClock = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const ruleFromScheme = (scheme: IngestScheme): AlarmRule => ({
  id: scheme.id,
  enabled: scheme.enabled === true,
  sourceIds: scheme.sourceIds ?? [],
  missingSourceIds: scheme.missingSourceIds ?? [],
  schedule: scheme.schedule ?? null,
});

const admissionFromScheme = (scheme: IngestScheme): AdmissionScheme => ({
  id: scheme.id,
  eventType: scheme.eventType,
  enabled: scheme.enabled === true,
  health: scheme.health ?? 'ok',
  schedule: scheme.schedule ?? null,
  sourceIds: scheme.sourceIds ?? [],
  missingSourceIds: scheme.missingSourceIds ?? [],
});

/**
 * Roda a cadeia inteira sobre um lote de entregas.
 *
 * As entregas são processadas na ordem recebida — a régua depende disso para
 * que o carimbo nunca retroceda. Entregas com `receivedAt` menor ou igual ao
 * watermark já foram consideradas em uma execução anterior e ficam de fora.
 */
export function ingestAlarmDeliveries(input: IngestInput): IngestResult {
  const tzOffsetMinutes = isClock(input.tzOffsetMinutes) ? input.tzOffsetMinutes : 0;
  const defaultSeverity = input.severity ?? DEFAULT_SEVERITY;

  const states: Record<string, EpisodeState> = { ...(input.state?.states ?? {}) };
  const ledgers: Record<string, RecurrenceLedger> = { ...(input.state?.ledgers ?? {}) };

  const initialWatermark =
    input.watermark !== undefined ? input.watermark : (input.state?.watermark ?? null);
  let watermark: number | null = isClock(initialWatermark) ? initialWatermark : null;

  // Sem catálogo não há o que admitir: o lote inteiro fica para depois e o
  // watermark não se move, senão os eventos anteriores ao cadastro sumiriam.
  if ((input.schemes ?? []).length === 0) {
    return {
      commands: [],
      state: { states, ledgers, watermark },
      outcomes: [],
      summary: {
        deliveries: 0,
        accepted: 0,
        commands: 0,
        byReason: {
          unmapped_topic: 0,
          unknown_state: 0,
          bad_stamp: 0,
          no_source: 0,
          not_admitted: 0,
        },
        byIgnoreReason: {},
      },
    };
  }

  const admissionSchemes = (input.schemes ?? []).map(admissionFromScheme);
  const schemesById = new Map<string, IngestScheme>();
  for (const scheme of input.schemes ?? []) schemesById.set(scheme.id, scheme);

  const commands: EpisodeCommand[] = [];
  const outcomes: DeliveryOutcome[] = [];
  const byReason: Record<IngestSkipCode, number> = {
    unmapped_topic: 0,
    unknown_state: 0,
    bad_stamp: 0,
    no_source: 0,
    not_admitted: 0,
  };
  const byIgnoreReason: Record<string, number> = {};
  let accepted = 0;

  const ordered = [...(input.deliveries ?? [])].sort((a, b) => a.receivedAt - b.receivedAt);

  for (const delivery of ordered) {
    if (!isClock(delivery.receivedAt)) continue;
    if (watermark !== null && delivery.receivedAt <= watermark) continue;

    watermark = delivery.receivedAt;

    const skip = (
      reason: IngestSkipCode,
      eventType: AlarmEventType | null = null
    ): DeliveryOutcome => {
      byReason[reason] += 1;
      return {
        deliveryId: delivery.id,
        topic: norm(delivery.topic) || null,
        sourceId: norm(delivery.cameraId) || null,
        eventType,
        accepted: false,
        reason,
        seriesKeys: [],
        ignored: [],
      };
    };

    const eventType = onvifTopicToEventType(delivery.topic);
    if (eventType === null) {
      outcomes.push(skip('unmapped_topic'));
      continue;
    }

    const sourceId = norm(delivery.cameraId);
    if (sourceId === '') {
      outcomes.push(skip('no_source', eventType));
      continue;
    }

    const reportState = onvifReportState(delivery.data, delivery.propertyOperation);
    if (reportState === null) {
      outcomes.push(skip('unknown_state', eventType));
      continue;
    }

    const at = parseDeviceStamp(delivery.deviceUtcTime);
    if (at === null) {
      outcomes.push(skip('bad_stamp', eventType));
      continue;
    }

    const verdict = admitEvent(admissionSchemes, { sourceId, eventType, at, tzOffsetMinutes });
    if (!verdict.admitted) {
      outcomes.push(skip('not_admitted', eventType));
      continue;
    }

    const seriesKeys: string[] = [];
    const ignored: { seriesKey: string; reason: IgnoreReason }[] = [];

    for (const schemeId of verdict.admittingSchemeIds) {
      const scheme = schemesById.get(schemeId);
      if (!scheme) continue;

      const seriesKey = `${scheme.id}:${sourceId}`;
      const previousState = states[seriesKey] ?? emptyEpisode();
      const result = applySourceReport(
        ruleFromScheme(scheme),
        previousState,
        { sourceId, state: reportState, at },
        { tzOffsetMinutes }
      );
      states[seriesKey] = result.state;

      if (result.ignored !== null) {
        ignored.push({ seriesKey, reason: result.ignored });
        byIgnoreReason[result.ignored] = (byIgnoreReason[result.ignored] ?? 0) + 1;
        continue;
      }

      seriesKeys.push(seriesKey);

      const ledger = ledgers[seriesKey] ?? emptyRecurrenceLedger(seriesKey);
      const bridged = bridgeAggregation(ledger, result, {
        seriesKey,
        severity: scheme.severity ?? defaultSeverity,
      });
      ledgers[seriesKey] = bridged.ledger;
      for (const command of bridged.commands) commands.push(command);
    }

    const isAccepted = seriesKeys.length > 0;
    if (isAccepted) accepted += 1;

    outcomes.push({
      deliveryId: delivery.id,
      topic: norm(delivery.topic) || null,
      sourceId,
      eventType,
      accepted: isAccepted,
      reason: null,
      seriesKeys,
      ignored,
    });
  }

  return {
    commands,
    state: { states, ledgers, watermark },
    outcomes,
    summary: {
      deliveries: outcomes.length,
      accepted,
      commands: commands.length,
      byReason,
      byIgnoreReason,
    },
  };
}

/* ------------------------------------------------------------------ *
 * Persistência
 * ------------------------------------------------------------------ */

export const INGEST_SCHEMA_VERSION = 1;
export const INGEST_STORAGE_KEY = 'visao.alarms.ingest-state.v1';

export interface PersistedIngestState {
  readonly v: number;
  readonly savedAt: number;
  readonly watermark: number | null;
  readonly states: Record<string, EpisodeState>;
  readonly ledgers: Record<string, RecurrenceLedger>;
}

export function serializeIngestState(state: IngestState, savedAt: number): string {
  const payload: PersistedIngestState = {
    v: INGEST_SCHEMA_VERSION,
    savedAt: isClock(savedAt) ? savedAt : 0,
    watermark: isClock(state?.watermark) ? state.watermark : null,
    states: { ...(state?.states ?? {}) },
    ledgers: { ...(state?.ledgers ?? {}) },
  };
  return JSON.stringify(payload);
}

/**
 * Lê o estado persistido. Devolve `null` quando o conteúdo não é confiável —
 * perder a régua é degradação; adotar lixo como régua produziria episódio
 * fantasma.
 */
export function parseIngestState(raw: string | null | undefined): IngestState | null {
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;

  const payload = parsed as Partial<PersistedIngestState>;
  if (payload.v !== INGEST_SCHEMA_VERSION) return null;

  const states: Record<string, EpisodeState> = {};
  for (const [key, value] of Object.entries(payload.states ?? {})) {
    if (!value || typeof value !== 'object') continue;
    const candidate = value as Partial<EpisodeState>;
    if (typeof candidate.sources !== 'object' || candidate.sources === null) continue;
    states[key] = candidate as EpisodeState;
  }

  const ledgers: Record<string, RecurrenceLedger> = {};
  for (const [key, value] of Object.entries(payload.ledgers ?? {})) {
    if (!value || typeof value !== 'object') continue;
    const candidate = value as Partial<RecurrenceLedger>;
    if (!Array.isArray(candidate.episodes)) continue;
    ledgers[key] = candidate as RecurrenceLedger;
  }

  return {
    states,
    ledgers,
    watermark: isClock(payload.watermark) ? payload.watermark : null,
  };
}

/** Rótulos para a tela; nunca "ok" para um código desconhecido. */
const SKIP_LABEL: Record<IngestSkipCode, string> = {
  unmapped_topic: 'tópico ONVIF sem correspondência no catálogo',
  unknown_state: 'evento sem estado booleano legível',
  bad_stamp: 'evento sem carimbo legível do equipamento',
  no_source: 'evento sem câmera de origem',
  not_admitted: 'nenhum esquema vigia este evento nesta origem',
};

export const ingestSkipLabel = (code: IngestSkipCode): string => SKIP_LABEL[code] ?? code;

export const INGEST_SKIP_CODES: readonly IngestSkipCode[] = SKIP_CODES;
