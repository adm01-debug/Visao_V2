import { describe, it, expect } from 'vitest';
import {
  clampRetentionDays,
  buildDefaultRecordingConfig,
  DEFAULT_RETENTION_DAYS,
  RETENTION_MAX_DAYS,
} from '../useRecordingRetention';

describe('useRecordingRetention helpers (N-088)', () => {
  it('prende os dias na faixa aceita pelo CHECK do banco', () => {
    expect(clampRetentionDays(0)).toBe(1);
    expect(clampRetentionDays(-30)).toBe(1);
    expect(clampRetentionDays(999999)).toBe(RETENTION_MAX_DAYS);
    expect(clampRetentionDays(45.6)).toBe(46);
  });

  it('nao transforma valor invalido em 1 dia (apagaria a gravacao no dia seguinte)', () => {
    expect(clampRetentionDays(Number.NaN)).toBe(DEFAULT_RETENTION_DAYS);
    expect(clampRetentionDays(Number.POSITIVE_INFINITY)).toBe(DEFAULT_RETENTION_DAYS);
  });

  it('config padrao de uma camera nova respeita o default de 30 dias', () => {
    const cfg = buildDefaultRecordingConfig('cam-1');
    expect(cfg.camera_id).toBe('cam-1');
    expect(cfg.retention_days).toBe(30);
    expect(cfg.enabled).toBe(true);
  });
});
