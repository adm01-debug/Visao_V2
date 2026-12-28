import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultFilters, type AlertFilters } from '../alertFilterTypes';
import { filterAlerts } from '../filterAlerts';

const AGORA = new Date('2026-12-27T15:00:00-03:00');
const alerta = (id: string, timestamp: string, extra = {}) => ({
  id,
  type: 'camera_offline',
  severity: 'high',
  cameraId: 'cam-1',
  timestamp,
  ...extra,
});
const alertas = [
  alerta('agora', '2026-12-27T14:30:00-03:00'),
  alerta('hoje', '2026-12-27T08:00:00-03:00', { type: 'panic', severity: 'critical' }),
  alerta('semana', '2026-12-22T10:00:00-03:00', { cameraId: 'cam-2' }),
  alerta('mes', '2026-12-01T10:00:00-03:00', { severity: 'low' }),
];
const ids = (filtros: Partial<AlertFilters>) =>
  filterAlerts(alertas, { ...defaultFilters, ...filtros }).map((a) => a.id);

describe('filterAlerts', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(AGORA);
  });
  afterEach(() => vi.useRealTimers());

  it('sem filtro devolve tudo', () => {
    expect(ids({})).toEqual(['agora', 'hoje', 'semana', 'mes']);
  });

  it('filtra por tipo, gravidade e câmera', () => {
    expect(ids({ type: 'panic' })).toEqual(['hoje']);
    expect(ids({ severity: 'low' })).toEqual(['mes']);
    expect(ids({ cameraId: 'cam-2' })).toEqual(['semana']);
  });

  it('filtra por período pronto', () => {
    expect(ids({ dateRange: '1h' })).toEqual(['agora']);
    expect(ids({ dateRange: '24h' })).toEqual(['agora', 'hoje']);
    expect(ids({ dateRange: '7d' })).toEqual(['agora', 'hoje', 'semana']);
    expect(ids({ dateRange: '30d' })).toHaveLength(4);
  });

  it('no período personalizado, as duas datas formam a janela', () => {
    const dia22 = new Date(2026, 11, 22);
    // Sem as duas datas o filtro não corta nada: uma data só não define janela.
    expect(ids({ dateRange: 'custom' })).toHaveLength(4);
    expect(ids({ dateRange: 'custom', customDateStart: dia22 })).toHaveLength(4);
    expect(ids({ dateRange: 'custom', customDateEnd: dia22 })).toHaveLength(4);
    expect(
      ids({ dateRange: 'custom', customDateStart: new Date(2026, 11, 21), customDateEnd: dia22 })
    ).toEqual(['semana']);
    expect(ids({ dateRange: 'custom', customDateStart: dia22, customDateEnd: dia22 })).toEqual([
      'semana',
    ]);
  });
});
