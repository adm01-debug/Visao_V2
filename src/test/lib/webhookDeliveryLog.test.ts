import { describe, expect, it } from 'vitest';
import {
  latenciaDoAlerta,
  montarRegistroDeEntrega,
} from '../../../supabase/functions/_shared/webhookDeliveryLog.ts';

describe('latenciaDoAlerta (E166)', () => {
  it('conta a espera entre o alerta e a entrega em segundos', () => {
    const criado = '2026-12-29T10:00:00.000Z';
    const entregue = Date.parse('2026-12-29T10:02:30.000Z');
    expect(latenciaDoAlerta(criado, entregue)).toBe(150);
  });

  it('devolve null quando o alerta é desconhecido, em vez de zero', () => {
    expect(latenciaDoAlerta(null)).toBeNull();
    expect(latenciaDoAlerta(undefined)).toBeNull();
    expect(latenciaDoAlerta('nao-e-data')).toBeNull();
  });

  it('não mede espera negativa (relógio adiantado na entrega)', () => {
    expect(
      latenciaDoAlerta('2026-12-29T10:05:00.000Z', Date.parse('2026-12-29T10:00:00.000Z'))
    ).toBeNull();
  });

  it('leva a latência para a linha gravada', () => {
    const linha = montarRegistroDeEntrega({
      url: 'https://exemplo.test/hook',
      event: 'alert.created',
      status: 'delivered',
      alertId: 'a1',
      latenciaAlertaS: 42,
    });
    expect(linha.latencia_alerta_s).toBe(42);
    expect(
      montarRegistroDeEntrega({ url: 'https://x.test/', event: 'e', status: 'error' })
        .latencia_alerta_s
    ).toBeNull();
  });
});
