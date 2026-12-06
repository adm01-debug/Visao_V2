-- Sincronizacao entre sistemas: catalogo de produtos.
--
-- Decisao do dono (2026-12-06): Promo_Gifts_V4 e a FONTE DA VERDADE de tudo
-- que e produto e de como ele pode ser personalizado. O Visao_V2 nao digita
-- produto, nao precifica e nao cria tecnica — ele espelha. Assim nao existem
-- duas verdades sobre o mesmo produto.
--
-- O espelho e somente-leitura para a aplicacao: as tabelas so recebem escrita
-- da funcao de sincronizacao (service_role). Nenhum GRANT de INSERT/UPDATE
-- para `authenticated`.
--
-- ROLLBACK:
--   DROP TABLE IF EXISTS public.catalogo_tecnica_gravacao;
--   DROP TABLE IF EXISTS public.catalogo_produto;
--   DROP TABLE IF EXISTS public.catalogo_sync_execucao;
--   DROP TABLE IF EXISTS public.catalogo_origem;

BEGIN;

-- Fontes conhecidas. Uma linha por sistema de origem; o `codigo` e citado nas
-- outras tabelas deste arquivo.
CREATE TABLE IF NOT EXISTS public.catalogo_origem (
  codigo TEXT NOT NULL PRIMARY KEY,
  nome TEXT NOT NULL,
  -- Segredo nunca em texto: a URL base e publica, a chave fica no Vault.
  url_base TEXT,
  descricao TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.catalogo_origem (codigo, nome, url_base, descricao)
VALUES (
  'promo_gifts_v4',
  'Promo Gifts V4 — gestao de produtos',
  'https://doufsxqlfjyuvxuezpln.supabase.co',
  'Fonte da verdade de produtos, categorias e tecnicas de personalizacao.'
)
ON CONFLICT (codigo) DO NOTHING;

-- Produto espelhado. Guarda so o que o Visao_V2 precisa exibir para escolher
-- um brinde; o detalhe completo continua morando na origem.
CREATE TABLE IF NOT EXISTS public.catalogo_produto (
  -- id na origem: nao e gerado aqui, e o mesmo de la.
  id_externo UUID NOT NULL,
  origem TEXT NOT NULL DEFAULT 'promo_gifts_v4' REFERENCES public.catalogo_origem(codigo),
  sku TEXT,
  nome TEXT NOT NULL,
  descricao_curta TEXT,
  categoria_id_externo UUID,
  categoria_nome TEXT,
  preco_venda NUMERIC(12, 2),
  imagem_principal TEXT,
  imagens TEXT[] NOT NULL DEFAULT '{}',
  cores TEXT[] NOT NULL DEFAULT '{}',
  materiais TEXT[] NOT NULL DEFAULT '{}',
  permite_personalizacao BOOLEAN NOT NULL DEFAULT false,
  quantidade_minima INTEGER,
  estoque INTEGER,
  ativo BOOLEAN NOT NULL DEFAULT true,
  -- Marca da origem: se o produto sumir la, vira false em vez de desaparecer,
  -- para nao quebrar referencia historica.
  presente_na_origem BOOLEAN NOT NULL DEFAULT true,
  atualizado_na_origem_em TIMESTAMPTZ,
  sincronizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (origem, id_externo)
);

CREATE INDEX IF NOT EXISTS idx_catalogo_produto_nome
  ON public.catalogo_produto (nome);
CREATE INDEX IF NOT EXISTS idx_catalogo_produto_sku
  ON public.catalogo_produto (sku);
CREATE INDEX IF NOT EXISTS idx_catalogo_produto_categoria
  ON public.catalogo_produto (categoria_nome);
CREATE INDEX IF NOT EXISTS idx_catalogo_produto_ativo
  ON public.catalogo_produto (ativo, presente_na_origem);

-- Tecnica de personalizacao espelhada (serigrafia, laser, bordado...).
CREATE TABLE IF NOT EXISTS public.catalogo_tecnica_gravacao (
  codigo TEXT NOT NULL,
  origem TEXT NOT NULL DEFAULT 'promo_gifts_v4' REFERENCES public.catalogo_origem(codigo),
  nome TEXT NOT NULL,
  slug TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  ordem_exibicao INTEGER,
  presente_na_origem BOOLEAN NOT NULL DEFAULT true,
  sincronizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (origem, codigo)
);

CREATE INDEX IF NOT EXISTS idx_catalogo_tecnica_ordem
  ON public.catalogo_tecnica_gravacao (ativo, ordem_exibicao);

-- Livro de execucoes. Sem isso, "o catalogo esta velho?" nao tem resposta.
CREATE TABLE IF NOT EXISTS public.catalogo_sync_execucao (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  origem TEXT NOT NULL REFERENCES public.catalogo_origem(codigo),
  -- 'ok' | 'parcial' | 'falhou'
  status TEXT NOT NULL,
  produtos_lidos INTEGER NOT NULL DEFAULT 0,
  produtos_gravados INTEGER NOT NULL DEFAULT 0,
  produtos_ausentes INTEGER NOT NULL DEFAULT 0,
  tecnicas_gravadas INTEGER NOT NULL DEFAULT 0,
  duracao_ms INTEGER,
  erro TEXT,
  iniciado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT catalogo_sync_execucao_status_check
    CHECK (status IN ('ok', 'parcial', 'falhou'))
);

CREATE INDEX IF NOT EXISTS idx_catalogo_sync_execucao_inicio
  ON public.catalogo_sync_execucao (origem, iniciado_em DESC);

COMMENT ON TABLE public.catalogo_produto IS
  'Espelho somente-leitura do catalogo da origem (Promo_Gifts_V4).';
COMMENT ON TABLE public.catalogo_tecnica_gravacao IS
  'Espelho das tecnicas de personalizacao da origem.';
COMMENT ON TABLE public.catalogo_sync_execucao IS
  'Historico das sincronizacoes do catalogo.';

-- RLS: todo usuario autenticado consulta o catalogo (e material de trabalho).
ALTER TABLE public.catalogo_origem ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalogo_produto ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalogo_tecnica_gravacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalogo_sync_execucao ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Autenticados leem origens de catalogo" ON public.catalogo_origem;
CREATE POLICY "Autenticados leem origens de catalogo"
  ON public.catalogo_origem FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Autenticados leem produtos do catalogo" ON public.catalogo_produto;
CREATE POLICY "Autenticados leem produtos do catalogo"
  ON public.catalogo_produto FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Autenticados leem tecnicas de gravacao" ON public.catalogo_tecnica_gravacao;
CREATE POLICY "Autenticados leem tecnicas de gravacao"
  ON public.catalogo_tecnica_gravacao FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admins leem execucoes de sincronizacao" ON public.catalogo_sync_execucao;
CREATE POLICY "Admins leem execucoes de sincronizacao"
  ON public.catalogo_sync_execucao FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Somente leitura: a escrita e feita pela service_role na edge de sync.
REVOKE ALL ON public.catalogo_origem FROM anon;
REVOKE ALL ON public.catalogo_produto FROM anon;
REVOKE ALL ON public.catalogo_tecnica_gravacao FROM anon;
REVOKE ALL ON public.catalogo_sync_execucao FROM anon;

GRANT SELECT ON public.catalogo_origem TO authenticated;
GRANT SELECT ON public.catalogo_produto TO authenticated;
GRANT SELECT ON public.catalogo_tecnica_gravacao TO authenticated;
GRANT SELECT ON public.catalogo_sync_execucao TO authenticated;

COMMIT;
