import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useRealtimeAlerts } from './useRealtimeAlerts';
import { querySignal } from '@/lib/queryTimeout';
import { enfileirarSeOffline, MENSAGEM_NA_FILA } from '@/lib/offlineMutations';

export type DbAlert = Tables<'alerts'>;
export type DbAlertInsert = TablesInsert<'alerts'>;
export type DbAlertUpdate = TablesUpdate<'alerts'>;

export function useAlerts() {
  const [alerts, setAlerts] = useState<DbAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [carregou, setCarregou] = useState(false);
  const { user } = useAuth();

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      setError(null);
      const { data, error } = await supabase
        .from('alerts')
        .select('*')
        .order('timestamp', { ascending: false })
        .abortSignal(querySignal());

      if (error) throw error;
      setAlerts(data || []);
      setCarregou(true);
      // uma busca sobreposta pode ter gravado erro depois do inicio desta
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar alertas';
      setError(message);
      // rm
    } finally {
      setLoading(false);
    }
  };

  const createAlert = async (alert: Omit<DbAlertInsert, 'user_id'>) => {
    if (!user) throw new Error('Usuário não autenticado');

    try {
      const { data, error } = await supabase
        .from('alerts')
        .insert({ ...alert, user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      // Don't update state here - realtime will handle it
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao criar alerta';
      toast.error(message);
      throw err;
    }
  };

  const markAsRead = async (id: string) => {
    if (
      await enfileirarSeOffline({ type: 'update', table: 'alerts', data: { id, is_read: true } })
    ) {
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, is_read: true } : a)));
      toast.info(MENSAGEM_NA_FILA);
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('alerts')
        .update({ is_read: true })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      // Don't update state here - realtime will handle it
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao marcar alerta como lido';
      toast.error(message);
      throw err;
    }
  };

  const markAllAsRead = async () => {
    const naoLidos = alerts.filter((a) => !a.is_read).map((a) => a.id);
    if (naoLidos.length === 0) return;
    if (navigator.onLine === false) {
      for (const id of naoLidos) {
        await enfileirarSeOffline({ type: 'update', table: 'alerts', data: { id, is_read: true } });
      }
      setAlerts((prev) => prev.map((a) => ({ ...a, is_read: true })));
      toast.info(MENSAGEM_NA_FILA);
      return;
    }

    try {
      const { error } = await supabase
        .from('alerts')
        .update({ is_read: true })
        .eq('is_read', false);

      if (error) throw error;
      setAlerts((prev) => prev.map((a) => ({ ...a, is_read: true })));
      toast.success('Todos os alertas marcados como lidos');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao marcar alertas como lidos';
      toast.error(message);
      throw err;
    }
  };

  const deleteAlert = async (id: string) => {
    if (await enfileirarSeOffline({ type: 'delete', table: 'alerts', data: { id } })) {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
      toast.info(MENSAGEM_NA_FILA);
      return;
    }

    try {
      const { error } = await supabase.from('alerts').delete().eq('id', id);

      if (error) throw error;
      // O banco arquiva em vez de apagar: não chega evento de exclusão para tirar da lista.
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao excluir alerta';
      toast.error(message);
      throw err;
    }
  };

  /**
   * Tira das listas sem apagar: o gatilho do banco converte a exclusão em arquivamento. Vai num
   * comando só para virar um lote só, que o administrador desfaz de uma vez.
   */
  const archiveAlerts = async (ids: string[]) => {
    if (ids.length === 0) return;
    const agora: string[] = [];
    for (const id of ids) {
      if (!(await enfileirarSeOffline({ type: 'delete', table: 'alerts', data: { id } }))) {
        agora.push(id);
      }
    }
    if (agora.length > 0) {
      const { error } = await supabase.from('alerts').delete().in('id', agora);
      if (error) {
        toast.error('Não foi possível arquivar. Nada mudou.');
        throw error;
      }
      toast.success(agora.length === 1 ? 'Alerta arquivado' : `${agora.length} alertas arquivados`);
    }
    if (agora.length < ids.length) toast.info(MENSAGEM_NA_FILA);
    // O banco arquiva em vez de apagar: não chega evento de exclusão para tirar da lista.
    setAlerts((prev) => prev.filter((a) => !ids.includes(a.id)));
  };

  // Realtime handlers
  const handleNewAlert = useCallback((newAlert: DbAlert) => {
    setAlerts((prev) => {
      // Check if alert already exists to avoid duplicates
      if (prev.some((a) => a.id === newAlert.id)) return prev;
      return [newAlert, ...prev];
    });
  }, []);

  const handleAlertUpdated = useCallback((updatedAlert: DbAlert) => {
    setAlerts((prev) => prev.map((a) => (a.id === updatedAlert.id ? updatedAlert : a)));
  }, []);

  const handleAlertDeleted = useCallback((alertId: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  }, []);

  // Subscribe to realtime updates
  useRealtimeAlerts({
    onNewAlert: handleNewAlert,
    onAlertUpdated: handleAlertUpdated,
    onAlertDeleted: handleAlertDeleted,
    enabled: !!user,
  });

  useEffect(() => {
    if (user) {
      fetchAlerts();
    }
  }, [user]);

  return {
    alerts,
    loading,
    error,
    /**
     * A busca falhou e o historico nunca chegou (ou nao ha nada na tela): zero e
     * lista vazia nao querem dizer "sem alertas". Um alerta solto do realtime
     * nao conta como historico.
     */
    semDados: error !== null && (!carregou || alerts.length === 0),
    fetchAlerts,
    refetch: fetchAlerts,
    createAlert,
    markAsRead,
    markAllAsRead,
    deleteAlert,
    archiveAlerts,
    unreadCount: alerts.filter((a) => !a.is_read).length,
  };
}
