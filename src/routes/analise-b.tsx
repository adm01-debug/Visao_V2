import { Route } from 'react-router-dom';
import { withRouteErrorBoundary } from '@/components/withRouteErrorBoundary';
import { LazyPages } from '@/lib/lazyLoad';
import { ProtectedLayoutRoute } from './_interno/ProtectedLayoutRoute';
const AlarmSchemesPage = lazy(() => import('@/pages/AlarmSchemesPage'));
const BandwidthMonitorPage = lazy(() => import('@/pages/BandwidthMonitorPage'));
const BehaviorDetectionPage = lazy(() => import('@/pages/BehaviorDetectionPage'));
const CollabNetworkPage = lazy(() => import('@/pages/CollabNetworkPage'));
const CollaboratorFlowMapPage = lazy(() => import('@/pages/CollaboratorFlowMapPage'));
const CoveragePage = lazy(() => import('@/pages/CoveragePage'));
const JourneyReportsPage = lazy(() => import('@/pages/JourneyReportsPage'));
const LocalAgentsPage = lazy(() => import('@/pages/LocalAgentsPage'));
const MaintenanceConsolePage = lazy(() => import('@/pages/MaintenanceConsolePage'));
const OperationsPage = lazy(() => import('@/pages/OperationsPage'));
const ProductivityDashboardPage = lazy(() => import('@/pages/ProductivityDashboardPage'));
const SitePlanPage = lazy(() => import('@/pages/SitePlanPage'));
const UserManagementPage = lazy(() => import('@/pages/UserManagementPage'));

import { lazy } from 'react';

export const analiseBRoutes = (
  <>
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
      path="/users"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="admin">
            {withRouteErrorBoundary(
              <UserManagementPage />,
              'Gestão de Usuários'
            )}
          </ProtectedRoute>
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/coverage"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="admin">
            {withRouteErrorBoundary(
              <CoveragePage />,
              'Cobertura de Testes'
            )}
          </ProtectedRoute>
        </ProtectedLayoutRoute>
      }
    />
    <Route
      path="/operations"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="admin">
            {withRouteErrorBoundary(<OperationsPage />, 'Operações')}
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
      path="/planta-baixa"
      element={
        <ProtectedLayoutRoute>
          <ProtectedRoute minRole="operator">
            {withRouteErrorBoundary(<SitePlanPage />, 'Planta Baixa')}
          </ProtectedRoute>
        </ProtectedLayoutRoute>
      }
    />
  </>
);
