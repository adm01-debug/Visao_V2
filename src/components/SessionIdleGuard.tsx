import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useIdleTimeout } from '@/hooks/useIdleTimeout';
import { SessionIdleWarningDialog } from '@/components/SessionIdleWarningDialog';

/**
 * Guarda de sessão por inatividade (N-157). Fica montado fora das rotas
 * (em `App.tsx`) porque a regra vale para o sistema inteiro, não por tela:
 * um posto de vigilância esquecido aberto não pode ficar logado para sempre.
 */
export function SessionIdleGuard() {
  const { user, signOut, idleTimeoutMinutes, idleExpiredAt } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const { warning, expired, secondsLeft, keepAlive } = useIdleTimeout({
    enabled: Boolean(user) && idleTimeoutMinutes > 0,
    timeoutMinutes: idleTimeoutMinutes,
  });

  useEffect(() => {
    if (!expired) return;
    void signOut('idle');
  }, [expired, signOut]);

  useEffect(() => {
    if (!idleExpiredAt || user) return;
    if (location.pathname === '/auth') return;
    toast.info('Sessão encerrada por inatividade. Entre novamente.', {
      id: 'session-idle-expired',
    });
    navigate('/auth', { replace: true });
  }, [idleExpiredAt, user, navigate, location.pathname]);

  return (
    <SessionIdleWarningDialog
      open={warning && Boolean(user)}
      secondsLeft={secondsLeft}
      onContinue={keepAlive}
    />
  );
}

export default SessionIdleGuard;
