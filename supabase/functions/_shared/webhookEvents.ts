// N-185: catalogo dos eventos que podem sair por webhook.
//
// docs/WEBHOOKS.md:9-20 e INTEGRATIONS.md:57-63 prometiam seis familias de
// evento, mas o unico que existia era `alert.created`: o corpo era montado com
// a string fixa dentro de `send-alert-notification`, entao reconhecimento,
// zona, status de camera e gravacao nunca chegavam a nenhuma integracao.
//
// Aqui ficam os nomes, o formato do envelope e os construtores de payload. A
// entrega (assinatura, historico, retry) continua em `send-alert-notification`
// e na fila `webhook_retry_queue` (N-186/N-187/N-188), reutilizada igual.

export const EVENTOS_DE_WEBHOOK = [
  'alert.created',
  'alert.acknowledged',
  'recognition.match',
  'recognition.unknown',
  'zone.violation',
  'camera.status',
  'recording.started',
  'recording.stopped',
] as const;

export type EventoDeWebhook = (typeof EVENTOS_DE_WEBHOOK)[number];

export function ehEventoDeWebhook(valor: unknown): valor is EventoDeWebhook {
  return typeof valor === 'string' && (EVENTOS_DE_WEBHOOK as readonly string[]).includes(valor);
}

/** Payload comum a todos os eventos: `data` muda por familia. */
export interface EnvelopeDeWebhook<T> {
  event: EventoDeWebhook;
  /** ISO 8601 com fuso (UTC). */
  timestamp: string;
  /** Opcional: alerta que originou o evento, quando houver. */
  alertId?: string | null;
  data: T;
}

export function montarEnvelope<T>(
  event: EventoDeWebhook,
  data: T,
  extras: { timestamp?: string; alertId?: string | null } = {}
): EnvelopeDeWebhook<T> {
  return {
    event,
    timestamp: extras.timestamp ?? new Date().toISOString(),
    ...(extras.alertId !== undefined ? { alertId: extras.alertId } : {}),
    data,
  };
}

export interface DadosDeAlerta {
  type: string;
  severity: string;
  message: string;
  cameraName: string;
  cameraId?: string | null;
  snapshotUrl?: string | null;
}

export function dadosDeAlerta(entrada: DadosDeAlerta): DadosDeAlerta {
  return {
    type: entrada.type,
    severity: entrada.severity,
    message: entrada.message,
    cameraName: entrada.cameraName,
    cameraId: entrada.cameraId ?? null,
    snapshotUrl: entrada.snapshotUrl ?? null,
  };
}

export interface DadosDeRecognitionLog {
  logId: string;
  cameraId: string | null;
  personId: string | null;
  confidence: number | null;
  recognized: boolean;
  livenessScore: number | null;
  spoofDetected: boolean | null;
  modelVersion: string | null;
  occurredAt: string | null;
}

/**
 * Reconhecimento facial: `recognized = true` vira `recognition.match`,
 * caso contrario `recognition.unknown`. `spoof_detected` so chega quando o
 * detector rodou; ausencia nao e negativa.
 */
export function eventoDeReconhecimento(log: DadosDeRecognitionLog): {
  event: Extract<EventoDeWebhook, 'recognition.match' | 'recognition.unknown'>;
  data: Omit<DadosDeRecognitionLog, 'occurredAt'> & { timestamp: string };
} {
  return {
    event: log.recognized ? 'recognition.match' : 'recognition.unknown',
    data: {
      logId: log.logId,
      cameraId: log.cameraId,
      personId: log.personId,
      confidence: log.confidence,
      recognized: log.recognized,
      livenessScore: log.livenessScore,
      spoofDetected: log.spoofDetected,
      modelVersion: log.modelVersion,
      timestamp: log.occurredAt ?? new Date().toISOString(),
    },
  };
}

export interface DadosDeZoneEvent {
  zoneEventId: string;
  zoneId: string;
  eventType: string;
  /** `zone_events.detected_objects` (jsonb): repassado intacto. */
  detectedObjects: unknown;
  occurredAt: string | null;
}

export function eventoDeZona(zona: DadosDeZoneEvent): {
  event: 'zone.violation';
  data: Omit<DadosDeZoneEvent, 'occurredAt'> & { timestamp: string };
} {
  return {
    event: 'zone.violation',
    data: {
      zoneEventId: zona.zoneEventId,
      zoneId: zona.zoneId,
      eventType: zona.eventType,
      detectedObjects: zona.detectedObjects ?? null,
      timestamp: zona.occurredAt ?? new Date().toISOString(),
    },
  };
}

export interface DadosDeCameraStatus {
  cameraId: string;
  cameraName: string | null;
  /** `online` | `offline` = status da camera; demais valores vem de `camera_events`. */
  status: string;
  motivo?: string | null;
  occurredAt: string | null;
}

export function eventoDeCameraStatus(camera: DadosDeCameraStatus): {
  event: 'camera.status';
  data: Omit<DadosDeCameraStatus, 'occurredAt'> & { timestamp: string };
} {
  return {
    event: 'camera.status',
    data: {
      cameraId: camera.cameraId,
      cameraName: camera.cameraName,
      status: camera.status,
      motivo: camera.motivo ?? null,
      timestamp: camera.occurredAt ?? new Date().toISOString(),
    },
  };
}

export interface DadosDeGravacao {
  recordingId: string;
  cameraId: string | null;
  fileUrl: string | null;
  durationMs: number | null;
  motivo?: string | null;
  occurredAt: string | null;
}

export function eventoDeGravacao(
  acao: 'started' | 'stopped',
  dados: DadosDeGravacao
): {
  event: 'recording.started' | 'recording.stopped';
  data: Omit<DadosDeGravacao, 'occurredAt'> & { timestamp: string };
} {
  return {
    event: `recording.${acao}`,
    data: {
      recordingId: dados.recordingId,
      cameraId: dados.cameraId,
      fileUrl: dados.fileUrl,
      durationMs: dados.durationMs,
      motivo: dados.motivo ?? null,
      timestamp: dados.occurredAt ?? new Date().toISOString(),
    },
  };
}
