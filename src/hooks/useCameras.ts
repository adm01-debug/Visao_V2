import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { querySignal } from '@/lib/queryTimeout';

/**
 * `cameras.detected_people` nao tem escritor: a coluna nasceu de um seed antigo
 * (6 cameras para cada valor de uma lista fixa) e nenhuma edge a atualiza. A
 * contagem real vive em `analysis_history` e sai por `usePeopleCountFromAnalyses`.
 * Zerar aqui evita que painel e relatorio exibam numero inventado quando uma
 * camera real for cadastrada.
 */
function semContagemInventada(row: DbCamera): DbCamera {
  return row.detected_people ? { ...row, detected_people: 0 } : row;
}

export type DbCamera = Tables<'cameras'>;
export type DbCameraInsert = TablesInsert<'cameras'>;
export type DbCameraUpdate = TablesUpdate<'cameras'>;

export function useCameras() {
  const [cameras, setCameras] = useState<DbCamera[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const fetchCameras = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('cameras')
        .select('*')
        .order('name', { ascending: true })
        .abortSignal(querySignal());

      if (error) throw error;
      setCameras((data || []).map(semContagemInventada));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar câmeras';
      setError(message);
      // rm
    } finally {
      setLoading(false);
    }
  };

  const createCamera = async (camera: Omit<DbCameraInsert, 'user_id'>) => {
    if (!user) throw new Error('Usuário não autenticado');

    try {
      const { data, error } = await supabase
        .from('cameras')
        .insert({ ...camera, user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      setCameras((prev) => [...prev, semContagemInventada(data)]);
      toast.success('Câmera criada com sucesso');
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao criar câmera';
      toast.error(message);
      throw err;
    }
  };

  const updateCamera = async (id: string, updates: DbCameraUpdate) => {
    try {
      const { data, error } = await supabase
        .from('cameras')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      setCameras((prev) => prev.map((c) => (c.id === id ? semContagemInventada(data) : c)));
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao atualizar câmera';
      toast.error(message);
      throw err;
    }
  };

  const deleteCamera = async (id: string) => {
    try {
      const { error } = await supabase.from('cameras').delete().eq('id', id);

      if (error) throw error;
      setCameras((prev) => prev.filter((c) => c.id !== id));
      toast.success('Câmera excluída com sucesso');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao excluir câmera';
      toast.error(message);
      throw err;
    }
  };

  useEffect(() => {
    if (user) {
      fetchCameras();
    }
  }, [user]);

  return {
    cameras,
    loading,
    error,
    fetchCameras,
    refetch: fetchCameras,
    createCamera,
    updateCamera,
    deleteCamera,
  };
}
