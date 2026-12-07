import { Users } from 'lucide-react';
import { usePresence } from '@/hooks/usePresence';
import { useAuth } from '@/contexts/AuthContext';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

/**
 * N-191 — quantas pessoas estão com o sistema aberto agora (Presence do
 * Realtime). O detalhamento por nome vive em `/admin/usuarios` só para admins;
 * aqui é só o número, para não expor identidade a operador/viewer.
 */
export function OnlineUsersBadge({ className }: { className?: string }) {
  const { user } = useAuth();
  const { usuarios, conectado } = usePresence(user?.id);

  if (!conectado) return null;

  const rotulo = usuarios.length === 1 ? '1 pessoa online' : `${usuarios.length} pessoas online`;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          aria-label={rotulo}
          aria-live="polite"
          className={cn(
            'hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium',
            'bg-muted/50 text-muted-foreground',
            className
          )}
        >
          <Users className="h-3 w-3" aria-hidden="true" />
          {usuarios.length}
        </span>
      </TooltipTrigger>
      <TooltipContent>{rotulo}</TooltipContent>
    </Tooltip>
  );
}
