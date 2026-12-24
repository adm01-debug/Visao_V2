import { describe, expect, it } from 'vitest';
import { detectedRisksFromAlerts } from '@/components/scanner/detected-risks/fromAlerts';

const base = {
  title: 'Permanência suspeita no pátio',
  description: 'Pessoa parada por 6 minutos',
  severity: 'high',
  triggered_at: '2026-12-12T10:00:00.000Z',
  camera: { name: 'Portão Norte' },
};

describe('detectedRisksFromAlerts', () => {
  it('converte apenas eventos de comportamento em riscos', () => {
    const riscos = detectedRisksFromAlerts([
      { ...base, id: '1', event: { event_type: 'loitering' } },
      { ...base, id: '2', event: { event_type: 'stream_down' } },
      { ...base, id: '3', event: null },
    ]);
    expect(riscos).toHaveLength(1);
    expect(riscos[0]).toMatchObject({
      id: '1',
      type: 'loitering',
      severity: 'high',
      cameraName: 'Portão Norte',
    });
  });

  it('severidade fora da escala cai para médio e câmera ausente não quebra', () => {
    const [risco] = detectedRisksFromAlerts([
      {
        ...base,
        id: '9',
        severity: 'urgentissimo',
        camera: null,
        event: { event_type: 'perimeter_breach' },
      },
    ]);
    expect(risco.severity).toBe('medium');
    expect(risco.cameraName).toBe('Câmera desconhecida');
    expect(risco.description).toBe('Pessoa parada por 6 minutos');
  });
});
