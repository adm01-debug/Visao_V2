/**
 * Metas de produtividade do titular, persistidas em `public.kpi_goals`.
 *
 * Antes desta tabela, `GoalsAlertsPage` mantinha `useState(DEFAULT_GOALS)`: o
 * gestor configurava alvo e liga/desliga, trocava de pagina e perdia tudo. O
 * catalogo de metricas continua no codigo (nome, unidade e direcao sao
 * propriedades da metrica); o banco guarda so alvo, limiar e se a meta vale.
 */
import { useCallback, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { DEFAULT_GOALS, type KPIGoal } from '@/pages/goals-alerts/goalsTypes';

interface KpiGoalRow {
  metric: string;
  target: number;
  alert_threshold: number;
  enabled: boolean;
}

/** Aplica as linhas gravadas sobre o catalogo; metrica desconhecida e ignorada. */
export function mergeGoals(base: readonly KPIGoal[], rows: readonly KpiGoalRow[]): KPIGoal[] {
  const porMetrica = new Map(rows.map((r) => [r.metric, r]));
  return base.map((g) => {
    const row = porMetrica.get(g.metric);
    if (!row) return g;
    return {
      ...g,
      target: Number(row.target),
      alertThreshold: Number(row.alert_threshold),
      enabled: row.enabled,
    };
  });
}

export function useKpiGoals() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading, isFetching, isError, error, errorUpdateCount, refetch } = useQuery({
    queryKey: ['kpi-goals', user?.id ?? null],
    enabled: Boolean(user),
    queryFn: async (): Promise<KpiGoalRow[]> => {
      const { data, error } = await (
        supabase.from('kpi_goals' as never) as unknown as {
          select: (cols: string) => Promise<{
            data: unknown;
            error: { message: string } | null;
          }>;
        }
      ).select('metric, target, alert_threshold, enabled');
      if (error) throw new Error(error.message);
      return (data as KpiGoalRow[] | null) ?? [];
    },
  });

  const rows = useMemo(() => data ?? [], [data]);
  const goals = useMemo(() => mergeGoals(DEFAULT_GOALS, rows), [rows]);

  /** O que acabou de ser gravado vale mesmo que a releitura seguinte falhe. */
  const guardarNoCache = (linhas: KpiGoalRow[]) =>
    queryClient.setQueryData(['kpi-goals', user?.id ?? null], linhas);

  const salvar = useMutation({
    mutationFn: async (proximas: readonly KPIGoal[]) => {
      if (!user) throw new Error('Sem sessão para salvar metas');
      const payload = proximas.map((g) => ({
        user_id: user.id,
        metric: g.metric,
        target: g.target,
        alert_threshold: g.alertThreshold,
        enabled: g.enabled,
      }));
      const { error } = await (
        supabase.from('kpi_goals' as never) as unknown as {
          upsert: (
            p: unknown,
            opts: { onConflict: string }
          ) => Promise<{ error: { message: string } | null }>;
        }
      ).upsert(payload, { onConflict: 'user_id,metric' });
      if (error) throw new Error(error.message);
      return payload;
    },
    onSuccess: (gravadas) => {
      guardarNoCache(gravadas);
      void queryClient.invalidateQueries({ queryKey: ['kpi-goals'] });
    },
  });

  /** Apaga os ajustes do titular; a tela volta ao catalogo padrao. */
  const restaurarPadrao = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Sem sessão para restaurar metas');
      const { error } = await (
        supabase.from('kpi_goals' as never) as unknown as {
          delete: () => {
            eq: (col: string, val: string) => Promise<{ error: { message: string } | null }>;
          };
        }
      )
        .delete()
        .eq('user_id', user.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      guardarNoCache([]);
      void queryClient.invalidateQueries({ queryKey: ['kpi-goals'] });
    },
  });

  const estaPersistido = useCallback(
    (metric: string) => rows.some((r) => r.metric === metric),
    [rows]
  );

  return {
    goals,
    isLoading,
    /**
     * `true` quando a leitura de `public.kpi_goals` falhou - tabela ausente em
     * producao, RLS sem policy ou rede. Sem isso a tela mostrava o catalogo
     * padrao como se fosse o ajuste do gestor, e a perda so aparecia ao salvar.
     */
    // `errorUpdateCount` mantem o aviso na tela enquanto a nova tentativa roda.
    persistenciaIndisponivel: isError || (data === undefined && errorUpdateCount > 0),
    /**
     * Enquanto for `false`, `goals` pode nao ser o que esta gravado (padrao ou
     * leitura velha): editar ou salvar apagaria dados.
     */
    leituraConfirmada: data !== undefined && !isError && !isFetching,
    tentarNovamente: refetch,
    tentando: isFetching,
    erroPersistencia: error instanceof Error ? error.message : null,
    salvar,
    restaurarPadrao,
    temAjusteSalvo: rows.length > 0,
    estaPersistido,
  };
}

export default useKpiGoals;
