/**
 * VISÃO - Página de Analytics - Design Premium
 */
import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BarChart3,
  AlertTriangle,
  Brain,
  Camera,
  Users,
  Calendar,
  Clock,
  Download,
  FileText,
  Mail,
  RefreshCw,
  ScanFace,
  Target,
  Activity,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PageMeta } from '@/components/PageMeta';
import { cn } from '@/lib/utils';
import { format, subDays, startOfDay, endOfDay, eachDayOfInterval } from 'date-fns';
import { sameLocalDay } from '@/lib/dateGrouping';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { PageContent } from '@/components/layout/MainLayout';

import { KPICard } from '@/components/analytics/KPICard';
import { tempoDeResposta, rotuloDeTempo } from '@/lib/analytics/responseTime';
import { exportToCSV, exportToPDF } from '@/lib/exportUtils';
import type { KPIData } from '@/components/analytics/KPICard';
import { SimpleBarChart } from '@/components/analytics/SimpleBarChart';
import type { ChartDataPoint } from '@/components/analytics/SimpleBarChart';
import { DonutChart } from '@/components/analytics/DonutChart';
import type { AlertsByType } from '@/components/analytics/DonutChart';
import { HourlyHeatmap } from '@/components/analytics/HourlyHeatmap';
import { AnalyticsComparison } from '@/components/analytics/AnalyticsComparison';
import { montarComparacao } from '@/lib/analytics/comparacaoPeriodo';
import type { ComparacaoPeriodo } from '@/lib/analytics/comparacaoPeriodo';
import { periodoAnterior } from '@/lib/analytics/periodComparison';
import { useAnalyticsRealtime } from '@/hooks/useAnalyticsRealtime';
import type { HourlyDistribution } from '@/components/analytics/HourlyHeatmap';
import { ALERT_TYPE_COLORS, CHART_COLORS } from '@/constants/chartColors';

type DateRange = '24h' | '7d' | '30d' | '90d';

interface CameraPerformance {
  id: string;
  name: string;
  alerts: number;
  analyses: number;
  uptime: number;
  detections: number;
}

export function AnalyticsPage() {
  const [dateRange, setDateRange] = useState<DateRange>('7d');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [kpis, setKpis] = useState<KPIData[]>([]);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [alertsByType, setAlertsByType] = useState<AlertsByType[]>([]);
  const [cameraPerformance, setCameraPerformance] = useState<CameraPerformance[]>([]);
  const [hourlyData, setHourlyData] = useState<HourlyDistribution[]>([]);
  const [comparacao, setComparacao] = useState<ComparacaoPeriodo[]>([]);
  // Indicadores do "Resumo do Periodo". `null` = sem medicao no periodo; a
  // tela mostra travessao em vez de um numero inventado.
  const [indicadores, setIndicadores] = useState<{
    taxaReconhecimento: number | null;
    facesReconhecidas: number;
  }>({ taxaReconhecimento: null, facesReconhecidas: 0 });

  const dateInterval = useMemo(() => {
    const end = endOfDay(new Date());
    const days = dateRange === '24h' ? 1 : dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 90;
    return { start: startOfDay(subDays(end, days)), end };
  }, [dateRange]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { start, end } = dateInterval;
      // Janela imediatamente anterior, com a mesma duracao. `prevStart` segue
      // sendo o limite inferior das consultas de contagem.
      const janelaAnterior = periodoAnterior(start, end);
      const prevStart = janelaAnterior.start;

      const [
        { data: alertsData },
        { data: prevAlertsData },
        { data: camerasData },
        { data: personsData },
        { data: analysesData },
        { data: detectionsData },
        { data: ackData },
        { data: prevAckData },
        { data: healthData },
        { data: prevAlertsSeries },
        { data: prevAnalysesSeries },
        { data: prevDetectionsSeries },
        { data: recognitionData },
      ] = await Promise.all([
        supabase
          .from('alerts')
          .select('*')
          .gte('created_at', start.toISOString())
          .lte('created_at', end.toISOString()),
        supabase
          .from('alerts')
          .select('id')
          .gte('created_at', prevStart.toISOString())
          .lt('created_at', start.toISOString()),
        supabase.from('cameras').select('*'),
        supabase.from('registered_persons').select('id'),
        supabase
          .from('analysis_history')
          .select('id, camera_id, created_at')
          .gte('created_at', start.toISOString())
          .lte('created_at', end.toISOString()),
        supabase
          .from('plate_detections')
          .select('id, camera_id, created_at')
          .gte('created_at', start.toISOString())
          .lte('created_at', end.toISOString()),
        // KPI "Tempo de Resposta" (N-100): o dado vive em `event_alerts`
        // (`triggered_at` + `acknowledged_at`), não em `alerts`.
        supabase
          .from('event_alerts')
          .select('triggered_at, acknowledged_at')
          .gte('triggered_at', start.toISOString())
          .lte('triggered_at', end.toISOString()),
        supabase
          .from('event_alerts')
          .select('triggered_at, acknowledged_at')
          .gte('triggered_at', prevStart.toISOString())
          .lt('triggered_at', start.toISOString()),
        // Uptime real (N-107): `stream_health_checks` guarda uma linha por
        // sondagem com status ok|fail. Antes a tela mostrava 100% quando a
        // camera nao estava offline e 0% quando estava - ou seja, o status de
        // AGORA apresentado como percentual do periodo.
        supabase
          .from('stream_health_checks')
          .select('camera_id, status')
          .gte('created_at', start.toISOString())
          .lte('created_at', end.toISOString()),
        // Series do periodo anterior para a comparacao (N-101). Mesmas 3
        // fontes do grafico diario, so que na janela imediatamente anterior.
        supabase
          .from('alerts')
          .select('created_at')
          .gte('created_at', prevStart.toISOString())
          .lt('created_at', start.toISOString()),
        supabase
          .from('analysis_history')
          .select('created_at')
          .gte('created_at', prevStart.toISOString())
          .lt('created_at', start.toISOString()),
        supabase
          .from('plate_detections')
          .select('created_at')
          .gte('created_at', prevStart.toISOString())
          .lt('created_at', start.toISOString()),
        // Taxa de reconhecimento facial real (o resumo mostrava 94,2% fixo).
        supabase
          .from('recognition_logs')
          .select('recognized')
          .gte('timestamp', start.toISOString())
          .lte('timestamp', end.toISOString()),
      ]);

      const resposta = tempoDeResposta(ackData ?? []);
      const respostaAnterior = tempoDeResposta(prevAckData ?? []);

      let analysisCount = 0,
        prevAnalysisCount = 0;
      try {
        const [{ count }, { count: prevCount }] = await Promise.all([
          supabase
            .from('analysis_history')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', start.toISOString())
            .lte('created_at', end.toISOString()),
          supabase
            .from('analysis_history')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', prevStart.toISOString())
            .lt('created_at', start.toISOString()),
        ]);
        analysisCount = count || 0;
        prevAnalysisCount = prevCount || 0;
      } catch {
        /* contagem de análises best-effort; mantém zero se a consulta falhar */
      }

      const totalAlerts = alertsData?.length || 0;
      setKpis([
        {
          label: 'Total de Alertas',
          value: totalAlerts,
          previousValue: prevAlertsData?.length || 0,
          icon: AlertTriangle,
          variant: 'destructive',
        },
        {
          label: 'Análises de IA',
          value: analysisCount,
          previousValue: prevAnalysisCount,
          icon: Brain,
          variant: 'primary',
        },
        {
          label: 'Câmeras Online',
          value: camerasData?.filter((c) => c.status !== 'offline').length || 0,
          previousValue: camerasData?.filter((c) => c.status !== 'offline').length || 0,
          unit: `/ ${camerasData?.length || 0}`,
          icon: Camera,
          variant: 'primary',
        },
        {
          label: 'Pessoas Cadastradas',
          value: personsData?.length || 0,
          previousValue: personsData?.length || 0,
          icon: Users,
          variant: 'success',
        },
        {
          // `semDado` em vez de 0: "0 min" leria como "respondemos
          // instantaneamente", que é o oposto de "ninguém reconheceu".
          label: 'Tempo de Resposta',
          value: resposta.mediaMinutos ?? 0,
          previousValue: respostaAnterior.mediaMinutos ?? 0,
          displayValue: rotuloDeTempo(resposta.mediaMinutos),
          semDado: resposta.mediaMinutos === null,
          icon: Timer,
          variant: 'warning',
          nota:
            resposta.mediaMinutos === null
              ? resposta.pendentes > 0
                ? `${resposta.pendentes} alerta(s) sem reconhecimento no período`
                : 'Nenhum alerta de evento no período'
              : `mediana ${rotuloDeTempo(resposta.medianaMinutos)} · ${resposta.reconhecidos} reconhecido(s)` +
                (resposta.pendentes > 0 ? ` · ${resposta.pendentes} pendente(s)` : ''),
        },
      ]);

      const days = eachDayOfInterval({ start, end });
      const serieAtual: ChartDataPoint[] = days.map((day) => {
        const dayStr = format(day, 'yyyy-MM-dd');
        return {
          date: dayStr,
          label: format(day, 'dd/MM', { locale: ptBR }),
          alerts: alertsData?.filter((a) => sameLocalDay(a.created_at, dayStr)).length || 0,
          analyses: analysesData?.filter((a) => sameLocalDay(a.created_at, dayStr)).length || 0,
          detections: detectionsData?.filter((d) => sameLocalDay(d.created_at, dayStr)).length || 0,
          // `recordings` foi removido: era sempre 0 e nenhum grafico o lia.
          // A fonte real seria `stream_recordings` (hoje sem dados), e um
          // zero fixo mentiria se alguem passasse a usa-lo.
        };
      });
      setChartData(serieAtual);

      // Serie do periodo anterior, dia a dia, com o mesmo numero de pontos:
      // o i-esimo ponto corresponde ao i-esimo dia da janela atual deslocado.
      setComparacao(
        montarComparacao(
          serieAtual,
          days.map((_, indice) => {
            const diaAnterior = new Date(janelaAnterior.start.getTime() + indice * 86400000);
            const diaStr = format(diaAnterior, 'yyyy-MM-dd');
            return {
              date: diaStr,
              label: format(diaAnterior, 'dd/MM', { locale: ptBR }),
              alerts:
                prevAlertsSeries?.filter((a) => sameLocalDay(a.created_at, diaStr)).length || 0,
              analyses:
                prevAnalysesSeries?.filter((a) => sameLocalDay(a.created_at, diaStr)).length || 0,
              detections:
                prevDetectionsSeries?.filter((d) => sameLocalDay(d.created_at, diaStr)).length || 0,
            };
          })
        )
      );

      // Taxa de reconhecimento = reconhecidos / tentativas de reconhecimento.
      // `recognition_logs` guarda uma linha por tentativa (`recognized`).
      const tentativas = recognitionData?.length ?? 0;
      const reconhecidas = recognitionData?.filter((r) => r.recognized).length ?? 0;
      setIndicadores({
        taxaReconhecimento: tentativas > 0 ? (reconhecidas / tentativas) * 100 : null,
        facesReconhecidas: reconhecidas,
      });

      const typeColors: Record<string, string> = ALERT_TYPE_COLORS;
      const typeCount: Record<string, number> = {};
      alertsData?.forEach((a) => {
        typeCount[a.type || 'other'] = (typeCount[a.type || 'other'] || 0) + 1;
      });
      const types: AlertsByType[] = Object.entries(typeCount).map(([type, count]) => ({
        type,
        count,
        percentage: totalAlerts > 0 ? (count / totalAlerts) * 100 : 0,
        color: typeColors[type] ?? ALERT_TYPE_COLORS.other ?? CHART_COLORS.gray,
      }));
      setAlertsByType(
        types.length > 0
          ? types
          : [{ type: 'Sem dados', count: 0, percentage: 100, color: CHART_COLORS.gray }]
      );

      // % de sondagens com status 'ok' no periodo. Sem nenhuma sondagem o dado
      // nao existe: -1 sinaliza "sem medicao" e a tela mostra "-" em vez de
      // inventar 100% ou 0%.
      const sondagensPorCamera = new Map<string, { total: number; ok: number }>();
      (healthData || []).forEach((h) => {
        const acc = sondagensPorCamera.get(h.camera_id) ?? { total: 0, ok: 0 };
        acc.total += 1;
        if (h.status === 'ok') acc.ok += 1;
        sondagensPorCamera.set(h.camera_id, acc);
      });
      const uptimeDaCamera = (cameraId: string): number => {
        const acc = sondagensPorCamera.get(cameraId);
        if (!acc || acc.total === 0) return -1;
        return (acc.ok / acc.total) * 100;
      };

      setCameraPerformance(
        (camerasData || []).slice(0, 5).map((camera) => ({
          id: camera.id,
          name: camera.name,
          alerts: alertsData?.filter((a) => a.camera_id === camera.id).length || 0,
          analyses: analysesData?.filter((a) => a.camera_id === camera.id).length || 0,
          uptime: uptimeDaCamera(camera.id),
          detections: detectionsData?.filter((d) => d.camera_id === camera.id).length || 0,
        }))
      );

      setHourlyData(
        Array.from({ length: 24 }, (_, hour) => ({
          hour,
          alerts: alertsData?.filter((a) => new Date(a.created_at).getHours() === hour).length || 0,
          activity:
            (analysesData?.filter((a) => new Date(a.created_at).getHours() === hour).length || 0) +
            (detectionsData?.filter(
              (d) => d.created_at && new Date(d.created_at).getHours() === hour
            ).length || 0),
        }))
      );
    } catch {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dateInterval]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Estatisticas em tempo real (N-102): recarrega os agregados quando alertas,
  // analises ou placas mudam, em vez de somar 1 no estado local.
  const { atualizadoEm, desconectado } = useAnalyticsRealtime(loadData);

  // Uptime medio do periodo: media das cameras que tiveram sondagem
  // (`uptime < 0` = sem medicao e fica de fora, em vez de virar 0%).
  const uptimeMedio = useMemo(() => {
    const medidas = cameraPerformance.filter((c) => c.uptime >= 0).map((c) => c.uptime);
    if (medidas.length === 0) return null;
    return medidas.reduce((soma, valor) => soma + valor, 0) / medidas.length;
  }, [cameraPerformance]);

  const exportReport = (fmt: 'csv' | 'xlsx' | 'pdf') => {
    if (chartData.length === 0) {
      toast.error('Nada para exportar no período selecionado');
      return;
    }
    const headers = [
      { key: 'label', label: 'Data' },
      { key: 'alerts', label: 'Alertas' },
      { key: 'analyses', label: 'Análises (IA)' },
      { key: 'detections', label: 'Detecções (Placa)' },
    ] as const;
    const linhas = chartData.map((d) => ({
      label: d.label,
      alerts: d.alerts,
      analyses: d.analyses,
      detections: d.detections,
    }));
    const nome = `visao-analytics-${format(new Date(), 'yyyy-MM-dd')}`;

    if (fmt === 'csv') {
      exportToCSV(linhas, nome, [...headers]);
      toast.success('CSV exportado');
      return;
    }
    if (fmt === 'pdf') {
      exportToPDF(linhas, nome, 'Relatório de Analytics', [...headers]);
      toast.success('PDF exportado');
      return;
    }
    // Excel (SpreadsheetML): abre no Excel/LibreOffice sem dependência extra.
    const celula = (v: unknown) =>
      `<Cell><Data ss:Type="${typeof v === 'number' ? 'Number' : 'String'}">${String(v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')}</Data></Cell>`;
    const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Worksheet ss:Name="Analytics"><Table>
<Row>${headers.map((h) => celula(h.label)).join('')}</Row>
${linhas.map((l) => `<Row>${celula(l.label)}${celula(l.alerts)}${celula(l.analyses)}${celula(l.detections)}</Row>`).join('\n')}
</Table></Worksheet></Workbook>`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([xml], { type: 'application/vnd.ms-excel' }));
    a.download = `${nome}.xls`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success('Planilha exportada');
  };

  return (
    <PageContent>
      <PageMeta
        title="Analytics"
        description="Estatísticas e relatórios do sistema de vigilância"
      />

      {/* Premium Header */}
      <div className="border-b border-border/40 bg-card/80 backdrop-blur-sm">
        <div className="container py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20">
                <BarChart3 className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
                <p className="text-muted-foreground mt-0.5 text-sm">
                  Estatísticas e relatórios do período
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
              <Select value={dateRange} onValueChange={(v) => setDateRange(v as DateRange)}>
                <SelectTrigger className="w-full sm:w-36 border-border/40">
                  <Calendar className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="24h">Últimas 24h</SelectItem>
                  <SelectItem value="7d">Últimos 7 dias</SelectItem>
                  <SelectItem value="30d">Últimos 30 dias</SelectItem>
                  <SelectItem value="90d">Últimos 90 dias</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2 ml-auto sm:ml-0">
                {/* Estatisticas em tempo real (N-102): pulso no lugar do
                    botao manual, com o instante da ultima atualizacao. */}
                <Badge
                  variant="secondary"
                  className="hidden sm:inline-flex gap-1.5 border-border/40 font-normal"
                  title={
                    desconectado
                      ? 'Sem conexao em tempo real - use Atualizar'
                      : 'Atualiza sozinho quando chegam alertas, analises ou leituras'
                  }
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      desconectado ? 'bg-muted-foreground' : 'bg-success animate-pulse'
                    )}
                  />
                  <span className="text-xs tabular-nums">
                    {atualizadoEm
                      ? `Atualizado ${format(atualizadoEm, 'HH:mm:ss')}`
                      : desconectado
                        ? 'Tempo real off'
                        : 'Tempo real'}
                  </span>
                </Badge>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    setRefreshing(true);
                    loadData();
                  }}
                  className="border-border/40 shrink-0"
                  aria-label="Atualizar analytics"
                >
                  <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="border-border/40">
                      <Download className="w-4 h-4 sm:mr-2" />
                      <span className="hidden sm:inline">Exportar</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => exportReport('csv')}>
                      <FileText className="w-4 h-4 mr-2" />
                      CSV
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => exportReport('xlsx')}>
                      <FileText className="w-4 h-4 mr-2" />
                      Excel
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => exportReport('pdf')}>
                      <FileText className="w-4 h-4 mr-2" />
                      PDF
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        toast.info('Envio por email não está configurado', {
                          description: 'Exporte em CSV, Excel ou PDF e envie pelo seu email.',
                        })
                      }
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      Email
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container py-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => (
                <KPICard key={i} data={{} as KPIData} loading />
              ))
            : kpis.map((kpi, i) => <KPICard key={i} data={kpi} />)}
        </div>

        {/* Comparacao com o periodo anterior (N-101) */}
        <AnalyticsComparison
          dados={comparacao}
          rotuloAnterior={`${format(dateInterval.start, 'dd/MM')} a ${format(
            new Date(dateInterval.start.getTime() - 1),
            'dd/MM/yyyy'
          )} - mesma duracao do periodo selecionado`}
          loading={loading}
        />

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card
            className="lg:col-span-2 border-border/40"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Tendência de Alertas</CardTitle>
              <CardDescription>Alertas por dia no período</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-[200px] w-full rounded-lg" />
              ) : (
                <SimpleBarChart
                  data={chartData}
                  dataKey="alerts"
                  color="bg-destructive"
                  height={200}
                />
              )}
            </CardContent>
          </Card>
          <Card className="border-border/40" style={{ boxShadow: 'var(--shadow-card)' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Alertas por Tipo</CardTitle>
              <CardDescription>Distribuição por categoria</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center">
              {loading ? (
                <Skeleton className="h-40 w-40 rounded-full" />
              ) : (
                <>
                  <DonutChart data={alertsByType} />
                  <div className="grid grid-cols-2 gap-2 mt-4 w-full">
                    {alertsByType.slice(0, 6).map((item, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <div
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate text-muted-foreground">{item.type}</span>
                        <span className="text-foreground ml-auto tabular-nums font-medium">
                          {item.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Performance & Hourly */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="border-border/40" style={{ boxShadow: 'var(--shadow-card)' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Performance por Câmera</CardTitle>
              <CardDescription>Top 5</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full rounded-lg" />
                  ))}
                </div>
              ) : cameraPerformance.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Camera className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Nenhuma câmera</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cameraPerformance.map((cam, i) => (
                    <div
                      key={cam.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/30 transition-colors"
                    >
                      <span className="text-sm font-medium w-6 text-muted-foreground tabular-nums">
                        #{i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium truncate">{cam.name}</span>
                          <Badge variant="secondary" className="text-xs">
                            {cam.alerts} alertas
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <Progress
                            value={cam.uptime > 0 ? cam.uptime : 0}
                            className="h-1.5 flex-1"
                          />
                          <span className="text-xs text-muted-foreground w-12 tabular-nums">
                            {cam.uptime < 0 ? '—' : `${cam.uptime.toFixed(1)}%`}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/40" style={{ boxShadow: 'var(--shadow-card)' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Distribuição por Hora</CardTitle>
              <CardDescription>Concentração de alertas</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-32 w-full rounded-lg" />
              ) : (
                <>
                  <HourlyHeatmap data={hourlyData} />
                  <div className="flex items-center justify-between mt-4 text-xs text-muted-foreground">
                    <span>Menor atividade</span>
                    <div className="flex items-center gap-1">
                      {[0.1, 0.3, 0.5, 0.7, 0.9].map((v, i) => (
                        <div
                          key={i}
                          className="w-4 h-4 rounded"
                          style={{ backgroundColor: `hsl(var(--destructive) / ${v * 0.8})` }}
                        />
                      ))}
                    </div>
                    <span>Maior atividade</span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Summary */}
        <Card className="border-border/40" style={{ boxShadow: 'var(--shadow-card)' }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Resumo do Período</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                {
                  label: 'Média Alertas/Dia',
                  value:
                    chartData.length > 0
                      ? Math.round(chartData.reduce((s, d) => s + d.alerts, 0) / chartData.length)
                      : 0,
                  icon: AlertTriangle,
                  color: 'text-destructive',
                },
                {
                  label: 'Pico de Alertas',
                  value: Math.max(...chartData.map((d) => d.alerts), 0),
                  icon: TrendingUp,
                  color: 'text-[hsl(var(--severity-medium))]',
                },
                {
                  label: 'Hora Mais Ativa',
                  value: `${hourlyData.reduce((max, d) => (d.alerts > (hourlyData[max]?.alerts || 0) ? hourlyData.indexOf(d) : max), 0)}h`,
                  icon: Clock,
                  color: 'text-primary',
                },
                {
                  label: 'Taxa de Reconhecimento',
                  value:
                    indicadores.taxaReconhecimento === null
                      ? '—'
                      : `${indicadores.taxaReconhecimento.toFixed(1)}%`,
                  icon: Target,
                  color: 'text-success',
                },
                {
                  label: 'Uptime Médio',
                  value: uptimeMedio === null ? '—' : `${uptimeMedio.toFixed(1)}%`,
                  icon: Activity,
                  color: 'text-primary',
                },
                {
                  label: 'Faces Reconhecidas',
                  value: indicadores.facesReconhecidas,
                  icon: ScanFace,
                  color: 'text-primary',
                },
              ].map((stat, i) => (
                <div
                  key={i}
                  className="text-center p-3.5 rounded-xl bg-muted/30 border border-border/30 transition-all hover:bg-muted/50 hover:border-border/50"
                >
                  <stat.icon className={cn('w-5 h-5 mx-auto mb-1.5', stat.color)} />
                  <p className="text-lg font-bold font-mono tabular-nums">{stat.value}</p>
                  <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mt-0.5">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </PageContent>
  );
}

export default AnalyticsPage;
