/**
 * N-088 - Retencao de gravacao configuravel por camera.
 *
 * `recording_configs` existe desde 9 migrations, tem RLS por usuario e um
 * CHECK de 1..3650 dias, mas nada na tela escrevia nela: `retention_days`
 * nunca saia do `DEFAULT 30`. Este hook e o unico caminho de escrita.
 */
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { toast } from 'sonner';

export type RecordingConfig = Database['public']['Tables']['recording_configs']['Row'];

export const RETENTION_MIN_DAYS = 1;
export const RETENTION_MAX_DAYS = 3650;

/** Dias de retencao que a limpeza usa para um clip desta camera. */
export const DEFAULT_RETENTION_DAYS = 30;

export function buildDefaultRecordingConfig(
  cameraId: string
): Omit<RecordingConfig, 'id' | 'user_id' | 'created_at' | 'updated_at'> {
  return {
    camera_id: cameraId,
    enabled: true,
    quality: 'medium',
    format: 'webm',
    max_duration_seconds: 3600,
    max_file_size_mb: 500,
    retention_days: DEFAULT_RETENTION_DAYS,
    record_on_motion: false,
    record_on_alert: true,
    pre_buffer_seconds: 5,
    post_buffer_seconds: 10,
  };
}

/** Aplica o teto/piso do banco antes de mandar, para o erro chegar legivel. */
export function clampRetentionDays(days: number): number {
  if (!Number.isFinite(days)) return DEFAULT_RETENTION_DAYS;
  return Math.min(RETENTION_MAX_DAYS, Math.max(RETENTION_MIN_DAYS, Math.round(days)));
}

export function useRecordingRetention() {
  const [configs, setConfigs] = useState<RecordingConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadConfigs = useCallback(async () => {
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setConfigs([]);
        return;
      }
      const { data, error } = await supabase
        .from('recording_configs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });
      if (error) throw error;
      setConfigs((data ?? []) as RecordingConfig[]);
    } catch {
      toast.error('Nao foi possivel carregar a retencao das cameras');
      setConfigs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConfigs();
  }, [loadConfigs]);

  const configFor = useCallback(
    (cameraId: string): RecordingConfig | undefined =>
      configs.find((c) => c.camera_id === cameraId),
    [configs]
  );

  /**
   * Grava (ou cria) a configuracao da camera. A tabela nao tem UNIQUE em
   * `camera_id`, entao a busca pelo registro existente e feita aqui — sem
   * isso, cada clique criaria uma linha nova e a leitura pegaria a primeira.
   */
  const saveRetention = useCallback(
    async (cameraId: string, retentionDays: number): Promise<boolean> => {
      const days = clampRetentionDays(retentionDays);
      setSaving(true);
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error('not_authenticated');

        const existing = configs.find((c) => c.camera_id === cameraId);
        if (existing) {
          const { data, error } = await supabase
            .from('recording_configs')
            .update({ retention_days: days, updated_at: new Date().toISOString() })
            .eq('id', existing.id)
            .eq('user_id', user.id)
            .select()
            .single();
          if (error) throw error;
          setConfigs((prev) =>
            prev.map((c) => (c.id === existing.id ? (data as RecordingConfig) : c))
          );
        } else {
          const { data, error } = await supabase
            .from('recording_configs')
            .insert({
              ...buildDefaultRecordingConfig(cameraId),
              user_id: user.id,
              retention_days: days,
            })
            .select()
            .single();
          if (error) throw error;
          setConfigs((prev) => [...prev, data as RecordingConfig]);
        }
        toast.success(`Retencao salva: ${days} dias`);
        return true;
      } catch {
        toast.error('Nao foi possivel salvar a retencao da camera');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [configs]
  );

  return { configs, loading, saving, configFor, saveRetention, loadConfigs };
}
