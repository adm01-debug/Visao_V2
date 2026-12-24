import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { describeShareRejection, type SharedEntryRow } from '@/lib/collab/collabEntriesView';

export interface CollabEntry extends SharedEntryRow {
  network_id: string;
  owner_org_id: string;
}

/**
 * Entradas da própria organização na rede.
 *
 * A RLS (`collab_entries_select_own`) já recorta por organização do chamador;
 * o filtro explícito só evita misturar redes quando o usuário tem mais de uma.
 */
export function useCollabEntries(networkId: string | null, orgIds: string[]) {
  return useQuery({
    queryKey: ['collab-entries', networkId, orgIds],
    enabled: !!networkId && orgIds.length > 0,
    staleTime: 15_000,
    queryFn: async (): Promise<CollabEntry[]> => {
      const { data, error } = await supabase
        .from('collab_entries')
        .select('id,network_id,owner_org_id,severity,reason,expires_at,revoked_at,created_at')
        .eq('network_id', networkId as string)
        .in('owner_org_id', orgIds)
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as CollabEntry[];
    },
  });
}

export interface CollabSighting {
  id: string;
  entry_id: string;
  reader_org_id: string;
  owner_org_id: string;
  camera_id: string | null;
  severity: number;
  confidence: number | null;
  entry_reason: string | null;
  matched_at: string;
}

/**
 * Avistamentos registrados na rede. A RLS de `collab_matches` libera as duas
 * pontas, então a mesma consulta devolve "quem leu a minha placa" e "qual placa
 * da rede eu confirmei" — o painel separa pelo campo `direction`.
 */
export function useCollabSightings(networkId: string | null, orgIds: string[]) {
  // As duas pontas do cruzamento interessam: quem leu a placa e quem a compartilhou.
  const scope = orgIds
    .flatMap((id) => ['owner_org_id.eq.' + id, 'reader_org_id.eq.' + id])
    .join(',');
  return useQuery({
    queryKey: ['collab-sightings', networkId, orgIds],
    enabled: !!networkId && orgIds.length > 0,
    staleTime: 15_000,
    queryFn: async (): Promise<CollabSighting[]> => {
      const { data, error } = await supabase
        .from('collab_matches')
        .select(
          'id,entry_id,reader_org_id,owner_org_id,camera_id,severity,confidence,entry_reason,matched_at'
        )
        .eq('network_id', networkId as string)
        .or(scope)
        .order('matched_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as CollabSighting[];
    },
  });
}

export interface ShareCollabPlateArgs {
  networkId: string;
  orgId: string;
  plate: string;
  severity: number;
  reason: string;
  ttlDays?: number | null;
}

/**
 * Compartilhar placa passa por uma edge porque `share_collab_plate` é
 * `service_role` apenas: exposta a `authenticated`, a rotina viraria oráculo
 * de placas (dá para descobrir o acervo alheio testando hashes).
 */
export function useShareCollabPlate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      args: ShareCollabPlateArgs
    ): Promise<{ accepted: boolean; rejection: string | null }> => {
      const { data, error } = await supabase.functions.invoke('collab-entries', {
        body: {
          action: 'share',
          networkId: args.networkId,
          orgId: args.orgId,
          plate: args.plate,
          severity: args.severity,
          reason: args.reason,
          ttlDays: args.ttlDays ?? null,
        },
      });
      if (error) throw new Error(error.message || 'Não foi possível compartilhar a placa');
      const payload = (data ?? {}) as { accepted?: boolean; rejection?: string | null };
      return { accepted: payload.accepted === true, rejection: payload.rejection ?? null };
    },
    onSuccess: (result, args) => {
      if (!result.accepted) {
        toast.error(describeShareRejection(result.rejection));
        return;
      }
      void queryClient.invalidateQueries({
        queryKey: ['collab-entries', args.networkId, args.orgId],
      });
      toast.success('Placa compartilhada com a rede');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Não foi possível compartilhar a placa');
    },
  });
}

export function useRevokeCollabEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      entryId: string;
      orgId: string;
      networkId: string;
    }): Promise<boolean> => {
      const { data, error } = await supabase.functions.invoke('collab-entries', {
        body: {
          action: 'revoke',
          networkId: args.networkId,
          orgId: args.orgId,
          entryId: args.entryId,
        },
      });
      if (error) throw new Error(error.message || 'Não foi possível revogar o compartilhamento');
      return ((data ?? {}) as { revoked?: boolean }).revoked === true;
    },
    onSuccess: (revoked, args) => {
      if (!revoked) {
        toast.error('A placa já estava revogada ou não pertence à sua organização.');
        return;
      }
      void queryClient.invalidateQueries({
        queryKey: ['collab-entries', args.networkId, args.orgId],
      });
      toast.success('Compartilhamento revogado');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Não foi possível revogar o compartilhamento');
    },
  });
}
