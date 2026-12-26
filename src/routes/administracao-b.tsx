import { Route } from 'react-router-dom';
import { withRouteErrorBoundary } from '@/components/withRouteErrorBoundary';
import { LazyPages } from '@/lib/lazyLoad';
import { ProtectedLayoutRoute } from './_interno/ProtectedLayoutRoute';
const AdminFeedbackPage = lazy(() => import('@/pages/AdminFeedbackPage'));
const ApiUsageDashboardPage = lazy(() => import('@/pages/ApiUsageDashboardPage'));
const AttestationConferencePage = lazy(() => import('@/pages/AttestationConferencePage'));
const CLSReportPage = lazy(() => import('@/pages/CLSReportPage'));
const CspReportsDashboardPage = lazy(() => import('@/pages/CspReportsDashboardPage'));
const EvidenceExportsPage = lazy(() => import('@/pages/EvidenceExportsPage'));
const GoalsAlertsPage = lazy(() => import('@/pages/GoalsAlertsPage'));
const LoadingStatesChecklistPage = lazy(() => import('@/pages/LoadingStatesChecklistPage'));
const NvrDetailPage = lazy(() => import('@/pages/NvrDetailPage'));
const NvrsPage = lazy(() => import('@/pages/NvrsPage'));
const TestModePage = lazy(() => import('@/pages/TestModePage'));

import { lazy } from 'react';

export const administracaoBRoutes = (
  <>
    <Route
      path="/goals-alerts"
      element={
        <ProtectedLayoutRoute>
          {withRouteErrorBoundary(<GoalsAlertsPage />, 'Metas e Alertas')}
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/admin/feedback"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="admin">
            {withRouteErrorBoundary(<AdminFeedbackPage />, 'Feedback')}
          </ProtectedRoute>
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
  </>
);
