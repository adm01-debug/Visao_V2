// Shared Auth - Supabase Edge Functions
// Autenticação compartilhada com tipagem forte

export interface JWTPayload {
  sub: string;
  email?: string;
  role?: string;
  aud: string;
  exp: number;
  iat: number;
  iss: string;
  user_metadata?: UserMetadata;
  app_metadata?: AppMetadata;
}

export interface UserMetadata {
  full_name?: string;
  avatar_url?: string;
  [key: string]: string | number | boolean | undefined;
}

export interface AppMetadata {
  provider?: string;
  providers?: string[];
  [key: string]: string | number | boolean | string[] | undefined;
}

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  metadata: UserMetadata;
}

export interface AuthResult {
  success: boolean;
  user?: AuthUser;
  error?: string;
}

export const verifyToken = async (authHeader: string | null): Promise<AuthResult> => {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { success: false, error: 'Missing or invalid authorization header' };
  }

  const token = authHeader.replace('Bearer ', '');

  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return { success: false, error: 'Invalid token format' };
    }

    // Reject unsigned tokens ("alg":"none" attack vector).
    const header = JSON.parse(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
    if (!header?.alg || header.alg === 'none') {
      return { success: false, error: 'Unsigned token rejected' };
    }

    const payload: JWTPayload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));

    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return { success: false, error: 'Token expired' };
    }

    const user: AuthUser = {
      id: payload.sub,
      email: payload.email || '',
      role: payload.role || 'authenticated',
      metadata: payload.user_metadata || {},
    };

    return { success: true, user };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Token verification failed',
    };
  }
};

export const requireAuth = async (req: Request): Promise<AuthUser> => {
  const authHeader = req.headers.get('Authorization');
  const result = await verifyToken(authHeader);

  if (!result.success || !result.user) {
    throw new Error(result.error || 'Unauthorized');
  }

  return result.user;
};

export const hasRole = (user: AuthUser, roles: string[]): boolean => {
  return roles.includes(user.role);
};

export const isAdmin = (user: AuthUser): boolean => {
  return hasRole(user, ['admin', 'service_role']);
};

export default {
  verifyToken,
  requireAuth,
  hasRole,
  isAdmin,
};

/**
 * Autentica uma requisicao do ponto de vista de "quem pode chamar edge de IA":
 * aceita o JWT de um usuario logado (assinatura validada pela plataforma, claims
 * conferidos aqui) OU uma chave de servico legitima (service_role / anon key no
 * header Authorization), usada por chamadas internas como public-api.
 *
 * Devolve null quando a requisicao pode seguir, ou uma Response 401 pronta.
 */
export async function exigirUsuarioOuServico(
  req: Request,
  corsHeaders: Record<string, string>
): Promise<Response | null> {
  const auth = req.headers.get('Authorization');
  const negado = () =>
    new Response(JSON.stringify({ success: false, error: 'Autenticacao obrigatoria', code: 'UNAUTHORIZED' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  if (!auth?.startsWith('Bearer ')) return negado();
  const token = auth.slice(7).trim();
  if (!token) return negado();

  const chaveServico = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if ((chaveServico && token === chaveServico) || (anonKey && token === anonKey)) return null;

  try {
    const { createClient } = await import('npm:@supabase/supabase-js@2');
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, anonKey!);
    const { data, error } = await supabase.auth.getClaims(token);
    if (error || !data?.claims?.sub) return negado();
    return null;
  } catch {
    return negado();
  }
}
