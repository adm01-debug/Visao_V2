/**
 * Rotas de analise — primeira metade.
 *
 * Relatorios, analytics, heatmap, produtividade e busca.
 * Extraidas de App.tsx (E185): caminho, elemento, titulo e minRole nao mudaram.
 */
export const analise_aRoutes = {DEV_ROUTES_ENABLED && (
  <Route
    path="/cls-report"
    element={
      <ProtectedLayoutRoute>
        {withRouteErrorBoundary(<CLSReportPage />, 'Relatório CLS')}
      </ProtectedLayoutRoute>
    }
  />
)};
