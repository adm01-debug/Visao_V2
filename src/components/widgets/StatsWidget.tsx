import React from 'react';
import { Camera, AlertTriangle, Users, Shield } from 'lucide-react';
import { useCameras } from '@/hooks/useCameras';
import { useAlerts } from '@/hooks/useAlerts';
import { usePeopleCountFromAnalyses } from '@/hooks/usePeopleCountFromAnalyses';
import { cn } from '@/lib/utils';
import { cameraNoAr } from '@/lib/cameraStatus';

export function StatsWidget() {
  const { cameras, loading: camerasLoading } = useCameras();
  const { alerts, unreadCount, semDados, loading: alertsLoading } = useAlerts();
  const { totalPeople, loading: peopleLoading } = usePeopleCountFromAnalyses();

  const stats = React.useMemo(() => {
    const onlineCameras = cameras?.filter((c) => cameraNoAr(c.status)).length || 0;
    const totalCameras = cameras?.length || 0;
    const criticalAlerts =
      alerts?.filter((a) => a.severity === 'critical' || a.severity === 'high').length || 0;

    return [
      {
        label: 'Câmeras Online',
        value: `${onlineCameras}/${totalCameras}`,
        icon: Camera,
        color: 'text-success',
        bg: 'bg-success/10',
      },
      {
        label: 'Alertas Ativos',
        value: semDados ? '—' : unreadCount,
        icon: AlertTriangle,
        color: unreadCount > 0 ? 'text-destructive' : 'text-muted-foreground',
        bg: unreadCount > 0 ? 'bg-destructive/10' : 'bg-muted',
      },
      {
        label: 'Pessoas (24h)',
        value: totalPeople ?? 0,
        icon: Users,
        color: 'text-primary',
        bg: 'bg-primary/10',
      },
      {
        label: 'Alertas Críticos',
        value: semDados ? '—' : criticalAlerts,
        icon: Shield,
        color: criticalAlerts > 0 ? 'text-warning' : 'text-muted-foreground',
        bg: criticalAlerts > 0 ? 'bg-warning/10' : 'bg-muted',
      },
    ];
  }, [cameras, alerts, unreadCount, semDados, totalPeople]);

  if (camerasLoading || alertsLoading || peopleLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 h-full">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="animate-pulse bg-muted rounded-lg h-20" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 h-full">
      {stats.map((stat, index) => (
        <div
          key={index}
          className={cn('flex flex-col items-center justify-center p-3 rounded-lg', stat.bg)}
        >
          <stat.icon className={cn('h-5 w-5 mb-1', stat.color)} />
          <span className="text-2xl font-bold">{stat.value}</span>
          <span className="text-[10px] text-muted-foreground text-center">{stat.label}</span>
        </div>
      ))}
    </div>
  );
}
