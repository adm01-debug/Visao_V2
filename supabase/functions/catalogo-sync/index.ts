// Sincronizacao entre sistemas — espelho do catalogo de produtos.
//
// Decisao do dono: Promo_Gifts_V4 e a FONTE DA VERDADE de produto e de como
// ele pode ser personalizado. Esta edge nao cria nem edita produto: ela le a
// origem e escreve o espelho em `catalogo_produto` / `catalogo_tecnica_gravacao`.
//
// O que ela garante:
//  - produto que sumiu da origem vira `presente_na_origem = false` (nao
//    desaparece aqui, para nao quebrar referencia historica);
//  - leitura incompleta (erro de pagina, timeout) e registrada como 'parcial' e
//    NAO marca ninguem como ausente — marcar apagaria produto que existe;
//  - a chave da origem nunca sai desta funcao: vem de secret.
//
// Invocacao: cron diario ou `POST` autenticado com o segredo de cron.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { assertCronSecret } from '../_shared/cronGuard.ts';
import { createLogger } from '../_shared/logger.ts';
import {
  mapearProduto,
  mapearTecnica,
  placarDeSync,
  type ProdutoOrigem,
  type TecnicaOrigem,
} from '../_shared/catalogoMapeamento.ts';

const log = createLogger('catalogo-sync');

const PAGINA = 500;
/** Teto de segurança: 8.500 produtos reais hoje; 200 mil páginas nunca. */
const MAX_PAGINAS = 400;
const TEMPO_LIMITE_MS = 90_000;

const json = (payload: unknown, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  });

interface ResultadoLeitura<T> {
  itens: T[];
  completa: boolean;
  erro: string | null;
}

/** Le uma tabela da origem paginando por Range. Falha de pagina para a leitura. */
async function lerOrigem<T>(
  urlBase: string,
  chave: string,
  tabela: string,
  campos: string,
  filtro = ''
): Promise<ResultadoLeitura<T>> {
  const itens: T[] = [];
  const inicio = Date.now();

  for (let pagina = 0; pagina < MAX_PAGINAS; pagina++) {
    if (Date.now() - inicio > TEMPO_LIMITE_MS) {
      return { itens, completa: false, erro: 'tempo_limite_excedido' };
    }
    const de = pagina * PAGINA;
    const ate = de + PAGINA - 1;
    const url = `${urlBase}/rest/v1/${tabela}?select=${campos}${filtro}&order=id&limit=${PAGINA}&offset=${de}`;
    let resposta: Response;
    try {
      resposta = await fetch(url, {
        headers: {
          apikey: chave,
          Authorization: `Bearer ${chave}`,
          Accept: 'application/json',
          'Range-Unit': 'items',
          Range: `${de}-${ate}`,
        },
      });
    } catch (err) {
      return { itens, completa: false, erro: err instanceof Error ? err.message : 'falha_de_http' };
    }
    if (!resposta.ok) {
      const corpo = await resposta.text().catch(() => '');
      return {
        itens,
        completa: false,
        erro: `origem_${resposta.status}: ${corpo.slice(0, 200)}`,
      };
    }
    const lote = (await resposta.json().catch(() => null)) as T[] | null;
    if (!Array.isArray(lote)) {
      return { itens, completa: false, erro: 'resposta_nao_e_lista' };
    }
    itens.push(...lote);
    if (lote.length < PAGINA) return { itens, completa: true, erro: null };
  }

  return { itens, completa: false, erro: 'limite_de_paginas' };
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  // Guarda de cron: com RETENTION_SECRET configurado, so passa quem manda
  // `x-cron-secret`. Sem o secret, a guarda e inerte (retrocompativel).
  const bloqueio = assertCronSecret(req, corsHeaders);
  if (bloqueio) return bloqueio;

  const urlBase = Deno.env.get('CATALOGO_ORIGEM_URL');
  const chave = Deno.env.get('CATALOGO_ORIGEM_KEY');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!urlBase || !chave) {
    // Sem os dois secrets nao ha origem: falhar explicito e melhor que
    // sincronizar um catalogo vazio e marcar tudo como ausente.
    log.error('CATALOGO_ORIGEM_URL/KEY ausentes');
    return json(
      { error: 'Origem do catalogo nao configurada (CATALOGO_ORIGEM_URL/KEY).' },
      503,
      corsHeaders
    );
  }
  if (!supabaseUrl || !serviceKey) {
    return json({ error: 'Supabase nao configurado nesta funcao.' }, 500, corsHeaders);
  }

  const t0 = Date.now();
  const admin = createClient(supabaseUrl, serviceKey);
  const origem = urlBase.replace(/\/+$/, '');

  // ---------- tecnicas ----------
  const tecnicasLidas = await lerOrigem<TecnicaOrigem>(
    origem,
    chave,
    'tecnicas_gravacao',
    'codigo,nome,slug,ativo,ordem_exibicao',
    '&ativo=eq.true'
  );
  const tecnicas = tecnicasLidas.itens
    .map((t) => mapearTecnica(t))
    .filter((t): t is NonNullable<typeof t> => t !== null);

  if (tecnicas.length > 0) {
    const { error } = await admin
      .from('catalogo_tecnica_gravacao')
      .upsert(tecnicas, { onConflict: 'origem,codigo' });
    if (error) log.error('Falha ao gravar tecnicas', { erro: error.message });
  }

  // ---------- produtos ----------
  const produtosLidos = await lerOrigem<ProdutoOrigem>(
    origem,
    chave,
    'products',
    'id,sku,name,short_description,category_id,main_category_id,sale_price,primary_image_url,images,colors,materials,allows_personalization,min_quantity,stock_quantity,is_active,is_deleted,updated_at,category_name',
    '&is_deleted=eq.false'
  );

  const produtos = produtosLidos.itens
    .map((p) => mapearProduto(p))
    .filter((p): p is NonNullable<typeof p> => p !== null);

  let gravados = 0;
  let erroGravacao: string | null = null;
  for (let i = 0; i < produtos.length; i += 200) {
    const lote = produtos.slice(i, i + 200);
    const { error } = await admin
      .from('catalogo_produto')
      .upsert(lote, { onConflict: 'origem,id_externo' });
    if (error) {
      erroGravacao = error.message;
      break;
    }
    gravados += lote.length;
  }

  // ---------- ausentes ----------
  // Só quando a leitura foi completa E a gravacao nao parou no meio: senao um
  // produto que existe apareceria como removido da origem.
  let ausentes = 0;
  const leituraCompleta =
    produtosLidos.completa &&
    tecnicasLidas.completa &&
    !erroGravacao &&
    gravados === produtos.length;

  if (leituraCompleta) {
    const ids = new Set(produtos.map((p) => p.id_externo));
    const { data: atuais } = await admin
      .from('catalogo_produto')
      .select('id_externo')
      .eq('origem', 'promo_gifts_v4')
      .eq('presente_na_origem', true);

    const sumiram = (atuais ?? []).map((l) => l.id_externo).filter((id) => !ids.has(id));
    for (let i = 0; i < sumiram.length; i += 200) {
      const lote = sumiram.slice(i, i + 200);
      const { error } = await admin
        .from('catalogo_produto')
        .update({ presente_na_origem: false })
        .eq('origem', 'promo_gifts_v4')
        .in('id_externo', lote);
      if (!error) ausentes += lote.length;
    }
  }

  const erro = erroGravacao ?? produtosLidos.erro ?? tecnicasLidas.erro ?? null;
  const placar = placarDeSync({
    lidos: produtosLidos.itens.length,
    gravados,
    ausentes,
    erro,
    leituraCompleta,
  });

  const duracaoMs = Date.now() - t0;
  await admin.from('catalogo_sync_execucao').insert({
    origem: 'promo_gifts_v4',
    status: placar.status,
    produtos_lidos: placar.lidos,
    produtos_gravados: placar.gravados,
    produtos_ausentes: placar.ausentes,
    tecnicas_gravadas: tecnicas.length,
    duracao_ms: duracaoMs,
    erro,
  });

  if (placar.status !== 'ok') {
    log.warn('Sincronizacao do catalogo nao foi completa', { status: placar.status, erro });
  }

  return json(
    {
      status: placar.status,
      produtosLidos: placar.lidos,
      produtosGravados: placar.gravados,
      produtosAusentes: placar.ausentes,
      tecnicasGravadas: tecnicas.length,
      duracaoMs,
      erro,
    },
    placar.status === 'falhou' ? 502 : 200,
    corsHeaders
  );
});
