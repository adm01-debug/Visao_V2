import { Route } from 'react-router-dom';
import { withRouteErrorBoundary } from '@/components/withRouteErrorBoundary';
import { LazyPages } from '@/lib/lazyLoad';
import { ProtectedLayoutRoute } from './_interno/ProtectedLayoutRoute';
const FaceRecognitionPage = lazy(() => import('@/pages/FaceRecognitionPage'));
const FaceSearchPage = lazy(() => import('@/pages/FaceSearchPage'));
const HeatmapPage = lazy(() => import('@/pages/HeatmapPage'));
const HelpPage = lazy(() => import('@/pages/HelpPage'));
const LicensePlatePage = lazy(() => import('@/pages/LicensePlatePage'));
const MotionMasksPage = lazy(() => import('@/pages/MotionMasksPage'));
const PanicEventsPage = lazy(() => import('@/pages/PanicEventsPage'));
const PeoplePage = lazy(() => import('@/pages/PeoplePage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const ReportsPage = lazy(() => import('@/pages/ReportsPage'));
const SchedulesPage = lazy(() => import('@/pages/SchedulesPage'));
const StreamHealthPage = lazy(() => import('@/pages/StreamHealthPage'));
const TimelapsePage = lazy(() => import('@/pages/TimelapsePage'));

import { lazy } from 'react';

export const analiseARoutes = (
  <>
    <Route
      path="/settings"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="manager">
            {withRouteErrorBoundary(
              <LazyPages.Settings />,
              'Configurações'
            )}
          </ProtectedRoute>
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/face-recognition"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(
            <FaceRecognitionPage />,
            'Reconhecimento Facial'
          )}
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
      path="/timelapse"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<TimelapsePage />, 'Timelapse')}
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
  </>
);
