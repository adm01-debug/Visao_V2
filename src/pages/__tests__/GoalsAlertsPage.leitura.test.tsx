import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';

/**
 * Com a leitura das metas falhando, a tela mostra o catalogo padrao. Salvar
 * nesse estado trocaria as metas gravadas pelas do padrao.
 */
const banco = { leituraFalha: true, upsert: vi.fn(async () => ({ error: null })) };

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      if (tabela === 'kpi_goals') {
        return {
          select: async () =>
            banco.leituraFalha
              ? { data: null, error: { message: 'sem rede' } }
              : { data: [], error: null },
          upsert: banco.upsert,
        };
      }
      const pessoas = {
        select: () => pessoas,
        eq: () => pessoas,
        order: async () => ({ data: [], error: null }),
      };
      return pessoas;
    },
  },
}));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
vi.mock('@/components/layout/MainLayout', () => ({
  PageContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/PageMeta', () => ({ PageMeta: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import GoalsAlertsPage from '../GoalsAlertsPage';

function abrir() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter>
        <GoalsAlertsPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Metas' }));
}

describe('GoalsAlertsPage: leitura das metas', () => {
  beforeEach(() => {
    banco.leituraFalha = true;
    banco.upsert.mockClear();
  });

  it('nao deixa editar nem salvar enquanto a leitura falha', async () => {
    abrir();

    await screen.findByText('Não foi possível carregar as suas metas');
    for (const chave of screen.getAllByRole('switch')) expect(chave).toBeDisabled();
    expect(screen.getByRole('button', { name: /Salvar metas/ })).toBeDisabled();
  });

  it('trava a edicao se a releitura depois de salvar falhar', async () => {
    banco.leituraFalha = false;
    abrir();
    const primeira = () => screen.getAllByRole('switch')[0]!;
    await waitFor(() => expect(primeira()).toBeEnabled());
    const antes = primeira().getAttribute('aria-checked');

    fireEvent.click(primeira());
    banco.leituraFalha = true;
    fireEvent.click(screen.getByRole('button', { name: /Salvar metas/ }));

    await screen.findByText('Não foi possível carregar as suas metas');
    expect(primeira()).toBeDisabled();
    // o que foi gravado continua na tela, e nao volta ao valor antigo
    expect(primeira().getAttribute('aria-checked')).not.toBe(antes);
  });

  it('libera a edicao depois de "Tentar novamente" dar certo', async () => {
    abrir();
    await screen.findByText('Não foi possível carregar as suas metas');

    banco.leituraFalha = false;
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    const primeira = () => screen.getAllByRole('switch')[0]!;
    await waitFor(() => expect(primeira()).toBeEnabled());
    fireEvent.click(primeira());
    fireEvent.click(screen.getByRole('button', { name: /Salvar metas/ }));
    await waitFor(() => expect(banco.upsert).toHaveBeenCalledTimes(1));
  });
});
