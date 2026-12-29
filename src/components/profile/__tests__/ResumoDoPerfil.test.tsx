import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { subDays } from 'date-fns';

const h = vi.hoisted(() => ({
  respostas: {} as Record<string, { count: number | null; error: Error | null }>,
  filtros: [] as string[],
}));

// Consulta de mentira: guarda os filtros e responde pela tabela (e pelo veredito, nas revisões).
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      const filtros: string[] = [];
      const consulta = {
        select: () => consulta,
        eq: (coluna: string, valor: unknown) => {
          filtros.push(`${coluna}=${String(valor)}`);
          return consulta;
        },
        gte: (coluna: string, valor: string) => {
          filtros.push(`${coluna}>=${valor}`);
          return consulta;
        },
        then: (resolver: (r: unknown) => unknown) => {
          h.filtros.push(`${tabela}: ${filtros.join(' ')}`);
          const veredito = filtros.find((f) => f.startsWith('verdict='))?.slice(8);
          return Promise.resolve(h.respostas[veredito ?? tabela]).then(resolver);
        },
      };
      return consulta;
    },
  },
}));

import { ResumoDoPerfil } from '@/components/profile/ResumoDoPerfil';
import { percentualConfirmado } from '@/hooks/useResumoDoPerfil';

const certo = (count: number) => ({ count, error: null });
const valorDe = (rotulo: string) => screen.getByText(rotulo).nextElementSibling?.textContent;

function abrir() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ResumoDoPerfil userId="pessoa-1" contaDesde={subDays(new Date(), 12).toISOString()} />
    </QueryClientProvider>
  );
}

describe('ResumoDoPerfil', () => {
  beforeEach(() => {
    h.filtros = [];
    h.respostas = {
      cameras: certo(2),
      alerts: certo(5),
      true_positive: certo(3),
      false_positive: certo(1),
    };
  });

  it('mostra o que o banco contou, só da própria pessoa', async () => {
    abrir();
    await waitFor(() => expect(valorDe('Câmeras cadastradas')).toBe('2'));
    expect(valorDe('Alertas hoje')).toBe('5');
    expect(valorDe('Detecções confirmadas')).toBe('75%');
    expect(valorDe('Dias de conta')).toBe('12');
    expect(h.filtros).toHaveLength(4);
    expect(h.filtros.every((f) => f.includes('user_id=pessoa-1'))).toBe(true);
  });

  it('alertas de hoje contam da meia-noite local e deixam os de teste de fora', async () => {
    abrir();
    await waitFor(() => expect(valorDe('Alertas hoje')).toBe('5'));
    const alertas = h.filtros.find((f) => f.startsWith('alerts'));
    const meiaNoite = new Date();
    meiaNoite.setHours(0, 0, 0, 0);
    expect(alertas).toContain('is_test=false');
    expect(alertas).toContain(`timestamp>=${meiaNoite.toISOString()}`);
  });

  it('sem revisão nenhuma, não inventa percentual', async () => {
    h.respostas.true_positive = certo(0);
    h.respostas.false_positive = certo(0);
    abrir();
    await waitFor(() => expect(valorDe('Nenhuma detecção revisada')).toBe('—'));
  });

  it('falha de leitura vira aviso, e não zero', async () => {
    h.respostas.alerts = { count: null, error: new Error('fora do ar') };
    abrir();
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar');
    expect(valorDe('Alertas hoje')).toBe('—');
    expect(valorDe('Câmeras cadastradas')).toBe('—');
  });
});

describe('percentualConfirmado', () => {
  it('é confirmadas sobre revisadas', () => {
    expect(percentualConfirmado(0, 0)).toBeNull();
    expect(percentualConfirmado(0, 4)).toBe(0);
    expect(percentualConfirmado(2, 1)).toBe(67);
  });
});
