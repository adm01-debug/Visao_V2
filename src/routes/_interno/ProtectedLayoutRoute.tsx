import React, { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';

/**
 * Rota protegida usada por todas as páginas autenticadas.
 * Vive aqui (e não no App.tsx) porque o App agora só compõe as rotas
 * por área — ver docs/plano-execucao-2026-12-25 (E185, decisão D03).
 */
export const ProtectedLayoutRoute = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const redirectTo = useMemo(
    () => `${location.pathname}${location.search}${location.hash}`,
    [location.pathname, location.search, location.hash]
  );

  return (
    <ProtectedRoute redirectTo={redirectTo}>
      <MainLayout>{children}</MainLayout>
    </ProtectedRoute>
  );
};
