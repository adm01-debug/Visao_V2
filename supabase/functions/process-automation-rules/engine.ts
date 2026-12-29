/**
 * VISÃO — Motor de regras de automação (núcleo puro, sem I/O).
 *
 * Existe separado da edge porque o motor antigo decidia por
 * `alert.message.includes('área')` e devolvia `true` fixo para contagem de
 * pessoas. Aqui a decisão é uma função de (regra, evento) verificável por
 * teste: cada condição tem um tipo canônico de evento e um operador aplicado
 * ao valor medido.
 *
 * Contrato:
 *   - regra sem condição NÃO casa (antes casava tudo e notificava todo alerta);
 *   - todas as condições precisam ser verdadeiras (AND), como antes;
 *   - severidade da regra é piso opcional: filtra só quando a regra declara
 *     severidade válida E o alerta também traz uma;
 *   - alerta de teste nunca dispara ação real.
 */

export interface AlertLike {
  id: string;
  type: string;
  severity: string | null;
  message: string;
  camera_id: string | null;
  camera_name: string | null;
  timestamp: string;
  user_id: string;
  is_test?: boolean;
}

export interface RuleCondition {
  type: string;
  operator?: string;
  value?: string | number | boolean;
  /** Código exato de evento quando a condição exige um (ex.: 'enter'). */
  event_type?: string;
}

export interface ScheduleJson {
  days?: number[];
  start_time?: string;
  end_time?: string;
}

export interface RuleLike {
  id: string;
  name: string;
  severity: string | null;
  conditions: unknown;
  actions: string[] | null;
  cameras: string[] | null;
  schedule: ScheduleJson | null;
  is_active: boolean;
  user_id: string;
  zone_id?: string | null;
}

/** Evento de câmera que chega junto do alerta (opcional). */
export interface EventLike {
  /** `camera_events.event_type` (motion, person_detected, offline, ...) ou
   * `zone_events.event_type` (enter, dwell_time, count_in, ...). */
  type: string;
  /** `zone_events.zone_id` — usado para casar o perímetro da regra. */
  zone_id?: string | null;
  /** Valor medido (contagem, permanência em segundos, densidade em %). */
  value?: number | null;
  /** Identificadores dos objetos detectados (para "veículo recorrente"). */
  object_ids?: string[];
}

export interface RuleMatchContext {
  event?: EventLike | null;
  /** Instante de referência para a janela de horário (default: agora). */
  now?: Date;
}

const SEVERITY_ORDER = ['low', 'medium', 'high', 'critical'] as const;

interface ConditionMap {
  eventTypes: string[];
  /** Tipo de alerta que também satisfaz a condição; null = só evento. */
  alertType: string | null;
}

/**
 * Condição do editor -> evento/alerta que a comprova. Sem este mapa o motor
 * compara texto de mensagem; com ele, compara fato registrado.
 */
export const CONDITION_EVENT_MAP: Record<string, ConditionMap> = {
  people_count: {
    eventTypes: ['count_in', 'count_out', 'occupancy', 'person_detected'],
    alertType: null,
  },
  crowd_density: { eventTypes: ['crowd_density', 'occupancy'], alertType: 'agglomeration' },
  agglomeration_detection: {
    eventTypes: ['crowd_density', 'occupancy'],
    alertType: 'agglomeration',
  },
  no_ppe: { eventTypes: ['ppe_violation'], alertType: 'safety' },
  face_recognition: { eventTypes: ['face_detected'], alertType: 'access' },
  vehicle_detection: { eventTypes: ['vehicle_detected', 'plate_detected'], alertType: 'access' },
  recurrent_vehicle: { eventTypes: ['recurrent_vehicle'], alertType: 'recurrent_vehicle' },
  motion_detection: { eventTypes: ['motion'], alertType: 'security' },
  restricted_area: {
    eventTypes: ['zone_entry', 'person_out_of_allowed_area'],
    alertType: 'security',
  },
  perimeter_breach: { eventTypes: ['zone_entry', 'cross_line', 'enter'], alertType: 'security' },
  loitering: { eventTypes: ['loitering', 'dwell_time'], alertType: 'security' },
  object_left: { eventTypes: ['object_left', 'behavior_anomaly'], alertType: 'anomaly' },
  absence_detection: { eventTypes: ['absence'], alertType: 'absence' },
  anomaly_position: { eventTypes: ['behavior_anomaly'], alertType: 'anomaly' },
  anomaly_speed: { eventTypes: ['behavior_anomaly'], alertType: 'anomaly' },
  anomaly_displacement: { eventTypes: ['behavior_anomaly'], alertType: 'anomaly' },
  scene_change: { eventTypes: ['scene_change'], alertType: 'scene_change' },
  // Tipos de alerta que o proprio sistema gera sem evento de video: sem
  // entrada aqui a fila de camera cai em `conditions_empty`/sem mapeamento e
  // nenhuma regra consegue cobri-los.
  camera_offline: { eventTypes: ['offline', 'camera_offline'], alertType: 'camera_offline' },
  camera_online: { eventTypes: ['online', 'camera_online'], alertType: 'camera_online' },
  device_connectivity: {
    eventTypes: ['connectivity', 'offline', 'online'],
    alertType: 'connectivity',
  },
  operations: { eventTypes: ['operations'], alertType: 'operations' },
};

/** Minutos em que o mesmo alerta já avaliado não gera efeito externo de novo. */
/**
 * Edge que entrega os avisos das regras. Fica aqui para que as ações `notify`
 * e `record` usem o mesmo endereço — antes `record` chamava `notify-alert`,
 * que nunca existiu, e toda regra com ação de gravar falhava com HTTP 404.
 */
export const EDGE_DE_AVISO = 'send-alert-notification';

export const DEDUP_WINDOW_MINUTES = 10;

export function normalizeConditions(raw: unknown): RuleCondition[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((c): c is Record<string, unknown> => !!c && typeof c === 'object')
    .map((c) => ({
      type: String(c.type ?? ''),
      operator: typeof c.operator === 'string' ? c.operator : undefined,
      value: c.value as string | number | boolean | undefined,
      event_type: typeof c.event_type === 'string' ? c.event_type : undefined,
    }))
    .filter((c) => c.type.length > 0);
}

function toComparable(value: unknown): number | string | boolean {
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const n = Number(value);
    return Number.isFinite(n) && value.trim() !== '' ? n : value;
  }
  return String(value ?? '');
}

/** Aplica o operador. Operador ausente equivale a `equals`. */
export function compareValues(
  measured: number | string | boolean,
  operator: string | undefined,
  expected: unknown
): boolean {
  const left = toComparable(measured);
  const right = toComparable(expected);
  switch (operator) {
    case 'greater_than':
    case 'gt':
      return typeof left === 'number' && typeof right === 'number' && left > right;
    case 'greater_or_equal':
    case 'gte':
      return typeof left === 'number' && typeof right === 'number' && left >= right;
    case 'less_than':
    case 'lt':
      return typeof left === 'number' && typeof right === 'number' && left < right;
    case 'less_or_equal':
    case 'lte':
      return typeof left === 'number' && typeof right === 'number' && left <= right;
    case 'not_equals':
    case 'neq':
      return left !== right;
    case 'contains':
      return typeof left === 'string' && typeof right === 'string' && left.includes(right);
    case 'equals':
    default:
      return left === right;
  }
}

function eventTypeMatches(condition: RuleCondition, event: EventLike): boolean {
  const mapping = CONDITION_EVENT_MAP[condition.type];
  if (!mapping) return false;
  if (!mapping.eventTypes.includes(event.type)) return false;
  if (condition.event_type !== undefined && condition.event_type !== event.type) return false;
  return true;
}

/**
 * Avalia UMA condição.
 *
 * A prova vem do evento quando ele corresponde ao tipo da condição; caso
 * contrário, do tipo do alerta (o único dado que existe para alertas gerados
 * fora do pipeline de vídeo). Condição numérica sem medida no evento não é
 * considerada satisfeita — "não deu para medir" nunca vira "aconteceu".
 */
export function evaluateCondition(
  condition: RuleCondition,
  alert: AlertLike,
  ctx: RuleMatchContext = {}
): boolean {
  const mapping = CONDITION_EVENT_MAP[condition.type];
  if (!mapping) return false;
  // Código de evento exigido pela condição vale antes da família: uma regra
  // que pede `cross_line` não pode casar com `enter` do mesmo perímetro.
  // Sem evento não há como provar o código exigido.
  const requiresEventType = condition.event_type !== undefined;
  if (requiresEventType && ctx.event?.type !== condition.event_type) return false;

  const event = ctx.event ?? null;
  const hasEvent = !!event && eventTypeMatches(condition, event);
  if (!hasEvent) {
    // Sem evento da família, o tipo de alerta só serve de prova quando a
    // condição não exige um código específico de evento.
    const alertTypeOk = mapping.alertType !== null && alert.type === mapping.alertType;
    if (!alertTypeOk || requiresEventType) return false;
  }

  const expected = condition.value;
  if (typeof expected === 'boolean') return expected;
  if (expected === undefined || expected === null) return true;

  const measured = hasEvent && typeof event?.value === 'number' ? event.value : undefined;
  if (measured !== undefined) return compareValues(measured, condition.operator, expected);

  // Sem medida, só a presença simples (`1`) tem resposta: o evento, ou o tipo
  // de alerta, já é a prova de que aconteceu.
  return toComparable(expected) === 1;
}

/** Janela de horário da regra (dias 0=dom … 6=sáb, horários HH:MM locais). */
export function isWithinSchedule(
  schedule: ScheduleJson | null | undefined,
  now: Date = new Date(),
  timeZone = 'America/Sao_Paulo'
): boolean {
  if (!schedule) return true;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    hour12: false,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(now);
  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? '';
  const dayIndex = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(weekday);
  const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  const currentTime = `${hour === '24' ? '00' : hour}:${minute}`;

  if (Array.isArray(schedule.days) && schedule.days.length > 0) {
    if (dayIndex < 0 || !schedule.days.includes(dayIndex)) return false;
  }
  if (schedule.start_time && schedule.end_time) {
    if (schedule.start_time <= schedule.end_time) {
      if (currentTime < schedule.start_time || currentTime > schedule.end_time) return false;
    } else if (currentTime < schedule.start_time && currentTime > schedule.end_time) {
      // Janela que atravessa a meia-noite (22:00 -> 06:00).
      return false;
    }
  }
  return true;
}

export type RuleSkipReason =
  | 'matched'
  | 'inactive'
  | 'outside_schedule'
  | 'camera_not_in_rule'
  | 'severity_below_floor'
  | 'conditions_empty'
  | 'condition_failed';

export interface RuleEvaluation {
  matched: boolean;
  reason: RuleSkipReason;
  /** Índice da condição que falhou (diagnóstico). */
  failedConditionIndex?: number;
}

export function evaluateRule(
  rule: RuleLike,
  alert: AlertLike,
  ctx: RuleMatchContext = {}
): RuleEvaluation {
  if (!rule.is_active) return { matched: false, reason: 'inactive' };
  if (!isWithinSchedule(rule.schedule, ctx.now))
    return { matched: false, reason: 'outside_schedule' };

  const cameras = Array.isArray(rule.cameras) ? rule.cameras.filter(Boolean) : [];
  // Regra com câmeras explícitas e alerta sem câmera: não há como provar que o
  // evento é da câmera da regra.
  if (cameras.length > 0 && (!alert.camera_id || !cameras.includes(alert.camera_id))) {
    return { matched: false, reason: 'camera_not_in_rule' };
  }

  const ruleSeverity = SEVERITY_ORDER.indexOf(
    (rule.severity ?? '') as (typeof SEVERITY_ORDER)[number]
  );
  const alertSeverity = SEVERITY_ORDER.indexOf(
    (alert.severity ?? '') as (typeof SEVERITY_ORDER)[number]
  );
  if (ruleSeverity >= 0 && alertSeverity >= 0 && alertSeverity < ruleSeverity) {
    return { matched: false, reason: 'severity_below_floor' };
  }

  const conditions = normalizeConditions(rule.conditions);
  if (conditions.length === 0) return { matched: false, reason: 'conditions_empty' };

  for (let i = 0; i < conditions.length; i += 1) {
    if (!evaluateCondition(conditions[i]!, alert, ctx)) {
      return { matched: false, reason: 'condition_failed', failedConditionIndex: i };
    }
  }
  return { matched: true, reason: 'matched' };
}
