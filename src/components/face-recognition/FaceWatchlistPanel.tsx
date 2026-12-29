/**
 * VISAO - Sistema de Vigilancia Inteligente
 * Painel: FaceWatchlistPanel
 *
 * Listas de observacao do reconhecimento facial: blacklist, VIP e historico
 * de eventos, alimentados por useFaceRecognitionAlerts.
 */

import { useEffect } from 'react';
import { ShieldAlert, Star, History, UserPlus, Trash2, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { PersonAvatarImage } from '@/components/people/PersonPhoto';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import {
  useFaceRecognitionAlerts,
  type BlacklistPerson,
  type VIPPerson,
  type RecognitionEvent,
} from '@/hooks/useFaceRecognitionAlerts';

const statusStyles: Record<RecognitionEvent['status'], { label: string; className: string }> = {
  blacklist: {
    label: 'Blacklist',
    className:
      'bg-[hsl(var(--severity-critical))]/15 text-[hsl(var(--severity-critical))] border-[hsl(var(--severity-critical))]/30',
  },
  vip: {
    label: 'VIP',
    className:
      'bg-[hsl(var(--severity-low))]/15 text-[hsl(var(--severity-low))] border-[hsl(var(--severity-low))]/30',
  },
  known: { label: 'Conhecido', className: 'bg-success/15 text-success border-success/30' },
  unknown: { label: 'Desconhecido', className: 'bg-muted text-muted-foreground border-border/40' },
};

function EmptyState({
  icon: Icon,
  title,
  hint,
}: {
  icon: typeof ShieldAlert;
  title: string;
  hint: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
      <div className="w-12 h-12 rounded-2xl bg-muted/50 border border-border/40 flex items-center justify-center mb-3">
        <Icon className="w-6 h-6 text-muted-foreground/50" />
      </div>
      <p className="text-sm font-medium">{title}</p>
      <p className="text-xs text-muted-foreground/70">{hint}</p>
    </div>
  );
}

function PersonRow({
  person,
  onRemove,
}: {
  person: BlacklistPerson | VIPPerson;
  onRemove: (id: string) => Promise<boolean>;
}) {
  const isBlacklist = 'reason' in person;
  const subtitle = isBlacklist
    ? person.reason
    : [person.company, person.notes].filter(Boolean).join(' - ') || 'Sem observacoes';

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Avatar className="h-9 w-9">
        <PersonAvatarImage photo={person.photoUrl} alt={person.name} />
        <AvatarFallback className="text-xs">{person.name.slice(0, 2).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground truncate">{person.name}</p>
        <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-muted-foreground hover:text-[hsl(var(--severity-critical))]"
        onClick={() => {
          void onRemove(person.id);
        }}
        aria-label={`Remover ${person.name} da lista`}
      >
        <Trash2 className="w-4 h-4" />
      </Button>
    </div>
  );
}

export function FaceWatchlistPanel({
  cameraId = '',
  cameraName = 'Sistema',
}: {
  cameraId?: string;
  cameraName?: string;
}) {
  const {
    events,
    blacklist,
    vipList,
    stats,
    isProcessing,
    loadBlacklist,
    loadVIPList,
    removeFromBlacklist,
    removeFromVIPList,
    clearEvents,
  } = useFaceRecognitionAlerts({ cameraId, cameraName });

  useEffect(() => {
    void loadBlacklist();
    void loadVIPList();
  }, [loadBlacklist, loadVIPList]);

  const cards = [
    {
      label: 'Total analisado',
      value: stats.totalRecognitions,
      icon: History,
      tone: 'text-foreground',
    },
    {
      label: 'Blacklist',
      value: stats.blacklistAlerts,
      icon: ShieldAlert,
      tone: 'text-[hsl(var(--severity-critical))]',
    },
    {
      label: 'Visitas VIP',
      value: stats.vipVisits,
      icon: Star,
      tone: 'text-[hsl(var(--severity-low))]',
    },
    {
      label: 'Similaridade media',
      value: `${Math.round(stats.averageSimilarity * 100) / 1}%`,
      icon: UserPlus,
      tone: 'text-success',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className="border-border/40">
            <CardContent className="flex items-center gap-2 p-3">
              <Icon className={cn('w-4 h-4', tone)} />
              <div className="min-w-0">
                <p className={cn('text-lg font-semibold leading-tight', tone)}>{value}</p>
                <p className="text-[10px] text-muted-foreground truncate">{label}</p>
              </div>
              {isProcessing && (
                <Loader2 className="w-3 h-3 animate-spin ml-auto text-muted-foreground" />
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-border/40">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-foreground">
            Listas de Observacao
          </CardTitle>
          <CardDescription className="text-xs">
            Pessoas monitoradas no reconhecimento facial
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Tabs defaultValue="blacklist">
            <div className="px-4 pt-1">
              <TabsList className="w-full">
                <TabsTrigger value="blacklist" className="flex-1 gap-1.5">
                  Blacklist
                  <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                    {blacklist.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="vip" className="flex-1 gap-1.5">
                  VIP
                  <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                    {vipList.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="events" className="flex-1 gap-1.5">
                  Historico
                  <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                    {events.length}
                  </Badge>
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="blacklist" className="mt-0">
              <ScrollArea className="h-[260px]">
                {blacklist.length === 0 ? (
                  <EmptyState
                    icon={ShieldAlert}
                    title="Nenhuma pessoa na blacklist"
                    hint="Adicione pessoas pelo cadastro de reconhecimento"
                  />
                ) : (
                  <div className="divide-y divide-border/30">
                    {blacklist.map((p) => (
                      <PersonRow key={p.id} person={p} onRemove={removeFromBlacklist} />
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="vip" className="mt-0">
              <ScrollArea className="h-[260px]">
                {vipList.length === 0 ? (
                  <EmptyState
                    icon={Star}
                    title="Nenhum VIP cadastrado"
                    hint="Cadastre visitantes ilustres para receber aviso na chegada"
                  />
                ) : (
                  <div className="divide-y divide-border/30">
                    {vipList.map((p) => (
                      <PersonRow key={p.id} person={p} onRemove={removeFromVIPList} />
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="events" className="mt-0">
              <div className="flex items-center justify-end px-4 py-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={clearEvents}
                  disabled={events.length === 0}
                >
                  Limpar historico
                </Button>
              </div>
              <ScrollArea className="h-[260px]">
                {events.length === 0 ? (
                  <EmptyState
                    icon={History}
                    title="Nenhum evento registrado"
                    hint="Os eventos aparecem aqui conforme as cameras processam"
                  />
                ) : (
                  <div className="divide-y divide-border/30">
                    {events.map((e) => {
                      const style = statusStyles[e.status];
                      return (
                        <div key={e.id} className="flex items-center gap-3 px-4 py-2.5">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-foreground truncate">
                              {e.personName}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {e.cameraName} -{' '}
                              {formatDistanceToNow(e.timestamp, { addSuffix: true, locale: ptBR })}
                            </p>
                          </div>
                          <Badge
                            variant="outline"
                            className={cn('text-[10px] h-5', style.className)}
                          >
                            {style.label}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

export default FaceWatchlistPanel;
