import type * as React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { PageContent } from '@/components/layout/MainLayout';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PageMeta } from '@/components/PageMeta';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Input } from '@/components/ui/input';
import {
  ArrowLeft,
  Server,
  Radio,
  Wifi,
  WifiOff,
  HelpCircle,
  Lock,
  Unlock,
  Loader2,
  LayoutGrid,
  VideoOff,
  Video,
  Search,
  Maximize2,
  RefreshCw,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Bookmark,
  RotateCcw,
  AlertTriangle,
  X,
  FileText,
  FileDown,
} from 'lucide-react';
import { exportToCSV, exportToPDF } from '@/lib/exportUtils';
import { NvrChannelsList } from './nvr/NvrChannelsList';
import { NvrChannelsMosaic } from './nvr/NvrChannelsMosaic';
import { NvrChannelFullscreen } from './nvr/NvrChannelFullscreen';
import type {
  AutoRefreshSeconds,
  CycleSeconds,
  MosaicCols,
  NvrChannelRow,
  NvrRow,
  SortMode,
  StatusFilter,
} from './nvr/nvrTypes';



function statusBadge(status: string | null): React.JSX.Element {
  if (status === 'online') {
    return (
      <Badge className="bg-success/15 text-success hover:bg-success/20 gap-1">
        <Wifi className="h-3 w-3" /> Online
      </Badge>
    );
  }
  if (status === 'offline') {
    return (
      <Badge variant="destructive" className="gap-1">
        <WifiOff className="h-3 w-3" /> Offline
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="gap-1">
      <HelpCircle className="h-3 w-3" /> {status ?? 'Desconhecido'}
    </Badge>
  );
}

export default function NvrDetailPage(): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const [realtimeStatus, setRealtimeStatus] = useState<'connecting' | 'live' | 'polling'>(
    'connecting'
  );
  const [lastRealtimeAt, setLastRealtimeAt] = useState<Date | null>(null);

  const nvrQuery = useQuery({
    queryKey: ['nvr', id],
    enabled: !!id,
    queryFn: async (): Promise<NvrRow | null> => {
      const { data, error } = await supabase
        .from('nvrs')
        .select(
          'id, name, location, brand, host, rtsp_port, channel_count, agent_id, notes, created_at'
        )
        .eq('id', id!)
        .maybeSingle();
      if (error) throw error;
      return data as NvrRow | null;
    },
  });

  const channelsQuery = useQuery({
    queryKey: ['nvr-channels', id],
    enabled: !!id,
    refetchInterval: () => {
      if (autoRefreshPaused) return false;
      if (autoRefreshSeconds > 0) return autoRefreshSeconds * 1000;
      return realtimeStatus === 'live' ? 120_000 : 30_000;
    },

    queryFn: async (): Promise<NvrChannelRow[]> => {
      const { data, error } = await supabase
        .from('cameras')
        .select('id, name, status, channel_number')
        .eq('nvr_id', id!)
        .order('channel_number', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as NvrChannelRow[];
    },
  });

  const stats = useMemo(() => {
    const rows = channelsQuery.data ?? [];
    return {
      total: rows.length,
      online: rows.filter((r) => r.status === 'online').length,
      offline: rows.filter((r) => r.status === 'offline').length,
    };
  }, [channelsQuery.data]);

  const nvr = nvrQuery.data;
  const { user } = useAuth();
  const { toast } = useToast();
  const [bulkBusy, setBulkBusy] = useState<null | 'arm' | 'disarm'>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const channel = supabase
      .channel(`nvr-mosaic-${id}-${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'cameras', filter: `nvr_id=eq.${id}` },
        () => {
          if (cancelled) return;
          setLastRealtimeAt(new Date());
          queryClient.invalidateQueries({ queryKey: ['nvr-channels', id] });
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'camera_events' },
        (payload) => {
          if (cancelled) return;
          const camId = (payload.new as { camera_id?: string } | null)?.camera_id;
          const list = queryClient.getQueryData<NvrChannelRow[]>(['nvr-channels', id]) ?? [];
          if (camId && list.some((c) => c.id === camId)) {
            setLastRealtimeAt(new Date());
            queryClient.invalidateQueries({ queryKey: ['nvr-channels', id] });
          }
        }
      )
      .subscribe((status) => {
        if (cancelled) return;
        if (status === 'SUBSCRIBED') setRealtimeStatus('live');
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setRealtimeStatus('polling');
        }
      });
    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [id, queryClient]);

  const prefsKey = id ? `visao:nvr-mosaic-prefs:${id}` : null;
  const [mosaicCols, setMosaicCols] = useState<MosaicCols>(() => {
    if (typeof window === 'undefined' || !prefsKey) return '3';
    try {
      const raw = window.localStorage.getItem(prefsKey);
      if (!raw) return '3';
      const parsed = JSON.parse(raw) as { cols?: string };
      return parsed.cols === '2' || parsed.cols === '3' || parsed.cols === '4' ? parsed.cols : '3';
    } catch {
      return '3';
    }
  });
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() => {
    if (typeof window === 'undefined' || !prefsKey) return 'all';
    try {
      const raw = window.localStorage.getItem(prefsKey);
      if (!raw) return 'all';
      const parsed = JSON.parse(raw) as { statusFilter?: string };
      return parsed.statusFilter === 'online' || parsed.statusFilter === 'offline'
        ? parsed.statusFilter
        : 'all';
    } catch {
      return 'all';
    }
  });
  const [sortMode, setSortMode] = useState<SortMode>(() => {
    if (typeof window === 'undefined' || !prefsKey) return 'channel-asc';
    try {
      const raw = window.localStorage.getItem(prefsKey);
      if (!raw) return 'channel-asc';
      const parsed = JSON.parse(raw) as { sortMode?: string };
      return parsed.sortMode === 'channel-desc' || parsed.sortMode === 'name-asc'
        ? parsed.sortMode
        : 'channel-asc';
    } catch {
      return 'channel-asc';
    }
  });
  const [fullscreenId, setFullscreenId] = useState<string | null>(null);
  const [cycleSeconds, setCycleSeconds] = useState<CycleSeconds>(() => {
    if (typeof window === 'undefined' || !prefsKey) return 0;
    try {
      const raw = window.localStorage.getItem(prefsKey);
      if (!raw) return 0;
      const parsed = JSON.parse(raw) as { cycleSeconds?: number };
      const v = parsed.cycleSeconds;
      return v === 5 || v === 10 || v === 30 ? v : 0;
    } catch {
      return 0;
    }
  });
  const [cyclePaused, setCyclePaused] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !prefsKey) return false;
    try {
      const raw = window.localStorage.getItem(prefsKey);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as { cyclePaused?: boolean };
      return parsed.cyclePaused === true;
    } catch {
      return false;
    }
  });

  const [cycleProgress, setCycleProgress] = useState<number>(0);
  const [autoRefreshSeconds, setAutoRefreshSeconds] = useState<AutoRefreshSeconds>(() => {
    if (typeof window === 'undefined' || !prefsKey) return 0;
    try {
      const raw = window.localStorage.getItem(prefsKey);
      if (!raw) return 0;
      const parsed = JSON.parse(raw) as { autoRefreshSeconds?: number };
      const v = parsed.autoRefreshSeconds;
      return v === 10 || v === 30 || v === 60 ? v : 0;
    } catch {
      return 0;
    }
  });
  const [autoRefreshPaused, setAutoRefreshPaused] = useState<boolean>(false);

  useEffect(() => {
    if (!prefsKey || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        prefsKey,
        JSON.stringify({
          cols: mosaicCols,
          statusFilter,
          sortMode,
          autoRefreshSeconds,
          cycleSeconds,
          cyclePaused,
        })
      );
    } catch {
      // storage disabled/full — ignore silently
    }
  }, [prefsKey, mosaicCols, statusFilter, sortMode, autoRefreshSeconds, cycleSeconds, cyclePaused]);

  const defaultKey = id ? `visao:nvr-mosaic-default:${id}` : null;
  const [hasDefault, setHasDefault] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !defaultKey) return false;
    try {
      return !!window.localStorage.getItem(defaultKey);
    } catch {
      return false;
    }
  });

  const saveAsDefault = () => {
    if (!defaultKey || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        defaultKey,
        JSON.stringify({
          cols: mosaicCols,
          statusFilter,
          sortMode,
          autoRefreshSeconds,
          savedAt: new Date().toISOString(),
        })
      );
      setHasDefault(true);
      toast({
        title: 'Padrão salvo',
        description: 'Layout e filtros atuais definidos como padrão deste NVR.',
      });
    } catch {
      toast({
        title: 'Não foi possível salvar',
        description: 'Armazenamento local indisponível.',
        variant: 'destructive',
      });
    }
  };

  const restoreDefault = () => {
    if (!defaultKey || typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(defaultKey);
      if (!raw) {
        toast({
          title: 'Sem padrão salvo',
          description: 'Salve o layout atual como padrão primeiro.',
        });
        return;
      }
      const parsed = JSON.parse(raw) as {
        cols?: string;
        statusFilter?: string;
        sortMode?: string;
        autoRefreshSeconds?: number;
      };
      if (parsed.cols === '2' || parsed.cols === '3' || parsed.cols === '4')
        setMosaicCols(parsed.cols);
      if (
        parsed.statusFilter === 'all' ||
        parsed.statusFilter === 'online' ||
        parsed.statusFilter === 'offline'
      )
        setStatusFilter(parsed.statusFilter);
      if (
        parsed.sortMode === 'channel-asc' ||
        parsed.sortMode === 'channel-desc' ||
        parsed.sortMode === 'name-asc'
      )
        setSortMode(parsed.sortMode);
      const v = parsed.autoRefreshSeconds;
      if (v === 0 || v === 10 || v === 30 || v === 60) setAutoRefreshSeconds(v);
      setSearch('');
      toast({
        title: 'Padrão restaurado',
        description: 'Layout e filtros voltaram ao padrão deste NVR.',
      });
    } catch {
      toast({
        title: 'Falha ao restaurar',
        description: 'Padrão corrompido no armazenamento local.',
        variant: 'destructive',
      });
    }
  };

  // Per-channel refresh error tracking + retry
  const [channelErrors, setChannelErrors] = useState<Record<string, string>>({});
  const [channelRetrying, setChannelRetrying] = useState<Record<string, boolean>>({});

  const dismissChannelError = (channelId: string): void => {
    setChannelErrors((prev) => {
      if (!(channelId in prev)) return prev;
      const next = { ...prev };
      delete next[channelId];
      return next;
    });
  };

  const refreshChannel = async (channelId: string): Promise<boolean> => {
    setChannelRetrying((p) => ({ ...p, [channelId]: true }));
    try {
      const { data, error } = await supabase
        .from('cameras')
        .select('id, name, status, channel_number')
        .eq('id', channelId)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('Canal não encontrado.');
      queryClient.setQueryData<NvrChannelRow[]>(['nvr-channels', id], (prev) =>
        (prev ?? []).map((c) => (c.id === channelId ? { ...c, ...data } : c))
      );
      dismissChannelError(channelId);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao atualizar canal.';
      setChannelErrors((p) => ({ ...p, [channelId]: msg }));
      return false;
    } finally {
      setChannelRetrying((p) => {
        const next = { ...p };
        delete next[channelId];
        return next;
      });
    }
  };

  const retryAllFailures = async (): Promise<void> => {
    const failed = Object.keys(channelErrors);
    if (channelsQuery.isError) {
      await channelsQuery.refetch();
    }
    if (failed.length === 0) return;
    const results = await Promise.all(failed.map((cid) => refreshChannel(cid)));
    const ok = results.filter(Boolean).length;
    toast({
      title: 'Retentativa concluída',
      description: `${ok}/${failed.length} canais atualizados com sucesso.`,
      variant: ok === failed.length ? 'default' : 'destructive',
    });
  };

  const errorCount = Object.keys(channelErrors).length;
  const hasAnyError = channelsQuery.isError || errorCount > 0;

  const buildExportRows = () => {
    const all = channelsQuery.data ?? [];
    const shown = filteredChannels;
    const total = all.length;
    const online = all.filter((c) => c.status === 'online').length;
    const offline = all.filter((c) => c.status === 'offline').length;
    const unknown = total - online - offline;
    const availability = total > 0 ? (online / total) * 100 : 0;
    const nowLabel = new Date().toLocaleString('pt-BR');
    const rows = shown.map((c) => ({
      channel_number: c.channel_number ?? '-',
      name: c.name,
      status: c.status ?? 'desconhecido',
      error: channelErrors[c.id] ?? '',
      generated_at: nowLabel,
    }));
    return { rows, total, online, offline, unknown, availability, nowLabel, shown: shown.length };
  };

  const exportFilename = () => {
    const slug =
      (nvr?.name ?? 'nvr')
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-+|-+$/g, '') || 'nvr';
    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    return `status-canais_${slug}_${ts}`;
  };

  const handleExportCSV = () => {
    const { rows, total, online, offline, unknown, availability, nowLabel, shown } =
      buildExportRows();
    if (rows.length === 0) {
      toast({
        title: 'Nada para exportar',
        description: 'Nenhum canal visível com os filtros atuais.',
        variant: 'destructive',
      });
      return;
    }
    const summary = [
      {
        channel_number: '#',
        name: `NVR: ${nvr?.name ?? '-'}`,
        status: `Gerado em ${nowLabel}`,
        error: '',
        generated_at: '',
      },
      {
        channel_number: '',
        name: `Exibindo ${shown} de ${total} canais`,
        status: `Online ${online} · Offline ${offline} · Outros ${unknown}`,
        error: `Disponibilidade ${availability.toFixed(1)}%`,
        generated_at: '',
      },
      { channel_number: '', name: '', status: '', error: '', generated_at: '' },
    ];
    exportToCSV([...summary, ...rows], exportFilename(), [
      { key: 'channel_number', label: 'Canal' },
      { key: 'name', label: 'Nome' },
      { key: 'status', label: 'Status' },
      { key: 'error', label: 'Erro' },
      { key: 'generated_at', label: 'Coletado em' },
    ]);
    toast({ title: 'CSV gerado', description: `${rows.length} canais exportados.` });
  };

  const handleExportPDF = () => {
    const { rows, total, online, offline, unknown, availability, nowLabel, shown } =
      buildExportRows();
    if (rows.length === 0) {
      toast({
        title: 'Nada para exportar',
        description: 'Nenhum canal visível com os filtros atuais.',
        variant: 'destructive',
      });
      return;
    }
    const title = `Status dos Canais — ${nvr?.name ?? 'NVR'} — ${shown}/${total} · ${availability.toFixed(1)}% online (On ${online} · Off ${offline} · ? ${unknown}) — ${nowLabel}`;
    exportToPDF(rows, exportFilename(), title, [
      { key: 'channel_number', label: 'Canal' },
      { key: 'name', label: 'Nome' },
      { key: 'status', label: 'Status' },
      { key: 'error', label: 'Erro' },
    ]);
    toast({ title: 'PDF em preparação', description: 'Uma nova janela abrirá com o relatório.' });
  };

  const filteredChannels = useMemo(() => {
    const rows = channelsQuery.data ?? [];
    const q = search.trim().toLowerCase();
    const filtered = rows.filter((r) => {
      if (statusFilter === 'online' && r.status !== 'online') return false;
      if (statusFilter === 'offline' && r.status !== 'offline') return false;
      if (!q) return true;
      return r.name.toLowerCase().includes(q) || String(r.channel_number ?? '').includes(q);
    });
    const sorted = [...filtered];
    if (sortMode === 'name-asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    } else {
      const dir = sortMode === 'channel-desc' ? -1 : 1;
      sorted.sort((a, b) => {
        const ca = a.channel_number ?? Number.POSITIVE_INFINITY;
        const cb = b.channel_number ?? Number.POSITIVE_INFINITY;
        return (ca - cb) * dir;
      });
    }
    return sorted;
  }, [channelsQuery.data, search, statusFilter, sortMode]);

  const fullscreenChannel = useMemo(
    () => (channelsQuery.data ?? []).find((c) => c.id === fullscreenId) ?? null,
    [channelsQuery.data, fullscreenId]
  );

  useEffect(() => {
    if (!fullscreenId) return;
    const handler = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      )
        return;
      if (e.key === 'Escape') {
        setFullscreenId(null);
        return;
      }
      if (e.key === ' ' || e.code === 'Space') {
        if (cycleSeconds > 0) {
          setCyclePaused((p) => !p);
          e.preventDefault();
        }
        return;
      }
      if (e.key === 'p' || e.key === 'P') {
        if (cycleSeconds > 0) {
          setCyclePaused((p) => !p);
          e.preventDefault();
        }
        return;
      }
      if (e.key === 'c' || e.key === 'C') {
        const cycleOptions: CycleSeconds[] = [0, 5, 10, 30];
        setCycleSeconds((cur) => {
          const idx = cycleOptions.indexOf(cur);
          return cycleOptions[(idx + 1) % cycleOptions.length] ?? 0;
        });

        e.preventDefault();
        return;
      }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const list = filteredChannels.length > 0 ? filteredChannels : (channelsQuery.data ?? []);
      if (list.length === 0) return;
      const idx = list.findIndex((c) => c.id === fullscreenId);
      if (idx < 0) return;
      const delta = e.key === 'ArrowRight' ? 1 : -1;
      const next = list[(idx + delta + list.length) % list.length];
      if (next) setFullscreenId(next.id);
      e.preventDefault();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [fullscreenId, cycleSeconds, filteredChannels, channelsQuery.data]);

  useEffect(() => {
    setCycleProgress(0);
    if (!fullscreenId || cycleSeconds === 0 || cyclePaused) return;
    const list = filteredChannels.length > 0 ? filteredChannels : (channelsQuery.data ?? []);
    if (list.length < 2) return;
    const totalMs = cycleSeconds * 1000;
    const startedAt = Date.now();
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setCycleProgress(Math.min(1, elapsed / totalMs));
    }, 100);
    const timer = window.setTimeout(() => {
      const idx = list.findIndex((c) => c.id === fullscreenId);
      if (idx < 0) return;
      const next = list[(idx + 1) % list.length];
      if (next) setFullscreenId(next.id);
    }, totalMs);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(timer);
    };
  }, [fullscreenId, cycleSeconds, cyclePaused, filteredChannels, channelsQuery.data]);

  async function bulkAction(action: 'arm' | 'disarm'): Promise<void> {
    const channels = channelsQuery.data ?? [];
    if (!user || channels.length === 0) return;
    setBulkBusy(action);
    try {
      if (action === 'arm') {
        const payload = channels.map((c) => ({
          user_id: user.id,
          camera_id: c.id,
          state: 'armed' as const,
          armed_by_email: user.email ?? null,
          armed_at: new Date().toISOString(),
          disarm_at: null,
        }));
        const { error } = await supabase
          .from('arm_disarm_states')
          .upsert(payload, { onConflict: 'camera_id' });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('arm_disarm_states')
          .update({ state: 'disarmed', updated_at: new Date().toISOString() })
          .in(
            'camera_id',
            channels.map((c) => c.id)
          )
          .eq('user_id', user.id);
        if (error) throw error;
      }
      toast({
        title: action === 'arm' ? '🔒 Canais armados' : '🔓 Canais desarmados',
        description: `${channels.length} canais do NVR ${nvr?.name ?? ''}.`,
      });
    } catch (e) {
      toast({
        title: 'Falha na operação em lote',
        description: (e as Error).message,
        variant: 'destructive',
      });
    } finally {
      setBulkBusy(null);
    }
  }

  return (
    <PageContent className="container mx-auto py-6">
      <PageMeta
        title={nvr ? `${nvr.name} — NVR — VISÃO` : 'NVR — VISÃO'}
        description="Detalhes do gravador e status por canal RTSP."
      />

      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to="/nvrs">
            <ArrowLeft className="h-4 w-4 mr-1" /> Voltar
          </Link>
        </Button>
      </div>

      {nvrQuery.isLoading && <p className="text-sm text-muted-foreground">Carregando NVR…</p>}
      {nvrQuery.error && (
        <p className="text-sm text-destructive" role="alert">
          Erro: {(nvrQuery.error as Error).message}
        </p>
      )}
      {!nvrQuery.isLoading && !nvr && (
        <p className="text-sm text-muted-foreground">NVR não encontrado.</p>
      )}

      {nvr && (
        <>
          <header className="space-y-1">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                  <Server className="h-7 w-7 text-primary" aria-hidden />
                  {nvr.name}
                </h1>
                <p className="text-muted-foreground">
                  {nvr.brand.toUpperCase()} ·{' '}
                  <span className="font-mono">
                    {nvr.host}:{nvr.rtsp_port}
                  </span>
                  {nvr.location && <> · {nvr.location}</>}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={bulkBusy !== null || (channelsQuery.data?.length ?? 0) === 0}
                  onClick={() => bulkAction('arm')}
                >
                  {bulkBusy === 'arm' ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : (
                    <Lock className="h-4 w-4 mr-1" />
                  )}
                  Armar todos
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={bulkBusy !== null || (channelsQuery.data?.length ?? 0) === 0}
                  onClick={() => bulkAction('disarm')}
                >
                  {bulkBusy === 'disarm' ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : (
                    <Unlock className="h-4 w-4 mr-1" />
                  )}
                  Desarmar todos
                </Button>
              </div>
            </div>
          </header>

          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Canais cadastrados</CardDescription>
                <CardTitle className="text-3xl">
                  {stats.total}/{nvr.channel_count}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Online</CardDescription>
                <CardTitle className="text-3xl text-success">{stats.online}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Offline</CardDescription>
                <CardTitle className="text-3xl text-destructive">{stats.offline}</CardTitle>
              </CardHeader>
            </Card>
          </div>

          <Tabs defaultValue="list" className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <TabsList>
                <TabsTrigger value="list" className="gap-1">
                  <Radio className="h-4 w-4" /> Lista
                </TabsTrigger>
                <TabsTrigger value="mosaic" className="gap-1">
                  <LayoutGrid className="h-4 w-4" /> Mosaico
                </TabsTrigger>
              </TabsList>
              <ToggleGroup
                type="single"
                size="sm"
                value={mosaicCols}
                onValueChange={(v) => v && setMosaicCols(v as MosaicCols)}
                aria-label="Colunas do mosaico"
              >
                <ToggleGroupItem value="2">2×</ToggleGroupItem>
                <ToggleGroupItem value="3">3×</ToggleGroupItem>
                <ToggleGroupItem value="4">4×</ToggleGroupItem>
              </ToggleGroup>
            </div>

            {hasAnyError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-4 w-4" aria-hidden />
                  <span>
                    {channelsQuery.isError
                      ? `Falha ao atualizar a lista de canais${(channelsQuery.error as Error | null)?.message ? `: ${(channelsQuery.error as Error).message}` : '.'}`
                      : `${errorCount} canal(is) com falha na última atualização.`}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => void retryAllFailures()}
                  disabled={channelsQuery.isFetching || Object.keys(channelRetrying).length > 0}
                  className="gap-1"
                >
                  <RefreshCw
                    className={'h-3.5 w-3.5 ' + (channelsQuery.isFetching ? 'animate-spin' : '')}
                  />
                  Tentar tudo novamente
                </Button>
              </div>
            )}

            <TabsContent value="list">
              <NvrChannelsList
                data={channelsQuery.data ?? []}
                isLoading={channelsQuery.isLoading}
                channelErrors={channelErrors}
                channelRetrying={channelRetrying}
                statusBadge={statusBadge}
                onDismissError={dismissChannelError}
                onRefreshChannel={(id) => void refreshChannel(id)}
              />
            </TabsContent>

            <TabsContent value="mosaic">
              <NvrChannelsMosaic
                all={channelsQuery.data ?? []}
                filtered={filteredChannels}
                isLoading={channelsQuery.isLoading}
                dataUpdatedAt={channelsQuery.dataUpdatedAt}
                realtimeStatus={realtimeStatus}
                lastRealtimeAt={lastRealtimeAt}
                mosaicCols={mosaicCols}
                search={search}
                statusFilter={statusFilter}
                sortMode={sortMode}
                autoRefreshSeconds={autoRefreshSeconds}
                autoRefreshPaused={autoRefreshPaused}
                onToggleAutoRefreshPaused={() => setAutoRefreshPaused((p) => !p)}
                onRefetch={() => void channelsQuery.refetch()}
                isFetching={channelsQuery.isFetching}
                hasDefault={hasDefault}
                onSaveAsDefault={saveAsDefault}
                onRestoreDefault={restoreDefault}
                onExportCSV={handleExportCSV}
                onExportPDF={handleExportPDF}
                channelErrors={channelErrors}
                channelRetrying={channelRetrying}
                statusBadge={statusBadge}
                onSearchChange={setSearch}
                onStatusFilterChange={setStatusFilter}
                onSortModeChange={setSortMode}
                onAutoRefreshChange={setAutoRefreshSeconds}
                onClearFilters={() => {
                  setSearch('');
                  setStatusFilter('all');
                  setSortMode('channel-asc');
                }}
                onRefreshChannel={(id) => void refreshChannel(id)}
                onOpenFullscreen={setFullscreenId}
              />
            </TabsContent>
          </Tabs>

          {fullscreenChannel && (
            <NvrChannelFullscreen
              channel={fullscreenChannel}
              navList={filteredChannels.length > 0 ? filteredChannels : (channelsQuery.data ?? [])}
              cycleSeconds={cycleSeconds}
              cyclePaused={cyclePaused}
              cycleProgress={cycleProgress}
              statusBadge={statusBadge}
              onCycleSecondsChange={setCycleSeconds}
              onToggleCyclePaused={() => setCyclePaused((p) => !p)}
              onCyclePausedChange={setCyclePaused}
              onClose={() => setFullscreenId(null)}
              onNavigate={(delta) => {
                const navList =
                  filteredChannels.length > 0 ? filteredChannels : (channelsQuery.data ?? []);
                if (!fullscreenChannel || navList.length === 0) return;
                const curIdx = navList.findIndex((c) => c.id === fullscreenChannel.id);
                if (curIdx < 0) return;
                const next = navList[(curIdx + delta + navList.length) % navList.length];
                if (next) setFullscreenId(next.id);
              }}
            />
          )}
        </>
      )}
    </PageContent>
  );
}
