import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const state = vi.hoisted(() => ({
  loading: false,
  capabilities: new Set<string>(),
}));

vi.mock('@/hooks/useCapabilities', () => ({
  useCapabilities: () => ({
    capabilities: state.capabilities,
    loading: state.loading,
    error: null,
    can: (c: string) => state.capabilities.has(c),
    canAny: (...list: string[]) => list.some((c) => state.capabilities.has(c)),
    canAll: (...list: string[]) => list.every((c) => state.capabilities.has(c)),
    refetch: async () => {},
  }),
}));

vi.mock('@/components/ui/skeleton', () => ({
  Skeleton: () => <span data-testid="pending" />,
}));

import { RequireCapability } from '@/components/permissions/RequireCapability';

describe('RequireCapability', () => {
  beforeEach(() => {
    state.loading = false;
    state.capabilities = new Set<string>();
  });

  it('libera o conteúdo quando a capacidade existe', () => {
    state.capabilities = new Set(['cameras.manage']);
    render(
      <RequireCapability capability="cameras.manage">
        <button>Adicionar</button>
      </RequireCapability>
    );
    expect(screen.getByText('Adicionar')).toBeDefined();
  });

  it('esconde o conteúdo e mostra o fallback quando a capacidade falta', () => {
    render(
      <RequireCapability capability="cameras.manage" fallback={<span>sem permissão</span>}>
        <button>Adicionar</button>
      </RequireCapability>
    );
    expect(screen.queryByText('Adicionar')).toBeNull();
    expect(screen.getByText('sem permissão')).toBeDefined();
  });

  it('pende para o lado fechado enquanto as permissões carregam', () => {
    state.loading = true;
    state.capabilities = new Set(['cameras.manage']);
    render(
      <RequireCapability capability="cameras.manage">
        <button>Adicionar</button>
      </RequireCapability>
    );
    expect(screen.queryByText('Adicionar')).toBeNull();
    expect(screen.getByTestId('pending')).toBeDefined();
  });

  it('com anyOf basta uma das capacidades da lista', () => {
    state.capabilities = new Set(['alerts.view']);
    render(
      <RequireCapability capability={['cameras.manage', 'alerts.view']} anyOf>
        <button>Tratar</button>
      </RequireCapability>
    );
    expect(screen.getByText('Tratar')).toBeDefined();
  });

  it('sem anyOf exige todas as capacidades da lista', () => {
    state.capabilities = new Set(['alerts.view']);
    render(
      <RequireCapability capability={['cameras.manage', 'alerts.view']}>
        <button>Tratar</button>
      </RequireCapability>
    );
    expect(screen.queryByText('Tratar')).toBeNull();
  });
});
