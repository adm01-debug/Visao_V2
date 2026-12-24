/**
 * VISÃO — useCameraDetectionRules
 *
 * CRUD das regras de detecção visual (`camera_detection_rules`). É esta tabela
 * que `process-frame` consulta para decidir se uma detecção vira alerta
 * (`min_confidence`, `min_count`, rótulos, categorias, janela de horário,
 * cooldown). Sem superfície de edição a tabela fica vazia e o pipeline nunca
 * gera alerta — por isso o hook é a única porta de escrita da UI.
 */
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { usePrimaryOrganization } from '@/hooks/useChronicSeries';
import { querySignal } from '@/lib/queryTimeout';

export type CameraDetectionRule = Tables<'camera_detection_rules'>;
export type CameraDetectionRuleInsert = Omit<
  TablesInsert<'camera_detection_rules'>,
  'created_by' | 'organization_id' | 'camera_id'
>;

export function useCameraDetectionRules(cameraId: string | null) {
  const { user } = useAuth();
  const { organizationId } = usePrimaryOrganization();
  const [rules, setRules] = useState<CameraDetectionRule[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRules = useCallback(async () => {
    if (!cameraId) {
      setRules([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('camera_detection_rules')
        .select('*')
        .eq('camera_id', cameraId)
        .order('created_at', { ascending: false })
        .abortSignal(querySignal());
      if (fetchError) throw fetchError;
      setRules(data ?? []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar regras de detecção';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [cameraId]);

  useEffect(() => {
    void fetchRules();
  }, [fetchRules]);

  const createRule = async (input: CameraDetectionRuleInsert) => {
    if (!user) throw new Error('Usuário não autenticado');
    if (!cameraId) throw new Error('Câmera não selecionada');
    if (!organizationId) throw new Error('Organização não encontrada');
    const { data, error: insertError } = await supabase
      .from('camera_detection_rules')
      .insert({
        ...input,
        camera_id: cameraId,
        organization_id: organizationId,
        created_by: user.id,
      })
      .select()
      .single();
    if (insertError) {
      toast.error(insertError.message);
      throw insertError;
    }
    setRules((prev) => [data, ...prev]);
    toast.success('Regra de detecção criada');
    return data;
  };

  const updateRule = async (id: string, patch: TablesUpdate<'camera_detection_rules'>) => {
    const { data, error: updateError } = await supabase
      .from('camera_detection_rules')
      .update(patch)
      .eq('id', id)
      .select()
      .single();
    if (updateError) {
      toast.error(updateError.message);
      throw updateError;
    }
    setRules((prev) => prev.map((r) => (r.id === id ? data : r)));
    return data;
  };

  const deleteRule = async (id: string) => {
    const { error: deleteError } = await supabase
      .from('camera_detection_rules')
      .delete()
      .eq('id', id);
    if (deleteError) {
      toast.error(deleteError.message);
      throw deleteError;
    }
    setRules((prev) => prev.filter((r) => r.id !== id));
    toast.success('Regra de detecção removida');
  };

  const toggleRule = async (rule: CameraDetectionRule) => {
    await updateRule(rule.id, { enabled: !rule.enabled });
    toast.success(rule.enabled ? 'Regra desativada' : 'Regra ativada');
  };

  return {
    rules,
    loading,
    error,
    canWrite: Boolean(user && organizationId && cameraId),
    refetch: fetchRules,
    createRule,
    updateRule,
    deleteRule,
    toggleRule,
  };
}
