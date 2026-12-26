import React, { Suspense, lazy, forwardRef } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from '@/components/ui/toaster';
import { InstallBanner } from '@/components/InstallBanner';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { NotificationProvider } from '@/contexts/NotificationContext';
import { SkeletonToggleProvider } from '@/contexts/SkeletonToggleContext';
import { SkeletonToggleButton } from '@/components/dev/SkeletonToggleButton';
import { SkeletonFailureToggleButton } from '@/components/dev/SkeletonFailureToggleButton';
import { MobileMenuChecklist } from '@/components/dev/MobileMenuChecklist';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SplashScreen } from '@/components/LoadingSpinner';
import { TraceIdManager } from '@/components/TraceIdManager';
import { HistoryProvider } from '@/contexts/HistoryContext';
import { FilterPersistenceProvider } from '@/providers/FilterPersistenceProvider';
import { DynamicTitleManager } from '@/components/DynamicTitleManager';

import { publicasRoutes, monitoramentoRoutes, analiseRoutes, administracaoRoutes } from '@/routes';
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

// E185/D03: `ProtectedLayoutRoute` mora em `@/routes` (usado pelas rotas por área).
// O `PageLoader` fica exportado desta mesma origem para nao duplicar o splash.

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
