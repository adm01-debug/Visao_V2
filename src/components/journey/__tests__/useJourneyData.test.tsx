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
