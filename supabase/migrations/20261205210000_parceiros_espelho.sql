-- Sincronizacao entre sistemas: parceiros e colaboradores.
--
-- Decisao do dono (2026-12-06): as entidades de negocio tem UMA fonte cada e
-- as outras aplicacoes espelham. Assim nao existem duas verdades sobre o
-- mesmo fornecedor, cliente ou funcionario:
--
--   empresas e contatos  ->  Singu_V2 (cadastro de empresas e contatos)
--   colaboradores e cargos -> Departamento_Pessoal_V3
--
-- O espelho e somente-leitura para a aplicacao: recebe escrita apenas da edge
-- de sincronizacao (service_role).
--
-- ROLLBACK:
--   DROP TABLE IF EXISTS public.parceiro_colaborador;
--   DROP TABLE IF EXISTS public.parceiro_contato;
--   DROP TABLE IF EXISTS public.parceiro_empresa;

BEGIN;

-- Empresa: cliente, fornecedor, transportadora ou os tres. A origem guarda os
-- papeis em tres booleanos, entao a mesma linha pode ser mais de uma coisa.
CREATE TABLE IF NOT EXISTS public.parceiro_empresa (
  id_externo UUID NOT NULL,
  origem TEXT NOT NULL,
  -- Nome de trabalho (nome_crm na origem) e o que a pessoa reconhece.
  nome TEXT NOT NULL,
  razao_social TEXT,
  nome_fantasia TEXT,
  cnpj TEXT,
  status TEXT,
  ramo_atividade TEXT,
  website TEXT,
  logo_url TEXT,
  is_cliente BOOLEAN NOT NULL DEFAULT false,
  is_fornecedor BOOLEAN NOT NULL DEFAULT false,
  is_transportadora BOOLEAN NOT NULL DEFAULT false,
  tags TEXT[] NOT NULL DEFAULT '{}',
  presente_na_origem BOOLEAN NOT NULL DEFAULT true,
  atualizado_na_origem_em TIMESTAMPTZ,
  sincronizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (origem, id_externo)
);

CREATE INDEX IF NOT EXISTS idx_parceiro_empresa_nome ON public.parceiro_empresa (nome);
CREATE INDEX IF NOT EXISTS idx_parceiro_empresa_cnpj ON public.parceiro_empresa (cnpj);
CREATE INDEX IF NOT EXISTS idx_parceiro_empresa_papeis
  ON public.parceiro_empresa (is_cliente, is_fornecedor, is_transportadora);

-- Contato de uma empresa. A origem do cadastro nao guarda e-mail nem telefone
-- da EMPRESA, so do CONTATO — por isso os dois vivem aqui.
CREATE TABLE IF NOT EXISTS public.parceiro_contato (
  id_externo UUID NOT NULL,
  origem TEXT NOT NULL,
  empresa_id_externo UUID,
  nome TEXT NOT NULL,
  cargo TEXT,
  departamento TEXT,
  email TEXT,
  telefone TEXT,
  whatsapp TEXT,
  principal BOOLEAN NOT NULL DEFAULT false,
  presente_na_origem BOOLEAN NOT NULL DEFAULT true,
  atualizado_na_origem_em TIMESTAMPTZ,
  sincronizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (origem, id_externo)
);

CREATE INDEX IF NOT EXISTS idx_parceiro_contato_empresa
  ON public.parceiro_contato (origem, empresa_id_externo);
CREATE INDEX IF NOT EXISTS idx_parceiro_contato_nome ON public.parceiro_contato (nome);

COMMENT ON TABLE public.parceiro_empresa IS
  'Espelho de empresas (cliente/fornecedor/transportadora) da fonte unica.';
COMMENT ON TABLE public.parceiro_contato IS
  'Espelho de contatos de empresa. E-mail e telefone do parceiro vivem aqui.';

-- Colaborador da propria empresa. Dados pessoais sensiveis (CPF, RG, PIS, CNH,
-- salario) NAO sao espelhados: o Visao_V2 nao precisa deles e cada copia
-- aumenta a superficie de vazamento. Fica o que identifica a pessoa no
-- trabalho.
CREATE TABLE IF NOT EXISTS public.parceiro_colaborador (
  id_externo UUID NOT NULL,
  origem TEXT NOT NULL,
  nome TEXT NOT NULL,
  nome_social TEXT,
  cargo TEXT,
  departamento TEXT,
  matricula TEXT,
  -- ativo | ferias | afastado | desligado | pendente
  status TEXT,
  email_corporativo TEXT,
  celular TEXT,
  data_admissao DATE,
  data_desligamento DATE,
  presente_na_origem BOOLEAN NOT NULL DEFAULT true,
  atualizado_na_origem_em TIMESTAMPTZ,
  sincronizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (origem, id_externo)
);

CREATE INDEX IF NOT EXISTS idx_parceiro_colaborador_nome ON public.parceiro_colaborador (nome);
CREATE INDEX IF NOT EXISTS idx_parceiro_colaborador_status
  ON public.parceiro_colaborador (status, presente_na_origem);

COMMENT ON TABLE public.parceiro_colaborador IS
  'Espelho de colaboradores do Departamento Pessoal. Sem CPF/RG/PIS/salario.';

ALTER TABLE public.parceiro_empresa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parceiro_contato ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parceiro_colaborador ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Autenticados leem empresas parceiras" ON public.parceiro_empresa;
CREATE POLICY "Autenticados leem empresas parceiras"
  ON public.parceiro_empresa FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Autenticados leem contatos de parceiros" ON public.parceiro_contato;
CREATE POLICY "Autenticados leem contatos de parceiros"
  ON public.parceiro_contato FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Autenticados leem colaboradores espelhados" ON public.parceiro_colaborador;
CREATE POLICY "Autenticados leem colaboradores espelhados"
  ON public.parceiro_colaborador FOR SELECT TO authenticated USING (true);

REVOKE ALL ON public.parceiro_empresa FROM anon;
REVOKE ALL ON public.parceiro_contato FROM anon;
REVOKE ALL ON public.parceiro_colaborador FROM anon;

GRANT SELECT ON public.parceiro_empresa TO authenticated;
GRANT SELECT ON public.parceiro_contato TO authenticated;
GRANT SELECT ON public.parceiro_colaborador TO authenticated;

-- Origens no mesmo livro de catalogo: uma tabela so para "de onde vem o quê".
INSERT INTO public.catalogo_origem (codigo, nome, url_base, descricao)
VALUES
  ('singu_v2', 'Singu V2 — cadastro de empresas e contatos',
   'https://pgxfvjmuubtbowutlide.supabase.co',
   'Fonte da verdade de clientes, fornecedores, transportadoras e contatos.'),
  ('departamento_pessoal_v3', 'Departamento Pessoal V3',
   'https://frjbfeamybqsejlvmqbl.supabase.co',
   'Fonte da verdade de colaboradores da Promo Brindes e seus cargos.')
ON CONFLICT (codigo) DO NOTHING;

COMMIT;
