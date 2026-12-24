import { AlertTriangle, Users, Shield, Activity, Clock, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface TimelineEvent {
  id: string;
  type: 'alert' | 'motion' | 'person' | 'security';
  title: string;
  description: string;
  timestamp: Date;
  thumbnail?: string;
}

interface EventTimelineProps {
  events: TimelineEvent[];
  onEventClick?: (event: TimelineEvent) => void;
}

const eventConfig = {
  alert: {
    icon: AlertTriangle,
    color: 'text-destructive',
    bgColor: 'bg-destructive/20',
    borderColor: 'border-destructive/50',
  },
  motion: {
    icon: Activity,
    color: 'text-warning',
    bgColor: 'bg-warning/20',
    borderColor: 'border-warning/50',
  },
  person: {
    icon: Users,
    color: 'text-primary',
    bgColor: 'bg-primary/20',
    borderColor: 'border-primary/50',
  },
  security: {
    icon: Shield,
    color: 'text-destructive',
    bgColor: 'bg-destructive/20',
    borderColor: 'border-destructive/50',
  },
};

export function EventTimeline({ events = [], onEventClick }: Partial<EventTimelineProps>) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-foreground">Eventos Recentes</h3>
        {/* Era um <button> sem onClick. Agora leva de fato para a lista. */}
        <Link to="/alerts" className="flex items-center gap-1 text-xs text-primary hover:underline">
          Ver todos <ChevronRight className="w-3 h-3" aria-hidden="true" />
        </Link>
      </div>

      {events.length === 0 && (
        // O default era mockTimelineEvents: sem eventos reais, a timeline exibia
        // 3 eventos fabricados ("2 pessoas detectadas", etc.) como se fossem da
        // camera. Agora diz a verdade.
        <p className="py-6 text-center text-sm text-muted-foreground">
          Nenhum evento registrado para esta câmera.
        </p>
      )}

      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />

        {/* Events */}
        <div className="space-y-4">
          {events.map((event, index) => {
            const config = eventConfig[event.type];
            const Icon = config.icon;

            return (
              <div
                key={event.id}
                className={cn('relative pl-10 cursor-pointer group animate-fade-in')}
                style={{ animationDelay: `${index * 0.1}s` }}
                onClick={() => onEventClick?.(event)}
              >
                {/* Timeline dot */}
                <div
                  className={cn(
                    'absolute left-2 w-5 h-5 rounded-full flex items-center justify-center z-10',
                    config.bgColor
                  )}
                >
                  <Icon className={cn('w-3 h-3', config.color)} />
                </div>

                {/* Event card */}
                <div
                  className={cn(
                    'glass-card p-3 border-l-2 transition-all duration-200 group-hover:border-l-primary',
                    config.borderColor
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-foreground group-hover:text-primary transition-colors">
                        {event.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                        {event.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground whitespace-nowrap">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(event.timestamp, { addSuffix: true, locale: ptBR })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
