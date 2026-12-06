// Sincronizacao entre sistemas — leitura do catalogo espelhado.
//
// A fonte da verdade e o Promo_Gifts_V4; aqui so se le o espelho
// (`catalogo_produto` / `catalogo_tecnica_gravacao` / `catalogo_sync_execucao`).
// Nada nesta tela escreve: produto se cadastra na origem.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface ProdutoDoCatalogo {
  id: string;
  sku: string | null;
  nome: string;
  descricaoCurta: string | null;
  categoriaNome: string | null;
  preco: number | null;
  imagem: string | null;
  cores: string[];
  materiais: string[];
  permitePersonalizacao: boolean;
  quantidadeMinima: number | null;
  estoque: number | null;
  ativo: boolean;
}

export interface TecnicaDeGravacao {
  codigo: string;
  nome: string;
  ativo: boolean;
}

export interface EstadoDaSincronizacao {
  status: 'ok' | 'parcial' | 'falhou';
  iniciadoEm: string;
  produtosGravados: number;
  erro: string | null;
}

export const POR_PAGINA = 24;

/** Filtra no cliente por termo e categoria, sobre a pagina ja carregada. */
export function filtrarProdutos(
  produtos: ProdutoDoCatalogo[],
  termo: string,
  categoria: string | null
): ProdutoDoCatalogo[] {
  const t = termo.trim().toLowerCase();
  return produtos.filter((p) => {
    if (categoria && p.categoriaNome !== categoria) return false;
    if (!t) return true;
    return (
      p.nome.toLowerCase().includes(t) ||
      (p.sku ?? '').toLowerCase().includes(t) ||
      (p.categoriaNome ?? '').toLowerCase().includes(t)
    );
  });
}

export function formatarPreco(valor: number | null): string {
  if (valor === null) return 'Sob consulta';
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function useCatalogoProdutos() {
  const [produtos, setProdutos] = useState<ProdutoDoCatalogo[]>([]);
  const [tecnicas, setTecnicas] = useState<TecnicaDeGravacao[]>([]);
  const [sincronizacao, setSincronizacao] = useState<EstadoDaSincronizacao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [pagina, setPagina] = useState(0);
  const [temMais, setTemMais] = useState(false);

  const carregar = useCallback(async (indicePagina: number) => {
    setCarregando(true);
    setErro(null);
    const de = indicePagina * POR_PAGINA;

    const [produtosRes, tecnicasRes, syncRes] = await Promise.all([
      supabase
        .from('catalogo_produto')
        .select(
          'id_externo, sku, nome, descricao_curta, categoria_nome, preco_venda, imagem_principal, cores, materiais, permite_personalizacao, quantidade_minima, estoque, ativo'
        )
        .eq('presente_na_origem', true)
        .eq('ativo', true)
        // Uma linha a mais que a pagina: e assim que se sabe se ha proxima.
        .range(de, de + POR_PAGINA)
        .order('nome', { ascending: true }),
      supabase
        .from('catalogo_tecnica_gravacao')
        .select('codigo, nome, ativo')
        .eq('ativo', true)
        .order('ordem_exibicao', { ascending: true }),
      supabase
        .from('catalogo_sync_execucao')
        .select('status, iniciado_em, produtos_gravados, erro')
        .order('iniciado_em', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (produtosRes.error) {
      setErro(produtosRes.error.message);
      setProdutos([]);
    } else {
      const linhas = produtosRes.data ?? [];
      setTemMais(linhas.length > POR_PAGINA);
      setProdutos(
        linhas.slice(0, POR_PAGINA).map((l) => ({
          id: l.id_externo,
          sku: l.sku,
          nome: l.nome,
          descricaoCurta: l.descricao_curta,
          categoriaNome: l.categoria_nome,
          preco: l.preco_venda === null ? null : Number(l.preco_venda),
          imagem: l.imagem_principal,
          cores: l.cores ?? [],
          materiais: l.materiais ?? [],
          permitePersonalizacao: l.permite_personalizacao,
          quantidadeMinima: l.quantidade_minima,
          estoque: l.estoque,
          ativo: l.ativo,
        }))
      );
    }

    setTecnicas(
      (tecnicasRes.data ?? []).map((t) => ({ codigo: t.codigo, nome: t.nome, ativo: t.ativo }))
    );

    setSincronizacao(
      syncRes.data
        ? {
            status: syncRes.data.status as EstadoDaSincronizacao['status'],
            iniciadoEm: syncRes.data.iniciado_em,
            produtosGravados: syncRes.data.produtos_gravados,
            erro: syncRes.data.erro,
          }
        : null
    );

    setCarregando(false);
  }, []);

  useEffect(() => {
    void carregar(pagina);
  }, [carregar, pagina]);

  const categorias = useMemo(
    () => [...new Set(produtos.map((p) => p.categoriaNome).filter((c): c is string => !!c))].sort(),
    [produtos]
  );

  return {
    produtos,
    tecnicas,
    categorias,
    sincronizacao,
    carregando,
    erro,
    pagina,
    temMais,
    irParaPagina: setPagina,
    recarregar: () => carregar(pagina),
  };
}
