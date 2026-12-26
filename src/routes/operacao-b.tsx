/**
 * Rotas de operacao — segunda metade.
 *
 * Telas do dia a dia: cameras, monitoramento, alertas, gravacoes, pessoas e configuracao.
 * Extraidas de App.tsx (E185): caminho, elemento, titulo e minRole nao mudaram.
 */
export const operacao_bRoutes = (
    <>
  <Route
                                path="/ppe"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(<PPEPage />, 'EPI')}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/people"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="operator">
                                      {withRouteErrorBoundary(<PeoplePage />, 'Pessoas')}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/stream-settings"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="manager">
                                      {withRouteErrorBoundary(
                                        <StreamSettingsPage />,
                                        'Config. de Stream'
                                      )}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/telegram-settings"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="manager">
                                      {withRouteErrorBoundary(
                                        <TelegramSettingsPage />,
                                        'Config. Telegram'
                                      )}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/notification-settings"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="manager">
                                      {withRouteErrorBoundary(
                                        <NotificationSettingsPage />,
                                        'Config. Notificações'
                                      )}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/stream-alert-thresholds"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="manager">
                                      {withRouteErrorBoundary(
                                        <StreamAlertThresholdsPage />,
                                        'Parâmetros de Alerta'
                                      )}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/automation-rules"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="manager">
                                      {withRouteErrorBoundary(
                                        <AutomationRulesPage />,
                                        'Regras de Automação'
                                      )}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/profile"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(<ProfilePage />, 'Perfil')}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/help"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(<HelpPage />, 'Ajuda')}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/panic-events"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(
                                      <PanicEventsPage />,
                                      'Eventos de Pânico'
                                    )}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/schedules"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(<SchedulesPage />, 'Agendamentos')}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/motion-masks"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(
                                      <MotionMasksPage />,
                                      'Máscaras de Movimento'
                                    )}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/stream-health"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(
                                      <StreamHealthPage />,
                                      'Saúde dos Streams'
                                    )}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/bandwidth-monitor"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(
                                      <BandwidthMonitorPage />,
                                      'Consumo de Banda'
                                    )}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/behavior-detection"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(
                                      <BehaviorDetectionPage />,
                                      'Detecção de Comportamento'
                                    )}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/goals-alerts"
                                element={
                                  <ProtectedLayoutRoute>
                                    {withRouteErrorBoundary(<GoalsAlertsPage />, 'Metas e Alertas')}
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/test-mode"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="manager">
                                      {withRouteErrorBoundary(<TestModePage />, 'Modo Teste')}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/agentes-locais"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="manager">
                                      {withRouteErrorBoundary(
                                        <LocalAgentsPage />,
                                        'Agentes Locais'
                                      )}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/rede-colaborativa"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="manager">
                                      {withRouteErrorBoundary(
                                        <CollabNetworkPage />,
                                        'Rede Colaborativa'
                                      )}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/esquemas-de-alarme"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="manager">
                                      {withRouteErrorBoundary(
                                        <AlarmSchemesPage />,
                                        'Esquemas de Alarme'
                                      )}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/alarm-schemes"
                                element={<Navigate to="/esquemas-de-alarme" replace />}
                              />
  <Route
                                path="/planta-baixa"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="operator">
                                      {withRouteErrorBoundary(<SitePlanPage />, 'Planta Baixa')}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/conferencia-atestado"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="manager">
                                      {withRouteErrorBoundary(
                                        <AttestationConferencePage />,
                                        'Conferência de Atestado'
                                      )}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/registro-probatorio"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="manager">
                                      {withRouteErrorBoundary(
                                        <EvidenceExportsPage />,
                                        'Registro Probatório'
                                      )}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/nvrs"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="manager">
                                      {withRouteErrorBoundary(<NvrsPage />, 'NVRs')}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                path="/nvrs/:id"
                                element={
                                  <ProtectedLayoutRoute>
                                    <ProtectedRoute minRole="manager">
                                      {withRouteErrorBoundary(<NvrDetailPage />, 'Detalhe NVR')}
                                    </ProtectedRoute>
                                  </ProtectedLayoutRoute>
                                }
                              />
  <Route
                                  path="/dev/loading-states"
                                  element={
                                    <ProtectedLayoutRoute>
                                      {withRouteErrorBoundary(
                                        <LoadingStatesChecklistPage />,
                                        'Loading States Checklist'
                                      )}
                                    </ProtectedLayoutRoute>
                                  }
                                />
                              )}
                              {LivePreviewHarnessPage && (
  <Route
                                  path="/__test/live-preview"
                                  element={withRouteErrorBoundary(
                                    <LivePreviewHarnessPage />,
                                    'Live Preview Harness'
                                  )}
                                />
                              )}
                              {PtzCalibrationHarnessPage && (
  <Route
                                  path="/__test/ptz-calibration"
                                  element={withRouteErrorBoundary(
                                    <PtzCalibrationHarnessPage />,
                                    'PTZ Calibration Harness'
                                  )}
                                />
                              )}
    </>
  );
