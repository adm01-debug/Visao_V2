import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { assessCronFreshness, type FreshnessStatus } from '@/lib/cronSchedule';

export interface CronHealthRow {
  jobname: string;
  schedule: string;
  active: boolean;
  failed_7d: number;
  last_run: string | null;
  last_status: string | null;
}

export interface CronFreshnessEntry extends CronHealthRow, FreshnessStatus {}

interface OperationalMetricsSlice {
  cron_health?: CronHealthRow[];
  generated_at?: string;
}

/**
 * Wave 34 — Hook global de freshness dos crons.
 *
 * - Consulta `get_operational_metrics` (admin-only) via RPC.
 * - Derivar `stale` / `never` / `on_time` por job usando `assessCronFreshness`.
 * - Habilitado somente quando `enabled=true` (páginas admin) para não gerar
 *   requisições 403 em contas sem permissão.
 *
 * O queryFn NUNCA rejeita — qualquer erro (403, 500, etc.) retorna array vazio.
 * Evita loop de retry no React Query + Suspense.
 */
export function useCronFreshness(enabled: boolean) {
  return useQuery({
    queryKey: ['cron-freshness'],
    enabled,
    refetchInterval: 60_000,
    staleTime: 30_000,
    retry: false,
    queryFn: async (): Promise<CronFreshnessEntry[]> => {
      const { data, error } = await supabase.rpc('get_operational_metrics');

      if (error) {
        // 500 (erro interno), 403 (sem permissão), ou qualquer falha — array vazio.
        return [];
      }

      const slice = data as unknown as OperationalMetricsSlice;
      const rows = slice.cron_health ?? [];
      const now = new Date();
      // Rotina desligada não está atrasada: ela parou porque alguém a pausou.
      return rows
        .filter((r) => r.active)
        .map((r) => ({ ...r, ...assessCronFreshness(r.schedule, r.last_run, now) }));
    },
  });
}
