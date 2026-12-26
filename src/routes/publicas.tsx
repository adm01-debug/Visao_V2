/**
 * Rotas publicas
 *
 * Paginas de entrada, autenticacao, precos, API e compartilhamento que nao
 * exigem sessao. Extraidas de App.tsx (E185): caminho, elemento, titulo e
 * minRole nao mudaram.
 */
export const publicasRoutes = (
  <>
    <Route path="/" element={withRouteErrorBoundary(<Index />, 'Início')} />
    <Route path="/auth" element={withRouteErrorBoundary(<Auth />, 'Autenticação')} />
    <Route path="/login" element={<Navigate to="/auth" replace />} />
    <Route path="/register" element={<Navigate to="/auth" replace />} />
    <Route path="/persons" element={<Navigate to="/people" replace />} />
    <Route path="/vehicles" element={<Navigate to="/license-plate" replace />} />
    <Route
      path="/auth/callback"
      element={withRouteErrorBoundary(<AuthCallback />, 'Auth Callback')}
    />
    <Route
      path="/reset-password"
      element={withRouteErrorBoundary(<ResetPasswordPage />, 'Redefinir Senha')}
    />
    <Route path="/docs/api" element={withRouteErrorBoundary(<ApiDocsPage />, 'API Docs')} />
    <Route path="/precos" element={withRouteErrorBoundary(<PricingPage />, 'Preços')} />
    <Route
      path="/share/evidence/:token"
      element={withRouteErrorBoundary(<EvidenceSharePage />, 'Cópia compartilhada')}
    />
    <Route path="/pricing" element={<Navigate to="/precos" replace />} />
    <Route
      path="/acesso-negado"
      element={withRouteErrorBoundary(<AcessoNegado />, 'Acesso Negado')}
    />
    <Route path="*" element={<NotFound />} />
  </>
);
