import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * N-182 — chaves de integrador (API REST v1).
 *
 * A chave em claro só existe no retorno de `criar_chave`, por isso o valor
 * fica em `chaveNova` (estado da tela) e não é guardado em lugar nenhum.
 */
export interface ApiKeyRow {
  id: string;
  name: string;
  key_prefix: string;
  last_used_at: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
  updated_at: string;
}

export const LIMITE_CHAVES_ATIVAS = 10;

async function chamar<T>(caminho: string, init: RequestInit): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('sessão expirada — entre novamente');

  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/api-keys${caminho}`;
  const resposta = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  const corpo = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    throw new Error((corpo as { error?: string }).error ?? `falha (${resposta.status})`);
  }
  return corpo as T;
}

export function useApiKeys() {
  const queryClient = useQueryClient();
  const chaveQuery = ['api-keys'];

  const lista = useQuery({
    queryKey: chaveQuery,
    queryFn: async () => (await chamar<{ keys: ApiKeyRow[] }>('', { method: 'GET' })).keys,
    staleTime: 30_000,
    retry: 1,
  });

  const invalidar = () => queryClient.invalidateQueries({ queryKey: chaveQuery });

  const criar = useMutation({
    mutationFn: async (entrada: { name: string; expiresAt: string | null }) =>
      (
        await chamar<{
          key: {
            id: string;
            key: string;
            key_prefix: string;
            name: string;
            expires_at: string | null;
          };
        }>('', {
          method: 'POST',
          body: JSON.stringify({ name: entrada.name, expires_at: entrada.expiresAt }),
        })
      ).key,
    onSuccess: () => void invalidar(),
  });

  const revogar = useMutation({
    mutationFn: async (id: string) =>
      chamar<{ revoked: boolean; deleted: boolean }>(`/${id}`, { method: 'DELETE' }),
    onSuccess: () => void invalidar(),
  });

  const ativas = (lista.data ?? []).filter(
    (k) => !k.revoked_at && (!k.expires_at || new Date(k.expires_at) > new Date())
  ).length;

  return {
    chaves: lista.data ?? [],
    carregando: lista.isLoading,
    erro: lista.error as Error | null,
    ativas,
    limiteAtingido: ativas >= LIMITE_CHAVES_ATIVAS,
    criar,
    revogar,
  };
}

export function endpointDaApi(): string {
  return `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/public-api`;
}
