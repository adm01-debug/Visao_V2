/**
 * VISÃO — E187: aba "Lista" do detalhe do NVR.
 *
 * Extraída de `NvrDetailPage` (58 KB) sem alterar comportamento: tabela de
 * canais com status, erro por canal e ações de atualizar/abrir.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Radio, RefreshCw, X } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { NvrChannelRow } from './nvrTypes';

export interface NvrChannelsListProps {
  data: NvrChannelRow[];
  isLoading: boolean;
  channelErrors: Record<string, string>;
  channelRetrying: Record<string, boolean>;
  statusBadge: (status: string | null) => ReactNode;
  onDismissError: (channelId: string) => void;
  onRefreshChannel: (channelId: string) => void;
}

export function NvrChannelsList({
  data,
  isLoading,
  channelErrors,
  channelRetrying,
  statusBadge,
  onDismissError,
  onRefreshChannel,
}: NvrChannelsListProps) {
  return (
  <TabsContent value="list">
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Radio className="h-5 w-5 text-primary" aria-hidden /> Canais
        </CardTitle>
        <CardDescription>
          Status por canal (atualização automática a cada 30 s).
        </CardDescription>
      </CardHeader>
      <CardContent>
        {channelsQuery.isLoading && (
          <p className="text-sm text-muted-foreground">Carregando canais…</p>
        )}
        {channelsQuery.data && channelsQuery.data.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nenhum canal associado. Recadastre o NVR para provisionar os canais.
          </p>
        )}
        {channelsQuery.data && channelsQuery.data.length > 0 && (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16 text-center">Canal</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {channelsQuery.data.map((c) => {
                  const err = channelErrors[c.id];
                  const retrying = channelRetrying[c.id] === true;
                  return (
                    <TableRow key={c.id} className={err ? 'bg-destructive/5' : undefined}>
                      <TableCell className="text-center font-mono">
                        {c.channel_number ?? '—'}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="flex flex-col gap-0.5">
                          <span>{c.name}</span>
                          {err && (
                            <span
                              className="flex items-center gap-1 text-xs text-destructive"
                              role="alert"
                            >
                              <AlertTriangle className="h-3 w-3" aria-hidden />
                              <span className="truncate max-w-[280px]" title={err}>
                                {err}
                              </span>
                              <button
                                type="button"
                                onClick={() => dismissChannelError(c.id)}
                                className="ml-1 rounded hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                aria-label="Descartar erro"
                              >
                                <X className="h-3 w-3" aria-hidden />
                              </button>
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{statusBadge(c.status)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant={err ? 'destructive' : 'outline'}
                            onClick={() => void refreshChannel(c.id)}
                            disabled={retrying}
                            aria-label={`Atualizar canal ${c.channel_number ?? c.name}`}
                            title={err ? 'Tentar novamente' : 'Atualizar canal'}
                          >
                            <RefreshCw
                              className={
                                'h-3.5 w-3.5 ' + (retrying ? 'animate-spin' : '')
                              }
                            />
                          </Button>
                          <Button asChild size="sm" variant="outline">
                            <Link to={`/cameras/${c.id}`}>Abrir</Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  </TabsContent>
  );
}
