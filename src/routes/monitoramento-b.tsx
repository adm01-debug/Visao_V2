import { Route } from 'react-router-dom';
import { withRouteErrorBoundary } from '@/components/withRouteErrorBoundary';
import { LazyPages } from '@/lib/lazyLoad';
import { ProtectedLayoutRoute } from './_interno/ProtectedLayoutRoute';
const EvaluationPage = lazy(() => import('@/pages/EvaluationPage'));
const IncidentNotificationsPage = lazy(() => import('@/pages/IncidentNotificationsPage'));
const MonitoringCentersPage = lazy(() => import('@/pages/MonitoringCentersPage'));
const NightSuspiciousEventsPage = lazy(() => import('@/pages/NightSuspiciousEventsPage'));
const NvrDownloadHistoryPage = lazy(() => import('@/pages/NvrDownloadHistoryPage'));
const NvrDownloadsPage = lazy(() => import('@/pages/NvrDownloadsPage'));
const RecordingsPage = lazy(() => import('@/pages/RecordingsPage'));
const SyncPlaybackPage = lazy(() => import('@/pages/SyncPlaybackPage'));

import { lazy } from 'react';

export const monitoramentoBRoutes = (
  <>
    <Route
      path="/eventos/noturnos"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(
            <NightSuspiciousEventsPage />,
            'Alertas Noturnos'
          )}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/notificacoes"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(
            <IncidentNotificationsPage />,
            'Notificações de Incidentes'
          )}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/centrais-monitoramento"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="manager">
            {withRouteErrorBoundary(
              <MonitoringCentersPage />,
              'Centrais de Monitoramento'
            )}
          </ProtectedRoute>
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/evaluation"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(
            <EvaluationPage />,
            'Avaliação de Detecções'
          )}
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
          {withRouteErrorBoundary(
            <SyncPlaybackPage />,
            'Playback Sincronizado'
          )}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/playback/downloads"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(
            <NvrDownloadsPage />,
            'Downloads de Gravações'
          )}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/playback/downloads/history"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(
            <NvrDownloadHistoryPage />,
            'Histórico de Downloads'
          )}
        </ProtectedLayoutRoute>
      }
    />
  </>
);
