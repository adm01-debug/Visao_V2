import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { MainLayout } from '@/components/layout/MainLayout';
import { PanicButton } from '@/components/PanicButton';
import { FeedbackWidget } from '@/components/FeedbackWidget';
import { SplashScreen } from '@/components/LoadingSpinner';

const PageLoader = React.forwardRef<HTMLDivElement>(function PageLoader(_props, _ref) {
  return <SplashScreen />;
});
PageLoader.displayName = 'PageLoader';

/**
 * Rota protegida usada por todas as páginas autenticadas.
 * Vive aqui (e não no App.tsx) porque o App agora só compõe as rotas
 * por área — ver docs/plano-execucao-2026-12-25 (E185, decisão D03).
 */
export const ProtectedLayoutRoute = ({ children }: { children: React.ReactNode }) => {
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
