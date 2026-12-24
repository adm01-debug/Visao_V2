/**
 * Aviso de sessão prestes a expirar (N-157).
 *
 * Não fecha nada sozinho: o botão "Continuar" renova o prazo e o fechamento
 * acontece no `AuthProvider`, num único lugar. Assim a regra não se espalha.
 */
import { Clock } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { formatIdleCountdown } from '@/lib/auth/sessionIdle';

interface Props {
  open: boolean;
  secondsLeft: number;
  onContinue: () => void;
}

export function SessionIdleWarningDialog({ open, secondsLeft, onContinue }: Props) {
  return (
    <AlertDialog open={open}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" aria-hidden="true" />
            Sessão prestes a expirar
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2">
              <p>
                Você ficou sem interagir. Por segurança, a sessão será encerrada em{' '}
                <span className="font-semibold tabular-nums">
                  {formatIdleCountdown(secondsLeft)}
                </span>
                .
              </p>
              <p className="text-xs text-muted-foreground">
                Qualquer movimento, toque ou tecla também renova o prazo.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={onContinue}>Continuar conectado</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
