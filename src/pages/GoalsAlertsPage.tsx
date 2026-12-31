/**
 * VISÃO - Metas e Alertas Inteligentes (Refactored)
 */
import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Target, AlertTriangle, CheckCircle, Users, Zap, Settings, BarChart3 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { AnimatePresence } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

import { generateKPIs, getScoreColor, type KPIGoal } from './goals-alerts/goalsTypes';
import { CollaboratorKPICard } from './goals-alerts/CollaboratorKPICard';
import { GoalsSettingsPanel } from './goals-alerts/GoalsSettingsPanel';
import { PageMeta } from '@/components/PageMeta';
import { PageContent } from '@/components/layout/MainLayout';
import { useKpiGoals } from '@/hooks/useKpiGoals';
import { toast } from 'sonner';

/** Grafico so existe com medicao real: sem nota, a tela diz o motivo. */
function EmptyChart() {
  return (
    <div className="h-[200px] flex flex-col items-center justify-center gap-1 text-center">
      <p className="text-sm text-muted-foreground">Sem medição</p>
      <p className="text-[11px] text-muted-foreground/70">
        Nenhuma meta tem valor apurado até agora
      </p>
    </div>
  );
}

export default function GoalsAlertsPage() {
  const { user: _user } = useAuth();
  // As metas vem de public.kpi_goals (por titular) aplicadas sobre o catalogo
  // DEFAULT_GOALS. `rascunho` segura a edicao ate o gestor salvar, para o painel
  // nao gravar a cada tecla.
  const {
    goals: metasSalvas,
    salvar,
    restaurarPadrao,
    temAjusteSalvo,
    persistenciaIndisponivel,
    erroPersistencia,
    leituraConfirmada,
    tentarNovamente,
    tentando,
  } = useKpiGoals();
  const [rascunho, setRascunho] = useState<KPIGoal[] | null>(null);
  const goals = rascunho ?? metasSalvas;
  const metasAlteradas =
    rascunho !== null && JSON.stringify(rascunho) !== JSON.stringify(metasSalvas);
  const [showSettings, setShowSettings] = useState(false);
  const [departmentFilter, setDepartmentFilter] = useState('all');

  const { data: persons = [], isLoading } = useQuery({
    queryKey: ['goals-persons'],
    queryFn: async () => {
      const { data } = await supabase
        .from('registered_persons')
        .select('id, name, department, role')
        .eq('is_active', true)
        .order('name');
      return data || [];
    },
  });

  const departments = useMemo(() => {
    const depts = new Set(persons.map((p) => p.department).filter(Boolean));
    return Array.from(depts) as string[];
  }, [persons]);

  const collaboratorKPIs = useMemo(() => {
    const filteredPersons =
      departmentFilter === 'all'
        ? persons
        : persons.filter((p) => p.department === departmentFilter);
    // Sem colaborador cadastrado nao ha KPI: a tela mostra estado vazio em vez de
    // inventar gente. Os 8 nomes ficticios que ficavam aqui alimentavam os cartoes
    // de topo e o grafico como se fossem medicao real.
    return filteredPersons.map((p) => generateKPIs(p.id, p.name, p.department, goals));
  }, [persons, goals, departmentFilter]);

  const totalAlerts = collaboratorKPIs.reduce(
    (s, c) => s + c.kpis.filter((k) => k.status === 'critical').length,
    0
  );
  const totalWarnings = collaboratorKPIs.reduce(
    (s, c) => s + c.kpis.filter((k) => k.status === 'warning').length,
    0
  );
  // Nenhuma nota existe enquanto nao houver medicao real: media e "dentro da meta"
  // ficam nulas e a tela escreve "Sem medicao" em vez de 0%.
  const comNota = collaboratorKPIs.filter((c) => c.overallScore !== null);
  const avgScore =
    comNota.length > 0
      ? Math.round(comNota.reduce((s, c) => s + (c.overallScore as number), 0) / comNota.length)
      : null;
  const onTrackCount = comNota.filter((c) => (c.overallScore as number) >= 80).length;
  const semMedicao = comNota.length === 0;
  const semColaboradores = !isLoading && collaboratorKPIs.length === 0;

  const scoreDistribution = useMemo(() => {
    const buckets = [
      { range: '90-100', count: 0, fill: 'hsl(var(--chart-1))' },
      { range: '70-89', count: 0, fill: 'hsl(var(--chart-2))' },
      { range: '50-69', count: 0, fill: 'hsl(var(--chart-3))' },
      { range: '0-49', count: 0, fill: 'hsl(var(--chart-4))' },
    ];
    collaboratorKPIs.forEach((c) => {
      if (c.overallScore === null) return;
      if (c.overallScore >= 90) {
        if (buckets[0]) buckets[0].count++;
      } else if (c.overallScore >= 70) {
        if (buckets[1]) buckets[1].count++;
      } else if (c.overallScore >= 50) {
        if (buckets[2]) buckets[2].count++;
      } else {
        if (buckets[3]) buckets[3].count++;
      }
    });
    return buckets;
  }, [collaboratorKPIs]);

  const goalPerformance = useMemo(() => {
    return goals
      .filter((g) => g.enabled)
      .map((g) => {
        const onTarget = collaboratorKPIs.filter((c) =>
          c.kpis.find((k) => k.goalId === g.id && k.status === 'on_track')
        ).length;
        return {
          name: g.name.substring(0, 20),
          onTarget,
          total: collaboratorKPIs.filter((c) => c.kpis.some((k) => k.goalId === g.id)).length,
        };
      });
  }, [goals, collaboratorKPIs]);

  return (
    <PageContent maxWidth="xl">
      <PageMeta
        title="Metas e Alertas"
        description="Configure metas inteligentes e KPIs de desempenho"
      />
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Target className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Metas e Alertas Inteligentes</h1>
            <p className="text-sm text-muted-foreground">
              KPIs visuais e alertas automáticos por colaborador
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Departamento" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {departments.map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => setShowSettings(!showSettings)}>
            <Settings className="h-3.5 w-3.5 mr-1.5" /> Metas
          </Button>
        </div>
      </div>

      {persistenciaIndisponivel && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm"
        >
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-destructive" />
          <div className="space-y-1">
            <p className="font-medium text-destructive">Não foi possível carregar as suas metas</p>
            <p className="text-muted-foreground">
              O que aparece abaixo pode não ser o que está gravado. Para não apagar nada, a edição
              fica desativada até a leitura dar certo.
              {erroPersistencia ? ` Detalhe técnico: ${erroPersistencia}` : ''}
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={tentando}
              onClick={() => void tentarNovamente()}
            >
              Tentar novamente
            </Button>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4" hidden={semColaboradores}>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <BarChart3 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p
                className={`text-2xl font-bold ${avgScore === null ? 'text-muted-foreground' : getScoreColor(avgScore)}`}
              >
                {avgScore === null ? 'Sem medição' : `${avgScore}%`}
              </p>
              <p className="text-[11px] text-muted-foreground">Score Médio</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-success/10">
              <CheckCircle className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {semMedicao ? '—' : `${onTrackCount}/${comNota.length}`}
              </p>
              <p className="text-[11px] text-muted-foreground">Dentro da Meta</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-warning/10">
              <AlertTriangle className="h-5 w-5 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalWarnings}</p>
              <p className="text-[11px] text-muted-foreground">Avisos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-destructive/10">
              <Zap className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalAlerts}</p>
              <p className="text-[11px] text-muted-foreground">Alertas Críticos</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <AnimatePresence>
        {showSettings && (
          <GoalsSettingsPanel
            goals={goals}
            bloqueado={!leituraConfirmada}
            onToggle={(id) =>
              setRascunho((prev) =>
                (prev ?? metasSalvas).map((g) => (g.id === id ? { ...g, enabled: !g.enabled } : g))
              )
            }
            onUpdateTarget={(id, value) =>
              setRascunho((prev) =>
                (prev ?? metasSalvas).map((g) => (g.id === id ? { ...g, target: value } : g))
              )
            }
            alterado={metasAlteradas}
            salvando={salvar.isPending}
            podeRestaurar={temAjusteSalvo}
            restaurando={restaurarPadrao.isPending}
            onSalvar={() => {
              salvar.mutate(goals, {
                onSuccess: () => {
                  setRascunho(null);
                  toast.success('Metas salvas');
                },
                onError: (err) =>
                  toast.error(err instanceof Error ? err.message : 'Falha ao salvar as metas'),
              });
            }}
            onRestaurar={() => {
              restaurarPadrao.mutate(undefined, {
                onSuccess: () => {
                  setRascunho(null);
                  toast.success('Metas voltaram ao padrão');
                },
                onError: (err) =>
                  toast.error(err instanceof Error ? err.message : 'Falha ao restaurar as metas'),
              });
            }}
          />
        )}
      </AnimatePresence>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" hidden={semColaboradores}>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Distribuição de Scores</CardTitle>
          </CardHeader>
          <CardContent>
            {semMedicao ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={scoreDistribution}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                  <XAxis
                    dataKey="range"
                    tick={{ fontSize: 11 }}
                    className="fill-muted-foreground"
                  />
                  <YAxis tick={{ fontSize: 11 }} className="fill-muted-foreground" />
                  <Tooltip />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {scoreDistribution.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Performance por Meta</CardTitle>
          </CardHeader>
          <CardContent>
            {semMedicao ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={goalPerformance} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                  <XAxis type="number" tick={{ fontSize: 10 }} className="fill-muted-foreground" />
                  <YAxis
                    dataKey="name"
                    type="category"
                    tick={{ fontSize: 9 }}
                    width={120}
                    className="fill-muted-foreground"
                  />
                  <Tooltip />
                  <Bar
                    dataKey="onTarget"
                    name="No alvo"
                    fill="hsl(var(--chart-1))"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Collaborator KPI Cards */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" /> KPIs por Colaborador
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-40 w-full" />
              ))}
            </div>
          ) : semColaboradores ? (
            <div className="py-16 text-center">
              <Users className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-40" />
              <p className="font-medium text-foreground">
                {departmentFilter === 'all'
                  ? 'Nenhum colaborador cadastrado'
                  : 'Nenhum colaborador neste departamento'}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {departmentFilter === 'all'
                  ? 'Cadastre colaboradores em Gestão → Colaboradores.'
                  : 'Troque o filtro de departamento para ver os colaboradores cadastrados.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...collaboratorKPIs]
                // Sem nota vai para o fim; -1 evita calcular com null.
                .sort((a, b) => (a.overallScore ?? -1) - (b.overallScore ?? -1))
                .map((c, idx) => (
                  <CollaboratorKPICard key={c.personId} collaborator={c} index={idx} />
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </PageContent>
  );
}
