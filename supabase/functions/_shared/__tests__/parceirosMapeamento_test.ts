import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  mapearColaborador,
  mapearContato,
  mapearEmpresa,
  normalizarCnpj,
  normalizarData,
} from '../parceirosMapeamento.ts';

const UUID_A = '11111111-1111-4111-8111-111111111111';
const UUID_B = '22222222-2222-4222-8222-222222222222';

Deno.test('empresa: usa nome_crm e preserva os tres papeis', () => {
  const r = mapearEmpresa({
    id: UUID_A,
    nome_crm: 'Rodobras',
    razao_social: 'Rodobras Transportes LTDA',
    is_customer: true,
    is_supplier: false,
    is_carrier: true,
    cnpj: '12.345.678/0001-90',
    tags_array: [{ name: 'chaveiro' }, 'sul'],
    updated_at: '2026-12-01T10:00:00Z',
  });
  assertEquals(r?.nome, 'Rodobras');
  assertEquals(r?.razao_social, 'Rodobras Transportes LTDA');
  assertEquals(r?.is_cliente, true);
  assertEquals(r?.is_fornecedor, false);
  assertEquals(r?.is_transportadora, true);
  assertEquals(r?.cnpj, '12345678000190');
  assertEquals(r?.tags, ['chaveiro', 'sul']);
  assertEquals(r?.presente_na_origem, true);
});

Deno.test('empresa: sem nome_crm cai para razao social e depois fantasia', () => {
  assertEquals(mapearEmpresa({ id: UUID_A, razao_social: 'ACME SA' })?.nome, 'ACME SA');
  assertEquals(mapearEmpresa({ id: UUID_A, nome_fantasia: 'ACME' })?.nome, 'ACME');
  assertEquals(mapearEmpresa({ id: UUID_A }), null);
});

Deno.test('empresa: excluida na origem vira ausente, nao some', () => {
  const r = mapearEmpresa({ id: UUID_A, nome_crm: 'X', deleted_at: '2026-11-01T00:00:00Z' });
  assertEquals(r?.presente_na_origem, false);
});

Deno.test('empresa: id invalido e descartado', () => {
  assertEquals(mapearEmpresa({ id: 'nao-e-uuid', nome_crm: 'X' }), null);
  assertEquals(mapearEmpresa({ nome_crm: 'X' }), null);
});

Deno.test('contato: monta nome a partir de first + last e normaliza email', () => {
  const r = mapearContato({
    id: UUID_B,
    company_id: UUID_A,
    first_name: 'Ana',
    last_name: 'Souza',
    cargo: 'Compras',
    role_title: 'Coordenadora',
    email: 'Ana.Souza@Empresa.COM',
    phone: '+55 11 99999-0000',
  });
  assertEquals(r?.nome, 'Ana Souza');
  assertEquals(r?.empresa_id_externo, UUID_A);
  assertEquals(r?.cargo, 'Compras');
  assertEquals(r?.email, 'ana.souza@empresa.com');
  assertEquals(r?.telefone, '+55 11 99999-0000');
  assertEquals(r?.principal, true);
});

Deno.test('contato: full_name vence e role_title completa cargo vazio', () => {
  const r = mapearContato({
    id: UUID_B,
    full_name: 'Ana Souza Lima',
    first_name: 'Ana',
    role_title: 'Coordenadora',
  });
  assertEquals(r?.nome, 'Ana Souza Lima');
  assertEquals(r?.cargo, 'Coordenadora');
  assertEquals(r?.principal, false);
});

Deno.test('contato: company_id invalido vira null, sem quebrar a linha', () => {
  const r = mapearContato({ id: UUID_B, full_name: 'Ana', company_id: 'lixo' });
  assertEquals(r?.empresa_id_externo, null);
});

Deno.test('colaborador: mapeia cargo, departamento e datas sem hora', () => {
  const r = mapearColaborador({
    id: UUID_A,
    nome_completo: 'Joao Pereira',
    cargo: 'Analista Comercial',
    departamento: 'Comercial',
    matricula: '0042',
    status: 'Ativo',
    email: 'joao@promo.com.br',
    celular: '11999990000',
    data_admissao: '2021-03-15T00:00:00.000Z',
    data_desligamento: null,
  });
  assertEquals(r?.nome, 'Joao Pereira');
  assertEquals(r?.cargo, 'Analista Comercial');
  assertEquals(r?.status, 'ativo');
  assertEquals(r?.email_corporativo, 'joao@promo.com.br');
  assertEquals(r?.celular, '11999990000');
  assertEquals(r?.data_admissao, '2021-03-15');
  assertEquals(r?.data_desligamento, null);
});

Deno.test('colaborador: status fora da lista vira null e sem nome nao entra', () => {
  assertEquals(
    mapearColaborador({ id: UUID_A, nome_completo: 'A', status: 'sei-la' })?.status,
    null
  );
  assertEquals(mapearColaborador({ id: UUID_A, status: 'ativo' }), null);
});

Deno.test('colaborador: nao carrega dado sensivel', () => {
  const r = mapearColaborador({
    id: UUID_A,
    nome_completo: 'A',
    cpf: '123',
    pis_pasep: '999',
  } as never);
  const campos = Object.keys(r!);
  assertEquals(
    campos.some((c) => ['cpf', 'rg', 'pis_pasep', 'cnh_numero', 'salario'].includes(c)),
    false
  );
});

Deno.test('normalizarCnpj e normalizarData toleram lixo', () => {
  assertEquals(normalizarCnpj(''), null);
  assertEquals(normalizarCnpj('abc'), null);
  assertEquals(normalizarCnpj('12345678000190'), '12345678000190');
  assertEquals(normalizarData('2026-12-06 13:00:00'), '2026-12-06');
  assertEquals(normalizarData('06/12/2026'), null);
  assertEquals(normalizarData(null), null);
});
