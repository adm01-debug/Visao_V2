import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.89.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import {
  adminUsersInviteSchema,
  adminUsersNewLinkSchema,
  adminUsersUnblockSchema,
  adminUsersUpdateRoleSchema,
  validateInput,
} from '../_shared/validation.ts';
import { checkRateLimit, RATE_LIMITS } from '../_shared/rateLimiter.ts';
import { createLogger } from '../_shared/logger.ts';
import {
  contaBloqueada,
  reativarConta,
  type ContaDeAcesso,
  type ServidorDeContas,
} from '../_shared/bloqueioDeConta.ts';
import {
  convidarPessoa,
  convitePendente,
  novoLinkDeConvite,
  type ClienteDoServidor,
} from './convite.ts';

const log = createLogger('admin-users');

interface UserProfile {
  user_id: string;
  full_name: string | null;
  avatar_url: string | null;
}

interface UserRole {
  user_id: string;
  role: string;
}

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const rl = checkRateLimit(req, RATE_LIMITS.sensitive, 'admin-users', corsHeaders);
  if (!rl.allowed) return rl.response;

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Não autorizado' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user: caller },
    } = await callerClient.auth.getUser();

    if (!caller) {
      log.warn('Unauthorized access attempt');
      return new Response(JSON.stringify({ error: 'Não autorizado' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    const { data: isAdmin } = await adminClient.rpc('has_role', {
      _user_id: caller.id,
      _role: 'admin',
    });

    // E029/D26: exigencia pronta e desligada. Mover a data de inicio (ou usar
    // MFA_ADMIN_OBRIGATORIO_EM=off) para ligar sem mexer no resto.
    const inicioMfa = Deno.env.get('MFA_ADMIN_OBRIGATORIO_EM') ?? '2027-01-15T00:00:00Z';
    const mfaObrigatorio =
      inicioMfa !== 'off' &&
      !Number.isNaN(Date.parse(inicioMfa)) &&
      Date.now() >= Date.parse(inicioMfa);

    if (isAdmin && mfaObrigatorio) {
      const { data: claimsData, error: claimsError } = await callerClient.auth.getClaims(
        authHeader.replace(/^Bearer\s+/i, '')
      );
      const aal = claimsError ? null : (claimsData?.claims?.aal as string | undefined);
      if (aal !== 'aal2') {
        log.warn('Admin sem segundo fator', { userId: caller.id });
        return new Response(
          JSON.stringify({
            error: 'Confirme o codigo do seu aplicativo autenticador para gerenciar usuarios.',
            code: 'mfa_required',
          }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    if (!isAdmin) {
      log.warn('Non-admin access attempt', { userId: caller.id });
      return new Response(JSON.stringify({ error: 'Acesso negado. Apenas administradores.' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const url = new URL(req.url);
    const action = url.searchParams.get('action');

    // LIST USERS
    if (req.method === 'GET' || action === 'list') {
      log.info('Listing users', { adminId: caller.id });

      const {
        data: { users },
        error: usersError,
      } = await adminClient.auth.admin.listUsers({ perPage: 100 });
      if (usersError) throw usersError;

      const { data: roles } = await adminClient.from('user_roles').select('user_id, role');
      const roleMap = new Map(((roles as UserRole[]) || []).map((r) => [r.user_id, r.role]));

      const { data: profiles } = await adminClient
        .from('profiles')
        .select('user_id, full_name, avatar_url');
      const profileMap = new Map(((profiles as UserProfile[]) || []).map((p) => [p.user_id, p]));

      // Bucket `avatars` e privado; a URL publica gravada no profile nao abre.
      // Reassina a partir do caminho salvo (o ultimo segmento da URL antiga).
      const avatarPaths = ((profiles as UserProfile[]) || [])
        .map((p) => {
          const raw = p.avatar_url;
          if (!raw) return null;
          const match = /\/avatars\/([^?]+)/.exec(raw);
          return match ? match[1] : null;
        })
        .filter((p): p is string => !!p);
      const signedAvatarMap = new Map<string, string>();
      if (avatarPaths.length > 0) {
        const { data: signedList } = await adminClient.storage
          .from('avatars')
          .createSignedUrls(avatarPaths, 3600);
        for (const item of signedList || []) {
          if (item.signedUrl && item.path) signedAvatarMap.set(item.path, item.signedUrl);
        }
      }

      const userList = (users || []).map((u) => {
        const rawAvatar = profileMap.get(u.id)?.avatar_url || null;
        const path = rawAvatar ? /\/avatars\/([^?]+)/.exec(rawAvatar)?.[1] : undefined;
        return {
          id: u.id,
          email: u.email,
          role: roleMap.get(u.id) || 'viewer',
          full_name: profileMap.get(u.id)?.full_name || u.user_metadata?.full_name || null,
          avatar_url: (path ? signedAvatarMap.get(path) : null) || rawAvatar,
          created_at: u.created_at,
          last_sign_in_at: u.last_sign_in_at,
          email_confirmed_at: u.email_confirmed_at,
          convite_pendente: convitePendente(u),
          bloqueada: contaBloqueada(u as ContaDeAcesso),
        };
      });

      log.info('Users listed', { count: userList.length });

      return new Response(JSON.stringify({ users: userList }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (req.method === 'POST') {
      const rawBody = await req.json();

      // INVITE
      if (rawBody?.action === 'invite') {
        const convite = validateInput(adminUsersInviteSchema, rawBody, corsHeaders);
        if (!convite.success) return convite.response;
        const { status, corpo } = await convidarPessoa(
          adminClient as unknown as ClienteDoServidor,
          convite.data,
          caller.id,
          corsHeaders['Access-Control-Allow-Origin']
        );
        // O link é uma credencial: nunca vai para o log.
        log.info('User invite', { adminId: caller.id, targetUser: corpo.user_id, status });
        return new Response(JSON.stringify(corpo), {
          status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // NOVO LINK para quem foi convidado e ainda não criou a senha; o papel não muda.
      if (rawBody?.action === 'new_link') {
        const pedido = validateInput(adminUsersNewLinkSchema, rawBody, corsHeaders);
        if (!pedido.success) return pedido.response;
        const { status, corpo } = await novoLinkDeConvite(
          adminClient as unknown as ClienteDoServidor,
          pedido.data.user_id,
          caller.id,
          corsHeaders['Access-Control-Allow-Origin']
        );
        log.info('New invite link', {
          adminId: caller.id,
          targetUser: pedido.data.user_id,
          status,
        });
        return new Response(JSON.stringify(corpo), {
          status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // REATIVAR conta bloqueada a pedido da própria pessoa (delete-my-account).
      if (rawBody?.action === 'unblock') {
        const pedido = validateInput(adminUsersUnblockSchema, rawBody, corsHeaders);
        if (!pedido.success) return pedido.response;
        const { status, corpo } = await reativarConta(
          adminClient as unknown as ServidorDeContas,
          pedido.data.user_id,
          caller.id
        );
        log.info('User unblock', { adminId: caller.id, targetUser: pedido.data.user_id, status });
        return new Response(JSON.stringify(corpo), {
          status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // UPDATE ROLE
      const validation = validateInput(adminUsersUpdateRoleSchema, rawBody, corsHeaders);
      if (!validation.success) return validation.response;
      const { user_id, new_role } = validation.data;

      if (user_id === caller.id) {
        log.warn('Self-role change attempt blocked', { userId: caller.id });
        return new Response(JSON.stringify({ error: 'Não é possível alterar sua própria role' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      log.info('Updating user role', {
        targetUser: user_id,
        newRole: new_role,
        adminId: caller.id,
      });

      // Substituição atômica dentro de uma transação PL/pgSQL — evita janela
      // sem papel e valida `admin` novamente do lado do banco (defesa em profundidade).
      const { error: rpcError } = await adminClient.rpc('replace_user_role', {
        _target_user_id: user_id,
        _new_role: new_role,
        _admin_id: caller.id,
      });
      if (rpcError) throw rpcError;

      log.info('Role updated successfully', { targetUser: user_id, newRole: new_role });

      return new Response(JSON.stringify({ success: true, user_id, role: new_role }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Método não suportado' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    log.error('Unhandled error', { error: error instanceof Error ? error.message : 'Unknown' });
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Erro interno' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
