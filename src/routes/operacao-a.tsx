/**
 * Rotas de operacao — primeira metade.
 *
 * Telas do dia a dia: cameras, monitoramento, alertas, gravacoes, pessoas e configuracao.
 * Extraidas de App.tsx (E185): caminho, elemento, titulo e minRole nao mudaram.
 */
export const operacao_aRoutes = (
  <>
    {DEV_ROUTES_ENABLED && (
  <Route
    path="/dev/loading-states"
    element={
      <ProtectedLayoutRoute>
        {withRouteErrorBoundary(
          <LoadingStatesChecklistPage />,
          'Loading States Checklist'
        )}
    {LivePreviewHarnessPage && (
  <Route
    path="/__test/live-preview"
    element={withRouteErrorBoundary(
      <LivePreviewHarnessPage />,
      'Live Preview Harness'
    )}
  </>
);
