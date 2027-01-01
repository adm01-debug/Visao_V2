#!/usr/bin/env node
// Gera supabase/e128/versoes_confirmadas.sqlinc: as versoes sem registro cujos
// objetos JA existem no banco. Regra: entra so quem nao cria tabela nem funcao
// ausente. Onde a duvida existir, fica fora — o registro nao pode mentir.
//
// Entrada: supabase/e128/objetos_do_banco.json (snapshot de information_schema
// e pg_proc) e o proprio supabase/migrations.
// Uso: node scripts/e128/montar-lista.mjs [--conferir]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = process.cwd();
const dirMigrations = join(raiz, 'supabase', 'migrations');
const objetos = JSON.parse(
  readFileSync(join(raiz, 'supabase', 'e128', 'objetos_do_banco.json'), 'utf8')
);
const tabelas = new Set(objetos.tabs);
const funcoes = new Set(objetos.fns);

const semComentario = (sql) =>
  sql
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n');
const nomes = (sql) => {
  const limpo = semComentario(sql);
  const tabs = new Set();
  const fns = new Set();
  for (const m of limpo.matchAll(
    /create\s+table\s+(?:if\s+not\s+exists\s+)?(?:"?public"?\.)?"?([a-z0-9_]+)\b/gi
  ))
    tabs.add(m[1].toLowerCase());
  for (const m of limpo.matchAll(
    /create\s+(?:or\s+replace\s+)?function\s+(?:"?public"?\.)?"?([a-z0-9_]+)\b/gi
  ))
    fns.add(m[1].toLowerCase());
  tabs.delete('if');
  tabs.delete('public');
  tabs.delete('for');
  return { tabs, fns };
};

const arquivos = readdirSync(dirMigrations)
  .filter((f) => /^\d{14}_.+\.sql$/.test(f))
  .sort();
const confirmadas = [];
const recusadas = [];
for (const arquivo of arquivos) {
  const versao = arquivo.slice(0, 14);
  const { tabs, fns } = nomes(readFileSync(join(dirMigrations, arquivo), 'utf8'));
  const faltaTab = [...tabs].filter((t) => !tabelas.has(t)).sort();
  const faltaFn = [...fns].filter((f) => !funcoes.has(f)).sort();
  if (faltaTab.length || faltaFn.length) recusadas.push({ versao, arquivo, faltaTab, faltaFn });
  else confirmadas.push({ versao, arquivo: arquivo.replace(/^\d{14}_/, '').replace(/\.sql$/, '') });
}

const linhas =
  confirmadas.map(({ versao, arquivo }) => `    ('${versao}', '${arquivo}')`).join(',\n') + '\n';
const destino = join(raiz, 'supabase', 'e128', 'versoes_confirmadas.sqlinc');
if (process.argv.includes('--conferir')) {
  const atual = readFileSync(destino, 'utf8');
  if (atual !== linhas) {
    console.error('E128: lista desatualizada; rode node scripts/e128/montar-lista.mjs');
    process.exit(1);
  }
} else {
  writeFileSync(destino, linhas);
}
console.log(
  `E128: ${arquivos.length} arquivos, ${confirmadas.length} confirmados, ${recusadas.length} recusados`
);
for (const r of recusadas)
  console.log(
    `  recusado ${r.versao} tabelas:${r.faltaTab.join(',') || '-'} funcoes:${r.faltaFn.join(',') || '-'}`
  );
