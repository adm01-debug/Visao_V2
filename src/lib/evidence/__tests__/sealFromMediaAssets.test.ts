import { describe, expect, it } from 'vitest';
import {
  buildSealRequestBody,
  buildSealSegments,
  checkSealWindow,
  SEAL_MAX_WINDOW_MS,
  type MediaAssetCandidate,
} from '../sealFromMediaAssets';

const HASH_A = 'a'.repeat(64);
const HASH_B = 'B'.repeat(64);

function asset(overrides: Partial<MediaAssetCandidate> = {}): MediaAssetCandidate {
  return {
    id: 'asset-1',
    type: 'clip',
    bucket: 'camera-clips',
    object_key: 'user/cam/clip-1.mp4',
    size_bytes: 2048,
    checksum_sha256: HASH_A,
    captured_at: '2026-12-01T10:00:00.000Z',
    created_at: '2026-12-01T10:00:12.000Z',
    duration_seconds: 30,
    metadata: null,
    ...overrides,
  };
}

describe('buildSealSegments', () => {
  it('converte a mídia de custódia no segmento do manifesto', () => {
    const draft = buildSealSegments([asset({ metadata: { clock_offset_ms: -1200 } })]);

    expect(draft.skipped).toEqual([]);
    expect(draft.segments).toHaveLength(1);
    const segment = draft.segments[0];
    expect(segment).toMatchObject({
      index: 0,
      storagePath: 'camera-clips/user/cam/clip-1.mp4',
      byteSize: 2048,
      sha256: HASH_A,
      deviceStartUtc: '2026-12-01T10:00:00.000Z',
      deviceEndUtc: '2026-12-01T10:00:30.000Z',
      receivedAtUtc: '2026-12-01T10:00:12.000Z',
      clockOffsetMs: -1200,
    });
    expect(draft.assumedClockOffset).toBe(0);
    expect(draft.totalBytes).toBe(2048);
  });

  it('descarta arquivo sem prova e reporta o motivo, sem inventar hash', () => {
    const draft = buildSealSegments([
      asset({ id: 'sem-hash', checksum_sha256: null }),
      asset({ id: 'hash-curto', checksum_sha256: 'abc123' }),
      asset({ id: 'sem-tamanho', size_bytes: 0 }),
      asset({ id: 'sem-captura', captured_at: null }),
      asset({ id: 'ok', checksum_sha256: HASH_B }),
    ]);

    expect(draft.segments).toHaveLength(1);
    expect(draft.segments[0].sha256).toBe('b'.repeat(64)); // normalizado para minúsculo
    expect(draft.skipped.map((s) => `${s.id}:${s.reason}`)).toEqual([
      'sem-hash:sem_checksum',
      'hash-curto:checksum_invalido',
      'sem-tamanho:sem_tamanho',
      'sem-captura:sem_captura',
    ]);
  });

  it('ordena pelo carimbo do equipamento e numera a partir de zero', () => {
    const draft = buildSealSegments([
      asset({ id: 'tarde', captured_at: '2026-12-01T10:05:00.000Z', checksum_sha256: HASH_B }),
      asset({ id: 'cedo', captured_at: '2026-12-01T10:00:00.000Z' }),
    ]);

    expect(draft.segments.map((s) => s.index)).toEqual([0, 1]);
    expect(draft.segments.map((s) => s.deviceStartUtc)).toEqual([
      '2026-12-01T10:00:00.000Z',
      '2026-12-01T10:05:00.000Z',
    ]);
  });

  it('avisa quantos segmentos ficaram fora do teto em vez de truncar calado', () => {
    const many = Array.from({ length: 5 }, (_, i) =>
      asset({
        id: `asset-${i}`,
        captured_at: new Date(Date.UTC(2026, 11, 1, 10, i)).toISOString(),
        checksum_sha256: String(i).repeat(64).slice(0, 64),
      })
    );
    const draft = buildSealSegments(many, 3);

    expect(draft.segments).toHaveLength(3);
    expect(draft.ignoredForLimit).toBe(2);
  });

  it('conta os segmentos sem desvio de relógio declarado', () => {
    const draft = buildSealSegments([
      asset({ id: 'a' }),
      asset({ id: 'b', metadata: { clockOffsetMs: 500 } }),
    ]);

    expect(draft.assumedClockOffset).toBe(1);
    expect(draft.segments.map((s) => s.clockOffsetMs)).toEqual([0, 500]);
  });
});

describe('checkSealWindow', () => {
  const now = Date.parse('2026-12-01T12:00:00.000Z');

  it('aceita janela sã de até 24 horas', () => {
    const check = checkSealWindow('2026-12-01T09:00:00.000Z', '2026-12-01T11:00:00.000Z', now);
    expect(check.ok).toBe(true);
    expect(check.fromUtc).toBe('2026-12-01T09:00:00.000Z');
    expect(check.toUtc).toBe('2026-12-01T11:00:00.000Z');
  });

  it('recusa janela invertida, longa demais e no futuro', () => {
    expect(
      checkSealWindow('2026-12-01T11:00:00.000Z', '2026-12-01T09:00:00.000Z', now).problem
    ).toBe('janela_invertida');

    const longFrom = new Date(now - SEAL_MAX_WINDOW_MS - 60_000).toISOString();
    const longTo = new Date(now - 1_000).toISOString();
    expect(checkSealWindow(longFrom, longTo, now).problem).toBe('janela_longa');

    expect(
      checkSealWindow('2026-12-01T13:00:00.000Z', '2026-12-01T14:00:00.000Z', now).problem
    ).toBe('janela_no_futuro');
  });

  it('recusa entrada vazia sem chamar o servidor', () => {
    expect(checkSealWindow('', '2026-12-01T11:00:00.000Z', now).problem).toBe('inicio_invalido');
    expect(checkSealWindow('2026-12-01T09:00:00.000Z', 'nao-e-data', now).problem).toBe(
      'fim_invalido'
    );
  });
});

describe('buildSealRequestBody', () => {
  it('usa snake_case e envia apenas campos que o cliente pode afirmar', () => {
    const draft = buildSealSegments([asset()]);
    const body = buildSealRequestBody({
      cameraId: 'c6f1d4a2-0000-4000-8000-000000000001',
      fromUtc: '2026-12-01T10:00:00.000Z',
      toUtc: '2026-12-01T11:00:00.000Z',
      segments: draft.segments,
      transformations: [],
      pixelsAltered: false,
    });

    expect(body).toMatchObject({
      action: 'seal',
      camera_id: 'c6f1d4a2-0000-4000-8000-000000000001',
      requested_from_utc: '2026-12-01T10:00:00.000Z',
      requested_to_utc: '2026-12-01T11:00:00.000Z',
      pixels_altered: false,
    });
    expect(Object.keys(body)).not.toContain('export_id');
    expect(Object.keys(body)).not.toContain('requested_by');
    expect(Object.keys(body)).not.toContain('generated_at_utc');
  });
});
