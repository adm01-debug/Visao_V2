import { Route } from 'react-router-dom';
import { withRouteErrorBoundary } from '@/components/withRouteErrorBoundary';
import { LazyPages } from '@/lib/lazyLoad';
import { ProtectedLayoutRoute } from './_interno/ProtectedLayoutRoute';
const AlertsTimelinePage = lazy(() => import('@/pages/AlertsTimelinePage'));
const CameraFleetHealthPage = lazy(() => import('@/pages/CameraFleetHealthPage'));
const CameraStatusPage = lazy(() => import('@/pages/CameraStatusPage'));
const DetachedMonitorPage = lazy(() => import('@/pages/DetachedMonitorPage'));
const DeviceRegistrationsPage = lazy(() => import('@/pages/DeviceRegistrationsPage'));
const EventAlertsDashboardPage = lazy(() => import('@/pages/EventAlertsDashboardPage'));
const FavoriteViewsPage = lazy(() => import('@/pages/FavoriteViewsPage'));
const OutOfAreaEventsPage = lazy(() => import('@/pages/OutOfAreaEventsPage'));

import { lazy } from 'react';

export const monitoramentoARoutes = (
  <>
    <Route
      path="/cameras"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<LazyPages.Cameras />, 'Câmeras')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/cameras/:id/status"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(
            <CameraStatusPage />,
            'Status da Câmera'
          )}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/cameras/frota"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(
            <CameraFleetHealthPage />,
            'Painel da Frota'
          )}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/visualizacoes"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(
            <FavoriteViewsPage />,
            'Visualizações Favoritas'
          )}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/dispositivos"
      element={
        <ProtectedRoute>
          {withRouteErrorBoundary(
            <DeviceRegistrationsPage />,
            'Conexão por Registro'
          )}
        </ProtectedRoute>
      }
    />
    <Route
      path="/monitor/:cameraId"
      element={
        <ProtectedRoute>
          {withRouteErrorBoundary(
            <DetachedMonitorPage />,
            'Monitor Destacado'
          )}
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
          {withRouteErrorBoundary(
            <AlertsTimelinePage />,
            'Timeline de Alertas'
          )}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/event-alerts"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(
            <EventAlertsDashboardPage />,
            'Dashboard de Alertas'
          )}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/eventos/fora-de-area"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(
            <OutOfAreaEventsPage />,
            'Fora da Área Permitida'
          )}
        </ProtectedLayoutRoute>
      }
    />
  </>
);
