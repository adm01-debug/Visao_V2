/**
 * Rotas de analise — segunda metade.
 *
 * Relatorios, analytics, heatmap, produtividade e busca.
 * Extraidas de App.tsx (E185): caminho, elemento, titulo e minRole nao mudaram.
 */
export const analise_bRoutes = (
    <>
  <Route
                                path="/recognition-analytics"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(
                                      <RecognitionAnalyticsPage />,
                                      'Analytics de Reconhecimento'
                                    )}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/timelapse"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(<TimelapsePage />, 'Timelapse')}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/productivity"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(
                                      <ProductivityDashboardPage />,
                                      'Produtividade'
                                    )}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/journey-reports"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(
                                      <JourneyReportsPage />,
                                      'Relatórios de Jornada'
                                    )}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/collaborator-flow"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(
                                      <CollaboratorFlowMapPage />,
                                      'Fluxo de Colaboradores'
                                    )}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                  path="/cls-report"
                                  element={
                                    <ProtectedLayoutRoute>
                                      {withRouteErrorBoundary(<CLSReportPage />, 'Relatório CLS')}
                                    </ProtectedLayoutRoute>
                                  }
                                />
                              )}
                              {DEV_ROUTES_ENABLED && (
    </>
  );
