/**
 * Paridade entre o que a exclusão de conta APAGA e o que a exportação ENTREGA.
 *
 * N-171 (LGPD art. 18, V). O risco real aqui não é a exportação faltar — é ela
 * existir e entregar MENOS do que a exclusão apaga. O titular clica em
 * "Exportar", recebe um JSON, apaga a conta, e descobre depois que parte dos
 * dados nunca saiu. Não há como recuperar.
 *
 * Este teste lê o SQL de `public.delete_user_data` e compara, tabela por tabela
 * e coluna de dono por coluna de dono, com a lista de
 * `supabase/functions/_shared/portability.ts`. Mexer em `delete_user_data` sem
 * ajustar a lista quebra aqui.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  TABELAS_DO_TITULAR,
  NOMES_DAS_TABELAS,
  filtroDeDono,
  LIMITE_POR_TABELA,
  PAGINA,
} from '../../../supabase/functions/_shared/portability';

const MIGRATION = join(
  process.cwd(),
  'supabase',
  'migrations',
  '20261127140000_delete_user_data_lgpd_storage_e_trilha.sql'
);

/** Tabelas e colunas de dono que `delete_user_data` apaga, lidas do SQL. */
function alvosDaExclusao(): Map<string, Set<string>> {
  const sql = readFileSync(MIGRATION, 'utf8');
  const mapa = new Map<string, Set<string>>();
  for (const m of sql.matchAll(/DELETE FROM public\.([a-z_]+)([^;]*);/g)) {
    const tabela = m[1]!;
    const resto = m[2] ?? '';
    const colunas = mapa.get(tabela) ?? new Set<string>();
    for (const c of resto.matchAll(/(?:WHERE|OR)\s+([a-z_]+)\s*=/g)) colunas.add(c[1]!);
    mapa.set(tabela, colunas);
  }
  return mapa;
}

describe('paridade exclusão ↔ exportação', () => {
  const alvos = alvosDaExclusao();

  it('o SQL da migration foi lido de verdade', () => {
    expect(alvos.size).toBeGreaterThan(40);
  });

  it('TODA tabela que a exclusão apaga está na exportação', () => {
    const faltando = [...alvos.keys()].filter((t) => !NOMES_DAS_TABELAS.includes(t));
    expect(
      faltando,
      `tabelas apagadas e NÃO exportadas (o titular perderia o dado sem levar cópia): ${faltando.join(', ')}`
    ).toEqual([]);
  });

  it('a exportação não inventa tabela que a exclusão não toca', () => {
    const sobrando = NOMES_DAS_TABELAS.filter((t) => !alvos.has(t));
    expect(sobrando, `tabelas exportadas que a exclusão não apaga: ${sobrando.join(', ')}`).toEqual(
      []
    );
  });

  it('as colunas de dono batem, tabela por tabela', () => {
    const divergentes: string[] = [];
    for (const alvo of TABELAS_DO_TITULAR) {
      const esperadas = [...(alvos.get(alvo.tabela) ?? new Set<string>())].sort();
      const obtidas = [...alvo.colunas].sort();
      if (JSON.stringify(esperadas) !== JSON.stringify(obtidas)) {
        divergentes.push(`${alvo.tabela}: exclusão=[${esperadas}] exportação=[${obtidas}]`);
      }
    }
    expect(divergentes, divergentes.join(' | ')).toEqual([]);
  });

  it('nenhuma tabela fica sem coluna de dono — isso exportaria a base inteira', () => {
    for (const t of TABELAS_DO_TITULAR) {
      expect(t.colunas.length, `${t.tabela} sem coluna de dono`).toBeGreaterThan(0);
    }
  });

  it('não há tabela repetida na lista', () => {
    expect(new Set(NOMES_DAS_TABELAS).size).toBe(NOMES_DAS_TABELAS.length);
  });
});

describe('filtroDeDono', () => {
  it('uma coluna devolve null — o chamador usa eq, que é mais direto', () => {
    expect(filtroDeDono({ tabela: 'cameras', colunas: ['user_id'] }, 'u1')).toBeNull();
  });

  it('duas colunas viram filtro OR do PostgREST', () => {
    expect(
      filtroDeDono({ tabela: 'test_mode_sessions', colunas: ['created_by', 'user_id'] }, 'u1')
    ).toBe('created_by.eq.u1,user_id.eq.u1');
  });

  it('lista vazia devolve null em vez de filtro vazio, que pegaria tudo', () => {
    expect(filtroDeDono({ tabela: 'x', colunas: [] }, 'u1')).toBeNull();
  });
});

describe('limites de paginação', () => {
  it('a página cabe no teto por tabela, senão a última leitura passaria do limite', () => {
    expect(LIMITE_POR_TABELA % PAGINA).toBe(0);
    expect(PAGINA).toBeLessThanOrEqual(LIMITE_POR_TABELA);
  });

  it('o teto é alto o suficiente para conta real e finito para não estourar a resposta', () => {
    expect(LIMITE_POR_TABELA).toBeGreaterThanOrEqual(1000);
    expect(LIMITE_POR_TABELA).toBeLessThanOrEqual(50_000);
  });
});
