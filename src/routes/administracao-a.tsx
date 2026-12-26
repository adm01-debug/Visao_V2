import { Route } from 'react-router-dom';
import { withRouteErrorBoundary } from '@/components/withRouteErrorBoundary';
import { LazyPages } from '@/lib/lazyLoad';
import { ProtectedLayoutRoute } from './_interno/ProtectedLayoutRoute';
const AutomationRulesPage = lazy(() => import('@/pages/AutomationRulesPage'));
const NotificationSettingsPage = lazy(() => import('@/pages/NotificationSettingsPage'));
const PPEPage = lazy(() => import('@/pages/PPEPage'));
const RecognitionAnalyticsPage = lazy(() => import('@/pages/RecognitionAnalyticsPage'));
const RecognitionLogsPage = lazy(() => import('@/pages/RecognitionLogsPage'));
const SecurityPage = lazy(() => import('@/pages/SecurityPage'));
const StreamAlertThresholdsPage = lazy(() => import('@/pages/StreamAlertThresholdsPage'));
const StreamSettingsPage = lazy(() => import('@/pages/StreamSettingsPage'));
const TelegramSettingsPage = lazy(() => import('@/pages/TelegramSettingsPage'));
const WeeklyReportPage = lazy(() => import('@/pages/WeeklyReportPage'));

import { lazy } from 'react';

export const administracaoARoutes = (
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
      path="/relatorio-semanal"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(
            <WeeklyReportPage />,
            'Relatório Semanal'
          )}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/analytics"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<LazyPages.Analytics />, 'Analytics')}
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
      path="/ppe"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<PPEPage />, 'EPI')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/recognition-logs"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(
            <RecognitionLogsPage />,
            'Logs de Reconhecimento'
          )}
        </ProtectedLayoutRoute>
      }
    />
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
  </>
);
