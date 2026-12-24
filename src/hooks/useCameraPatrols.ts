import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface PatrolStopInput {
  preset_id: string;
  dwell_seconds: number;
}

export interface PatrolStop extends PatrolStopInput {
  id: string;
  stop_order: number;
  preset_number: number | null;
  preset_name: string | null;
}

export interface CameraPatrol {
  id: string;
  camera_id: string;
  name: string;
  loop_enabled: boolean;
  stops: PatrolStop[];
}

/** Patrulhas da câmera, com os presets de cada parada já resolvidos. */
export function useCameraPatrols(cameraId: string | null) {
  return useQuery({
    queryKey: ['camera-patrols', cameraId],
    enabled: !!cameraId,
    staleTime: 15_000,
    queryFn: async (): Promise<CameraPatrol[]> => {
      const { data, error } = await supabase
        .from('camera_patrols')
        .select(
          'id,camera_id,name,loop_enabled,' +
            'camera_patrol_stops(id,preset_id,stop_order,dwell_seconds,camera_presets(preset_number,name))'
        )
        .eq('camera_id', cameraId as string)
        .order('created_at', { ascending: true });
      if (error) throw error;

      return (data ?? []).map((p) => {
        const row = p as unknown as {
          id: string;
          camera_id: string;
          name: string;
          loop_enabled: boolean;
          camera_patrol_stops: Array<{
            id: string;
            preset_id: string;
            stop_order: number;
            dwell_seconds: number;
            camera_presets: { preset_number: number; name: string | null } | null;
          }>;
        };
        const stops = [...row.camera_patrol_stops]
          .sort((a, b) => a.stop_order - b.stop_order)
          .map((s) => ({
            id: s.id,
            preset_id: s.preset_id,
            dwell_seconds: s.dwell_seconds,
            stop_order: s.stop_order,
            preset_number: s.camera_presets?.preset_number ?? null,
            preset_name: s.camera_presets?.name ?? null,
          }));
        return {
          id: row.id,
          camera_id: row.camera_id,
          name: row.name,
          loop_enabled: row.loop_enabled,
          stops,
        };
      });
    },
  });
}

export interface CreatePatrolArgs {
  cameraId: string;
  userId: string;
  name: string;
  loopEnabled: boolean;
  stops: PatrolStopInput[];
}

/** Cria a patrulha e suas paradas numa única transação lógica (patrol → stops). */
export function useCreatePatrol() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ cameraId, userId, name, loopEnabled, stops }: CreatePatrolArgs) => {
      if (stops.length < 2) throw new Error('Uma patrulha precisa de ao menos 2 paradas');

      const { data: patrol, error: patrolError } = await supabase
        .from('camera_patrols')
        .insert({ camera_id: cameraId, user_id: userId, name, loop_enabled: loopEnabled })
        .select('id')
        .single();
      if (patrolError) throw new Error(patrolError.message);

      const { error: stopsError } = await supabase.from('camera_patrol_stops').insert(
        stops.map((s, i) => ({
          patrol_id: patrol.id,
          preset_id: s.preset_id,
          stop_order: i,
          dwell_seconds: s.dwell_seconds,
        }))
      );
      if (stopsError) {
        await supabase.from('camera_patrols').delete().eq('id', patrol.id);
        throw new Error(stopsError.message);
      }
      return patrol.id;
    },
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['camera-patrols', vars.cameraId] });
      toast.success('Patrulha criada');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Não foi possível criar a patrulha');
    },
  });
}

export function useDeletePatrol() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ patrolId }: { patrolId: string; cameraId: string }) => {
      const { error } = await supabase.from('camera_patrols').delete().eq('id', patrolId);
      if (error) throw new Error(error.message);
    },
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['camera-patrols', vars.cameraId] });
      toast.success('Patrulha removida');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Não foi possível remover a patrulha');
    },
  });
}
