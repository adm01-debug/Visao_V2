import { logger } from '@/lib/logger';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { DbAlert } from './useAlerts';
import { playAlertSound, playCriticalAlertSound } from '@/lib/alertSounds';
import {
  showBrowserNotification,
  getBrowserNotificationsEnabled,
  getNotificationPermission,
} from '@/lib/browserNotifications';

const alertTypeLabels: Record<string, string> = {
  security: 'Segurança',
  safety: 'EPI/Segurança',
  operations: 'Operações',
  access: 'Acesso',
  analytics: 'Analytics',
};

const severityLabels: Record<string, string> = {
  low: 'Baixo',
  medium: 'Médio',
  high: 'Alto',
  critical: 'Crítico',
};

interface UseRealtimeAlertsOptions {
  onNewAlert: (alert: DbAlert) => void;
  onAlertUpdated: (alert: DbAlert) => void;
  onAlertDeleted: (alertId: string) => void;
  enabled?: boolean;
  /**
   * Quando informado, o hook acumula em `alerts` apenas os alertas recebidos ao
   * vivo cuja severidade esteja na lista. Sem este filtro o acumulo continua
   * acontecendo para todas as severidades.
   */
  severity?: string[];
  /** Teto do acumulo em memoria, para nao crescer sem limite numa tela aberta. */
  maxAlerts?: number;
}

interface UseRealtimeAlertsResult {
  /** Alertas recebidos ao vivo desde que o hook montou, mais recentes primeiro. */
  alerts: DbAlert[];
  /** true enquanto o canal realtime estiver inscrito e sem erro. */
  isConnected: boolean;
}

const SEVERITY_FILTER_VAZIO: string[] = [];

/**
 * Contador em escopo de modulo: `Date.now()` sozinho repete o nome do canal
 * quando o hook remonta no mesmo milissegundo (StrictMode). Nesse caso
 * `supabase.channel()` devolve o canal ja inscrito e o `.on()` seguinte
 * estoura com "cannot add postgres_changes callbacks ... after subscribe()".
 */
let channelSeq = 0;

export function useRealtimeAlerts({
  onNewAlert,
  onAlertUpdated,
  onAlertDeleted,
  enabled = true,
  severity = SEVERITY_FILTER_VAZIO,
  maxAlerts = 50,
}: UseRealtimeAlertsOptions): UseRealtimeAlertsResult {
  const [alerts, setAlerts] = useState<DbAlert[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setIsConnected(false);
      return;
    }

    const channel = supabase
      .channel(`alerts-realtime-${++channelSeq}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'alerts',
        },
        (payload) => {
          const newAlert = payload.new as DbAlert;
          logger.debug('New alert received:', newAlert);

          setAlerts((prev) =>
            prev.some((a) => a.id === newAlert.id) ? prev : [newAlert, ...prev].slice(0, maxAlerts)
          );

          // Show toast notification
          const typeLabel = alertTypeLabels[newAlert.type] || newAlert.type;
          const severityLabel = severityLabels[newAlert.severity] || newAlert.severity;

          // Play sound based on severity
          if (newAlert.severity === 'critical') {
            playCriticalAlertSound();
            toast.error(`🚨 ALERTA CRÍTICO: ${newAlert.message}`, {
              description: `${newAlert.camera_name} • ${typeLabel}`,
              duration: 10000,
            });
          } else if (newAlert.severity === 'high') {
            playAlertSound('high');
            toast.warning(`⚠️ ${newAlert.message}`, {
              description: `${newAlert.camera_name} • ${typeLabel}`,
              duration: 7000,
            });
          } else {
            playAlertSound(newAlert.severity as 'low' | 'medium');
            toast.info(`${newAlert.message}`, {
              description: `${newAlert.camera_name} • ${typeLabel} • ${severityLabel}`,
              duration: 5000,
            });
          }

          // Show browser push notification if enabled and permission granted
          if (getBrowserNotificationsEnabled() && getNotificationPermission() === 'granted') {
            const isCritical = newAlert.severity === 'critical' || newAlert.severity === 'high';
            showBrowserNotification({
              title: isCritical ? `🚨 ${typeLabel.toUpperCase()}` : typeLabel,
              body: `${newAlert.message}
📍 ${newAlert.camera_name}`,
              tag: newAlert.id,
              requireInteraction: newAlert.severity === 'critical',
              onClick: () => {
                window.focus();
              },
            });
          }

          onNewAlert(newAlert);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'alerts',
        },
        (payload) => {
          const updatedAlert = payload.new as DbAlert;
          logger.debug('Alert updated:', updatedAlert);
          setAlerts((prev) =>
            prev.some((a) => a.id === updatedAlert.id)
              ? prev.map((a) => (a.id === updatedAlert.id ? updatedAlert : a))
              : prev
          );
          onAlertUpdated(updatedAlert);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'alerts',
        },
        (payload) => {
          const deletedId = payload.old.id as string;
          logger.debug('Alert deleted:', deletedId);
          setAlerts((prev) => prev.filter((a) => a.id !== deletedId));
          onAlertDeleted(deletedId);
        }
      )
      .subscribe((status) => {
        logger.debug('Realtime subscription status:', status);
        setIsConnected(status === 'SUBSCRIBED');
      });

    return () => {
      logger.debug('Unsubscribing from alerts realtime');
      setIsConnected(false);
      supabase.removeChannel(channel);
    };
    // `severity` fica fora de proposito: o callback recebe tudo e o filtro e
    // aplicado no acumulo exposto (ver comentario no return).
  }, [enabled, onNewAlert, onAlertUpdated, onAlertDeleted, maxAlerts]);

  // O filtro de severidade vale para o acumulo exposto; o callback continua
  // recebendo tudo, porque quem ja consumia o hook depende disso.
  const alertasFiltrados =
    severity.length === 0 ? alerts : alerts.filter((a) => severity.includes(a.severity));

  return { alerts: alertasFiltrados, isConnected };
}
