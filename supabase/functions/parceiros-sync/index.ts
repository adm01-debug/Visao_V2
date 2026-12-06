// Sincronizacao entre sistemas — espelho de parceiros e colaboradores.
//
// Decisao do dono: cada tema tem UMA fonte e as outras aplicacoes espelham por
// rotina, para nao existirem duas verdades sobre o mesmo fornecedor, cliente ou
// funcionario.
//
//   Singu_V2                -> parceiro_empresa, parceiro_contato
//   Departamento_Pessoal_V3 -> parceiro_colaborador
//
// Esta edge nao cria nem edita cadastro: le a origem e escreve o espelho.
// Regras que valem para as tres entidades:
//  - quem sumiu da origem vira `presente_na_origem = false` (nao e apagado,
//    para nao quebrar referencia historica);
//  - leitura incompleta e gravada como 'parcial' e NAO marca ninguem como
//    ausente — marcar apagaria registro que existe;
//  - as chaves das origens vem de secret e nunca saem desta funcao.
//
// Invocacao: cron diario ou `POST` com `x-cron-secret`.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { assertCronSecret } from '../_shared/cronGuard.ts';
import { createLogger } from '../_shared/logger.ts';
import {
  mapearColaborador,
  mapearContato,
  mapearEmpresa,
  type ColaboradorOrigem,
  type ContatoOrigem,
  type EmpresaOrigem,
} from '../_shared/parceirosMapeamento.ts';

const log = createLogger('parceiros-sync');

const PAGINA = 500;
const MAX_PAGINAS = 200;
const TEMPO_LIMITE_MS = 90_000;
const LOTE_GRAVACAO = 200;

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
      return { itens, completa: false, erro: `origem_${resposta.status}: ${corpo.slice(0, 200)}` };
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

interface PlacarEntidade {
  lidos: number;
  gravados: number;
  ausentes: number;
  erro: string | null;
  completa: boolean;
}

/**
 * Grava o espelho de uma entidade e, so se a leitura foi inteira, marca como
 * ausente o que nao veio mais da origem.
 */
async function espelhar<T extends { id_externo: string }>(args: {
  admin: any;
  tabela: 'parceiro_empresa' | 'parceiro_contato' | 'parceiro_colaborador';
  origem: string;
  lidos: ResultadoLeitura<unknown>;
  registros: T[];
}): Promise<PlacarEntidade> {
  const { admin, tabela, origem, lidos, registros } = args;
  let gravados = 0;
  let erro: string | null = lidos.erro;

  for (let i = 0; i < registros.length; i += LOTE_GRAVACAO) {
    const lote = registros.slice(i, i + LOTE_GRAVACAO);
    const { error } = await admin.from(tabela).upsert(lote, { onConflict: 'origem,id_externo' });
    if (error) {
      erro = `${tabela}: ${error.message}`;
      break;
    }
    gravados += lote.length;
  }

  const completa = lidos.completa && !erro && gravados === registros.length;
  let ausentes = 0;

  if (completa) {
    const ids = new Set(registros.map((r) => r.id_externo));
    const { data: atuais } = await admin
      .from(tabela)
      .select('id_externo')
      .eq('origem', origem)
      .eq('presente_na_origem', true);

    const sumiram = ((atuais ?? []) as { id_externo: string }[])
      .map((l) => l.id_externo)
      .filter((id) => !ids.has(id));

    for (let i = 0; i < sumiram.length; i += LOTE_GRAVACAO) {
      const lote = sumiram.slice(i, i + LOTE_GRAVACAO);
      const { error } = await admin
        .from(tabela)
        .update({ presente_na_origem: false, sincronizado_em: new Date().toISOString() })
        .eq('origem', origem)
        .in('id_externo', lote);
      if (!error) ausentes += lote.length;
    }
  }

  return { lidos: lidos.itens.length, gravados, ausentes, erro, completa };
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const bloqueio = assertCronSecret(req, corsHeaders);
  if (bloqueio) return bloqueio;

  const singuUrl = Deno.env.get('SINGU_ORIGEM_URL');
  const singuKey = Deno.env.get('SINGU_ORIGEM_KEY');
  const dpUrl = Deno.env.get('DP_ORIGEM_URL');
  const dpKey = Deno.env.get('DP_ORIGEM_KEY');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!singuUrl || !singuKey || !dpUrl || !dpKey) {
    // Sem origem nao ha o que espelhar: falhar explicito e melhor que marcar
    // todos os parceiros como ausentes.
    log.error('Origem de parceiros/colaboradores nao configurada');
    return json(
      { error: 'Origem nao configurada (SINGU_ORIGEM_URL/KEY, DP_ORIGEM_URL/KEY).' },
      503,
      corsHeaders
    );
  }
  if (!supabaseUrl || !serviceKey) {
    return json({ error: 'Supabase nao configurado nesta funcao.' }, 500, corsHeaders);
  }

  const t0 = Date.now();
  const admin = createClient(supabaseUrl, serviceKey);
  const origemSingu = singuUrl.replace(/\/+$/, '');
  const origemDp = dpUrl.replace(/\/+$/, '');

  // ---------- Singu: empresas ----------
  const empresasLidas = await lerOrigem<EmpresaOrigem>(
    origemSingu,
    singuKey,
    'companies',
    'id,nome_crm,razao_social,nome_fantasia,cnpj,status,ramo_atividade,website,logo_url,is_customer,is_supplier,is_carrier,tags_array,deleted_at,updated_at'
  );
  const empresas = empresasLidas.itens
    .map((e) => mapearEmpresa(e))
    .filter((e): e is NonNullable<typeof e> => e !== null);

  // ---------- Singu: contatos ----------
  const contatosLidos = await lerOrigem<ContatoOrigem>(
    origemSingu,
    singuKey,
    'contacts',
    'id,company_id,full_name,first_name,last_name,cargo,role_title,departamento,email,phone,whatsapp,deleted_at,updated_at'
  );
  const contatos = contatosLidos.itens
    .map((c) => mapearContato(c))
    .filter((c): c is NonNullable<typeof c> => c !== null);

  // ---------- Departamento Pessoal: colaboradores ----------
  const colaboradoresLidos = await lerOrigem<ColaboradorOrigem>(
    origemDp,
    dpKey,
    'colaboradores',
    'id,nome_completo,nome_social,cargo,departamento,matricula,status,email_corporativo,email,celular,telefone,data_admissao,data_desligamento,updated_at'
  );
  const colaboradores = colaboradoresLidos.itens
    .map((c) => mapearColaborador(c))
    .filter((c): c is NonNullable<typeof c> => c !== null);

  // Contatos sao gravados DEPOIS das empresas para que a tela nunca mostre um
  // contato apontando para empresa que ainda nao chegou.
  const placarEmpresas = await espelhar({
    admin,
    tabela: 'parceiro_empresa',
    origem: 'singu_v2',
    lidos: empresasLidas,
    registros: empresas,
  });
  const placarContatos = await espelhar({
    admin,
    tabela: 'parceiro_contato',
    origem: 'singu_v2',
    lidos: contatosLidos,
    registros: contatos,
  });
  const placarColaboradores = await espelhar({
    admin,
    tabela: 'parceiro_colaborador',
    origem: 'departamento_pessoal_v3',
    lidos: colaboradoresLidos,
    registros: colaboradores,
  });

  const completa =
    placarEmpresas.completa && placarContatos.completa && placarColaboradores.completa;
  const erro = placarEmpresas.erro ?? placarContatos.erro ?? placarColaboradores.erro ?? null;
  const totalLido = placarEmpresas.lidos + placarContatos.lidos + placarColaboradores.lidos;
  const totalGravado =
    placarEmpresas.gravados + placarContatos.gravados + placarColaboradores.gravados;

  const status = completa ? 'ok' : totalLido > 0 && totalGravado > 0 ? 'parcial' : 'falhou';
  const duracaoMs = Date.now() - t0;

  await admin.from('catalogo_sync_execucao').insert({
    origem: 'singu_v2',
    status,
    produtos_lidos: totalLido,
    produtos_gravados: totalGravado,
    produtos_ausentes:
      placarEmpresas.ausentes + placarContatos.ausentes + placarColaboradores.ausentes,
    tecnicas_gravadas: 0,
    duracao_ms: duracaoMs,
    erro,
  });

  if (status !== 'ok') {
    log.warn('Sincronizacao de parceiros nao foi completa', { status, erro });
  }

  return json(
    {
      status,
      empresas: placarEmpresas,
      contatos: placarContatos,
      colaboradores: placarColaboradores,
      duracaoMs,
      erro,
    },
    status === 'falhou' ? 502 : 200,
    corsHeaders
  );
});
