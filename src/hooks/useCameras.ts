import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { querySignal } from '@/lib/queryTimeout';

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
      setCameras(data || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar cÃ¢meras';
      setError(message);
      // rm
    } finally {
      setLoading(false);
    }
  };

  const createCamera = async (camera: Omit<DbCameraInsert, 'user_id'>) => {
    if (!user) throw new Error('UsuÃ¡rio nÃ£o autenticado');

    try {
      const { data, error } = await supabase
        .from('cameras')
        .insert({ ...camera, user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      setCameras((prev) => [...prev, data]);
      toast.success('CÃ¢mera criada com sucesso');
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao criar cÃ¢mera';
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
      setCameras((prev) => prev.map((c) => (c.id === id ? data : c)));
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao atualizar cÃ¢mera';
      toast.error(message);
      throw err;
    }
  };

  const deleteCamera = async (id: string) => {
    try {
      const { error } = await supabase.from('cameras').delete().eq('id', id);

      if (error) throw error;
      setCameras((prev) => prev.filter((c) => c.id !== id));
      toast.success('CÃ¢mera excluÃ­da com sucesso');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao excluir cÃ¢mera';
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
