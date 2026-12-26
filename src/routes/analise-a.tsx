/**
 * Rotas de analise — primeira metade.
 *
 * Relatorios, analytics, heatmap, produtividade e busca.
 * Extraidas de App.tsx (E185): caminho, elemento, titulo e minRole nao mudaram.
 */
export const analise_aRoutes = (
  <>
    <Route
      path="/analytics"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<LazyPages.Analytics />, 'Analytics')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/busca-de-faces"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="operator">
            {withRouteErrorBoundary(<FaceSearchPage />, 'Busca de Faces')}
          </ProtectedRoute>
        </ProtectedLayoutRoute>
      }
    />
    <Route path="/face-search" element={<Navigate to="/busca-de-faces" replace />} />
    <Route
      path="/license-plate"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<LicensePlatePage />, 'Placas')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/heatmap"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<HeatmapPage />, 'Mapa de Calor')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/reports"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<ReportsPage />, 'Relatórios')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/recognition-logs"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<RecognitionLogsPage />, 'Logs de Reconhecimento')}
        </ProtectedLayoutRoute>
      }
    />
  </>
);
