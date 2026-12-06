// Sincronizacao entre sistemas — traducao de parceiros e colaboradores.
//
// Sem rede e sem banco: tudo que decide "o que vira o que" mora aqui, para
// poder ser testado. As fontes sao o Singu_V2 (empresas e contatos) e o
// Departamento_Pessoal_V3 (colaboradores).

import { ehUuid, normalizarListaDeTexto, textoOuNulo } from './catalogoMapeamento.ts';

export interface EmpresaOrigem {
  id?: string | null;
  nome_crm?: string | null;
  razao_social?: string | null;
  nome_fantasia?: string | null;
  cnpj?: string | null;
  status?: string | null;
  ramo_atividade?: string | null;
  website?: string | null;
  logo_url?: string | null;
  is_customer?: boolean | null;
  is_supplier?: boolean | null;
  is_carrier?: boolean | null;
  tags_array?: unknown;
  deleted_at?: string | null;
  updated_at?: string | null;
}

export interface EmpresaEspelhada {
  id_externo: string;
  origem: string;
  nome: string;
  razao_social: string | null;
  nome_fantasia: string | null;
  cnpj: string | null;
  status: string | null;
  ramo_atividade: string | null;
  website: string | null;
  logo_url: string | null;
  is_cliente: boolean;
  is_fornecedor: boolean;
  is_transportadora: boolean;
  tags: string[];
  presente_na_origem: boolean;
  atualizado_na_origem_em: string | null;
}

/** Só os dígitos: 12.345.678/0001-90 e 12345678000190 são o mesmo CNPJ. */
export function normalizarCnpj(valor: unknown): string | null {
  const texto = textoOuNulo(valor);
  if (!texto) return null;
  const digitos = texto.replace(/\D/g, '');
  return digitos.length > 0 ? digitos : null;
}

/**
 * Empresa da origem -> espelho.
 * `nome_crm` é obrigatório na origem; quando falta, cai para razão social ou
 * fantasia, e só desiste se não houver nenhum dos três.
 */
export function mapearEmpresa(
  origem: EmpresaOrigem,
  codigoOrigem = 'singu_v2'
): EmpresaEspelhada | null {
  if (!ehUuid(origem?.id)) return null;
  const nome =
    textoOuNulo(origem.nome_crm) ??
    textoOuNulo(origem.razao_social) ??
    textoOuNulo(origem.nome_fantasia);
  if (!nome) return null;

  const tags = normalizarListaDeTexto(origem.tags_array, ['name', 'nome', 'label']);

  return {
    id_externo: origem.id,
    origem: codigoOrigem,
    nome,
    razao_social: textoOuNulo(origem.razao_social),
    nome_fantasia: textoOuNulo(origem.nome_fantasia),
    cnpj: normalizarCnpj(origem.cnpj),
    status: textoOuNulo(origem.status),
    ramo_atividade: textoOuNulo(origem.ramo_atividade),
    website: textoOuNulo(origem.website),
    logo_url: textoOuNulo(origem.logo_url),
    is_cliente: origem.is_customer === true,
    is_fornecedor: origem.is_supplier === true,
    is_transportadora: origem.is_carrier === true,
    tags,
    // Empresa excluída na origem continua aqui como histórico, mas marcada.
    presente_na_origem: !origem.deleted_at,
    atualizado_na_origem_em: textoOuNulo(origem.updated_at),
  };
}

export interface ContatoOrigem {
  id?: string | null;
  company_id?: string | null;
  full_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  cargo?: string | null;
  role_title?: string | null;
  departamento?: string | null;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  deleted_at?: string | null;
  updated_at?: string | null;
}

export interface ContatoEspelhado {
  id_externo: string;
  origem: string;
  empresa_id_externo: string | null;
  nome: string;
  cargo: string | null;
  departamento: string | null;
  email: string | null;
  telefone: string | null;
  whatsapp: string | null;
  principal: boolean;
  presente_na_origem: boolean;
  atualizado_na_origem_em: string | null;
}

/**
 * Nome do contato: `full_name` quando existe; senão junta first e last.
 * `cargo` é o campo de negócio; `role_title` é o título do cargo e só entra
 * quando `cargo` está vazio.
 */
export function mapearContato(
  origem: ContatoOrigem,
  codigoOrigem = 'singu_v2'
): ContatoEspelhado | null {
  if (!ehUuid(origem?.id)) return null;
  const juntado = [textoOuNulo(origem.first_name), textoOuNulo(origem.last_name)]
    .filter(Boolean)
    .join(' ');
  const nome = textoOuNulo(origem.full_name) ?? (juntado ? juntado : null);
  if (!nome) return null;

  const email = textoOuNulo(origem.email);
  return {
    id_externo: origem.id,
    origem: codigoOrigem,
    empresa_id_externo: ehUuid(origem.company_id) ? origem.company_id : null,
    nome,
    cargo: textoOuNulo(origem.cargo) ?? textoOuNulo(origem.role_title),
    departamento: textoOuNulo(origem.departamento),
    email: email ? email.toLowerCase() : null,
    telefone: textoOuNulo(origem.phone),
    whatsapp: textoOuNulo(origem.whatsapp),
    // O contato é "principal" quando consegue ser encontrado. Não há campo de
    // principalidade na origem, então não se inventa um.
    principal: Boolean(email),
    presente_na_origem: !origem.deleted_at,
    atualizado_na_origem_em: textoOuNulo(origem.updated_at),
  };
}

export interface ColaboradorOrigem {
  id?: string | null;
  nome_completo?: string | null;
  nome_social?: string | null;
  cargo?: string | null;
  departamento?: string | null;
  matricula?: string | null;
  status?: string | null;
  email_corporativo?: string | null;
  email?: string | null;
  celular?: string | null;
  telefone?: string | null;
  data_admissao?: string | null;
  data_desligamento?: string | null;
  updated_at?: string | null;
}

export interface ColaboradorEspelhado {
  id_externo: string;
  origem: string;
  nome: string;
  nome_social: string | null;
  cargo: string | null;
  departamento: string | null;
  matricula: string | null;
  status: string | null;
  email_corporativo: string | null;
  celular: string | null;
  data_admissao: string | null;
  data_desligamento: string | null;
  presente_na_origem: boolean;
  atualizado_na_origem_em: string | null;
}

/** Status aceitos pelo espelho; qualquer outro vira null em vez de lixo. */
const STATUS_VALIDOS = new Set(['ativo', 'ferias', 'afastado', 'desligado', 'pendente']);

/** Data ISO (ou vazia) para `DATE`, sem hora inventada. */
export function normalizarData(valor: unknown): string | null {
  const texto = textoOuNulo(valor);
  if (!texto) return null;
  const soData = texto.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(soData) ? soData : null;
}

/**
 * Colaborador -> espelho. CPF, RG, PIS, CNH e salário ficam de fora de
 * propósito: o Visao_V2 não usa esses dados e cada cópia aumenta a exposição.
 */
export function mapearColaborador(
  origem: ColaboradorOrigem,
  codigoOrigem = 'departamento_pessoal_v3'
): ColaboradorEspelhado | null {
  if (!ehUuid(origem?.id)) return null;
  const nome = textoOuNulo(origem.nome_completo);
  if (!nome) return null;

  const status = textoOuNulo(origem.status)?.toLowerCase() ?? null;
  const email = textoOuNulo(origem.email_corporativo) ?? textoOuNulo(origem.email);

  return {
    id_externo: origem.id,
    origem: codigoOrigem,
    nome,
    nome_social: textoOuNulo(origem.nome_social),
    cargo: textoOuNulo(origem.cargo),
    departamento: textoOuNulo(origem.departamento),
    matricula: textoOuNulo(origem.matricula),
    status: status && STATUS_VALIDOS.has(status) ? status : null,
    email_corporativo: email ? email.toLowerCase() : null,
    celular: textoOuNulo(origem.celular) ?? textoOuNulo(origem.telefone),
    data_admissao: normalizarData(origem.data_admissao),
    data_desligamento: normalizarData(origem.data_desligamento),
    presente_na_origem: true,
    atualizado_na_origem_em: textoOuNulo(origem.updated_at),
  };
}
