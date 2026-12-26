import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { E2E_HARNESS_ENABLED } from './_interno/flags';
import { withRouteErrorBoundary } from '@/components/withRouteErrorBoundary';

const AcessoNegado = lazy(() => import('@/pages/AcessoNegado'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const LivePreviewHarnessPage = E2E_HARNESS_ENABLED
  ? lazy(() => import('@/pages/dev/LivePreviewHarnessPage'))
  : null;
const PtzCalibrationHarnessPage = E2E_HARNESS_ENABLED
  ? lazy(() => import('@/pages/dev/PtzCalibrationHarnessPage'))
  : null;

export const publicasBRoutes = (
  <>
    <Route path="/cameras/novo" element={<Navigate to="/cameras?novo=1" replace />} />
    <Route path="/cameras/:id" element={<Navigate to="status" replace />} />
    <Route path="/frota" element={<Navigate to="/cameras/frota" replace />} />
    <Route path="/favoritos" element={<Navigate to="/visualizacoes" replace />} />
    <Route path="/nvr-downloads" element={<Navigate to="/playback/downloads" replace />} />
    <Route path="/face-search" element={<Navigate to="/busca-de-faces" replace />} />
    <Route path="/maintenance" element={<Navigate to="/manutencao" replace />} />
    <Route path="/alarm-schemes" element={<Navigate to="/esquemas-de-alarme" replace />} />
    {LivePreviewHarnessPage && (
      <Route
        path="/__test/live-preview"
        element={withRouteErrorBoundary(<LivePreviewHarnessPage />, 'Live Preview Harness')}
      />
    )}
    {PtzCalibrationHarnessPage && (
      <Route
        path="/__test/ptz-calibration"
        element={withRouteErrorBoundary(<PtzCalibrationHarnessPage />, 'PTZ Calibration Harness')}
      />
    )}
    <Route
      path="/acesso-negado"
      element={withRouteErrorBoundary(<AcessoNegado />, 'Acesso Negado')}
    />
    <Route path="*" element={<NotFound />} />
  </>
);
