#!/usr/bin/env node
/**
 * Wave 31 — Migration Lint Gate (acumulado)
 *
 * Regras (alinhadas ao Supabase Linter oficial):
 *   R1) Tabela public.X sem RLS habilitado em nenhum ponto da história
 *   R2) Tabela public.X sem GRANT p/ authenticated ou service_role em nenhum ponto
 *   R3) Função SECURITY DEFINER sem SET search_path no bloco em que é criada
 *   R5) GRANT ... TO PUBLIC (uso amplo, pede justificativa)
 *   R6) Migração sem BEGIN;/COMMIT; — DDL fora de transação pode deixar o
 *       schema em estado parcial se falhar no meio
 *   R7) Migração sem bloco "-- ROLLBACK:" documentando como reverter
 *   R9) Tabela nova em public sem coluna de dono (user_id ou organization_id)
 *       e sem policy em que a coluna de dono seja condicao de acesso
 *
 * Estado é acumulado ao longo do histórico ordenado por nome do arquivo,
 * refletindo o comportamento real do banco após todas as migrações rodarem.
 *
 * Suprima linhas específicas com "-- lint-ignore: R<n> motivo".
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const MIG_DIR = 'supabase/migrations';
// Baseline: migrações anteriores a este marcador refletem o estado herdado
// do banco (grants default históricos do Supabase). O gate protege regressões
// novas — arquivos ≥ baseline devem seguir as regras à risca.
const BASELINE = '20260716';
// Coluna de dono aceita: quem criou o dado (user_id / owner_id) ou a
// organizacao dona (organization_id / owner_org_id / org_id).
const OWNER_COLS = ['user_id', 'owner_id', 'organization_id', 'owner_org_id', 'org_id'];

// Policy que separa dado por dono: USING/WITH CHECK citando uma coluna de
// dono. A coluna pode estar no fim do identificador (`owner_org_id`,
// `organization_id`), por isso o sufixo `_id` e a alternativa `org_id`.
// O `(?!\w)` fecha o identificador — `\b` nao serve depois de `_`.
const OWNER_COL_RE = '(?:user_id|owner_id|organization_id|owner_org_id|org_id)(?!\\w)';
const POLICY_OWNER_RE = new RegExp('(?:USING|WITH\\s+CHECK)\\s*\\([\\s\\S]*' + OWNER_COL_RE, 'i');
const files = readdirSync(MIG_DIR)
  .filter((f) => f.endsWith('.sql'))
  .sort();
const isNew = (f) => f.slice(0, 8) >= BASELINE;

// R6/R7 nasceram depois de R1-R5 e não retroagem: as 362 migrações já
// aplicadas não ganham nada em ser reescritas (o schema já está no ar; a
// tabela de checksum da CLI mal é usada neste projeto), e reescrever o
// passado é puro risco sem benefício. A partir daqui, migração nova segue
// o padrão à risca.
const BASELINE_TXN = '20260905';
const isNewTxn = (f) => f.slice(0, 8) >= BASELINE_TXN;

// Supressao pelo motivo da tabela: o comentario fica acima do CREATE TABLE
// e o numero de linha gravado no `ignores` pode nao ser o do CREATE (a
// migration costuma ter comentario de contexto no meio). Procura em toda a
// janela de linhas imediatamente antes do CREATE.
const linhaR9Ignorada = (arquivo, linhaCreate) => {
  const linhas = readFileSync(join(MIG_DIR, arquivo), 'utf8').split('\n');
  // Sobe a partir da linha do CREATE; o comentario pode estar a varias linhas
  // de distancia (contexto no meio) e para no CREATE anterior, se houver.
  for (let i = linhaCreate - 2; i >= Math.max(0, linhaCreate - 12); i--) {
    const l = linhas[i] ?? '';
    if (/^\s*CREATE\s+TABLE/i.test(l)) break;
    if (/--\s*lint-ignore:\s*R9/i.test(l)) return true;
  }
  return false;
};

const tables = new Map(); // name -> { createdIn, createdLine, hasRls, roles:Set, ownerCols:Set, ownerPolicy:boolean }
const issues = [];
// As regras por tabela rodam depois do loop, então a supressão de cada
// migração precisa ficar guardada por arquivo.
const fileIgnores = new Map();

for (const file of files) {
  const raw = readFileSync(join(MIG_DIR, file), 'utf8');
  const ignores = new Set();
  raw.split('\n').forEach((l, i) => {
    const m = l.match(/--\s*lint-ignore:\s*(R\d+)/i);
    if (m) ignores.add(`${m[1].toUpperCase()}:${file}:${i + 1}`);
  });
  fileIgnores.set(file, ignores);

  // CREATE TABLE public.X
  const tableRe = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?public\.(\w+)/gi;
  let m;
  while ((m = tableRe.exec(raw))) {
    const name = m[1];
    if (/_(m\d{4}_\d{2}|y\d{4}_y\d{4}_pre)$/.test(name)) continue;
    if (!tables.has(name)) {
      const line = raw.slice(0, m.index).split('\n').length;
      tables.set(name, {
        createdIn: file,
        createdLine: line,
        hasRls: false,
        roles: new Set(),
        ownerCols: new Set(),
        ownerPolicy: false,
      });
    }
  }

  // ENABLE RLS
  const rlsRe =
    /ALTER\s+TABLE\s+(?:ONLY\s+)?public\.(\w+)[\s\S]{0,200}?ENABLE\s+ROW\s+LEVEL\s+SECURITY/gi;
  while ((m = rlsRe.exec(raw))) {
    const t = tables.get(m[1]);
    if (t) t.hasRls = true;
  }

  // GRANT ... ON public.X ... TO roles
  const grantRe = /GRANT\s+[^;]+\s+ON\s+(?:TABLE\s+)?public\.(\w+)[^;]*TO\s+([^;]+);/gi;
  while ((m = grantRe.exec(raw))) {
    const t = tables.get(m[1]);
    if (!t) continue;
    m[2].split(',').forEach((r) => t.roles.add(r.trim().toLowerCase()));
  }

  // R9 (coleta): coluna de dono e policy que a usa como condicao de acesso.
  // Owner = user_id ou organization_id, declarado na criacao OU adicionado
  // depois por ADD COLUMN; a coluna pode viver em qualquer migracao.
  for (const [nome, t] of tables) {
    const criacao = raw.match(
      new RegExp(
        `CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?public\\.${nome}\\b[\\s\\S]*?\\);`,
        'i'
      )
    );
    if (criacao) {
      for (const col of OWNER_COLS) {
        if (new RegExp(`\\b${col}\\b`, 'i').test(criacao[0])) t.ownerCols.add(col);
      }
    }
    // ADD COLUMN so conta para a tabela certa: sem o nome antes, a coluna
    // de outra tabela contaminava esta e a R9 passava em falso negativo.
    const addCol = new RegExp(
      `ALTER\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?(?:ONLY\\s+)?public\\.${nome}\\b[\\s\\S]*?` +
        `ADD\\s+COLUMN\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?(${OWNER_COLS.join('|')})\\b`,
      'gi'
    );
    // Variavel propria: reaproveitar nome ja usado por um `while` externo
    // (como `m`) faz o lao zerar o lastIndex do regex a cada iteracao.
    let achadoColuna;
    while ((achadoColuna = addCol.exec(raw))) t.ownerCols.add(achadoColuna[1].toLowerCase());
  }

  // Policy da tabela cujo USING/WITH CHECK faz a coluna de dono filtrar
  // (auth.uid() = user_id, organization_id = current_org(), etc). Policy que
  // so checa papel (is_admin()) nao separa dado de cada um: nao conta.
  const polRe =
    /CREATE\s+POLICY\s+[\s\S]*?ON\s+public\.(\w+)\s+FOR\s+[\s\S]*?(?=CREATE\s+\w|ALTER\s+POLICY|DROP\s+POLICY|$)/gi;
  let pm;
  while ((pm = polRe.exec(raw))) {
    const t = tables.get(pm[1]);
    if (!t) continue;
    // `\b` antes de `org_id` nao serve: em `organization_id` o caractere
    // anterior e `_`, que e "palavra", logo nao ha fronteira. O que interessa
    // e o fim do identificador — por isso o `(?!\w)` na ponta direita.
    if (POLICY_OWNER_RE.test(pm[0])) {
      t.ownerPolicy = true;
    }
  }

  // R3: SECURITY DEFINER sem search_path (apenas para migrações novas)
  if (isNew(file)) {
    const fnRe =
      /CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+([\w.]+)[\s\S]*?SECURITY\s+DEFINER[\s\S]*?(?:LANGUAGE\s+\w+|AS\s+\$)/gi;
    while ((m = fnRe.exec(raw))) {
      const block = m[0];
      if (/SET\s+search_path/i.test(block)) continue;
      const line = raw.slice(0, m.index).split('\n').length;
      if (ignores.has(`R3:${file}:${line}`)) continue;
      issues.push({
        rule: 'R3',
        file,
        line,
        msg: `Função ${m[1]} SECURITY DEFINER sem SET search_path`,
      });
    }
  }

  // R5: GRANT ... TO PUBLIC (apenas para migrações novas)
  if (isNew(file)) {
    const pubRe = /GRANT\s+[^;]+TO\s+PUBLIC\s*;/gi;
    while ((m = pubRe.exec(raw))) {
      const line = raw.slice(0, m.index).split('\n').length;
      if (ignores.has(`R5:${file}:${line}`)) continue;
      issues.push({
        rule: 'R5',
        file,
        line,
        msg: 'GRANT ... TO PUBLIC (uso amplo — justifique com -- lint-ignore: R5)',
      });
    }
  }

  // R6/R7: só para migrações a partir de BASELINE_TXN
  if (isNewTxn(file)) {
    // R6: BEGIN;/COMMIT; precisam envolver a migração inteira, não só
    // "aparecer em algum lugar" — um COMMIT; dentro do corpo de uma
    // CREATE PROCEDURE (PL/pgSQL permite transação interna) bateria na
    // busca textual simples sem fechar transação nenhuma no nível do
    // arquivo. Exigimos que a PRIMEIRA linha de código (ignorando
    // comentários e linhas em branco) seja "BEGIN;" e a ÚLTIMA seja
    // "COMMIT;" — exatamente o que o CONTRIBUTING.md documenta.
    const codeLines = raw
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('--'));
    const firstIsBegin = /^BEGIN\s*;$/i.test(codeLines[0] ?? '');
    const lastIsCommit = /^COMMIT\s*;$/i.test(codeLines[codeLines.length - 1] ?? '');
    if (!firstIsBegin || !lastIsCommit) {
      if (!ignores.has(`R6:${file}:1`)) {
        issues.push({
          rule: 'R6',
          file,
          line: 1,
          msg: 'Migração não começa com BEGIN; e/ou não termina com COMMIT; (a transação precisa envolver o arquivo inteiro)',
        });
      }
    }

    // R7: o marcador sozinho não basta — exige conteúdo, seja inline
    // (depois dos dois-pontos) ou na(s) linha(s) de comentário seguinte(s).
    const lines = raw.split('\n');
    const markerIdx = lines.findIndex((l) => /^\s*--\s*ROLLBACK:/i.test(l));
    let hasRollbackContent = false;
    if (markerIdx !== -1) {
      const inline = lines[markerIdx].replace(/^\s*--\s*ROLLBACK:\s*/i, '').trim();
      const nextLine = (lines[markerIdx + 1] ?? '').trim();
      hasRollbackContent = inline.length > 0 || /^--\s*\S/.test(nextLine);
    }
    if (!hasRollbackContent) {
      if (!ignores.has(`R7:${file}:1`)) {
        issues.push({
          rule: 'R7',
          file,
          line: 1,
          msg: 'Migração sem bloco "-- ROLLBACK:" com conteúdo real documentando como reverter',
        });
      }
    }
  }
}

// Validar tabelas acumuladas — R1/R2 valem apenas se a tabela foi criada por migração nova
for (const [name, t] of tables) {
  if (!isNew(t.createdIn)) continue;
  const ignores = fileIgnores.get(t.createdIn) ?? new Set();
  if (!t.hasRls) {
    issues.push({
      rule: 'R1',
      file: t.createdIn,
      line: t.createdLine,
      msg: `Tabela public.${name} nunca teve RLS habilitado em migração alguma`,
    });
  }
  // R9: tabela nova precisa de dono e de filtro por dono na policy. Tabela
  // interna (catalogo, log de sistema) se justifica com -- lint-ignore: R9.
  if (t.ownerCols.size === 0) {
    if (!linhaR9Ignorada(t.createdIn, t.createdLine)) {
      issues.push({
        rule: 'R9',
        file: t.createdIn,
        line: t.createdLine,
        msg: `Tabela public.${name} sem coluna de dono (user_id ou organization_id) — justifique com -- lint-ignore: R9 motivo`,
      });
    }
  } else if (!t.ownerPolicy) {
    if (!linhaR9Ignorada(t.createdIn, t.createdLine)) {
      issues.push({
        rule: 'R9',
        file: t.createdIn,
        line: t.createdLine,
        msg: `Tabela public.${name} tem ${[...t.ownerCols].join('/')}, mas nenhuma policy usa a coluna para separar dado por dono`,
      });
    }
  }

  const ok = t.roles.has('authenticated') || t.roles.has('service_role');
  if (!ok) {
    issues.push({
      rule: 'R2',
      file: t.createdIn,
      line: t.createdLine,
      msg: `Tabela public.${name} sem GRANT p/ authenticated ou service_role no histórico`,
    });
  }
}

if (issues.length === 0) {
  console.log(`✓ Migration lint OK — ${files.length} arquivos, ${tables.size} tabelas verificadas`);
  process.exit(0);
}

console.log('✗ Migration lint falhou\n');
issues.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
for (const i of issues) console.log(`  [${i.rule}] ${i.file}:${i.line} — ${i.msg}`);
console.log(`\nTotal: ${issues.length} issue(s) em ${files.length} migração(ões).`);
process.exit(1);
