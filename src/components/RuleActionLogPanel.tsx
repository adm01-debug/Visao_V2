/**
 * VISÃO - Sistema de Vigilância Inteligente
 * Log de ações por etapa: responde "por que esta regra não fez o que eu esperava".
 */

import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  ListChecks,
  CheckCircle2,
  XCircle,
  MinusCircle,
  AlertTriangle,
  RefreshCw,
  Clock,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useRuleActionLog, type RuleActionOutcome } from '@/hooks/useRuleActionLog';
import { useRules } from '@/hooks/useRules';
import { cn } from '@/lib/utils';

const OUTCOME_CONFIG: Record<
  RuleActionOutcome,
  { icon: typeof CheckCircle2; label: string; className: string }
> = {
  done: {
    icon: CheckCircle2,
    label: 'Executada',
    className: 'text-success bg-success/10 border-success/30',
  },
  rejected: {
    icon: XCircle,
    label: 'Recusada',
    className: 'text-destructive bg-destructive/10 border-destructive/30',
  },
  skipped: {
    icon: MinusCircle,
    label: 'Dispensada',
    className: 'text-muted-foreground bg-muted border-border',
  },
  failed: {
    icon: AlertTriangle,
    label: 'Falhou',
    className: 'text-warning bg-warning/10 border-warning/30',
  },
};

const ACTION_LABELS: Record<string, string> = {
  alert: 'Alerta',
  notify: 'Notificação',
  record: 'Gravação',
  lockdown: 'Bloqueio',
  dispatch: 'Despacho',
  zone: 'Perímetro',
};

export function RuleActionLogPanel() {
  const [filterRuleId, setFilterRuleId] = useState('all');
  const [filterOutcome, setFilterOutcome] = useState<string>('all');

  const { rules } = useRules();
  const { entries, loading, refetch, getStats } = useRuleActionLog(
    filterRuleId !== 'all' ? filterRuleId : undefined
  );

  const visible = entries.filter((e) => filterOutcome === 'all' || e.outcome === filterOutcome);
  const stats = getStats();

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <ListChecks className="h-5 w-5" />
            Ações por Etapa
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-4 gap-2">
          <div className="p-2 rounded-lg bg-success/10 text-center">
            <p className="text-lg font-bold text-success">{stats.done}</p>
            <p className="text-xs text-muted-foreground">Executadas</p>
          </div>
          <div className="p-2 rounded-lg bg-destructive/10 text-center">
            <p className="text-lg font-bold text-destructive">{stats.rejected}</p>
            <p className="text-xs text-muted-foreground">Recusadas</p>
          </div>
          <div className="p-2 rounded-lg bg-warning/10 text-center">
            <p className="text-lg font-bold text-warning">{stats.failed}</p>
            <p className="text-xs text-muted-foreground">Falhas</p>
          </div>
          <div className="p-2 rounded-lg bg-muted text-center">
            <p className="text-lg font-bold">{stats.skipped}</p>
            <p className="text-xs text-muted-foreground">Dispensadas</p>
          </div>
        </div>

        <div className="flex gap-2">
          <Select value={filterRuleId} onValueChange={setFilterRuleId}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filtrar por regra" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as regras</SelectItem>
              {rules.map((rule) => (
                <SelectItem key={rule.id} value={rule.id}>
                  {rule.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterOutcome} onValueChange={setFilterOutcome}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Resultado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="done">Executada</SelectItem>
              <SelectItem value="rejected">Recusada</SelectItem>
              <SelectItem value="skipped">Dispensada</SelectItem>
              <SelectItem value="failed">Falhou</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <ScrollArea className="h-[400px] pr-4">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-muted-foreground text-center">
              <ListChecks className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-sm">Nenhuma ação registrada</p>
              <p className="text-xs mt-1 max-w-[280px]">
                Ações aparecem aqui quando um alerta casa com uma regra e cada etapa é avaliada.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {visible.map((entry) => {
                const config = OUTCOME_CONFIG[entry.outcome] ?? OUTCOME_CONFIG.skipped;
                const Icon = config.icon;
                return (
                  <div key={entry.id} className="border rounded-lg p-3 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Icon className={cn('h-4 w-4 shrink-0', config.className.split(' ')[0])} />
                        <span className="font-medium text-sm">
                          {entry.rule?.name || 'Regra removida'}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {ACTION_LABELS[entry.action] ?? entry.action}
                        </Badge>
                        <Badge variant="outline" className={cn('text-xs', config.className)}>
                          {config.label}
                        </Badge>
                        {entry.is_test && (
                          <Badge variant="outline" className="text-xs">
                            teste
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                        <Clock className="h-3 w-3" />
                        <span>
                          {formatDistanceToNow(new Date(entry.created_at), {
                            addSuffix: true,
                            locale: ptBR,
                          })}
                        </span>
                      </div>
                    </div>
                    {entry.detail && (
                      <p className="text-xs text-muted-foreground pl-6">{entry.detail}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
