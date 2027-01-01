#!/usr/bin/env node
/**
 * check-migrations-ci (E220) — aplica TODAS as migrations do repo, do zero, num
 * Postgres temporario e reprova qualquer migration que falhe.
 *
 * Diferente de `check-migrations-from-scratch.mjs` (relatorio, tolera limite de
 * ambiente e ambiente ausente): aqui zero arquivo e falha, limite de ambiente
 * tambem e falha (o ambiente e preparado antes, pelo `lib-scratch-db.mjs`) e a
 * contagem aplicada tem que bater com a de arquivos. Nao existe "pulado".
 *
 *   PG_SCRATCH_URL=postgres://postgres:postgres@127.0.0.1:5432/postgres \
 *     node scripts/check-migrations-ci.mjs
 *
 * Saida: total de arquivos, total aplicado, e para cada falha o arquivo e o erro
 * (em ::error:: para aparecer no resumo do Actions). Exit 1 em qualquer falha.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DIR_MIGRATIONS, montarBanco, psql, recusaAlvo, temPsql } from './lib-scratch-db.mjs';

const URL = process.env.PG_SCRATCH_URL;
const recusa = recusaAlvo(URL);
if (recusa) {
  console.error(`::error::check-migrations-ci: ${recusa}`);
  process.exit(1);
}
if (!temPsql()) {
  console.error('::error::check-migrations-ci: psql nao encontrado no PATH — sem ele nao ha medicao.');
  process.exit(1);
}

if (!existsSync(DIR_MIGRATIONS)) {
  console.error(`::error::check-migrations-ci: pasta ${DIR_MIGRATIONS} nao existe — zero migrations nao e sucesso.`);
  process.exit(1);
}
const arquivos = readdirSync(DIR_MIGRATIONS)
  .filter((f) => f.endsWith('.sql'))
  .sort();
if (arquivos.length === 0) {
  console.error(`::error::check-migrations-ci: nenhum .sql em ${DIR_MIGRATIONS} — zero migrations nao e sucesso.`);
  process.exit(1);
}

const banco = montarBanco(URL, 'visao_ci');
let codigo = 0;
try {
  const falhas = [];
  let aplicadas = 0;
  for (const f of arquivos) {
    const r = psql(banco.alvo, ['-f', join(DIR_MIGRATIONS, f)]);
    if (r.ok) {
      aplicadas += 1;
      continue;
    }
    falhas.push({ arquivo: f, erro: r.erro });
    // Para na primeira falha: o banco pode estar num estado inconsistente para as
    // seguintes e o erro real e este.
    break;
  }

  console.log(
    `Migrations aplicadas: ${aplicadas} de ${arquivos.length} arquivos em ${banco.nome} (Postgres temporario).`
  );
  for (const { arquivo, erro } of falhas) {
    console.error(`::error file=${DIR_MIGRATIONS}/${arquivo}::migration falhou: ${arquivo} — ${erro}`);
  }
  if (falhas.length > 0) {
    console.error(`FALHOU: ${falhas[0].arquivo} — ${falhas[0].erro}`);
    codigo = 1;
  } else if (aplicadas !== arquivos.length) {
    console.error(`FALHOU: aplicadas ${aplicadas} diferem de ${arquivos.length} arquivos.`);
    codigo = 1;
  } else {
    console.log(`OK: ${aplicadas} de ${arquivos.length} migrations aplicadas do zero.`);
  }
} catch (e) {
  console.error(`::error::check-migrations-ci: ${e.message}`);
  codigo = 1;
} finally {
  banco.derrubar();
}
process.exit(codigo);
