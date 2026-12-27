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

/**
 * Claims do JWT conferidos pela propria instancia (getClaims valida a assinatura).
 * E o unico caminho de conferencia de login das edges: nao decodificamos o token
 * na mao para nao aceitar token sem assinatura valida.
 */
export interface ClaimsAutenticados {
  sub: string;
  email?: string;
  /** Papel do JWT (`authenticated`) - NAO e o papel de negocio, que vive em user_roles. */
  role?: string;
  aal?: 'aal1' | 'aal2';
  [chave: string]: unknown;
}

/** No servidor não há sessão a renovar; sem isto cada chamada deixa um temporizador rodando. */
const SEM_SESSAO = { auth: { persistSession: false, autoRefreshToken: false } };

const clienteAnon = async () => {
  const { createClient } = await import('npm:@supabase/supabase-js@2');
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    SEM_SESSAO
  );
};

/** Devolve as claims do token do header Authorization, ou null quando invalido. */
export const verifyJwt = async (req: Request): Promise<string | null> => {
  const claims = await claimsDoToken(req.headers.get('Authorization'));
  return claims?.sub ?? null;
};

export const claimsDoToken = async (
  authHeader: string | null
): Promise<ClaimsAutenticados | null> => {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    const supabase = await clienteAnon();
    const { data, error } = await supabase.auth.getClaims(token);
    if (error || !data?.claims?.sub) return null;
    return data.claims as ClaimsAutenticados;
  } catch {
    return null;
  }
};

/** Requer usuario logado e devolve o usuario; lanca quando o token nao vale. */
export const requireAuth = async (req: Request): Promise<AuthUser> => {
  const claims = await claimsDoToken(req.headers.get('Authorization'));
  if (!claims) throw new Error('Unauthorized');

  return {
    id: claims.sub,
    email: (claims.email as string | undefined) || '',
    role: claims.role || 'authenticated',
    metadata: (claims.user_metadata as UserMetadata | undefined) || {},
  };
};

/**
 * Papeis de negocio do usuario, lidos de `user_roles` com service role.
 * O claim `role` do JWT e sempre `authenticated`, por isso a consulta a tabela.
 */
export const papeisDoUsuario = async (userId: string): Promise<string[]> => {
  const { createClient } = await import('npm:@supabase/supabase-js@2');
  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    SEM_SESSAO
  );
  const { data, error } = await admin.from('user_roles').select('role').eq('user_id', userId);
  if (error) throw error;
  return ((data as { role: string }[] | null) ?? []).map((r) => r.role);
};

/**
 * Verdadeiro quando o usuario tem ao menos um dos papeis pedidos em `user_roles`.
 * `admin` e `service_role` do JWT continuam passando (chamadas internas).
 */
export const hasRole = async (user: AuthUser, roles: string[]): Promise<boolean> => {
  if (user.role === 'service_role') return true;
  try {
    const papeis = await papeisDoUsuario(user.id);
    return papeis.some((p) => roles.includes(p));
  } catch {
    return false;
  }
};

export const isAdmin = async (user: AuthUser): Promise<boolean> =>
  hasRole(user, ['admin', 'service_role']);

export default {
  claimsDoToken,
  verifyJwt,
  requireAuth,
  papeisDoUsuario,
  hasRole,
  isAdmin,
};

/**
 * Autentica uma requisicao do ponto de vista de "quem pode chamar edge de IA":
 * aceita o JWT de um usuario logado (assinatura validada pela plataforma, claims
 * conferidos aqui) OU a service_role no header Authorization, usada por chamadas
 * internas como public-api. A anon key identifica o app, nao quem chama: nao passa.
 *
 * Devolve null quando a requisicao pode seguir, ou uma Response 401 pronta.
 */
export async function exigirUsuarioOuServico(
  req: Request,
  corsHeaders: HeadersInit
): Promise<Response | null> {
  const auth = req.headers.get('Authorization');
  const negado = () =>
    new Response(
      JSON.stringify({ success: false, error: 'Autenticacao obrigatoria', code: 'UNAUTHORIZED' }),
      {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  if (!auth?.startsWith('Bearer ')) return negado();
  const token = auth.slice(7).trim();
  if (!token) return negado();

  const chaveServico = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (chaveServico && token === chaveServico) return null;
  if (!anonKey || token === anonKey) return negado();

  try {
    const { createClient } = await import('npm:@supabase/supabase-js@2');
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, anonKey, SEM_SESSAO);
    const { data, error } = await supabase.auth.getClaims(token);
    if (error || !data?.claims?.sub) return negado();
    return null;
  } catch {
    return negado();
  }
}
