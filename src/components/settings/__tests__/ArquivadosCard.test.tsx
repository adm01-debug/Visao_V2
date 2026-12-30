import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const h = vi.hoisted(() => ({ rpc: vi.fn(), admin: true, erro: vi.fn(), certo: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: (...a: unknown[]) => h.rpc(...a) },
}));
vi.mock('@/hooks/useUserRole', () => ({ useUserRole: () => ({ isAdmin: h.admin }) }));
vi.mock('sonner', () => ({
  toast: { error: (...a: unknown[]) => h.erro(...a), success: (...a: unknown[]) => h.certo(...a) },
}));

import { ArquivadosCard } from '@/components/settings/ArquivadosCard';

const LOTE = {
  tabela: 'alerts',
  quantidade: 3,
  arquivado_em: '2026-12-29T11:30:00.123456+00:00',
  arquivado_por: 'Bia',
  motivo: 'fim dos testes',
  dono: 'u2',
  dono_nome: 'Bia',
  nomes: null,
};

const abrir = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ArquivadosCard />
    </QueryClientProvider>
  );

describe('ArquivadosCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    h.admin = true;
  });

  it('administrador vê e desfaz exatamente aquele lote', async () => {
    let lotes = [LOTE];
    h.rpc.mockImplementation(async (nome: string) => {
      if (nome === 'listar_arquivados') return { data: lotes, error: null };
      lotes = [];
      return { data: 3, error: null };
    });
    abrir();
    expect(await screen.findByText('3 alertas de Bia')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(h.rpc).toHaveBeenCalledWith('desarquivar', {
      _tabela: 'alerts',
      _arquivado_em: '2026-12-29T11:30:00.123456+00:00',
      _dono: 'u2',
    });
    expect(await screen.findByText('Nada arquivado.')).toBeInTheDocument();
    expect(h.certo).toHaveBeenCalledWith('De volta às listas: 3 alertas');
  });

  it('falha ao desfazer avisa e mantém o item', async () => {
    h.rpc.mockImplementation(async (nome: string) =>
      nome === 'listar_arquivados'
        ? { data: [LOTE], error: null }
        : { data: null, error: { message: 'x' } }
    );
    abrir();
    await userEvent.click(await screen.findByRole('button', { name: 'Desfazer' }));
    await waitFor(() => expect(h.erro).toHaveBeenCalled());
    expect(screen.getByText('3 alertas de Bia')).toBeInTheDocument();
  });

  it('diz qual câmera e, se o canal foi ocupado, por que não voltou', async () => {
    h.rpc.mockImplementation(async (nome: string) =>
      nome === 'listar_arquivados'
        ? { data: [{ ...LOTE, tabela: 'cameras', quantidade: 1, nomes: 'Doca' }], error: null }
        : { data: null, error: { code: '23505', message: 'O canal já está em uso' } }
    );
    abrir();
    expect(await screen.findByText('1 câmera (Doca) de Bia')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    await waitFor(() => expect(h.erro).toHaveBeenCalledWith('O canal já está em uso'));
  });

  it('quem não é administrador não vê nem consulta', () => {
    h.admin = false;
    const { container } = abrir();
    expect(container).toBeEmptyDOMElement();
    expect(h.rpc).not.toHaveBeenCalled();
  });
});
