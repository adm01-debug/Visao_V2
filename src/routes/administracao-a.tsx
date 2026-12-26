/**
 * Rotas de administracao — primeira metade.
 *
 * Usuarios, console admin e areas restritas a admin.
 * Extraidas de App.tsx (E185): caminho, elemento, titulo e minRole nao mudaram.
 */
export const administracao_aRoutes = (
  <>
    <Route
      path="/users"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="admin">
            {withRouteErrorBoundary(<UserManagementPage />, 'Gestão de Usuários')}
          </ProtectedRoute>
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/admin/feedback"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="admin">
            {withRouteErrorBoundary(<AdminFeedbackPage />, 'Feedback')}
          </ProtectedRoute>
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/coverage"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="admin">
            {withRouteErrorBoundary(<CoveragePage />, 'Cobertura de Testes')}
          </ProtectedRoute>
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/operations"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="admin">
            {withRouteErrorBoundary(<OperationsPage />, 'Operações')}
          </ProtectedRoute>
        </ProtectedLayoutRoute>
      }
    />
  </>
);
