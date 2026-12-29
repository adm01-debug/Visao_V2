/**
 * VISÃO — E187: aba "Mosaico" do detalhe do NVR.
 *
 * Grade estilo mesa de CFTV com busca, filtro por status, ordenação,
 * auto-atualização e modo patrulha. Extraída de `NvrDetailPage` sem alterar
 * comportamento.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpDown,
  Bookmark,
  FileDown,
  FileText,
  LayoutGrid,
  Maximize2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Video,
  VideoOff,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { NvrChannelRow, StatusFilter } from './nvrTypes';

export interface NvrChannelsMosaicProps {
  all: NvrChannelRow[];
  filtered: NvrChannelRow[];
  isLoading: boolean;
  dataUpdatedAt: number;
  realtimeStatus: 'connecting' | 'live' | 'polling';
  lastRealtimeAt: Date | null;
  mosaicCols: '2' | '3' | '4';
  search: string;
  statusFilter: StatusFilter;
  sortMode: 'channel-asc' | 'channel-desc' | 'name-asc';
  autoRefreshSeconds: 0 | 10 | 30 | 60;
  channelErrors: Record<string, string>;
  channelRetrying: Record<string, boolean>;
  statusBadge: (status: string | null) => ReactNode;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: StatusFilter) => void;
  onSortModeChange: (value: 'channel-asc' | 'channel-desc' | 'name-asc') => void;
  onAutoRefreshChange: (value: 0 | 10 | 30 | 60) => void;
  autoRefreshPaused: boolean;
  onToggleAutoRefreshPaused: () => void;
  onRefetch: () => void;
  isFetching: boolean;
  hasDefault: boolean;
  onSaveAsDefault: () => void;
  onRestoreDefault: () => void;
  onExportCSV: () => void;
  onExportPDF: () => void;
  onClearFilters: () => void;
  onRefreshChannel: (channelId: string) => void;
  onOpenFullscreen: (channelId: string) => void;
}

export function NvrChannelsMosaic({
  all,
  filtered,
  isLoading,
  dataUpdatedAt,
  realtimeStatus,
  lastRealtimeAt,
  mosaicCols,
  search,
  statusFilter,
  sortMode,
  autoRefreshSeconds,
  channelErrors,
  channelRetrying,
  statusBadge,
  onSearchChange,
  onStatusFilterChange,
  onSortModeChange,
  onAutoRefreshChange,
  autoRefreshPaused,
  onToggleAutoRefreshPaused,
  onRefetch,
  isFetching,
  hasDefault,
  onSaveAsDefault,
  onRestoreDefault,
  onExportCSV,
  onExportPDF,
  onClearFilters,
  onRefreshChannel,
  onOpenFullscreen,
}: NvrChannelsMosaicProps) {
  return (
  <TabsContent value="mosaic">
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <LayoutGrid className="h-5 w-5 text-primary" aria-hidden /> Mosaico de canais
        </CardTitle>
        <CardDescription>
          Visualização em grade estilo mesa de CFTV. Clique em um tile para abrir o canal.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar canal ou nome…"
              className="pl-8"
              aria-label="Buscar canal"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <ToggleGroup
              type="single"
              size="sm"
              value={statusFilter}
              onValueChange={(v) => v && onStatusFilterChange(v as StatusFilter)}
              aria-label="Filtrar por status"
            >
              <ToggleGroupItem value="all">Todos</ToggleGroupItem>
              <ToggleGroupItem value="online" className="gap-1">
                <Wifi className="h-3 w-3" /> Online
              </ToggleGroupItem>
              <ToggleGroupItem value="offline" className="gap-1">
                <WifiOff className="h-3 w-3" /> Offline
              </ToggleGroupItem>
            </ToggleGroup>
            <ToggleGroup
              type="single"
              size="sm"
              value={sortMode}
              onValueChange={(v) => v && onSortModeChange(v as 'channel-asc' | 'channel-desc' | 'name-asc')}
              aria-label="Ordenação dos canais"
            >
              <ToggleGroupItem value="channel-asc" aria-label="Canal crescente">
                <ArrowUpDown className="h-3 w-3 mr-1" /> CH ↑
              </ToggleGroupItem>
              <ToggleGroupItem value="channel-desc" aria-label="Canal decrescente">
                CH ↓
              </ToggleGroupItem>
              <ToggleGroupItem value="name-asc" aria-label="Nome A-Z">
                A-Z
              </ToggleGroupItem>
            </ToggleGroup>
            <ToggleGroup
              type="single"
              size="sm"
              value={String(autoRefreshSeconds)}
              onValueChange={(v) => {
                if (!v) return;
                const n = Number(v);
                if (n === 0 || n === 10 || n === 30 || n === 60) onAutoRefreshChange(n as 0 | 10 | 30 | 60);
              }}
              aria-label="Intervalo de auto-refresh"
            >
              <ToggleGroupItem value="0" aria-label="Auto-refresh desligado">
                Off
              </ToggleGroupItem>
              <ToggleGroupItem value="10">10s</ToggleGroupItem>
              <ToggleGroupItem value="30">30s</ToggleGroupItem>
              <ToggleGroupItem value="60">60s</ToggleGroupItem>
            </ToggleGroup>
            <Button
              size="sm"
              variant="outline"
              onClick={onToggleAutoRefreshPaused}
              disabled={autoRefreshSeconds === 0}
              aria-label={
                autoRefreshPaused ? 'Retomar auto-refresh' : 'Pausar auto-refresh'
              }
              title={autoRefreshPaused ? 'Retomar' : 'Pausar'}
            >
              {autoRefreshPaused ? (
                <Play className="h-4 w-4" />
              ) : (
                <Pause className="h-4 w-4" />
              )}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={onRefetch}
              disabled={isFetching}
              aria-label="Atualizar canais agora"
            >
              <RefreshCw
                className={'h-4 w-4 ' + (isFetching ? 'animate-spin' : '')}
              />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={onSaveAsDefault}
              aria-label="Salvar layout e filtros atuais como padrão"
              title="Salvar como padrão deste NVR"
            >
              <Bookmark className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={onRestoreDefault}
              disabled={!hasDefault}
              aria-label="Restaurar layout e filtros padrão"
              title={hasDefault ? 'Restaurar padrão salvo' : 'Nenhum padrão salvo'}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={onExportCSV}
              disabled={all.length === 0}
              aria-label="Exportar status dos canais em CSV"
              title="Exportar CSV com status dos canais"
            >
              <FileText className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={onExportPDF}
              disabled={all.length === 0}
              aria-label="Exportar status dos canais em PDF"
              title="Exportar PDF com status dos canais"
            >
              <FileDown className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {all.length > 0 && (
          <div className="flex items-center justify-between text-xs text-muted-foreground gap-2 flex-wrap">
            <span className="flex items-center gap-2">
              Exibindo{' '}
              <strong className="text-foreground">{filtered.length}</strong> de{' '}
              <strong className="text-foreground">{all.length}</strong>{' '}
              canais
              {(search || statusFilter !== 'all' || sortMode !== 'channel-asc') && (
                <button
                  type="button"
                  onClick={() => {
                    onClearFilters();
                  }}
                  className="underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                >
                  Limpar filtros
                </button>
              )}
            </span>
            <span className="flex items-center gap-3">
              <span
                className="inline-flex items-center gap-1.5"
                title={
                  realtimeStatus === 'live'
                    ? 'Atualizações ao vivo via WebSocket'
                    : realtimeStatus === 'polling'
                      ? 'WebSocket indisponível — usando polling a cada 30s'
                      : 'Conectando ao canal em tempo real…'
                }
              >
                <span
                  className={
                    'h-2 w-2 rounded-full ' +
                    (realtimeStatus === 'live'
                      ? 'bg-success animate-pulse'
                      : realtimeStatus === 'polling'
                        ? 'bg-warning'
                        : 'bg-muted-foreground/50')
                  }
                  aria-hidden
                />
                {realtimeStatus === 'live'
                  ? 'Ao vivo'
                  : realtimeStatus === 'polling'
                    ? 'Polling'
                    : 'Conectando'}
              </span>
              {lastRealtimeAt && realtimeStatus === 'live' && (
                <span className="text-muted-foreground/70">
                  evento {lastRealtimeAt.toLocaleTimeString('pt-BR')}
                </span>
              )}
              {dataUpdatedAt > 0 && (
                <span aria-live="polite">
                  Atualizado{' '}
                  {new Date(dataUpdatedAt).toLocaleTimeString('pt-BR')}
                </span>
              )}
            </span>
          </div>
        )}

        {isLoading && (
          <p className="text-sm text-muted-foreground">Carregando canais…</p>
        )}
        {!isLoading && all.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhum canal disponível.</p>
        )}
        {all.length > 0 && filtered.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum canal corresponde ao filtro atual.
            </p>
          )}
        {filtered.length > 0 && (
          <div
            className={
              'grid gap-3 ' +
              (mosaicCols === '2'
                ? 'grid-cols-1 sm:grid-cols-2'
                : mosaicCols === '3'
                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                  : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4')
            }
          >
            {filtered.map((c) => {
              const online = c.status === 'online';
              const err = channelErrors[c.id];
              const retrying = channelRetrying[c.id] === true;
              return (
                <div
                  key={c.id}
                  className={
                    'group relative aspect-video overflow-hidden rounded-lg border bg-muted/40 transition hover:border-primary hover:shadow-md ' +
                    (err ? 'border-destructive/60' : '')
                  }
                >
                  <Link
                    to={`/cameras/${c.id}`}
                    className="absolute inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`Abrir canal ${c.channel_number ?? ''} — ${c.name}`}
                  >
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-muted/60 to-muted">
                      {online ? (
                        <Video
                          className="h-10 w-10 text-muted-foreground/60 group-hover:text-primary transition"
                          aria-hidden
                        />
                      ) : (
                        <VideoOff className="h-10 w-10 text-destructive/50" aria-hidden />
                      )}
                    </div>
                  </Link>
                  <div className="absolute top-2 left-2 pointer-events-none flex items-center gap-1">
                    <Badge variant="secondary" className="font-mono text-xs">
                      CH {c.channel_number ?? '—'}
                    </Badge>
                    {err && (
                      <Badge variant="destructive" className="gap-1 text-xs">
                        <AlertTriangle className="h-3 w-3" aria-hidden /> Erro
                      </Badge>
                    )}
                  </div>
                  <div className="absolute top-2 right-2 pointer-events-none">
                    {statusBadge(c.status)}
                  </div>
                  <div className="absolute bottom-2 right-2 z-10 flex gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        void refreshChannel(c.id);
                      }}
                      disabled={retrying}
                      className={
                        'rounded-md p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ' +
                        (err
                          ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                          : 'bg-background/80 hover:bg-background')
                      }
                      aria-label={
                        err
                          ? `Tentar novamente canal ${c.channel_number ?? ''}`
                          : `Atualizar canal ${c.channel_number ?? ''}`
                      }
                      title={err ? 'Tentar novamente' : 'Atualizar canal'}
                    >
                      <RefreshCw
                        className={'h-3.5 w-3.5 ' + (retrying ? 'animate-spin' : '')}
                        aria-hidden
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenFullscreen(c.id);
                      }}
                      className="rounded-md bg-background/80 p-1.5 hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`Tela cheia canal ${c.channel_number ?? ''}`}
                    >
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-background/95 to-transparent p-2 pointer-events-none">
                    <p className="text-xs font-medium truncate">{c.name}</p>
                    {err && (
                      <p className="text-[10px] text-destructive truncate" title={err}>
                        {err}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  </TabsContent>
  );
}
