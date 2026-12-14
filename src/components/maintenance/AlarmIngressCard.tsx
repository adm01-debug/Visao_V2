import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import type { UseAlarmEpisodeIngestResult } from '@/hooks/useAlarmEpisodeIngest';
import { INGEST_SKIP_CODES, ingestSkipLabel, type IngestSkipCode } from '@/lib/alarms/onvifAlarmIngest';

interface AlarmIngressCardProps {
  readonly model: UseAlarmEpisodeIngestResult;
}

const stampLabel = (at: number | null): string =>
  at === null ? 'nada processado ainda' : new Date(at).toLocaleString('pt-BR');

/**
 * Onda 178-187 — o canal de entrada à vista do operador.
 *
 * Existe porque o subsistema de recorrência inteiro (régua, ponte, fila, RPCs)
 * só produz efeito se alguém disser o que está entrando. Sem este cartão a tela
 * mostrava episódios sem mostrar de onde eles vinham — e um evento descartado
 * era indistinguível de um evento que nunca chegou.
 */
export function AlarmIngressCard({ model }: AlarmIngressCardProps) {
  const { result, queue, schemeCount, isLoading, error } = model;
  const summary = result?.summary ?? null;

  const unmappedTopics = Array.from(
    new Set(
      (result?.outcomes ?? [])
        .filter((outcome) => outcome.reason === 'unmapped_topic' && outcome.topic !== null)
        .map((outcome) => outcome.topic as string)
    )
  ).sort();

  const skipRows = INGEST_SKIP_CODES.map((code: IngestSkipCode) => ({
    code,
    count: summary?.byReason[code] ?? 0,
  })).filter((row) => row.count > 0);

  const verdict =
    schemeCount === 0
      ? { label: 'sem esquema cadastrado', variant: 'destructive' as const }
      : summary === null
        ? { label: 'aguardando leitura', variant: 'outline' as const }
        : summary.accepted > 0
          ? { label: 'recebendo eventos', variant: 'secondary' as const }
          : { label: 'nenhum evento novo', variant: 'outline' as const };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2">
            <Inbox className="h-5 w-5 text-primary" aria-hidden="true" />
            Entrada de eventos ONVIF
          </CardTitle>
          <CardDescription>
            Traduz as entregas do servidor de eventos em fatos de alarme. Só o que passa por aqui
            pode virar episódio — evento descartado aparece abaixo com o motivo, nunca em silêncio.
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={model.runNow}
          disabled={isLoading}
          aria-label="Processar agora as entregas ONVIF pendentes"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {error !== null ? (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <AlertTitle>Leitura das entregas falhou</AlertTitle>
            <AlertDescription>
              {error.message} — nada foi processado nesta rodada; a régua ficou onde estava.
            </AlertDescription>
          </Alert>
        ) : null}

        {schemeCount === 0 ? (
          <Alert>
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <AlertTitle>Nenhum esquema de alarme cadastrado</AlertTitle>
            <AlertDescription>
              Nada é processado até existir um esquema vigiando o evento. Os eventos que chegam
              agora não são perdidos: ficam retidos até o cadastro.
            </AlertDescription>
          </Alert>
        ) : null}

        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={verdict.variant}>{verdict.label}</Badge>
              <span className="text-sm text-muted-foreground">{queue.statusText}</span>
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-muted-foreground">Entregas lidas</dt>
                <dd className="font-medium">{summary?.deliveries ?? 0}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Admitidas</dt>
                <dd className="font-medium">{summary?.accepted ?? 0}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Comandos emitidos</dt>
                <dd className="font-medium">{summary?.commands ?? 0}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Fila</dt>
                <dd className="font-medium">
                  {queue.stats.pending} pendente(s) · {queue.stats.dead} recusado(s)
                </dd>
              </div>
            </dl>

            <p className="text-xs text-muted-foreground">
              Último carimbo considerado: {stampLabel(result?.state.watermark ?? null)}
            </p>

            {skipRows.length > 0 ? (
              <div className="space-y-1">
                <p className="text-sm font-medium">Descartes nesta rodada</p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {skipRows.map((row) => (
                    <li key={row.code}>
                      {row.count} × {ingestSkipLabel(row.code)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {unmappedTopics.length > 0 ? (
              <div className="space-y-1">
                <p className="text-sm font-medium">Tópicos sem correspondência</p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {unmappedTopics.map((topic) => (
                    <li key={topic} className="break-all">
                      {topic}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground">
                  Mapear estes tópicos é o que falta para eles virarem alarme.
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void queue.drain();
                }}
                disabled={queue.draining || queue.stats.pending === 0}
              >
                Enviar fila agora
              </Button>
              {queue.stats.dead > 0 ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    for (const item of queue.queue.dead) queue.retryDead(item.id);
                  }}
                >
                  Reenviar {queue.stats.dead} recusado(s)
                </Button>
              ) : null}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}