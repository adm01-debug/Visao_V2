import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { querySignal } from '@/lib/queryTimeout';
import { enfileirarSeOffline, estaOffline, MENSAGEM_NA_FILA } from '@/lib/offlineMutations';
import { assinarUrlsDaMiniatura } from '@/lib/cameraThumbnailUrl';

export type DbCamera = Tables<'cameras'>;
export type DbCameraInsert = TablesInsert<'cameras'>;
export type DbCameraUpdate = TablesUpdate<'cameras'>;

/**
 * Lista de cameras vem do cache do React Query: o dashboard monta entre 5 e 10
 * widgets que chamam `useCameras()` ao mesmo tempo e cada um fazia o proprio
 * `select *` — com o cache a tabela e lida uma vez por janela de `staleTime`.
 * As mutacoes seguem invalidando a mesma query key.
 */
export const camerasQueryKey = (userId?: string) => ['cameras', userId ?? 'anon'] as const;

export function useCameras() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: camerasQueryKey(user?.id),
    enabled: Boolean(user),
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cameras')
        .select('*')
        .order('name', { ascending: true })
        .abortSignal(querySignal());
      if (error) throw error;
      // `thumbnail` guarda o caminho do objeto num bucket privado: assina aqui,
      // em lote, para o cartao nao exibir imagem quebrada (N-286).
      return await assinarUrlsDaMiniatura(data ?? []);
    },
  });

  const cameras = data ?? [];

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: camerasQueryKey(user?.id) }),
    [queryClient, user?.id]
  );

  const createCamera = async (camera: Omit<DbCameraInsert, 'user_id'>) => {
    if (!user) throw new Error('Usuário não autenticado');

    // N-220: sem sinal o cadastro não pode morrer no erro de rede. O id nasce
    // aqui para que a linha otimista e a que a fila reenviar sejam a mesma.
    if (estaOffline()) {
      const id = crypto.randomUUID();
      const pendente = { ...camera, id, user_id: user.id } as unknown as DbCamera;
      await enfileirarSeOffline({ type: 'create', table: 'cameras', data: pendente });
      queryClient.setQueryData<DbCamera[]>(camerasQueryKey(user.id), (antigas) => [
        ...(antigas ?? []),
        pendente,
      ]);
      toast.info(MENSAGEM_NA_FILA);
      return pendente;
    }

    try {
      const { data, error } = await supabase
        .from('cameras')
        .insert({ ...camera, user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      await invalidate();
      toast.success('Câmera criada com sucesso');
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao criar câmera';
      toast.error(message);
      throw err;
    }
  };

  const updateCamera = async (id: string, updates: DbCameraUpdate) => {
    if (estaOffline()) {
      await enfileirarSeOffline({ type: 'update', table: 'cameras', data: { id, ...updates } });
      const patched = queryClient.setQueryData<DbCamera[]>(camerasQueryKey(user?.id), (antigas) =>
        antigas?.map((cam) => (cam.id === id ? { ...cam, ...updates } : cam))
      );
      toast.info(MENSAGEM_NA_FILA);
      return patched?.find((cam) => cam.id === id) ?? null;
    }

    try {
      const { data, error } = await supabase
        .from('cameras')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      await invalidate();
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao atualizar câmera';
      toast.error(message);
      throw err;
    }
  };

  const deleteCamera = async (id: string) => {
    if (estaOffline()) {
      await enfileirarSeOffline({ type: 'delete', table: 'cameras', data: { id } });
      queryClient.setQueryData<DbCamera[]>(camerasQueryKey(user?.id), (antigas) =>
        antigas?.filter((cam) => cam.id !== id)
      );
      toast.info(MENSAGEM_NA_FILA);
      return;
    }

    try {
      // E144: tira a câmera do servidor de vídeo antes de apagar a linha; se o
      // servidor não responder, a exclusão segue (o caminho órfão é inofensivo).
      try {
        await supabase.functions.invoke('camera-credentials-vault', {
          body: { action: 'unpublish', camera_id: id },
        });
      } catch {
        /* servidor de vídeo fora: não bloqueia a exclusão */
      }
      const { error } = await supabase.from('cameras').delete().eq('id', id);

      if (error) throw error;
      await invalidate();
      toast.success('Câmera arquivada');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao excluir câmera';
      toast.error(message);
      throw err;
    }
  };

  /**
   * Remover pela tela é sempre arquivar. Onde o banco ainda não arquiva câmera (sem a
   * 20261229190000), o DELETE apagaria de verdade e levaria os alertas junto: aí recusa.
   */
  const archiveCamera = async (id: string) => {
    if (estaOffline()) {
      toast.error('Para remover a câmera é preciso estar conectado');
      return;
    }
    const { error: semArquivo } = await supabase.from('cameras').select('archived_at').limit(1);
    if (semArquivo) {
      toast.error(
        semArquivo.code === '42703'
          ? 'Remover câmera ainda não está liberado: falta a atualização do banco que guarda em vez de apagar.'
          : 'Não foi possível remover a câmera'
      );
      return;
    }
    // deleteCamera já avisa o resultado, inclusive o erro.
    await deleteCamera(id).catch(() => undefined);
  };

  // `fetchCameras` era o nome publico do refetch e continua existindo.
  const fetchCameras = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    cameras,
    loading: Boolean(user) && isLoading,
    error: error instanceof Error ? error.message : error ? String(error) : null,
    fetchCameras,
    refetch,
    createCamera,
    updateCamera,
    deleteCamera,
    archiveCamera,
  };
}
