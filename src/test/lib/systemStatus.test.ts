/**
 * N-244 / N-335 — contrato da leitura do `health`.
 *
 * O risco real desta tela e outro: mostrar "sistema operando" quando a resposta
 * nao existe. Por isso os casos de formato inesperado e de falha ficam aqui.
 */
import { describe, it, expect } from 'vitest';
import { exigeAtencao, interpretarSaude, rotuloDoNivel, saudeDeFalha } from '@/lib/systemStatus';

describe('interpretarSaude', () => {
  it('healthy vira ok e mostra a latencia', () => {
    const r = interpretarSaude({ status: 'healthy', latency_ms: 37.4 });
    expect(r.nivel).toBe('ok');
    expect(r.rotulo).toBe('Sistema operando');
    expect(r.detalhe).toBe('resposta em 37 ms');
  });

  it('degraded vira degradado e conta as transicoes de circuito', () => {
    const r = interpretarSaude({
      status: 'degraded',
      latency_ms: 120,
      circuits: [{ query_type: 'circuit:open' }],
    });
    expect(r.nivel).toBe('degradado');
    expect(r.detalhe).toContain('1 transicao');
  });

  it('unhealthy vira parado e expoe o erro', () => {
    const r = interpretarSaude({ status: 'unhealthy', error: 'db_unreachable' });
    expect(r.nivel).toBe('parado');
    expect(r.detalhe).toBe('db_unreachable');
  });

  it('status desconhecido nunca vira verde', () => {
    expect(interpretarSaude({ status: 'starting' }).nivel).toBe('sem-sinal');
    expect(interpretarSaude({}).nivel).toBe('sem-sinal');
    expect(interpretarSaude(null).nivel).toBe('sem-sinal');
    expect(interpretarSaude([]).nivel).toBe('sem-sinal');
    expect(interpretarSaude('healthy').nivel).toBe('sem-sinal');
  });

  it('aceita ok como sinonimo de healthy', () => {
    expect(interpretarSaude({ status: 'OK' }).nivel).toBe('ok');
  });
});

describe('saudeDeFalha', () => {
  it('usa o motivo quando existe e um padrao quando nao', () => {
    expect(saudeDeFalha('tempo esgotado').detalhe).toBe('tempo esgotado');
    expect(saudeDeFalha('   ').detalhe).toBe('falha de rede ou tempo esgotado');
    expect(saudeDeFalha().nivel).toBe('sem-sinal');
  });
});

describe('rotulos e atencao', () => {
  it('exige atencao em tudo que nao e ok', () => {
    expect(exigeAtencao('ok')).toBe(false);
    expect(exigeAtencao('degradado')).toBe(true);
    expect(exigeAtencao('parado')).toBe(true);
    expect(exigeAtencao('sem-sinal')).toBe(true);
  });

  it('todo nivel tem rotulo proprio', () => {
    const rotulos = (['ok', 'degradado', 'parado', 'sem-sinal'] as const).map(rotuloDoNivel);
    expect(new Set(rotulos).size).toBe(4);
  });
});

describe('payload real da edge health', () => {
  // Formato medido em producao em 08/12/2026 (pmzxbffnbenkmzpnbehb).
  const REAL = {
    db: 'ok',
    status: 'healthy',
    checked_at: '2026-12-07T23:00:45.998385+00:00',
    cache_accessible: true,
    cron_jobs_active: 6,
    circuits: { recent_transitions: [], any_open: false },
    latency_ms: 228,
    version: 'v24',
  };

  it('le o payload real como operando', () => {
    const s = interpretarSaude(REAL);
    expect(s.nivel).toBe('ok');
    expect(s.detalhe).toContain('228 ms');
  });

  it('circuito aberto rebaixa healthy para degradado', () => {
    const s = interpretarSaude({ ...REAL, circuits: { recent_transitions: [], any_open: true } });
    expect(s.nivel).toBe('degradado');
    expect(s.detalhe).toContain('circuito aberto');
  });

  it('conta transicoes de circuito do objeto circuits', () => {
    const s = interpretarSaude({
      ...REAL,
      circuits: {
        recent_transitions: [
          { de: 'closed', para: 'open' },
          { de: 'open', para: 'closed' },
        ],
        any_open: false,
      },
    });
    expect(s.detalhe).toContain('2 transicao');
  });
});
