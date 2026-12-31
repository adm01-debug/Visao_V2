/**
 * Arquivar e desfazer precisam estar na tela: a #1008 entrou com base velha e tirou os dois da
 * aba Sistema sem querer. O teste do cartão sozinho não percebe isso.
 */
import { readFileSync } from 'node:fs';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => {
  const consulta = (): unknown =>
    new Proxy(() => undefined, {
      get: (_alvo, campo) =>
        campo === 'then'
          ? (resolver: (v: unknown) => void) => resolver({ data: [], count: 0, error: null })
          : () => consulta(),
    });
  return {
    supabase: {
      rpc,
      from: () => consulta(),
      auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    },
  };
});
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
vi.mock('@/hooks/useUserRole', () => ({ useUserRole: () => ({ isAdmin: true }) }));
vi.mock('@/components/settings/SettingsBackupCard', () => ({ SettingsBackupCard: () => null }));
vi.mock('@/components/settings/GeneralSettingsTab', () => ({ GeneralSettingsTab: () => null }));
vi.mock('@/components/PageMeta', () => ({ PageMeta: () => null }));
vi.mock('@/components/layout/MainLayout', () => ({
  PageContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import { SettingsPage } from '@/pages/SettingsPage';

const LOTE = {
  tabela: 'alerts',
  quantidade: 2,
  arquivado_em: '2026-12-31T12:00:00Z',
  arquivado_por: 'Ana',
  motivo: 'fim dos testes',
  dono: 'u1',
  dono_nome: 'Ana',
  nomes: null,
};

async function abrirSistema() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
  await userEvent.click(await screen.findByRole('tab', { name: /sistema/i }));
}

describe('Configurações > Sistema', () => {
  beforeEach(() => {
    rpc.mockReset();
    const respostas: Record<string, unknown> = { listar_arquivados: [LOTE], resumo_arquivados: [] };
    rpc.mockImplementation(async (nome: string) => ({ data: respostas[nome] ?? 2, error: null }));
  });

  it('arquiva os alertas só depois do motivo', async () => {
    await abrirSistema();
    await userEvent.click((await screen.findAllByRole('button', { name: 'Arquivar' }))[0]!);
    const confirmar = (await screen.findAllByRole('button', { name: 'Arquivar' })).at(-1)!;
    expect(confirmar).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Por que arquivar?'), 'fim dos testes');
    await userEvent.click(confirmar);
    expect(rpc).toHaveBeenCalledWith('limpar_dados', {
      _tipo: 'alerts',
      _motivo: 'fim dos testes',
    });
  });

  it('mostra ao administrador o que foi arquivado, com o Desfazer', async () => {
    await abrirSistema();
    await userEvent.click(await screen.findByRole('button', { name: 'Desfazer' }));
    expect(rpc).toHaveBeenCalledWith('desarquivar', {
      _tabela: 'alerts',
      _arquivado_em: LOTE.arquivado_em,
      _dono: 'u1',
    });
  });
});

describe('public-api', () => {
  const fonte = readFileSync('supabase/functions/public-api/index.ts', 'utf8');
  it.each(['cameras', 'zones', 'registered_persons', 'alerts'])(
    'excluir em %s não espera a linha de volta: o banco arquiva e devolve vazio',
    (tabela) => {
      expect(fonte).not.toMatch(
        new RegExp(`from\\('${tabela}'\\)\\s*\\.delete\\(\\)\\s*\\.eq\\([^)]*\\)\\s*\\.select\\(`)
      );
    }
  );
});
