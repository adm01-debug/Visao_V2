import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.89.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { createLogger } from '../_shared/logger.ts';
import { checkRateLimit } from '../_shared/rateLimiter.ts';
import { bloquearPropriaConta, type ServidorDeContas } from '../_shared/bloqueioDeConta.ts';

const log = createLogger('delete-my-account');

/**
 * Pedido de exclusão da própria conta. O nome ficou, o efeito mudou: por decisão do dono nada se
 * apaga; o acesso é bloqueado e só um administrador reativa (`admin-users`, ação `unblock`).
 */
serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Rate limit agressivo (5 req / hour per IP)
  const rl = checkRateLimit(
    req,
    { maxRequests: 5, windowMs: 60 * 60 * 1000 },
    'delete-my-account',
    corsHeaders
  );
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

    // Client do usuário para validar o JWT e pegar o ID
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();
    if (userError || !user) {
      log.warn('Pedido de bloqueio com token inválido');
      return new Response(JSON.stringify({ error: 'Sessão inválida' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userId = user.id;
    const traceId = req.headers.get('x-request-id') || undefined;
    log.info('Pedido de bloqueio da própria conta', { userId, traceId });

    const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { status, corpo } = await bloquearPropriaConta(
      adminClient as unknown as ServidorDeContas,
      userId
    );

    if (status === 200) {
      // O bloqueio já impede renovar a sessão; encerrar as abertas é o passo seguinte. Falhar
      // aqui não desfaz o bloqueio: a sessão morre sozinha no vencimento.
      const { error: sessaoError } = await adminClient.auth.admin.signOut(
        authHeader.replace(/^Bearer\s+/i, ''),
        'global'
      );
      if (sessaoError) {
        log.warn('Sessões não encerradas após o bloqueio', { userId, error: sessaoError.message });
      }
    }
    log.info('Pedido de bloqueio concluído', { userId, status });

    return new Response(JSON.stringify(corpo), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    log.error('Falha no bloqueio da própria conta', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    return new Response(
      JSON.stringify({
        error: 'Não foi possível desativar a conta. Tente de novo.',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
