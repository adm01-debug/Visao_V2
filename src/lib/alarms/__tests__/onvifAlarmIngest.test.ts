import { describe, expect, it } from 'vitest';
import {
  INGEST_STORAGE_KEY,
  ingestAlarmDeliveries,
  ingestSkipLabel,
  normalizeOnvifTopic,
  onvifReportState,
  onvifTopicToEventType,
  parseDeviceStamp,
  parseIngestState,
  serializeIngestState,
  type IngestDelivery,
  type IngestScheme,
  type IngestState,
} from '../onvifAlarmIngest';

const CAM = '11111111-1111-4111-8111-111111111111';
const T1 = Date.parse('2026-12-14T12:00:05.000Z');
const T2 = Date.parse('2026-12-14T12:00:09.000Z');

const delivery = (over: Partial<IngestDelivery> = {}): IngestDelivery => ({
  id: 'id' in over ? (over.id as string) : 'd1',
  cameraId: 'cameraId' in over ? (over.cameraId ?? null) : CAM,
  topic: 'topic' in over ? (over.topic ?? null) : 'tns1:RuleEngine/CellMotionDetector/Motion',
  propertyOperation:
    'propertyOperation' in over ? (over.propertyOperation ?? null) : 'Changed',
  deviceUtcTime: 'deviceUtcTime' in over ? (over.deviceUtcTime ?? null) : '2026-12-14T12:00:05.000Z',
  data: 'data' in over ? (over.data ?? null) : { IsMotion: 'true' },
  receivedAt: over.receivedAt ?? T1,
});

const scheme = (over: Partial<IngestScheme> = {}): IngestScheme => ({
  id: over.id ?? 's1',
  enabled: over.enabled ?? true,
  eventType: over.eventType ?? 'motion_detection',
  sourceIds: over.sourceIds ?? [CAM],
  missingSourceIds: over.missingSourceIds ?? [],
  schedule: over.schedule ?? null,
  health: over.health ?? 'ok',
  ...(over.severity ? { severity: over.severity } : {}),
});

const emptyState: IngestState = { states: {}, ledgers: {}, watermark: null };

describe('normalizeOnvifTopic', () => {
  it('descarta o seletor e o prefixo tns1', () => {
    expect(normalizeOnvifTopic('tns1:RuleEngine/CellMotionDetector/Motion[/c1]')).toBe(
      'ruleengine/cellmotiondetector/motion'
    );
    expect(normalizeOnvifTopic('RuleEngine/CellMotionDetector/Motion')).toBe(
      'ruleengine/cellmotiondetector/motion'
    );
  });

  it('não inventa correspondência para tópico fora do catálogo', () => {
    expect(onvifTopicToEventType('tns1:Unknown/Whatever')).toBeNull();
    expect(onvifTopicToEventType(undefined)).toBeNull();
  });

  it('casa a URI completa com seletor e recusa a forma truncada', () => {
    const full =
      'tns1:RuleEngine/CellMotionDetector/Motion[/VideoSourceConfigurationToken="v1"]';
    expect(onvifTopicToEventType(full)).toBe('motion_detection');
    // Tópico truncado é ambíguo: o catálogo não adivinha o ramo ausente.
    expect(onvifTopicToEventType('CellMotionDetector/Motion')).toBeNull();
  });

  it('mapeia os tópicos de perda de vídeo, disco e face', () => {
    expect(onvifTopicToEventType('tns1:VideoSource/SignalLoss')).toBe('video_loss');
    expect(onvifTopicToEventType('tns1:Device/HardwareFailure/StorageFailure')).toBe(
      'disk_error'
    );
    expect(onvifTopicToEventType('tns1:RuleEngine/FaceDetector/FaceDetected')).toBe(
      'face_detected'
    );
  });
});

describe('onvifReportState', () => {
  it('lê as chaves usuais em qualquer caixa', () => {
    expect(onvifReportState({ IsMotion: 'true' }, 'Changed')).toBe('active');
    expect(onvifReportState({ isMotion: 'false' }, 'Changed')).toBe('clear');
    expect(onvifReportState({ State: 'TRUE' }, 'Changed')).toBe('active');
  });

  it('trata Deleted e estado ambíguo como ausência de fato', () => {
    expect(onvifReportState({ IsMotion: 'true' }, 'Deleted')).toBeNull();
    expect(onvifReportState({ other: 'true' }, 'Changed')).toBeNull();
    expect(onvifReportState({ IsMotion: 'talvez' }, 'Changed')).toBeNull();
    expect(onvifReportState(null, 'Changed')).toBeNull();
  });
});

describe('parseDeviceStamp', () => {
  it('aceita ISO e recusa lixo', () => {
    expect(parseDeviceStamp('2026-12-14T12:00:05.000Z')).toBe(T1);
    expect(parseDeviceStamp('')).toBeNull();
    expect(parseDeviceStamp('ontem')).toBeNull();
    expect(parseDeviceStamp(42)).toBeNull();
  });
});

describe('ingestAlarmDeliveries', () => {
  it('sem esquema nada é processado e o watermark não avança', () => {
    const out = ingestAlarmDeliveries({
      deliveries: [delivery()],
      schemes: [],
      state: emptyState,
    });
    expect(out.outcomes).toHaveLength(0);
    expect(out.commands).toHaveLength(0);
    expect(out.state.watermark).toBeNull();
  });

  it('tópico fora do catálogo vira unmapped_topic e o watermark avança', () => {
    const out = ingestAlarmDeliveries({
      deliveries: [delivery({ topic: 'tns1:Custom/Unknown' })],
      schemes: [scheme()],
      state: emptyState,
    });
    expect(out.summary.byReason.unmapped_topic).toBe(1);
    expect(out.summary.accepted).toBe(0);
    expect(out.state.watermark).toBe(T1);
    expect(ingestSkipLabel('unmapped_topic')).not.toBe('unmapped_topic');
  });

  it.each([
    ['unknown_state', delivery({ data: { IsMotion: 'talvez' } })],
    ['bad_stamp', delivery({ deviceUtcTime: 'quinta-feira' })],
    ['no_source', delivery({ cameraId: null })],
  ] as const)('descarta com %s', (reason, item) => {
    const out = ingestAlarmDeliveries({
      deliveries: [item],
      schemes: [scheme()],
      state: emptyState,
    });
    expect(out.summary.byReason[reason]).toBe(1);
    expect(out.commands).toHaveLength(0);
  });

  it('esquema desabilitado não admite o evento', () => {
    const out = ingestAlarmDeliveries({
      deliveries: [delivery()],
      schemes: [scheme({ enabled: false })],
      state: emptyState,
    });
    expect(out.summary.byReason.not_admitted).toBe(1);
    expect(out.commands).toHaveLength(0);
  });

  it('esquema de outro tipo de evento não admite', () => {
    const out = ingestAlarmDeliveries({
      deliveries: [delivery()],
      schemes: [scheme({ eventType: 'tampering' })],
      state: emptyState,
    });
    expect(out.summary.byReason.not_admitted).toBe(1);
  });

  it('origem ausente do esquema não admite o evento', () => {
    const out = ingestAlarmDeliveries({
      deliveries: [delivery()],
      schemes: [scheme({ missingSourceIds: [CAM] })],
      state: emptyState,
    });
    expect(out.summary.byReason.not_admitted).toBe(1);
  });

  it('par active → clear produz exatamente abertura e fechamento', () => {
    const out = ingestAlarmDeliveries({
      deliveries: [
        delivery({ id: 'a', data: { IsMotion: 'true' }, receivedAt: T1 }),
        delivery({
          id: 'b',
          data: { IsMotion: 'false' },
          deviceUtcTime: '2026-12-14T12:00:09.000Z',
          receivedAt: T2,
        }),
      ],
      schemes: [scheme()],
      state: emptyState,
    });
    expect(out.commands.map((c) => c.kind)).toEqual(['open', 'close']);
    expect(out.commands[0]?.seriesKey).toBe(`s1:${CAM}`);
    expect(out.summary.accepted).toBe(2);
  });

  it('a severidade do esquema chega ao comando de abertura', () => {
    const out = ingestAlarmDeliveries({
      deliveries: [delivery()],
      schemes: [scheme({ severity: 'critical' })],
      state: emptyState,
    });
    expect(out.commands[0]).toMatchObject({ kind: 'open', severity: 'critical' });
  });

  it('sem severidade no esquema a abertura usa medium', () => {
    const out = ingestAlarmDeliveries({
      deliveries: [delivery()],
      schemes: [scheme()],
      state: emptyState,
    });
    expect(out.commands[0]).toMatchObject({ kind: 'open', severity: 'medium' });
  });

  it('watermark impede reprocessar o mesmo lote', () => {
    const first = ingestAlarmDeliveries({
      deliveries: [delivery({ id: 'a', receivedAt: T1 })],
      schemes: [scheme()],
      state: emptyState,
    });
    expect(first.commands).toHaveLength(1);

    const second = ingestAlarmDeliveries({
      deliveries: [delivery({ id: 'a', receivedAt: T1 })],
      schemes: [scheme()],
      state: first.state,
    });
    expect(second.outcomes).toHaveLength(0);
    expect(second.commands).toHaveLength(0);
  });

  it('clear sem abertura anterior não inventa episódio', () => {
    const out = ingestAlarmDeliveries({
      deliveries: [delivery({ data: { IsMotion: 'false' } })],
      schemes: [scheme()],
      state: emptyState,
    });
    expect(out.summary.accepted).toBe(1);
    expect(out.commands).toHaveLength(0);
  });

  it('rearma sobre episódio ainda aberto não emite segundo open', () => {
    const out = ingestAlarmDeliveries({
      deliveries: [
        delivery({ id: 'a', data: { IsMotion: 'true' }, receivedAt: T1 }),
        delivery({
          id: 'b',
          data: { IsMotion: 'true' },
          deviceUtcTime: '2026-12-14T12:00:09.000Z',
          receivedAt: T2,
        }),
      ],
      schemes: [scheme()],
      state: emptyState,
    });
    expect(out.commands.filter((c) => c.kind === 'open')).toHaveLength(1);
  });

  it('carimbo que retrocede é ignorado pela régua, sem derrubar o lote', () => {
    const out = ingestAlarmDeliveries({
      deliveries: [
        delivery({ id: 'a', deviceUtcTime: '2026-12-14T12:00:05.000Z', receivedAt: T1 }),
        delivery({ id: 'b', deviceUtcTime: '2026-12-14T11:59:00.000Z', receivedAt: T2 }),
      ],
      schemes: [scheme()],
      state: emptyState,
    });
    expect(out.commands).toHaveLength(1);
    expect(out.outcomes[1]?.ignored.length).toBe(1);
  });
});

describe('persistência da régua', () => {
  it('ida e volta preserva watermark e livro', () => {
    const out = ingestAlarmDeliveries({
      deliveries: [delivery()],
      schemes: [scheme()],
      state: emptyState,
    });
    const parsed = parseIngestState(serializeIngestState(out.state, T2));
    expect(parsed).not.toBeNull();
    expect(parsed?.watermark).toBe(out.state.watermark);
    expect(Object.keys(parsed?.ledgers ?? {})).toEqual(Object.keys(out.state.ledgers));
  });

  it('conteúdo corrompido ou de outra versão é descartado', () => {
    expect(parseIngestState(null)).toBeNull();
    expect(parseIngestState('{')).toBeNull();
    expect(parseIngestState(JSON.stringify({ v: 99 }))).toBeNull();
  });

  it('a chave de armazenamento é versionada', () => {
    expect(INGEST_STORAGE_KEY).toContain('.v1');
  });
});