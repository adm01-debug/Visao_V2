// Sincronizacao do catalogo — regras de traducao, sem rede e sem banco.
//
// A origem (Promo_Gifts_V4) tem 190+ colunas em `products`; o Visao_V2 so
// precisa de um recorte para exibir e escolher um brinde. Tudo que decide
// "o que vira o que" mora aqui, puro, para poder ser testado sem HTTP.

/** Produto como vem da origem (só os campos lidos). */
export interface ProdutoOrigem {
  id: string;
  sku?: string | null;
  name?: string | null;
  short_description?: string | null;
  description?: string | null;
  category_id?: string | null;
  category_name?: string | null;
  main_category_id?: string | null;
  sale_price?: number | string | null;
  primary_image_url?: string | null;
  images?: unknown;
  colors?: unknown;
  materials?: unknown;
  allows_personalization?: boolean | null;
  min_quantity?: number | null;
  stock_quantity?: number | null;
  is_active?: boolean | null;
  is_deleted?: boolean | null;
  updated_at?: string | null;
}

/** Linha pronta para `catalogo_produto`. */
export interface ProdutoEspelhado {
  id_externo: string;
  origem: string;
  sku: string | null;
  nome: string;
  descricao_curta: string | null;
  categoria_id_externo: string | null;
  categoria_nome: string | null;
  preco_venda: number | null;
  imagem_principal: string | null;
  imagens: string[];
  cores: string[];
  materiais: string[];
  permite_personalizacao: boolean;
  quantidade_minima: number | null;
  estoque: number | null;
  ativo: boolean;
  presente_na_origem: boolean;
  atualizado_na_origem_em: string | null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ehUuid(valor: unknown): valor is string {
  return typeof valor === 'string' && UUID_RE.test(valor);
}

/**
 * A origem guarda `images`, `colors` e `materials` como JSONB que na pratica
 * vem ora como array de strings, ora como array de objetos `{url}`, `{name}`,
 * `{value}`. Sem normalizar, a UI recebe `[object Object]`.
 */
export function normalizarListaDeTexto(valor: unknown, chaves: string[]): string[] {
  if (!Array.isArray(valor)) {
    // Algumas linhas antigas guardam string JSON ("[\"a\"]").
    if (typeof valor === 'string') {
      try {
        return normalizarListaDeTexto(JSON.parse(valor), chaves);
      } catch {
        return valor.trim() ? [valor.trim()] : [];
      }
    }
    return [];
  }
  const saida: string[] = [];
  for (const item of valor) {
    if (typeof item === 'string') {
      const t = item.trim();
      if (t) saida.push(t);
      continue;
    }
    if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      for (const chave of chaves) {
        const v = obj[chave];
        if (typeof v === 'string' && v.trim()) {
          saida.push(v.trim());
          break;
        }
      }
    }
  }
  // Sem repeticao, preservando a ordem da origem.
  return [...new Set(saida)];
}

const CHAVES_URL = ['url', 'src', 'publicUrl', 'public_url', 'path'];
const CHAVES_NOME = ['name', 'nome', 'label', 'value', 'valor', 'hex'];

/** Preco em numero, ou null. Texto com virgula decimal e aceito. */
export function normalizarPreco(valor: unknown): number | null {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === 'number') return Number.isFinite(valor) && valor >= 0 ? valor : null;
  if (typeof valor !== 'string') return null;
  const limpo = valor
    .replace(/[^\d,.-]/g, '')
    .replace(/\.(?=\d{3}\b)/g, '')
    .replace(',', '.');
  const n = Number.parseFloat(limpo);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Inteiro nao negativo, ou null. */
export function normalizarInteiro(valor: unknown): number | null {
  if (valor === null || valor === undefined) return null;
  const n = typeof valor === 'number' ? Math.trunc(valor) : Number.parseInt(String(valor), 10);
  return Number.isFinite(n) ? n : null;
}

export function textoOuNulo(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const t = valor.trim();
  return t ? t : null;
}

/**
 * Produto da origem -> linha do espelho.
 * Devolve null quando o produto nao tem como ser identificado (sem id UUID ou
 * sem nome): gravar assim criaria linha orfa no espelho.
 */
export function mapearProduto(
  origem: ProdutoOrigem,
  codigoOrigem = 'promo_gifts_v4'
): ProdutoEspelhado | null {
  if (!ehUuid(origem?.id)) return null;
  const nome = textoOuNulo(origem.name);
  if (!nome) return null;

  const imagens = normalizarListaDeTexto(origem.images, CHAVES_URL);
  const principal = textoOuNulo(origem.primary_image_url) ?? imagens[0] ?? null;
  // A principal sempre abre a galeria, sem duplicar.
  const galeria = principal ? [principal, ...imagens.filter((i) => i !== principal)] : imagens;

  const categoriaId = ehUuid(origem.main_category_id)
    ? origem.main_category_id
    : ehUuid(origem.category_id)
      ? origem.category_id
      : null;

  // `is_deleted` manda mais que `is_active`: um produto excluido na origem nao
  // pode aparecer como ativo aqui.
  const ativo = origem.is_deleted === true ? false : origem.is_active !== false;

  return {
    id_externo: origem.id,
    origem: codigoOrigem,
    sku: textoOuNulo(origem.sku),
    nome,
    descricao_curta: textoOuNulo(origem.short_description) ?? textoOuNulo(origem.description),
    categoria_id_externo: categoriaId,
    categoria_nome: textoOuNulo(origem.category_name),
    preco_venda: normalizarPreco(origem.sale_price),
    imagem_principal: principal,
    imagens: galeria,
    cores: normalizarListaDeTexto(origem.colors, CHAVES_NOME),
    materiais: normalizarListaDeTexto(origem.materials, CHAVES_NOME),
    permite_personalizacao: origem.allows_personalization === true,
    quantidade_minima: normalizarInteiro(origem.min_quantity),
    estoque: normalizarInteiro(origem.stock_quantity),
    ativo,
    presente_na_origem: true,
    atualizado_na_origem_em: textoOuNulo(origem.updated_at),
  };
}

export interface TecnicaOrigem {
  codigo?: string | null;
  nome?: string | null;
  slug?: string | null;
  ativo?: boolean | null;
  ordem_exibicao?: number | null;
}

export interface TecnicaEspelhada {
  codigo: string;
  origem: string;
  nome: string;
  slug: string | null;
  ativo: boolean;
  ordem_exibicao: number | null;
  presente_na_origem: boolean;
}

export function mapearTecnica(
  origem: TecnicaOrigem,
  codigoOrigem = 'promo_gifts_v4'
): TecnicaEspelhada | null {
  const codigo = textoOuNulo(origem?.codigo);
  const nome = textoOuNulo(origem?.nome);
  // `codigo` e a chave da tecnica na origem e no espelho; sem ele nao ha o que
  // casar no proximo ciclo.
  if (!codigo || !nome) return null;
  return {
    codigo,
    origem: codigoOrigem,
    nome,
    slug: textoOuNulo(origem.slug),
    ativo: origem.ativo !== false,
    ordem_exibicao: normalizarInteiro(origem.ordem_exibicao),
    presente_na_origem: true,
  };
}

export interface PlacarDeSync {
  lidos: number;
  gravados: number;
  ausentes: number;
  status: 'ok' | 'parcial' | 'falhou';
}

/**
 * Resumo de um ciclo. `ausentes` sao linhas do espelho que nao vieram nesta
 * leitura: so viram isso quando a leitura foi completa — com pagina faltando,
 * marcar ausente apagaria produto que existe.
 */
export function placarDeSync(args: {
  lidos: number;
  gravados: number;
  ausentes: number;
  erro: string | null;
  leituraCompleta: boolean;
}): PlacarDeSync {
  if (args.erro && args.gravados === 0) {
    return { lidos: args.lidos, gravados: 0, ausentes: 0, status: 'falhou' };
  }
  if (args.erro || !args.leituraCompleta) {
    return { lidos: args.lidos, gravados: args.gravados, ausentes: 0, status: 'parcial' };
  }
  return {
    lidos: args.lidos,
    gravados: args.gravados,
    ausentes: args.ausentes,
    status: 'ok',
  };
}
