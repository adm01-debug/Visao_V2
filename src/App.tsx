import React, { Suspense, lazy, forwardRef } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from '@/components/ui/toaster';
import { InstallBanner } from '@/components/InstallBanner';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { NotificationProvider } from '@/contexts/NotificationContext';
import { SkeletonToggleProvider } from '@/contexts/SkeletonToggleContext';
import { SkeletonToggleButton } from '@/components/dev/SkeletonToggleButton';
import { SkeletonFailureToggleButton } from '@/components/dev/SkeletonFailureToggleButton';
import { MobileMenuChecklist } from '@/components/dev/MobileMenuChecklist';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SplashScreen } from '@/components/LoadingSpinner';
import { MainLayout } from '@/components/layout/MainLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { PanicButton } from '@/components/PanicButton';
import { FeedbackWidget } from '@/components/FeedbackWidget';
import { TraceIdManager } from '@/components/TraceIdManager';
import { HistoryProvider } from '@/contexts/HistoryContext';
import { FilterPersistenceProvider } from '@/providers/FilterPersistenceProvider';
import { DynamicTitleManager } from '@/components/DynamicTitleManager';

import {
  publicasRoutes,
  monitoramentoRoutes,
  analiseRoutes,
  administracaoRoutes,
} from '@/routes';
import { withRouteErrorBoundary } from '@/components/withRouteErrorBoundary';
import { NavigationProgress } from '@/components/ui/NavigationProgress';
import { IdleRoutePrefetcher } from '@/components/IdleRoutePrefetcher';
import { CronStaleWatcher } from '@/components/admin/CronStaleWatcher';
import { SessionIdleGuard } from '@/components/SessionIdleGuard';
import { errorReporter } from '@/lib/errorReporter';

// Install global error monitoring
errorReporter.installGlobalHandlers();

// DEV-only CLS debug badge (tree-shaken in prod via the env guard below)
const CLSBadge = import.meta.env.DEV
  ? lazy(() => import('@/components/debug/CLSBadge').then((m) => ({ default: m.CLSBadge })))
  : null;
const CLSShiftOverlay = import.meta.env.DEV
  ? lazy(() =>
      import('@/components/debug/CLSShiftOverlay').then((m) => ({ default: m.CLSShiftOverlay }))
    )
  : null;

// Lazy loaded pages
const Index = lazy(() => import('@/pages/Index'));
// Rotas com simulacao de falha de chunk (visao:skeleton-fail) e skeleton
// branded: LazyPages ja embrulha o import com shouldSimulateSkeletonFailure.
import { LazyPages } from '@/lib/lazyLoad';
const Auth = lazy(() => import('@/pages/Auth'));
const ApiDocsPage = lazy(() => import('@/pages/ApiDocsPage'));
const PricingPage = lazy(() => import('@/pages/PricingPage'));
const NvrsPage = lazy(() => import('@/pages/NvrsPage'));
const NvrDetailPage = lazy(() => import('@/pages/NvrDetailPage'));
const CameraStatusPage = lazy(() => import('@/pages/CameraStatusPage'));
const CameraFleetHealthPage = lazy(() => import('@/pages/CameraFleetHealthPage'));
const RecordingsPage = lazy(() => import('@/pages/RecordingsPage'));
const SyncPlaybackPage = lazy(() => import('@/pages/SyncPlaybackPage'));
const NvrDownloadsPage = lazy(() => import('@/pages/NvrDownloadsPage'));
const NvrDownloadHistoryPage = lazy(() => import('@/pages/NvrDownloadHistoryPage'));
const SecurityPage = lazy(() => import('@/pages/SecurityPage'));
const ApiUsageDashboardPage = lazy(() => import('@/pages/ApiUsageDashboardPage'));
const CspReportsDashboardPage = lazy(() => import('@/pages/CspReportsDashboardPage'));
const FaceRecognitionPage = lazy(() => import('@/pages/FaceRecognitionPage'));
// Onda 197: busca retroativa no histórico facial (paridade SIM Next).
const FaceSearchPage = lazy(() => import('@/pages/FaceSearchPage'));
const LicensePlatePage = lazy(() => import('@/pages/LicensePlatePage'));
const HeatmapPage = lazy(() => import('@/pages/HeatmapPage'));
const ReportsPage = lazy(() => import('@/pages/ReportsPage'));
const PPEPage = lazy(() => import('@/pages/PPEPage'));
const PeoplePage = lazy(() => import('@/pages/PeoplePage'));
const RecognitionLogsPage = lazy(() => import('@/pages/RecognitionLogsPage'));
const RecognitionAnalyticsPage = lazy(() => import('@/pages/RecognitionAnalyticsPage'));
const StreamSettingsPage = lazy(() => import('@/pages/StreamSettingsPage'));
const TelegramSettingsPage = lazy(() => import('@/pages/TelegramSettingsPage'));
const NotificationSettingsPage = lazy(() => import('@/pages/NotificationSettingsPage'));
const StreamAlertThresholdsPage = lazy(() => import('@/pages/StreamAlertThresholdsPage'));
const AutomationRulesPage = lazy(() => import('@/pages/AutomationRulesPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const HelpPage = lazy(() => import('@/pages/HelpPage'));
const PanicEventsPage = lazy(() => import('@/pages/PanicEventsPage'));
const ProductivityDashboardPage = lazy(() => import('@/pages/ProductivityDashboardPage'));
const BehaviorDetectionPage = lazy(() => import('@/pages/BehaviorDetectionPage'));
const JourneyReportsPage = lazy(() => import('@/pages/JourneyReportsPage'));
const CollaboratorFlowMapPage = lazy(() => import('@/pages/CollaboratorFlowMapPage'));
const GoalsAlertsPage = lazy(() => import('@/pages/GoalsAlertsPage'));
const UserManagementPage = lazy(() => import('@/pages/UserManagementPage'));
const AdminFeedbackPage = lazy(() => import('@/pages/AdminFeedbackPage'));
const CoveragePage = lazy(() => import('@/pages/CoveragePage'));
const OperationsPage = lazy(() => import('@/pages/OperationsPage'));
const TestModePage = lazy(() => import('@/pages/TestModePage'));
const LocalAgentsPage = lazy(() => import('@/pages/LocalAgentsPage'));
const CollabNetworkPage = lazy(() => import('@/pages/CollabNetworkPage'));
const MaintenanceConsolePage = lazy(() => import('@/pages/MaintenanceConsolePage'));
const AlarmSchemesPage = lazy(() => import('@/pages/AlarmSchemesPage'));
const FavoriteViewsPage = lazy(() => import('@/pages/FavoriteViewsPage'));
const DetachedMonitorPage = lazy(() => import('@/pages/DetachedMonitorPage'));
const DeviceRegistrationsPage = lazy(() => import('@/pages/DeviceRegistrationsPage'));
const EvidenceExportsPage = lazy(() => import('@/pages/EvidenceExportsPage'));
const EvidenceSharePage = lazy(() => import('@/pages/EvidenceSharePage'));
const AttestationConferencePage = lazy(() => import('@/pages/AttestationConferencePage'));
const SitePlanPage = lazy(() => import('@/pages/SitePlanPage'));

const CLSReportPage = lazy(() => import('@/pages/CLSReportPage'));
const LoadingStatesChecklistPage = lazy(() => import('@/pages/LoadingStatesChecklistPage'));
const AlertsTimelinePage = lazy(() => import('@/pages/AlertsTimelinePage'));
const EvaluationPage = lazy(() => import('@/pages/EvaluationPage'));
const EventAlertsDashboardPage = lazy(() => import('@/pages/EventAlertsDashboardPage'));
const OutOfAreaEventsPage = lazy(() => import('@/pages/OutOfAreaEventsPage'));
const NightSuspiciousEventsPage = lazy(() => import('@/pages/NightSuspiciousEventsPage'));
const IncidentNotificationsPage = lazy(() => import('@/pages/IncidentNotificationsPage'));
const MonitoringCentersPage = lazy(() => import('@/pages/MonitoringCentersPage'));
const WeeklyReportPage = lazy(() => import('@/pages/WeeklyReportPage'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const AcessoNegado = lazy(() => import('@/pages/AcessoNegado'));
const AuthCallback = lazy(() => import('./pages/AuthCallback'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const SchedulesPage = lazy(() => import('@/pages/SchedulesPage'));
const TimelapsePage = lazy(() => import('@/pages/TimelapsePage'));
const MotionMasksPage = lazy(() => import('@/pages/MotionMasksPage'));
const StreamHealthPage = lazy(() => import('@/pages/StreamHealthPage'));
const BandwidthMonitorPage = lazy(() => import('@/pages/BandwidthMonitorPage'));
// Harnesses de teste (invoke mockado, sem tráfego real). Existem no dev server
// e, só quando o build é feito com VITE_E2E_HARNESS=true, no build que o CI de
// E2E serve via `vite preview`. O build de deploy não define a variável, então
// o Vite elimina os imports e as rotas /__test/* não existem em produção.
// N-167: telas de diagnostico nao sao expostas no build de producao.
const DEV_ROUTES_ENABLED = import.meta.env.DEV || import.meta.env.VITE_DEV_ROUTES === 'true';
const E2E_HARNESS_ENABLED = import.meta.env.DEV || import.meta.env.VITE_E2E_HARNESS === 'true';
const LivePreviewHarnessPage = E2E_HARNESS_ENABLED
  ? lazy(() => import('@/pages/dev/LivePreviewHarnessPage'))
  : null;
const PtzCalibrationHarnessPage = E2E_HARNESS_ENABLED
  ? lazy(() => import('@/pages/dev/PtzCalibrationHarnessPage'))
  : null;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 3,
      retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
      refetchOnWindowFocus: false,
    },
  },
});

const PageLoader = React.forwardRef<HTMLDivElement>(function PageLoader(_props, _ref) {
  return <SplashScreen />;
});
PageLoader.displayName = 'PageLoader';

// Layout wrapper para rotas protegidas com MainLayout
const ProtectedLayoutRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // O PanicButton precisa ficar FORA do MainLayout: o PageTransition aplica
  // `filter: blur()`, que cria containing block para `position: fixed`. Dentro
  // da area com scroll, o botao de emergencia era ancorado no bloco de conteudo
  // e saia da tela ao rolar.
  return (
    <>
      <MainLayout>{children}</MainLayout>
      <PanicButton />
      {/* N-242: feedback do usuario, fora do MainLayout pelo mesmo motivo do
          PanicButton (`filter` do PageTransition quebra `position: fixed`). */}
      <FeedbackWidget />
    </>
  );
};

// VISÃO App Component
const App = forwardRef<HTMLDivElement>(function App(_props, _ref) {
  return (
    <ErrorBoundary>
      <HelmetProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <SkeletonToggleProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <SkeletonToggleButton />
                <SkeletonFailureToggleButton />
                <MobileMenuChecklist />
                {/* Confirmacao compartilhada dos filtros (useManagedFilters).
                    Sem este provider o hook cai no fallback que executa a acao
                    direto, sem dialogo: o "Limpar filtros" nunca confirmava. */}
                <BrowserRouter>
                  <FilterPersistenceProvider>
                    <AuthProvider>
                      <HistoryProvider>
                        <TraceIdManager />
                        <NotificationProvider>
                          <DynamicTitleManager />
                          <NavigationProgress />
                          <IdleRoutePrefetcher />
                          <CronStaleWatcher />
                          <SessionIdleGuard />
                          <Suspense fallback={<PageLoader />}>
                            <Routes>
                              {publicasRoutes}
                              {monitoramentoRoutes}
                              {analiseRoutes}
                              {administracaoRoutes}
                            </Routes>
                          </Suspense>
                        </NotificationProvider>
                      </HistoryProvider>
                    </AuthProvider>
                  </FilterPersistenceProvider>
                </BrowserRouter>
                {CLSBadge && (
                  <Suspense fallback={null}>
                    <CLSBadge />
                  </Suspense>
                )}
                {CLSShiftOverlay && (
                  <Suspense fallback={null}>
                    <CLSShiftOverlay />
                  </Suspense>
                )}
                {/* N-215 — convite de instalação do PWA; só aparece quando o
                    navegador de fato permite instalar. */}
                <InstallBanner />
              </TooltipProvider>
            </SkeletonToggleProvider>
          </ThemeProvider>
        </QueryClientProvider>
      </HelmetProvider>
    </ErrorBoundary>
  );
});

export default App;
