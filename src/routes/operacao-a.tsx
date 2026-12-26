/**
 * Rotas de operacao — primeira metade.
 *
 * Telas do dia a dia: cameras, monitoramento, alertas, gravacoes, pessoas e configuracao.
 * Extraidas de App.tsx (E185): caminho, elemento, titulo e minRole nao mudaram.
 */
export const operacao_aRoutes = (
  <>
    <Route
      path="/dashboard"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<LazyPages.Dashboard />, 'Dashboard')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/cameras"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<LazyPages.Cameras />, 'Câmeras')}
        </ProtectedLayoutRoute>
      }
    />
    <Route path="/cameras/novo" element={<Navigate to="/cameras?novo=1" replace />} />
    {/* 5 pontos da UI linkam /cameras/:id (NvrDetailPage "Abrir canal",
                                  GlobalSearch, CamerasGridWidget) e nao havia rota: caiam no 404.
                                  O detalhe de camera e a propria pagina de status. O destino
                                  relativo "status" resolve para /cameras/:id/status. Os caminhos
                                  estaticos /cameras/novo e /cameras/frota continuam vencendo
                                  porque o React Router ranqueia segmento estatico acima de
                                  dinamico, independente da ordem. */}
    <Route path="/cameras/:id" element={<Navigate to="status" replace />} />
    <Route
      path="/cameras/:id/status"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<CameraStatusPage />, 'Status da Câmera')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/cameras/frota"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<CameraFleetHealthPage />, 'Painel da Frota')}
        </ProtectedLayoutRoute>
      }
    />
    <Route path="/frota" element={<Navigate to="/cameras/frota" replace />} />
    <Route
      path="/visualizacoes"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<FavoriteViewsPage />, 'Visualizações Favoritas')}
        </ProtectedLayoutRoute>
      }
    />
    <Route path="/favoritos" element={<Navigate to="/visualizacoes" replace />} />
    <Route
      path="/dispositivos"
      element={
        <ProtectedRoute>
          {withRouteErrorBoundary(<DeviceRegistrationsPage />, 'Conexão por Registro')}
        </ProtectedRoute>
      }
    />
    <Route
      path="/monitor/:cameraId"
      element={
        <ProtectedRoute>
          {withRouteErrorBoundary(<DetachedMonitorPage />, 'Monitor Destacado')}
        </ProtectedRoute>
      }
    />
    <Route
      path="/alerts"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<LazyPages.Alerts />, 'Alertas')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/alerts-timeline"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<AlertsTimelinePage />, 'Timeline de Alertas')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/event-alerts"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<EventAlertsDashboardPage />, 'Dashboard de Alertas')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/eventos/fora-de-area"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<OutOfAreaEventsPage />, 'Fora da Área Permitida')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/eventos/noturnos"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<NightSuspiciousEventsPage />, 'Alertas Noturnos')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/notificacoes"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<IncidentNotificationsPage />, 'Notificações de Incidentes')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/centrais-monitoramento"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="manager">
            {withRouteErrorBoundary(<MonitoringCentersPage />, 'Centrais de Monitoramento')}
          </ProtectedRoute>
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/relatorio-semanal"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<WeeklyReportPage />, 'Relatório Semanal')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/evaluation"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<EvaluationPage />, 'Avaliação de Detecções')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/zones"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<LazyPages.Zones />, 'Zonas')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/recordings"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<RecordingsPage />, 'Gravações')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/playback"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<SyncPlaybackPage />, 'Playback Sincronizado')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/playback/downloads"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<NvrDownloadsPage />, 'Downloads de Gravações')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/playback/downloads/history"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<NvrDownloadHistoryPage />, 'Histórico de Downloads')}
        </ProtectedLayoutRoute>
      }
    />
    <Route path="/nvr-downloads" element={<Navigate to="/playback/downloads" replace />} />
    <Route
      path="/settings"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="manager">
            {withRouteErrorBoundary(<LazyPages.Settings />, 'Configurações')}
          </ProtectedRoute>
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/security"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="manager">
            {withRouteErrorBoundary(<SecurityPage />, 'Segurança')}
          </ProtectedRoute>
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/face-recognition"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<FaceRecognitionPage />, 'Reconhecimento Facial')}
        </ProtectedLayoutRoute>
      }
    />
  </>
);
