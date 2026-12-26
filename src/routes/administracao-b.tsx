/**
 * Rotas de administracao — segunda metade.
 *
 * Usuarios, console admin e areas restritas a admin.
 * Extraidas de App.tsx (E185): caminho, elemento, titulo e minRole nao mudaram.
 */
export const administracao_bRoutes = (
    <>
  <Route
                                path="/manutencao"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="admin">
                                      {withRouteErrorBoundary(
                                        <MaintenanceConsolePage />,
                                        'Console de Manutenção'
                                      )}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/maintenance"
                                element={<Navigate to="/manutencao" replace />}
                              />
  <Route
                                path="/admin/api-usage"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="admin">
                                      {withRouteErrorBoundary(
                                        <ApiUsageDashboardPage />,
                                        'Uso da API'
                                      )}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/admin/csp-reports"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="admin">
                                      {withRouteErrorBoundary(
                                        <CspReportsDashboardPage />,
                                        'Relatórios CSP'
                                      )}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
                              {DEV_ROUTES_ENABLED && (
    </>
  );
