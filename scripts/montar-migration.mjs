#!/usr/bin/env node
/**
 * Monta o SQL de UMA migration para o fluxo `migrations-producao.yml`.
 *
 * O arquivo do repositório traz o próprio BEGIN/COMMIT. Aqui esse par sai, e o conteúdo vai na mesma
 * transação do registro em `supabase_migrations.schema_migrations`: ou entra tudo, ou nada.
 *
 * Uso: node scripts/montar-migration.mjs <simular|aplicar|conferir> <arquivo.sql> <sha256>
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const NOME = /^(\d{14})_([a-z0-9_]+)\.sql$/;
const SHA = /^[0-9a-f]{64}$/;

const soComentario = (trecho) =>
  trecho.split('\n').every((linha) => !linha.trim() || linha.trimStart().startsWith('--'));

/** Tira o par BEGIN/COMMIT de fora. Recusa arquivo que controle a transação de outro jeito. */
export function corpoSemTransacao(sql) {
  // O SQL não diferencia maiúsculas: `begin;`/`commit;` do arquivo original da
  // 20270101060000 davam "há comando fora do par BEGIN/COMMIT" e pediam PR só
  // para trocar a caixa. O par montado pelo fluxo continua em maiúsculas.
  const abre = [...sql.matchAll(/^BEGIN;[ \t]*(?:--.*)?$/gim)];
  const fecha = [...sql.matchAll(/^COMMIT;[ \t]*(?:--.*)?$/gim)];
  if (abre.length !== 1 || fecha.length !== 1 || abre[0].index > fecha[0].index)
    throw new Error('o arquivo precisa ter um BEGIN; e um COMMIT;, nessa ordem');
  const antes = sql.slice(0, abre[0].index);
  const meio = sql.slice(abre[0].index + abre[0][0].length, fecha[0].index);
  const depois = sql.slice(fecha[0].index + fecha[0][0].length);
  if (!soComentario(antes) || !soComentario(depois))
    throw new Error('há comando fora do par BEGIN/COMMIT');
  const semCorpos = meio.replace(/\$([a-z0-9_]*)\$[\s\S]*?\$\1\$/gi, '');
  if (/^\s*(begin|commit|rollback|end|abort|start\s+transaction)\s*;/im.test(semCorpos))
    throw new Error('há outro controle de transação dentro do arquivo');
  if (/^\s*\\/m.test(semCorpos)) throw new Error('comando do psql não é aceito');
  return antes + meio + depois;
}

export function montar(modo, arquivo, conteudo, sha) {
  const nome = NOME.exec(arquivo);
  if (!nome) throw new Error(`nome de arquivo inválido: ${arquivo}`);
  if (!SHA.test(sha)) throw new Error('informe o sha256 completo, com 64 caracteres');
  const real = createHash('sha256').update(conteudo).digest('hex');
  if (real !== sha) throw new Error(`o sha256 não confere: o arquivo da main é ${real}`);
  const [, versao, titulo] = nome;

  if (modo === 'conferir')
    return `DO $conferir$
DECLARE
  v_sha text;
BEGIN
  SELECT encode(sha256(convert_to(array_to_string(statements, ''), 'UTF8')), 'hex') INTO v_sha
    FROM supabase_migrations.schema_migrations WHERE version = '${versao}';
  IF v_sha IS NULL THEN
    RAISE EXCEPTION 'a versão ${versao} não está registrada';
  ELSIF v_sha <> '${sha}' THEN
    RAISE EXCEPTION 'o registro da ${versao} guarda outro conteúdo: %', v_sha;
  END IF;
  RAISE NOTICE 'CONFERIDO: ${versao} registrada com o mesmo conteúdo da main';
END
$conferir$;
`;
  if (modo !== 'simular' && modo !== 'aplicar') throw new Error(`modo desconhecido: ${modo}`);

  const marca = `$arq_${sha.slice(0, 12)}$`;
  if (conteudo.includes(marca)) throw new Error('o arquivo contém a marca de citação');
  return `BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
DO $antes$
BEGIN
  IF EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version = '${versao}') THEN
    RAISE EXCEPTION 'a versão ${versao} já está registrada';
  END IF;
END
$antes$;
${corpoSemTransacao(conteudo)}
;
INSERT INTO supabase_migrations.schema_migrations (version, name, statements)
VALUES ('${versao}', '${titulo}', ARRAY[${marca}${conteudo}${marca}]);
${modo === 'aplicar' ? 'COMMIT;' : 'ROLLBACK;'}
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [modo, arquivo, sha] = process.argv.slice(2);
  try {
    if (!NOME.test(arquivo ?? '')) throw new Error(`nome de arquivo inválido: ${arquivo}`);
    process.stdout.write(
      montar(modo, arquivo, readFileSync(`supabase/migrations/${arquivo}`, 'utf8'), sha ?? '')
    );
  } catch (erro) {
    console.error(`::error::${erro instanceof Error ? erro.message : erro}`);
    process.exit(1);
  }
}
