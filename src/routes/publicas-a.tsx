import { Navigate, Route } from 'react-router-dom';
import { withRouteErrorBoundary } from '@/components/withRouteErrorBoundary';
import { LazyPages } from '@/lib/lazyLoad';
import { ProtectedLayoutRoute } from './_interno/ProtectedLayoutRoute';
const ApiDocsPage = lazy(() => import('@/pages/ApiDocsPage'));
const Auth = lazy(() => import('@/pages/Auth'));
const EvidenceSharePage = lazy(() => import('@/pages/EvidenceSharePage'));
const Index = lazy(() => import('@/pages/Index'));
const PricingPage = lazy(() => import('@/pages/PricingPage'));
// AuthCallback (ver App.tsx)
// ResetPasswordPage (ver App.tsx)

import { lazy } from 'react';

export const publicasARoutes = (
  <>
    <Route
      path="/"
      element={withRouteErrorBoundary(<Index />, 'Início')}
    />
    <Route
      path="/auth"
      element={withRouteErrorBoundary(<Auth />, 'Autenticação')}
    />
    <Route path="/login" element={<Navigate to="/auth" replace />} />
    <Route path="/register" element={<Navigate to="/auth" replace />} />
    <Route path="/persons" element={<Navigate to="/people" replace />} />
    <Route
      path="/vehicles"
      element={<Navigate to="/license-plate" replace />}
    />
    <Route
      path="/auth/callback"
      element={withRouteErrorBoundary(<AuthCallback />, 'Auth Callback')}
    />
    <Route
      path="/reset-password"
      element={withRouteErrorBoundary(
        <ResetPasswordPage />,
        'Redefinir Senha'
      )}
    />
    <Route
      path="/docs/api"
      element={withRouteErrorBoundary(<ApiDocsPage />, 'API Docs')}
    />
    <Route
      path="/precos"
      element={withRouteErrorBoundary(<PricingPage />, 'Preços')}
    />
    <Route
      path="/share/evidence/:token"
      element={withRouteErrorBoundary(
        <EvidenceSharePage />,
        'Cópia compartilhada'
      )}
    />
    <Route path="/pricing" element={<Navigate to="/precos" replace />} />
  </>
);
