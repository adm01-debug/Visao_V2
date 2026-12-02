import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { logger } from '@/lib/logger';

export type AppRole = 'admin' | 'manager' | 'operator' | 'viewer';

interface UseUserRoleReturn {
  role: AppRole;
  loading: boolean;
  isAdmin: boolean;
  isManager: boolean;
  isOperator: boolean;
  isViewer: boolean;
  hasMinRole: (minRole: AppRole) => boolean;
  refetch: () => Promise<void>;
}

const ROLE_HIERARCHY: Record<AppRole, number> = {
  admin: 100,
  manager: 75,
  operator: 50,
  viewer: 25,
};

const PAPEL_PADRAO: AppRole = 'viewer';

function ehPapelConhecido(valor: unknown): valor is AppRole {
  return typeof valor === 'string' && valor in ROLE_HIERARCHY;
}

/**
 * Papel mais alto entre os atribuidos, decidido pela hierarquia desta tabela.
 *
 * A consulta anterior pedia `.order('role').limit(1)` e dependia da ordem de
 * declaracao do enum `app_role` no banco para que "primeiro" significasse "mais
 * alto". Hoje a ordem coincide (admin=1 ... viewer=4, medido em producao em
 * 2026-12-02), mas um `ALTER TYPE ... ADD VALUE` futuro quebraria isso em
 * silencio, rebaixando usuario. Resolver aqui nao custa consulta a mais.
 */
export function papelMaisAlto(papeis: readonly unknown[]): AppRole {
  let maior: AppRole | null = null;
  for (const bruto of papeis) {
    if (!ehPapelConhecido(bruto)) continue;
    if (maior === null || ROLE_HIERARCHY[bruto] > ROLE_HIERARCHY[maior]) maior = bruto;
  }
  return maior ?? PAPEL_PADRAO;
}

export const chaveDoPapelDoUsuario = (userId: string | undefined) =>
  ['user-role', userId ?? null] as const;

async function buscarPapel(userId: string): Promise<AppRole> {
  const { data, error } = await supabase.from('user_roles').select('role').eq('user_id', userId);

  // Falha de leitura nao pode virar "viewer" calado: o erro sobe para que o
  // React Query faca as tentativas configuradas antes de o chamador decidir.
  if (error) {
    logger.error('Error fetching user role:', error);
    throw error;
  }

  return papelMaisAlto((data ?? []).map((linha) => linha.role));
}

/**
 * Papel do usuario autenticado.
 *
 * Antes cada chamador tinha seu proprio `useState` + `useEffect`: eram 13 pontos
 * no app, e cada montagem de rota protegida disparava um SELECT novo em
 * `user_roles` com a pagina travada num skeleton ate a resposta. Numa pagina de
 * admin isso somava 5 a 8 consultas identicas por carga, e as 24 rotas com
 * `minRole` pagavam uma ida ao servidor por navegacao. Com React Query a
 * consulta e deduplicada por chave e fica em cache entre navegacoes, com as
 * tentativas e o backoff do QueryClient (src/App.tsx:134).
 */
export function useUserRole(): UseUserRoleReturn {
  const { user } = useAuth();
  const userId = user?.id;

  const consulta = useQuery({
    queryKey: chaveDoPapelDoUsuario(userId),
    queryFn: () => buscarPapel(userId!),
    enabled: Boolean(userId),
  });

  // Sem usuario a consulta fica desabilitada e `isPending` nunca baixa: o
  // chamador precisa ver `loading: false` para nao travar a tela.
  const loading = Boolean(userId) && consulta.isPending;

  // Mantem o comportamento de falhar fechado: esgotadas as tentativas, o papel
  // cai para o minimo em vez de liberar acesso que nao foi confirmado.
  const role: AppRole = consulta.data ?? PAPEL_PADRAO;

  const hasMinRole = useCallback(
    (minRole: AppRole): boolean => ROLE_HIERARCHY[role] >= ROLE_HIERARCHY[minRole],
    [role]
  );

  const refetch = useCallback(async () => {
    await consulta.refetch();
  }, [consulta]);

  return {
    role,
    loading,
    isAdmin: role === 'admin',
    isManager: hasMinRole('manager'),
    isOperator: hasMinRole('operator'),
    isViewer: true,
    hasMinRole,
    refetch,
  };
}
