/**
 * N-100: `docs/ANALYTICS_GUIDE.md:16` promete o KPI "Tempo de Resposta" com a
 * fórmula `sum(tempo_resposta) / count` e a camada de analytics não tinha
 * nenhuma ocorrência de `responseTime` nem de `acknowledged_at`.
 *
 * Estes testes travam os três cuidados que a fórmula do doc não tem e que, num
 * painel de segurança, mudam o número a favor da operação: alerta não
 * reconhecido entrando como zero, `acknowledged_at` anterior a `triggered_at`
 * por desvio de relógio, e média sozinha escondendo o caso típico.
 */
import { describe, it, expect } from 'vitest';
import { tempoDeResposta, rotuloDeTempo } from '@/lib/analytics/responseTime';

const T0 = '2026-12-01T10:00:00.000Z';
const mais = (min: number) => new Date(Date.parse(T0) + min * 60000).toISOString();

describe('tempoDeResposta', () => {
  it('lista vazia não inventa número', () => {
    expect(tempoDeResposta([])).toEqual({
      mediaMinutos: null,
      medianaMinutos: null,
      reconhecidos: 0,
      pendentes: 0,
      descartados: 0,
    });
  });

  it('média simples de dois alertas reconhecidos', () => {
    const r = tempoDeResposta([
      { triggered_at: T0, acknowledged_at: mais(2) },
      { triggered_at: T0, acknowledged_at: mais(8) },
    ]);
    expect(r.mediaMinutos).toBe(5);
    expect(r.medianaMinutos).toBe(5);
    expect(r.reconhecidos).toBe(2);
  });

  it('alerta NÃO reconhecido fica fora da média — não entra como zero', () => {
    const r = tempoDeResposta([
      { triggered_at: T0, acknowledged_at: mais(10) },
      { triggered_at: T0, acknowledged_at: null },
      { triggered_at: T0 },
    ]);
    // Com a fórmula do doc (soma / total) daria 10/3 = 3,3 min: "respondemos
    // rápido" quando dois dos três ninguém respondeu.
    expect(r.mediaMinutos).toBe(10);
    expect(r.reconhecidos).toBe(1);
    expect(r.pendentes).toBe(2);
  });

  it('tudo pendente devolve null, não zero', () => {
    const r = tempoDeResposta([{ triggered_at: T0 }, { triggered_at: T0, acknowledged_at: null }]);
    expect(r.mediaMinutos).toBeNull();
    expect(r.medianaMinutos).toBeNull();
    expect(r.pendentes).toBe(2);
  });

  it('reconhecimento ANTES do disparo é descartado — desvio de relógio', () => {
    const r = tempoDeResposta([
      { triggered_at: T0, acknowledged_at: mais(6) },
      { triggered_at: T0, acknowledged_at: mais(-30) },
    ]);
    // Entrando negativo, a média cairia para -12 min e mentiria a favor da
    // operação.
    expect(r.mediaMinutos).toBe(6);
    expect(r.reconhecidos).toBe(1);
    expect(r.descartados).toBe(1);
  });

  it('data inválida é descartada sem quebrar', () => {
    const r = tempoDeResposta([
      { triggered_at: 'nao-e-data', acknowledged_at: mais(5) },
      { triggered_at: T0, acknowledged_at: 'tambem-nao' },
      { triggered_at: T0, acknowledged_at: mais(4) },
    ]);
    expect(r.mediaMinutos).toBe(4);
    expect(r.descartados).toBe(2);
  });

  it('linha sem triggered_at é descarte, não pendência', () => {
    const r = tempoDeResposta([{ acknowledged_at: mais(5) }]);
    expect(r.descartados).toBe(1);
    expect(r.pendentes).toBe(0);
    expect(r.mediaMinutos).toBeNull();
  });

  it('reconhecimento instantâneo vale 0 minuto — é medição, não ausência', () => {
    const r = tempoDeResposta([{ triggered_at: T0, acknowledged_at: T0 }]);
    expect(r.mediaMinutos).toBe(0);
    expect(r.reconhecidos).toBe(1);
  });

  it('mediana mostra o caso típico quando um atraso distorce a média', () => {
    const r = tempoDeResposta([
      { triggered_at: T0, acknowledged_at: mais(1) },
      { triggered_at: T0, acknowledged_at: mais(2) },
      { triggered_at: T0, acknowledged_at: mais(3) },
      { triggered_at: T0, acknowledged_at: mais(1440) }, // reconhecido no dia seguinte
    ]);
    expect(r.mediaMinutos).toBe(361.5);
    expect(r.medianaMinutos).toBe(2.5);
  });

  it('mediana de lista ímpar é o valor do meio', () => {
    const r = tempoDeResposta([
      { triggered_at: T0, acknowledged_at: mais(1) },
      { triggered_at: T0, acknowledged_at: mais(4) },
      { triggered_at: T0, acknowledged_at: mais(100) },
    ]);
    expect(r.medianaMinutos).toBe(4);
  });

  it('arredonda para uma casa — minuto com 14 decimais não informa nada', () => {
    const r = tempoDeResposta([
      { triggered_at: T0, acknowledged_at: mais(1) },
      { triggered_at: T0, acknowledged_at: mais(2) },
      { triggered_at: T0, acknowledged_at: mais(2) },
    ]);
    expect(r.mediaMinutos).toBe(1.7);
  });
});

describe('rotuloDeTempo', () => {
  it('null sai como travessão, nunca como zero', () => {
    expect(rotuloDeTempo(null)).toBe('—');
  });

  it('menos de um minuto sai em segundos', () => {
    expect(rotuloDeTempo(0)).toBe('0 s');
    expect(rotuloDeTempo(0.5)).toBe('30 s');
  });

  it('minutos abaixo de uma hora', () => {
    expect(rotuloDeTempo(4.2)).toBe('4,2 min');
    expect(rotuloDeTempo(59)).toBe('59 min');
  });

  it('uma hora ou mais sai em horas e minutos', () => {
    expect(rotuloDeTempo(60)).toBe('1 h');
    expect(rotuloDeTempo(70)).toBe('1 h 10 min');
    expect(rotuloDeTempo(1440)).toBe('24 h');
  });
});
