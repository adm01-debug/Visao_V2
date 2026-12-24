import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { Database } from '@/integrations/supabase/types';

export type EventReviewVerdict = Database['public']['Enums']['event_review_verdict'];

const VERDICT_LABEL: Record<EventReviewVerdict, string> = {
  true_positive: 'Alerta correto',
  false_positive: 'Falso positivo',
  false_negative: 'Deveria ter alertado antes',
  uncertain: 'Não dá para saber',
};

export const eventReviewVerdictLabel = (verdict: EventReviewVerdict): string =>
  VERDICT_LABEL[verdict] ?? verdict;

export interface EventReviewEntry {
  id: string;
  verdict: EventReviewVerdict;
  notes: string | null;
  reviewer_id: string;
  reviewed_at: string;
}

/** Última revisão humana registrada para este alerta, se houver. */
export function useEventReview(alertId: string | null) {
  return useQuery({
    queryKey: ['event-review', alertId],
    enabled: !!alertId,
    staleTime: 15_000,
    queryFn: async (): Promise<EventReviewEntry | null> => {
      const { data, error } = await supabase
        .from('event_reviews')
        .select('id,verdict,notes,reviewer_id,reviewed_at')
        .eq('alert_id', alertId as string)
        .order('reviewed_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data as EventReviewEntry | null) ?? null;
    },
  });
}

export interface SubmitEventReviewArgs {
  alertId: string;
  organizationId: string;
  verdict: EventReviewVerdict;
  notes?: string | null;
}

/**
 * Registra o veredito humano sobre um alerta (falso positivo, falso
 * negativo etc.) — é o feedback que alimenta ajuste futuro de limiares de
 * detecção, não uma tratativa operacional (isso é `useAlarmTreatment`).
 */
export function useSubmitEventReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ alertId, organizationId, verdict, notes }: SubmitEventReviewArgs) => {
      const { data: auth } = await supabase.auth.getUser();
      const reviewerId = auth.user?.id;
      if (!reviewerId) throw new Error('Sessão expirada — faça login de novo');

      const { error } = await supabase.from('event_reviews').insert({
        alert_id: alertId,
        organization_id: organizationId,
        reviewer_id: reviewerId,
        verdict,
        notes: notes || null,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['event-review', vars.alertId] });
      toast.success('Avaliação registrada');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Não foi possível registrar a avaliação');
    },
  });
}
