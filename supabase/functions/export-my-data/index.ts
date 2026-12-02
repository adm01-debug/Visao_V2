/**
 * Exportação dos dados do titular — N-171 da auditoria (LGPD art. 18, V).
 *
 * Por que existe: `src/components/security/AccountDeletionCard.tsx:82` manda o
 * usuário "Exportar antes o que precisar guardar" e não havia exportação
 * nenhuma. Instrução morta numa tela de LGPD é pior que ausência de instrução.
 *
 * Desenho:
 *   - O titular exporta os PRÓPRIOS dados. O JWT define de quem são; não há
 *     parâmetro de usuário, então não há como pedir os dados de outro.
 *   - A lista de tabelas é a MESMA que `delete_user_data` apaga
 *     (`_shared/portability.ts`), com as mesmas colunas de dono. Exportar menos
 *     do que se apaga seria dizer ao titular que ele levou tudo.
 *   - Inventário do Storage reaproveita `collectAllUserStorage`, de
 *     `_shared/storagePurge.ts`, que já sabe o layout `{user_id}/` dos 10
 *     buckets. Só os CAMINHOS entram: o binário é baixado pela própria conta,
 *     e embutir vídeo em JSON estouraria qualquer limite.
 *   - Tabela com mais de `LIMITE_POR_TABELA` linhas sai marcada com
 *     `truncado: true` e a contagem real. O JSON nunca finge estar completo.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.89.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { createLogger } from '../_shared/logger.ts';
import { checkRateLimit } from '../_shared/rateLimiter.ts';
import { collectAllUserStorage } from '../_shared/storagePurge.ts';
import {
  TABELAS_DO_TITULAR,
  LIMITE_POR_TABELA,
  PAGINA,
  filtroDeDono,
} from '../_shared/portability.ts';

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

  // Exportação completa é caro: 54 tabelas mais o inventário de 10 buckets.
  // 3 por hora por IP é suficiente para o titular e não serve de alavanca.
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
    for (const alvo of TABELAS_DO_TITULAR) {
      const bloco: BlocoDeTabela = { linhas: [], total: 0, truncado: false };
      const ou = filtroDeDono(alvo, userId);
      try {
        for (let inicio = 0; inicio < LIMITE_POR_TABELA; inicio += PAGINA) {
          let q = admin.from(alvo.tabela).select('*');
          q = ou ? q.or(ou) : q.eq(alvo.colunas[0] as string, userId);
          const { data, error } = await q.range(inicio, inicio + PAGINA - 1);
          if (error) throw new Error(error.message);
          const pagina = data ?? [];
          bloco.linhas.push(...pagina);
          if (pagina.length < PAGINA) break;
        }
        bloco.total = bloco.linhas.length;

        // Com o teto cheio, há chance de haver mais: conta de verdade para o
        // titular saber o tamanho do que ficou de fora.
        if (bloco.linhas.length >= LIMITE_POR_TABELA) {
          let c = admin.from(alvo.tabela).select('*', { count: 'exact', head: true });
          c = ou ? c.or(ou) : c.eq(alvo.colunas[0] as string, userId);
          const { count } = await c;
          bloco.total = count ?? bloco.linhas.length;
          bloco.truncado = bloco.total > bloco.linhas.length;
        }
      } catch (err) {
        // Tabela que falha não derruba a exportação inteira: o titular leva o
        // resto e vê exatamente o que faltou.
        bloco.erro = err instanceof Error ? err.message : 'erro desconhecido';
        log.warn('tabela não exportada', { tabela: alvo.tabela, erro: bloco.erro });
      }
      tabelas[alvo.tabela] = bloco;
    }

    // Só os caminhos: o binário é baixado pela própria conta, com a sessão dela.
    let arquivos: Record<string, string[]> = {};
    let erroDeStorage: string | undefined;
    try {
      arquivos = await collectAllUserStorage(admin.storage, userId);
    } catch (err) {
      erroDeStorage = err instanceof Error ? err.message : 'erro desconhecido';
      log.warn('inventário de storage não concluído', { erro: erroDeStorage });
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
      formato: 'visao-portabilidade-v1',
      geradoEm: new Date().toISOString(),
      titular: { id: userId, email: user.email ?? null },
      aviso:
        'Exportação dos dados pessoais do titular (LGPD art. 18, V). A lista de tabelas é a mesma que a exclusão de conta apaga. ' +
        'Em `arquivos` vão apenas os CAMINHOS no Storage: o conteúdo é baixado pela própria conta.',
      limitePorTabela: LIMITE_POR_TABELA,
      tabelasTruncadas: truncadas,
      tabelasComErro: comErro,
      tabelas,
      arquivos,
      ...(erroDeStorage ? { erroDeStorage } : {}),
    });
  } catch (err) {
    log.error('falha na exportação', { erro: err instanceof Error ? err.message : String(err) });
    return json({ error: 'Falha ao exportar os dados' }, 500);
  }
});
