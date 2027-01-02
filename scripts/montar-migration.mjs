#!/usr/bin/env node
/**
 * Monta o SQL de UMA migration para os fluxos `migrations-producao.yml` e `aplicar-migration-prod.yml`.
 *
 * O arquivo do repositório traz o próprio BEGIN/COMMIT. Aqui ele sai, e o conteúdo vai na mesma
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

/**
 * Tira os pares BEGIN/COMMIT. Vários pares seguidos, só com comentário entre eles, viram uma
 * transação só. Recusa arquivo que controle a transação de outro jeito.
 */
export function corpoSemTransacao(sql) {
  const marcas = [...sql.matchAll(/^(BEGIN|COMMIT);[ \t]*(?:--.*)?$/gim)];
  const alternadas = marcas.every(
    (m, i) => m[1].toUpperCase() === (i % 2 === 0 ? 'BEGIN' : 'COMMIT')
  );
  if (!marcas.length || marcas.length % 2 || !alternadas)
    throw new Error('o arquivo precisa ter um BEGIN; e um COMMIT;, nessa ordem');
  // Índices pares ficam fora dos pares; ímpares, dentro.
  const trechos = [];
  let lido = 0;
  for (const m of marcas) {
    trechos.push(sql.slice(lido, m.index));
    lido = m.index + m[0].length;
  }
  trechos.push(sql.slice(lido));
  if (!trechos.filter((_, i) => i % 2 === 0).every(soComentario))
    throw new Error('há comando fora do par BEGIN/COMMIT');
  const meio = trechos.filter((_, i) => i % 2 === 1).join('');
  const semCorpos = meio.replace(/\$([a-z0-9_]*)\$[\s\S]*?\$\1\$/gi, '');
  if (/^\s*(begin|commit|rollback|end|abort|start\s+transaction)\s*;/im.test(semCorpos))
    throw new Error('há outro controle de transação dentro do arquivo');
  if (/^\s*\\/m.test(semCorpos)) throw new Error('comando do psql não é aceito');
  return trechos.join('');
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
