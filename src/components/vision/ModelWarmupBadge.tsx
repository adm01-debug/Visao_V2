/**
 * Badge do estagio de warmup do modelo (N-113).
 *
 * Existe para a tela nunca sugerir "nada detectado" enquanto o modelo ainda
 * esta baixando/carregando. Recebe o estado cru para poder ser usada em
 * qualquer hook de deteccao.
 */

import { CheckCircle2, Loader2, AlertTriangle, CircleDashed } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { classeWarmup, rotuloWarmup } from '@/lib/vision/warmup';
import type { WarmupStatus } from '@/lib/vision/warmup';

interface ModelWarmupBadgeProps {
  status: WarmupStatus;
  erro?: string | null;
  className?: string;
  title?: string;
}

export function ModelWarmupBadge({ status, erro, className, title }: ModelWarmupBadgeProps) {
  const Icone =
    status === 'ready'
      ? CheckCircle2
      : status === 'warming'
        ? Loader2
        : status === 'error'
          ? AlertTriangle
          : CircleDashed;

  return (
    <Badge
      variant="outline"
      className={cn('gap-1.5 text-xs font-medium', classeWarmup(status), className)}
      title={title ?? (status === 'error' && erro ? erro : rotuloWarmup(status))}
      aria-live="polite"
    >
      <Icone className={cn('h-3.5 w-3.5', status === 'warming' && 'animate-spin')} aria-hidden />
      {rotuloWarmup(status)}
    </Badge>
  );
}
