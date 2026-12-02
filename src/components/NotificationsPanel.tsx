/**
 * Painel de notificações do sino do cabeçalho.
 *
 * Por que existe: `NotificationBell` era um `<Button>` **sem `onClick`** —
 * mostrava o contador e, ao ser clicado, não fazia nada. O `useNotifications`
 * já expunha `notifications`, `markAsRead`, `markAllAsRead` e
 * `deleteNotification`, e nada na UI chamava essas três.
 *
 * Então o usuário via "7 não lidas" no sino e não tinha como ler nem marcar
 * nenhuma. Em produção, 99,97% dos alertas nunca foram lidos — sem um leitor,
 * não havia como ser diferente.
 *
 * Não cria tabela nem edge: consome o hook que já existia.
 */
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, Trash2, Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { TimeAgo } from '@/components/TimeAgo';
import { useNotifications } from '@/hooks/useNotifications';
import type { Notification, NotificationSeverity } from '@/hooks/useNotifications';

/** Severidade → variante do Badge, para o olho achar o crítico primeiro. */
const VARIANTE_POR_SEVERIDADE: Record<
  NotificationSeverity,
  'default' | 'secondary' | 'destructive' | 'outline'
> = {
  low: 'outline',
  medium: 'secondary',
  high: 'default',
  critical: 'destructive',
};

const ROTULO_POR_SEVERIDADE: Record<NotificationSeverity, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
  critical: 'Crítica',
};

/** Não lidas primeiro; entre iguais, mais recentes primeiro. */
const PESO_SEVERIDADE: Record<NotificationSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

function ItemNotificacao({
  n,
  onLer,
  onExcluir,
}: {
  n: Notification;
  onLer: (id: string) => void;
  onExcluir: (id: string) => void;
}) {
  const naoLida = !n.readAt;
  return (
    <li
      className={`px-3 py-2.5 ${naoLida ? 'bg-accent/40' : ''}`}
      aria-label={`${ROTULO_POR_SEVERIDADE[n.severity] ?? n.severity}: ${n.title}`}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Badge variant={VARIANTE_POR_SEVERIDADE[n.severity] ?? 'outline'} className="shrink-0">
              {ROTULO_POR_SEVERIDADE[n.severity] ?? n.severity}
            </Badge>
            <p className={`truncate text-sm ${naoLida ? 'font-semibold' : 'font-medium'}`}>
              {n.title}
            </p>
          </div>
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.message}</p>
          <TimeAgo date={n.createdAt} className="mt-1 block text-xs text-muted-foreground" />
        </div>
        <div className="flex shrink-0 flex-col gap-1">
          {naoLida && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => onLer(n.id)}
              aria-label={`Marcar como lida: ${n.title}`}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onExcluir(n.id)}
            aria-label={`Excluir notificação: ${n.title}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </li>
  );
}

export function NotificationsPanel() {
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead, deleteNotification } =
    useNotifications();
  const [aberto, setAberto] = useState(false);

  const badgeText = unreadCount > 9 ? '9+' : String(unreadCount);

  // Não lidas primeiro, então crítica antes de baixa, então mais recentes: é a
  // ordem em que o operador precisa ver, não a ordem de chegada.
  const ordenadas = useMemo(
    () =>
      [...notifications].sort((a, b) => {
        const porLeitura = Number(Boolean(a.readAt)) - Number(Boolean(b.readAt));
        if (porLeitura !== 0) return porLeitura;
        const porSeveridade =
          (PESO_SEVERIDADE[a.severity] ?? 9) - (PESO_SEVERIDADE[b.severity] ?? 9);
        if (porSeveridade !== 0) return porSeveridade;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }),
    [notifications]
  );

  const ler = useCallback((id: string) => void markAsRead(id), [markAsRead]);
  const excluir = useCallback((id: string) => void deleteNotification(id), [deleteNotification]);

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <span className="sr-only">
            {unreadCount > 0 ? `Notificações não lidas: ${badgeText}` : 'Notificações'}
          </span>
          <Bell className="h-5 w-5" aria-hidden="true" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-xs text-destructive-foreground"
            >
              {badgeText}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[22rem] p-0">
        <div className="flex items-center justify-between px-3 py-2">
          <p className="text-sm font-semibold">
            Notificações
            {unreadCount > 0 && (
              <span className="ml-1 font-normal text-muted-foreground">
                · {unreadCount} não lida{unreadCount > 1 ? 's' : ''}
              </span>
            )}
          </p>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7"
              onClick={() => void markAllAsRead()}
              aria-label="Marcar todas as notificações como lidas"
            >
              <CheckCheck className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              Marcar todas
            </Button>
          )}
        </div>
        <Separator />

        {loading ? (
          <div className="space-y-2 p-3" aria-busy="true">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : ordenadas.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-3 py-8 text-center">
            <Inbox className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium">Nenhuma notificação</p>
            <p className="text-xs text-muted-foreground">
              Alertas enviados pelos canais configurados aparecem aqui.
            </p>
          </div>
        ) : (
          <ScrollArea className="max-h-80">
            <ul className="divide-y">
              {ordenadas.map((n) => (
                <ItemNotificacao key={n.id} n={n} onLer={ler} onExcluir={excluir} />
              ))}
            </ul>
          </ScrollArea>
        )}

        <Separator />
        <div className="p-2">
          <Button variant="ghost" size="sm" className="w-full" asChild>
            <Link to="/notificacoes" onClick={() => setAberto(false)}>
              Ver todas as notificações
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default NotificationsPanel;
