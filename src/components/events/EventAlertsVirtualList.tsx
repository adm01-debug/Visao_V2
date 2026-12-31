import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';

export type AlertSeverity = 'low' | 'medium' | 'high' | 'critical';
export type AlertStatus = 'open' | 'acknowledged' | 'resolved' | 'dismissed';

export interface EventAlertListItem {
  id: string;
  title: string;
  severity: AlertSeverity;
  status: AlertStatus;
  triggered_at: string;
  camera: { name: string } | null;
  event: { event_type: string } | null;
}

const SEVERITY_LABEL: Record<AlertSeverity, string> = {
  critical: 'Crítico',
  high: 'Alto',
  medium: 'Médio',
  low: 'Baixo',
};

const SEVERITY_TONE: Record<AlertSeverity, string> = {
  critical: 'bg-destructive text-destructive-foreground',
  high: 'bg-warning text-warning-foreground',
  medium: 'bg-primary/80 text-primary-foreground',
  low: 'bg-muted text-muted-foreground',
};

const STATUS_LABEL: Record<AlertStatus, string> = {
  open: 'Aberto',
  acknowledged: 'Em tratativa',
  resolved: 'Resolvido',
  dismissed: 'Descartado',
};

const ROW_HEIGHT = 68;

interface Props {
  alerts: EventAlertListItem[];
  onSelect: (alert: EventAlertListItem) => void;
}

/**
 * Lista de alertas recentes com virtualizacao: so as linhas visiveis (mais uma
 * folga) entram no DOM. Antes, 500 alertas viravam 500 botoes na tela.
 */
export function EventAlertsVirtualList({ alerts, onSelect }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line react-hooks/incompatible-library -- useVirtualizer do @tanstack/react-virtual nao e analisavel pelo React Compiler; o uso aqui e o padrao da lib
  const virtualizer = useVirtualizer({
    count: alerts.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 6,
  });

  return (
    <div
      ref={scrollRef}
      className="h-80 overflow-y-auto pr-3"
      role="list"
      aria-label={`Alertas recentes, ${alerts.length} no total`}
    >
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative', width: '100%' }}>
        {virtualizer.getVirtualItems().map((item) => {
          const a = alerts[item.index];
          if (!a) return null;
          return (
            <div
              key={a.id}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: item.size,
                transform: `translateY(${item.start}px)`,
                paddingBottom: 8,
              }}
            >
              <button
                type="button"
                role="listitem"
                onClick={() => onSelect(a)}
                aria-label={`${a.title}, ${SEVERITY_LABEL[a.severity]}, ${item.index + 1} de ${alerts.length}`}
                className="h-full w-full text-left rounded-md border border-border p-3 hover:bg-accent/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{a.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {a.camera?.name ?? '—'} · {a.event?.event_type ?? 'evento'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge className={SEVERITY_TONE[a.severity]}>
                      {SEVERITY_LABEL[a.severity]}
                    </Badge>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {STATUS_LABEL[a.status]} ·{' '}
                      {format(new Date(a.triggered_at), 'dd/MM HH:mm', { locale: ptBR })}
                    </p>
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
