/**
 * VISÃO - Sistema de Vigilância Inteligente
 * Hook para o log de ações por etapa do motor de regras.
 *
 * `rule_executions` responde "a regra disparou". `rule_action_log` responde
 * "por que cada etapa saiu ou não". Sem ele, uma regra que casou mas teve
 * todas as ações recusadas (`notify` sem canal, perímetro não comprovado)
 * parecia simplesmente não ter sido avaliada.
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type RuleActionOutcome = 'done' | 'rejected' | 'skipped' | 'failed';

interface RuleActionLogRow {
  id: number;
  rule_id: string;
  alert_id: string;
  user_id: string;
  action: string;
  outcome: RuleActionOutcome;
  detail: string | null;
  is_test: boolean;
  created_at: string;
  rule: { name: string } | null;
}

export interface RuleActionLogEntry extends Omit<RuleActionLogRow, 'rule'> {
  rule?: { name: string } | null;
}

export function useRuleActionLog(ruleId?: string, limit = 100) {
  const query = useQuery({
    queryKey: ['rule-action-log', ruleId, limit],
    queryFn: async (): Promise<RuleActionLogEntry[]> => {
      const builder = supabase
        .from('rule_action_log')
        .select(
          'id, rule_id, alert_id, user_id, action, outcome, detail, is_test, created_at, rule:rules(name)'
        )
        .order('created_at', { ascending: false })
        .limit(limit);

      const { data, error } = await (ruleId ? builder.eq('rule_id', ruleId) : builder);
      if (error) throw error;

      const rows = (data ?? []) as unknown as RuleActionLogRow[];
      return rows.map(({ rule, ...rest }) => ({ ...rest, rule }));
    },
  });

  const entries = query.data ?? [];

  const getStats = () => ({
    done: entries.filter((e) => e.outcome === 'done').length,
    rejected: entries.filter((e) => e.outcome === 'rejected').length,
    skipped: entries.filter((e) => e.outcome === 'skipped').length,
    failed: entries.filter((e) => e.outcome === 'failed').length,
  });

  return {
    entries,
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    getStats,
  };
}
