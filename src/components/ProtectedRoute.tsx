import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useUserRole, type AppRole } from '@/hooks/useUserRole';
import { PageSkeletons } from '@/components/PageSkeletons';
import { useMfaLevel } from '@/hooks/useMfaLevel';
import { mfaAdminObrigatorio } from '@/lib/auth/mfaAdmin';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  redirectTo?: string;
  /** Role mínima necessária para acessar a rota */
  minRole?: AppRole;
  /** Rota de fallback quando a role é insuficiente */
  accessDeniedRoute?: string;
}

export const ProtectedRoute = ({
  children,
  requireAuth = true,
  redirectTo = '/auth',
  minRole,
  accessDeniedRoute = '/acesso-negado',
}: ProtectedRouteProps) => {
  const { user, loading: authLoading } = useAuth();
  const { hasMinRole, loading: roleLoading } = useUserRole();
  const mfa = useMfaLevel();
  const location = useLocation();
  // E029 (D26 sem resposta): exigencia pronta e desligada ate `INICIO_MFA_ADMIN`.
  const exigeSegundoFator =
    requireAuth &&
    user &&
    minRole === 'admin' &&
    hasMinRole('admin') &&
    mfaAdminObrigatorio() &&
    !mfa.loading &&
    mfa.currentLevel !== 'aal2';

  if (authLoading || (requireAuth && user && minRole && roleLoading)) {
    return <PageSkeletons.Dashboard />;
  }

  if (requireAuth && !user) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  if (!requireAuth && user) {
    return <Navigate to="/dashboard" replace />;
  }

  if (minRole && !hasMinRole(minRole)) {
    return <Navigate to={accessDeniedRoute} replace />;
  }

  if (exigeSegundoFator) {
    // /security cadastra o fator; demais telas exigem o codigo antes de entrar.
    return mfa.temFator ? (
      <Navigate to="/auth" state={{ from: location, mfa: true }} replace />
    ) : (
      <Navigate to="/security" state={{ mfaCadastro: true }} replace />
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;
