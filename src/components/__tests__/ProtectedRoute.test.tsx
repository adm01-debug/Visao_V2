import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';

/**
 * E043 (N-375) — ProtectedRoute de verdade: sem usuário vai a /auth, papel
 * insuficiente vai a /acesso-negado, papel carregando mostra esqueleto e não
 * o conteúdo protegido.
 */
const estado = vi.hoisted(() => ({
  user: null as { id: string } | null,
  authLoading: false,
  hasMinRole: (_: string) => true,
  roleLoading: false,
}));

const mocks = vi.hoisted(() => ({
  mfaObrigatorio: vi.fn(() => false),
  mfa: { currentLevel: 'aal1' as string | null, temFator: false, loading: false },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: estado.user, loading: estado.authLoading }),
}));
vi.mock('@/hooks/useUserRole', () => ({
  useUserRole: () => ({ hasMinRole: estado.hasMinRole, loading: estado.roleLoading }),
}));
vi.mock('@/hooks/useMfaLevel', () => ({ useMfaLevel: () => mocks.mfa }));
vi.mock('@/lib/auth/mfaAdmin', () => ({ mfaAdminObrigatorio: mocks.mfaObrigatorio }));
vi.mock('@/components/PageSkeletons', () => ({
  PageSkeletons: { Dashboard: () => <span data-testid="esqueleto" /> },
}));

import { ProtectedRoute } from '@/components/ProtectedRoute';

function Destino() {
  const loc = useLocation();
  return <span data-testid="destino">{loc.pathname}</span>;
}

function montar(props: React.ComponentProps<typeof ProtectedRoute>) {
  return render(
    <MemoryRouter initialEntries={['/privado']}>
      <Routes>
        <Route path="/privado" element={<ProtectedRoute {...props}>CONTEUDO</ProtectedRoute>} />
        <Route path="*" element={<Destino />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  estado.user = { id: 'u1' };
  estado.authLoading = false;
  estado.roleLoading = false;
  estado.hasMinRole = () => true;
  mocks.mfaObrigatorio.mockReturnValue(false);
});

describe('ProtectedRoute', () => {
  it('mostra o conteudo quando ha usuario e papel suficiente', () => {
    montar({ minRole: 'operator' });
    expect(screen.getByText('CONTEUDO')).toBeDefined();
  });

  it('sem usuario redireciona para /auth', () => {
    estado.user = null;
    montar({});
    expect(screen.getByTestId('destino').textContent).toBe('/auth');
    expect(screen.queryByText('CONTEUDO')).toBeNull();
  });

  it('papel insuficiente redireciona para /acesso-negado', () => {
    estado.hasMinRole = () => false;
    montar({ minRole: 'admin' });
    expect(screen.getByTestId('destino').textContent).toBe('/acesso-negado');
    expect(screen.queryByText('CONTEUDO')).toBeNull();
  });

  it('papel ainda carregando mostra esqueleto, nunca o conteudo', () => {
    estado.roleLoading = true;
    montar({ minRole: 'admin' });
    expect(screen.getByTestId('esqueleto')).toBeDefined();
    expect(screen.queryByText('CONTEUDO')).toBeNull();
  });

  it('sessao ainda carregando mostra esqueleto', () => {
    estado.authLoading = true;
    montar({});
    expect(screen.getByTestId('esqueleto')).toBeDefined();
    expect(screen.queryByText('CONTEUDO')).toBeNull();
  });

  it('rota publica com usuario logado vai para /dashboard', () => {
    montar({ requireAuth: false });
    expect(screen.getByTestId('destino').textContent).toBe('/dashboard');
  });

  it('rota publica sem usuario mostra o conteudo', () => {
    estado.user = null;
    montar({ requireAuth: false });
    expect(screen.getByText('CONTEUDO')).toBeDefined();
  });
});
