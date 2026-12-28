/**
 * Cópia dos dados da própria pessoa (LGPD, art. 18, V).
 *
 *   - O login define de quem são os dados. Não há parâmetro de usuário.
 *   - Só sai o que é da pessoa, pelas colunas listadas em `_shared/portability.ts`. Dado de outra
 *     pessoa guardado na conta (rosto, placa, destinatário) e dado do sistema (câmera, equipamento,
 *     arquivo) não entram.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.89.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { createLogger } from '../_shared/logger.ts';
import { checkRateLimit } from '../_shared/rateLimiter.ts';
import { DADOS_DA_PESSOA, LIMITE_POR_TABELA } from '../_shared/portability.ts';

const log = createLogger('export-my-data');

interface BlocoDeTabela {
  linhas: unknown[];
  total: number;
  truncado: boolean;
  erro?: string;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  // 3 por hora por IP é suficiente para a pessoa e não serve de alavanca.
  const rl = checkRateLimit(
    req,
    { maxRequests: 3, windowMs: 60 * 60 * 1000 },
    'export-my-data',
    corsHeaders
  );
  if (!rl.allowed) return rl.response;

  const json = (payload: unknown, status = 200) =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Não autorizado' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !serviceKey || !anonKey) {
      log.error('credenciais de serviço ausentes');
      return json({ error: 'server misconfigured' }, 500);
    }

    // O JWT define o titular. Não existe parâmetro de usuário nesta função.
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();
    if (userError || !user) {
      log.warn('exportação com token inválido');
      return json({ error: 'Sessão inválida' }, 401);
    }
    const userId = user.id;

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

    const tabelas: Record<string, BlocoDeTabela> = {};
    for (const alvo of DADOS_DA_PESSOA) {
      const bloco: BlocoDeTabela = { linhas: [], total: 0, truncado: false };
      const { data, error, count } = await admin
        .from(alvo.tabela)
        .select(alvo.colunas.join(','), { count: 'exact' })
        .eq('user_id', userId)
        .limit(LIMITE_POR_TABELA);
      if (error) {
        // Tabela que falha não derruba o resto: a pessoa vê exatamente o que faltou.
        bloco.erro = 'não foi possível ler';
        log.warn('tabela não exportada', { tabela: alvo.tabela, erro: error.message });
      } else {
        bloco.linhas = data ?? [];
        bloco.total = count ?? bloco.linhas.length;
        bloco.truncado = bloco.total > bloco.linhas.length;
      }
      tabelas[alvo.tabela] = bloco;
    }

    const comErro = Object.entries(tabelas)
      .filter(([, b]) => b.erro)
      .map(([t]) => t);
    const truncadas = Object.entries(tabelas)
      .filter(([, b]) => b.truncado)
      .map(([t]) => t);

    log.info('exportação concluída', {
      userId,
      tabelas: Object.keys(tabelas).length,
      comErro: comErro.length,
      truncadas: truncadas.length,
    });

    return json({
      formato: 'visao-portabilidade-v2',
      geradoEm: new Date().toISOString(),
      titular: { id: userId, email: user.email ?? null },
      conta: { criadaEm: user.created_at, ultimoAcesso: user.last_sign_in_at ?? null },
      aviso:
        'Só os dados da própria pessoa (LGPD, art. 18, V). Câmeras, alertas, reconhecimentos, pessoas e placas cadastradas não fazem parte desta cópia.',
      limitePorTabela: LIMITE_POR_TABELA,
      tabelasTruncadas: truncadas,
      tabelasComErro: comErro,
      tabelas,
    });
  } catch (err) {
    log.error('falha na exportação', { erro: err instanceof Error ? err.message : String(err) });
    return json({ error: 'Falha ao exportar os dados' }, 500);
  }
});
