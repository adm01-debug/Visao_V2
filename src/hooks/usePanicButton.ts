import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface PanicEvent {
  id: string;
  user_id: string;
  user_name: string | null;
  user_email: string | null;
  user_phone: string | null;
  latitude: number | null;
  longitude: number | null;
  location_address: string | null;
  resolved: boolean;
  resolved_at: string | null;
  resolved_by: string | null;
  notes: string | null;
  created_at: string;
}

export function usePanicButton() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    data: events = [],
    isLoading,
    isError,
    isPaused,
    refetch,
  } = useQuery({
    queryKey: ['panic-events'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('panic_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data || []) as unknown as PanicEvent[];
    },
    enabled: !!user,
  });

  const triggerPanic = useMutation({
    mutationFn: async () => {
      // Get geolocation
      let latitude: number | null = null;
      let longitude: number | null = null;
      const locationAddress: string | null = null;

      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
        );
        latitude = pos.coords.latitude;
        longitude = pos.coords.longitude;
      } catch {
        // Geolocation not available, proceed without it
      }

      const { error } = await supabase.from('panic_events').insert({
        user_id: user!.id,
        user_name: user!.email || null,
        user_email: user!.email || null,
        latitude,
        longitude,
        location_address: locationAddress,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['panic-events'] });
      toast({
        title: '🚨 PÂNICO ACIONADO',
        description: 'Alerta de pânico enviado com sucesso. Equipe de segurança notificada.',
        variant: 'destructive',
      });
    },
    onError: () => {
      toast({
        title: 'Erro',
        description: 'Falha ao enviar alerta de pânico.',
        variant: 'destructive',
      });
    },
  });

  const resolvePanic = useMutation({
    mutationFn: async ({ eventId, notes }: { eventId: string; notes?: string }) => {
      const updates: {
        resolved: boolean;
        resolved_at: string;
        resolved_by: string | null;
        notes?: string;
      } = {
        resolved: true,
        resolved_at: new Date().toISOString(),
        resolved_by: user!.email ?? null,
      };

      if (notes?.trim()) {
        updates.notes = notes.trim();
      }

      const { error } = await supabase.from('panic_events').update(updates).eq('id', eventId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['panic-events'] });
      toast({ title: 'Pânico Resolvido', description: 'Evento de pânico marcado como resolvido.' });
    },
    onError: () => {
      toast({
        title: 'Erro ao resolver',
        description: 'Não foi possível resolver o evento de pânico.',
        variant: 'destructive',
      });
    },
  });

  const unresolvedCount = events.filter((e) => !e.resolved).length;

  // Sem rede o React Query pausa a busca em vez de falhar.
  const falhou = isError || isPaused;

  return { events, isLoading, falhou, refetch, triggerPanic, resolvePanic, unresolvedCount };
}
