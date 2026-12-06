// Sincronizacao entre sistemas — leitura de parceiros e colaboradores.
//
// As fontes da verdade sao o Singu_V2 (empresas e contatos) e o
// Departamento_Pessoal_V3 (colaboradores). Aqui so se le o espelho; nada nesta
// tela cria ou edita cadastro.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type PapelDoParceiro = 'cliente' | 'fornecedor' | 'transportadora';

export interface EmpresaParceira {
  id: string;
  nome: string;
  razaoSocial: string | null;
  cnpj: string | null;
  status: string | null;
  ramoAtividade: string | null;
  website: string | null;
  logoUrl: string | null;
  papeis: PapelDoParceiro[];
  tags: string[];
}

export interface ContatoDoParceiro {
  id: string;
  empresaId: string | null;
  nome: string;
  cargo: string | null;
  departamento: string | null;
  email: string | null;
  telefone: string | null;
  whatsapp: string | null;
}

export interface Colaborador {
  id: string;
  nome: string;
  cargo: string | null;
  departamento: string | null;
  matricula: string | null;
  status: string | null;
  email: string | null;
  celular: string | null;
}

const ROTULO_DO_PAPEL: Record<PapelDoParceiro, string> = {
  cliente: 'Cliente',
  fornecedor: 'Fornecedor',
  transportadora: 'Transportadora',
};

export function rotuloDoPapel(papel: PapelDoParceiro): string {
  return ROTULO_DO_PAPEL[papel];
}

/** CNPJ só para ler: 12345678000190 vira 12.345.678/0001-90. */
export function formatarCnpj(digitos: string | null): string {
  if (!digitos) return '—';
  if (digitos.length !== 14) return digitos;
  return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/${digitos.slice(8, 12)}-${digitos.slice(12)}`;
}

export function filtrarEmpresas(
  empresas: EmpresaParceira[],
  termo: string,
  papel: PapelDoParceiro | null
): EmpresaParceira[] {
  const t = termo.trim().toLowerCase();
  return empresas.filter((e) => {
    if (papel && !e.papeis.includes(papel)) return false;
    if (!t) return true;
    return (
      e.nome.toLowerCase().includes(t) ||
      (e.razaoSocial ?? '').toLowerCase().includes(t) ||
      (e.cnpj ?? '').includes(t.replace(/\D/g, '')) ||
      (e.ramoAtividade ?? '').toLowerCase().includes(t)
    );
  });
}

export function filtrarColaboradores(
  colaboradores: Colaborador[],
  termo: string,
  departamento: string | null
): Colaborador[] {
  const t = termo.trim().toLowerCase();
  return colaboradores.filter((c) => {
    if (departamento && c.departamento !== departamento) return false;
    if (!t) return true;
    return (
      c.nome.toLowerCase().includes(t) ||
      (c.cargo ?? '').toLowerCase().includes(t) ||
      (c.matricula ?? '').toLowerCase().includes(t)
    );
  });
}

interface LinhaEmpresa {
  id_externo: string;
  nome: string;
  razao_social: string | null;
  cnpj: string | null;
  status: string | null;
  ramo_atividade: string | null;
  website: string | null;
  logo_url: string | null;
  is_cliente: boolean;
  is_fornecedor: boolean;
  is_transportadora: boolean;
  tags: string[] | null;
}

export function useParceiros() {
  const [empresasTotais, setEmpresasTotais] = useState<EmpresaParceira[]>([]);
  const [contatosPorEmpresa, setContatosPorEmpresa] = useState<Record<string, ContatoDoParceiro[]>>(
    {}
  );
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([]);
  const [sincronizadoEm, setSincronizadoEm] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);

    const [empresasRes, contatosRes, colaboradoresRes, syncRes] = await Promise.all([
      supabase
        .from('parceiro_empresa')
        .select(
          'id_externo, nome, razao_social, cnpj, status, ramo_atividade, website, logo_url, is_cliente, is_fornecedor, is_transportadora, tags'
        )
        .eq('presente_na_origem', true)
        .order('nome', { ascending: true }),
      supabase
        .from('parceiro_contato')
        .select(
          'id_externo, empresa_id_externo, nome, cargo, departamento, email, telefone, whatsapp'
        )
        .eq('presente_na_origem', true)
        .order('nome', { ascending: true }),
      supabase
        .from('parceiro_colaborador')
        .select(
          'id_externo, nome, cargo, departamento, matricula, status, email_corporativo, celular'
        )
        .eq('presente_na_origem', true)
        .order('nome', { ascending: true }),
      supabase
        .from('catalogo_sync_execucao')
        .select('iniciado_em')
        .eq('origem', 'singu_v2')
        .eq('status', 'ok')
        .order('iniciado_em', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const falha = empresasRes.error ?? contatosRes.error ?? colaboradoresRes.error;
    if (falha) {
      setErro(falha.message);
      setEmpresasTotais([]);
      setColaboradores([]);
      setCarregando(false);
      return;
    }

    const empresas = ((empresasRes.data ?? []) as LinhaEmpresa[]).map((l) => {
      const papeis: PapelDoParceiro[] = [];
      if (l.is_cliente) papeis.push('cliente');
      if (l.is_fornecedor) papeis.push('fornecedor');
      if (l.is_transportadora) papeis.push('transportadora');
      return {
        id: l.id_externo,
        nome: l.nome,
        razaoSocial: l.razao_social,
        cnpj: l.cnpj,
        status: l.status,
        ramoAtividade: l.ramo_atividade,
        website: l.website,
        logoUrl: l.logo_url,
        papeis,
        tags: l.tags ?? [],
      };
    });

    const agrupados: Record<string, ContatoDoParceiro[]> = {};
    for (const c of contatosRes.data ?? []) {
      const chave = c.empresa_id_externo ?? '';
      (agrupados[chave] ??= []).push({
        id: c.id_externo,
        empresaId: c.empresa_id_externo,
        nome: c.nome,
        cargo: c.cargo,
        departamento: c.departamento,
        email: c.email,
        telefone: c.telefone,
        whatsapp: c.whatsapp,
      });
    }

    setEmpresasTotais(empresas);
    setContatosPorEmpresa(agrupados);
    setColaboradores(
      (colaboradoresRes.data ?? []).map((c) => ({
        id: c.id_externo,
        nome: c.nome,
        cargo: c.cargo,
        departamento: c.departamento,
        matricula: c.matricula,
        status: c.status,
        email: c.email_corporativo,
        celular: c.celular,
      }))
    );
    setSincronizadoEm(syncRes.data?.iniciado_em ?? null);
    setCarregando(false);
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const departamentos = useMemo(() => {
    const nomes = new Set<string>();
    for (const c of colaboradores) if (c.departamento) nomes.add(c.departamento);
    return [...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [colaboradores]);

  return {
    empresas: empresasTotais,
    contatosPorEmpresa,
    colaboradores,
    departamentos,
    sincronizadoEm,
    carregando,
    erro,
    recarregar: carregar,
  };
}
