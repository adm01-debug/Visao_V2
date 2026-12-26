import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const auth = vi.hoisted(() => ({
  user: { id: 'u1' } as { id: string } | null,
  loading: false,
}));
const role = vi.hoisted(() => ({ isAdmin: false, loading: false }));
const mfa = vi.hoisted(() => ({
  currentLevel: 'aal1' as 'aal1' | 'aal2' | null,
  temFator: true,
  loading: false,
}));

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('@/hooks/useUserRole', () => ({
  useUserRole: () => ({
    hasMinRole: (r: string) => (r === 'admin' ? role.isAdmin : true),
    loading: role.loading,
  }),
}));
vi.mock('@/hooks/useMfaLevel', () => ({ useMfaLevel: () => mfa }));
vi.mock('@/components/PageSkeletons', () => ({
  PageSkeletons: { Dashboard: () => <div>carregando</div> },
}));

import { ProtectedRoute } from '@/components/ProtectedRoute';

function renderRota() {
  return render(
    <MemoryRouter initialEntries={['/admin/usuarios']}>
      <Routes>
        <Route
          path="/admin/usuarios"
          element={
            <ProtectedRoute minRole="admin">
              <div>painel de usuarios</div>
            </ProtectedRoute>
          }
        />
        <Route path="/auth" element={<div>desafio do codigo</div>} />
        <Route path="/security" element={<div>cadastro de fator</div>} />
        <Route path="/acesso-negado" element={<div>acesso negado</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  auth.user = { id: 'u1' };
  auth.loading = false;
  role.isAdmin = false;
  role.loading = false;
  mfa.currentLevel = 'aal1';
  mfa.temFator = true;
  mfa.loading = false;
  vi.stubEnv('VITE_MFA_ADMIN_OBRIGATORIO_EM', '2027-01-15T00:00:00Z');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('ProtectedRoute - segundo fator para administrador (E029)', () => {
  it('admin com sessao so de senha (aal1) vai para o desafio do codigo', () => {
    role.isAdmin = true;
    mfa.currentLevel = 'aal1';
    renderRota();
    expect(screen.getByText('desafio do codigo')).toBeInTheDocument();
    expect(screen.queryByText('painel de usuarios')).not.toBeInTheDocument();
  });

  it('admin com segundo fator confirmado (aal2) entra', () => {
    role.isAdmin = true;
    mfa.currentLevel = 'aal2';
    renderRota();
    expect(screen.getByText('painel de usuarios')).toBeInTheDocument();
  });

  it('admin aal1 sem fator cadastrado vai para a tela de cadastro (nao trava a conta)', () => {
    role.isAdmin = true;
    mfa.currentLevel = 'aal1';
    mfa.temFator = false;
    renderRota();
    expect(screen.getByText('cadastro de fator')).toBeInTheDocument();
  });

  it('operador sem segundo fator nao e bloqueado', () => {
    role.isAdmin = false;
    mfa.currentLevel = 'aal1';
    renderRota();
    expect(screen.getByText('acesso negado')).toBeInTheDocument();
  });

  it('com a exigencia desligada, admin aal1 entra normalmente', () => {
    vi.stubEnv('VITE_MFA_ADMIN_OBRIGATORIO_EM', 'off');
    role.isAdmin = true;
    mfa.currentLevel = 'aal1';
    renderRota();
    expect(screen.getByText('painel de usuarios')).toBeInTheDocument();
  });
});

describe('mfaAdminObrigatorio', () => {
  it('desligada quando a data esta no futuro', async () => {
    vi.stubEnv('VITE_MFA_ADMIN_OBRIGATORIO_EM', '2027-01-15T00:00:00Z');
    const { mfaAdminObrigatorio } = await import('@/lib/auth/mfaAdmin');
    expect(mfaAdminObrigatorio(new Date('2026-12-26T00:00:00Z'))).toBe(false);
    expect(mfaAdminObrigatorio(new Date('2027-02-01T00:00:00Z'))).toBe(true);
  });

  it('desligada com off ou data invalida', async () => {
    const { mfaAdminObrigatorio } = await import('@/lib/auth/mfaAdmin');
    vi.stubEnv('VITE_MFA_ADMIN_OBRIGATORIO_EM', 'off');
    expect(mfaAdminObrigatorio()).toBe(false);
    vi.stubEnv('VITE_MFA_ADMIN_OBRIGATORIO_EM', 'nao-e-data');
    expect(mfaAdminObrigatorio()).toBe(false);
  });
});
