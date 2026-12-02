/**
 * O hook de jornada FABRICAVA o dia de trabalho de até 8 pessoas REAIS quando
 * não havia visita de zona no período: nome e departamento verdadeiros vindos de
 * `registered_persons`, e horário de entrada, horário de saída, minutos
 * produtivos, número de pausas e o veredito de pontualidade
 * ('on_time' | 'late' | 'very_late') derivados de `p.name.length` e
 * `p.name.charCodeAt(0)`. Nada marcava o dado como simulado.
 *
 * E disparava sempre: medido em produção em 2026-12-02, os 148
 * `recognition_logs` com `recognized` e `person_id` vão de 2026-07-10 a
 * 2026-08-09, então qualquer período recente devolve zero.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const from = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (...a: unknown[]) => from(...a) },
}));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/lib/logger', () => ({ logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { useJourneyData } from '@/components/journey/useJourneyData';

const PESSOAS_REAIS = [
  { id: 'p1', name: 'Maria Silva', department: 'Produção' },
  { id: 'p2', name: 'João Souza', department: 'Logística' },
  { id: 'p3', name: 'Ana Costa', department: 'Administrativo' },
];

/** Cadeia de query encadeável que termina no resultado dado. */
function cadeia(resultado: { data: unknown; error: null }) {
  const alvo: Record<string, unknown> = {};
  const encadeia = () => alvo;
  for (const m of ['select', 'eq', 'gte', 'lte', 'order', 'limit', 'in', 'not']) {
    alvo[m] = encadeia;
  }
  alvo.then = (res: (v: unknown) => unknown) => Promise.resolve(resultado).then(res);
  return alvo;
}

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  from.mockReset();
  // zones com dado, pessoas reais cadastradas, e NENHUM log/evento no periodo —
  // exatamente o estado de producao hoje.
  from.mockImplementation((tabela: string) => {
    if (tabela === 'zones')
      return cadeia({
        data: [{ id: 'z1', name: 'Linha de Produção', type: 'productive' }],
        error: null,
      });
    if (tabela === 'registered_persons') return cadeia({ data: PESSOAS_REAIS, error: null });
    if (tabela === 'recognition_logs') return cadeia({ data: [], error: null });
    if (tabela === 'zone_events') return cadeia({ data: [], error: null });
    return cadeia({ data: [], error: null });
  });
});

describe('useJourneyData — sem dado real no período', () => {
  it('devolve lista VAZIA em vez de fabricar jornada', async () => {
    const { result } = renderHook(() => useJourneyData(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.journeyData).toEqual([]);
  });

  it('nenhuma pessoa real recebe veredito de pontualidade inventado', async () => {
    const { result } = renderHook(() => useJourneyData(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const nomes = result.current.journeyData.map((e) => e.personName);
    for (const pessoa of PESSOAS_REAIS) {
      expect(nomes, `jornada inventada para ${pessoa.name}`).not.toContain(pessoa.name);
    }
    expect(result.current.journeyData.map((e) => e.punctuality)).not.toContain('late');
    expect(result.current.journeyData.map((e) => e.punctuality)).not.toContain('very_late');
  });

  it('as estatísticas não somam minutos inventados', async () => {
    const { result } = renderHook(() => useJourneyData(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const total = result.current.journeyData.reduce((s, e) => s + e.totalMinutes, 0);
    expect(total).toBe(0);
  });
});

describe('useJourneyData — com registro real, o que não é medido sai como "não medido"', () => {
  /** Hoje às 07:50 e 17:00 locais, para cair dentro do período "today". */
  function horaDeHoje(h: number, m: number) {
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  }

  function comLogs(eventos: unknown[] = []) {
    from.mockImplementation((tabela: string) => {
      if (tabela === 'zones')
        return cadeia({
          data: [{ id: 'z1', name: 'Linha de Produção', type: 'productive' }],
          error: null,
        });
      if (tabela === 'registered_persons') return cadeia({ data: PESSOAS_REAIS, error: null });
      if (tabela === 'recognition_logs')
        return cadeia({
          data: [
            { id: 'l1', timestamp: horaDeHoje(7, 50), person_id: 'p1' },
            { id: 'l2', timestamp: horaDeHoje(17, 0), person_id: 'p1' },
          ],
          error: null,
        });
      if (tabela === 'zone_events') return cadeia({ data: eventos, error: null });
      return cadeia({ data: [], error: null });
    });
  }

  it('sem evento de zona: minuto produtivo, ocioso e pausas ficam null, não zero', async () => {
    comLogs([]);
    const { result } = renderHook(() => useJourneyData(), { wrapper });
    await waitFor(() => expect(result.current.journeyData).toHaveLength(1));

    const e = result.current.journeyData[0]!;
    expect(e.personName).toBe('Maria Silva');
    expect(e.totalMinutes).toBe(550); // 07:50 → 17:00
    expect(e.productiveMinutes).toBeNull();
    expect(e.idleMinutes).toBeNull();
    expect(e.breakCount).toBeNull();
  });

  it('entrada às 07:50 é pontual — regra de 08:15, não o nome da pessoa', async () => {
    comLogs([]);
    const { result } = renderHook(() => useJourneyData(), { wrapper });
    await waitFor(() => expect(result.current.journeyData).toHaveLength(1));
    expect(result.current.journeyData[0]!.punctuality).toBe('on_time');
  });

  it('a UI recebe travessão, nunca "0min", para o que não foi medido', async () => {
    comLogs([]);
    const { result } = renderHook(() => useJourneyData(), { wrapper });
    await waitFor(() => expect(result.current.journeyData).toHaveLength(1));

    expect(result.current.formatMinutes(result.current.journeyData[0]!.productiveMinutes)).toBe(
      '—'
    );
    expect(result.current.formatMinutes(null)).toBe('—');
    expect(result.current.formatMinutes(0)).toBe('0min');
  });

  it('stats não inventa média nem taxa: média null, pontualidade só sobre quem tem registro', async () => {
    comLogs([]);
    const { result } = renderHook(() => useJourneyData(), { wrapper });
    await waitFor(() => expect(result.current.journeyData).toHaveLength(1));

    expect(result.current.stats.avgProd).toBeNull();
    expect(result.current.stats.totalProd).toBeNull();
    expect(result.current.stats.totalIdle).toBeNull();
    expect(result.current.stats.pessoasComMinutoMedido).toBe(0);
    expect(result.current.stats.pessoasComVeredito).toBe(1);
    expect(result.current.stats.onTimeRate).toBe(100);
  });

  it('com evento de zona de verdade, o minuto produtivo é calculado', async () => {
    comLogs([
      {
        id: 'e1',
        zone_id: 'z1',
        timestamp: horaDeHoje(9, 0),
        detected_objects: [{ person_id: 'p1', duration_minutes: 30 }],
      },
    ]);
    const { result } = renderHook(() => useJourneyData(), { wrapper });
    await waitFor(() => expect(result.current.journeyData).toHaveLength(1));

    const e = result.current.journeyData[0]!;
    expect(e.productiveMinutes).toBe(30);
    expect(e.idleMinutes).toBe(520);
    expect(result.current.stats.avgProd).toBe(30);
    expect(result.current.stats.pessoasComMinutoMedido).toBe(1);
  });

  it('rótulo de pontualidade sem veredito é travessão, não "Atraso"', async () => {
    comLogs([]);
    const { result } = renderHook(() => useJourneyData(), { wrapper });
    await waitFor(() => expect(result.current.journeyData).toHaveLength(1));

    expect(result.current.rotuloDePontualidade(null)).toBe('—');
    expect(result.current.rotuloDePontualidade('on_time')).toBe('Pontual');
    expect(result.current.rotuloDePontualidade('late')).toBe('Atraso');
  });
});
