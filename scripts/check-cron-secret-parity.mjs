#!/usr/bin/env node
/**
 * GUARD: paridade entre as edges que exigem o header `x-cron-secret` e a lista
 * que `public.edge_function_cron_extra_headers` entrega ao pg_cron.
 *
 * Regressao que este gate existe para pegar: em 2026-12-09 a migration
 * `20261209140000_retencao_video_fila_purga.sql` reescreveu a funcao com uma
 * lista curta de 4 nomes; as outras 11 edges protegidas passaram a responder
 * 401 em todo disparo do cron (medido em producao em 2026-12-10: job 164
 * `stream-health-probe` 401, job 166 `csp-anomaly-notify` 200).
 *
 * Le somente o repositorio (nenhuma conexao com banco), entao roda no job
 * `build` do CI. Uma edge que exige o header e nao esta na lista e' falha;
 * uma edge listada que nao le o header e' aviso (header extra e' inofensivo).
 *
 * Uso: `npm run check:cron-secret-parity`
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const RAIZ = resolve(__dirname, '..');
export const DIR_FUNCTIONS = join(RAIZ, 'supabase', 'functions');
export const DIR_MIGRATIONS = join(RAIZ, 'supabase', 'migrations');

const FUNCAO = 'edge_function_cron_extra_headers';
const MARCA = 'x-cron-secret';

/** Edges cujo index.ts le `x-cron-secret` (guarda compartilhada ou local). */
export function edgesQueExigemSegredo(dirFunctions = DIR_FUNCTIONS) {
  return readdirSync(dirFunctions, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
    .map((d) => d.name)
    .filter((nome) => {
      const entrada = join(dirFunctions, nome, 'index.ts');
      if (!existsSync(entrada)) return false;
      const src = readFileSync(entrada, 'utf8');
      return src.includes('assertCronSecret') || src.includes(MARCA);
    })
    .sort();
}

/** Remove comentarios de linha do SQL para nao contar nomes citados em prosa. */
export function semComentarios(sql) {
  return sql.replace(/--[^\n]*/g, '');
}

/** Nomes de function que a vigente `edge_function_cron_extra_headers` cobre. */
export function nomesNaMigration(sql) {
  const corpo = semComentarios(sql).match(/AS \$function\$([\s\S]*?)\$function\$/);
  if (!corpo) return [];
  const texto = corpo[1];
  const nomes = new Set();
  for (const m of texto.matchAll(/_function\s*=\s*'([^']+)'/g)) nomes.add(m[1]);
  for (const bloco of texto.matchAll(/_function\s+in\s*\(([\s\S]*?)\)/g)) {
    for (const m of bloco[1].matchAll(/'([^']+)'/g)) nomes.add(m[1]);
  }
  if (!texto.includes(MARCA)) return [];
  return [...nomes].sort();
}

/**
 * Migration vigente = a ultima, por nome, que define a funcao. Aplicar o
 * repositorio do zero termina nela, entao e' ela que descreve o banco.
 */
export function migracaoVigente(dirMigrations = DIR_MIGRATIONS) {
  const arquivos = readdirSync(dirMigrations)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .filter((f) => {
      const sql = readFileSync(join(dirMigrations, f), 'utf8');
      // Citar a funcao (chamar, comentar) nao a redefine: so quem cria o corpo
      // com `AS $function$` descreve o estado final do banco.
      return sql.includes(FUNCAO) && sql.includes('AS $function$');
    });
  return arquivos.length ? arquivos[arquivos.length - 1] : null;
}

/** `faltando` quebra o gate; `sobrando` e' apenas aviso. */
export function comparar(exigidas, listadas) {
  const cobertas = new Set(listadas);
  const lidas = new Set(exigidas);
  return {
    faltando: exigidas.filter((n) => !cobertas.has(n)),
    sobrando: listadas.filter((n) => !lidas.has(n)),
  };
}

function principal() {
  if (!existsSync(DIR_FUNCTIONS) || !existsSync(DIR_MIGRATIONS)) {
    console.error('Supabase ausente no checkout: supabase/functions ou supabase/migrations.');
    return 2;
  }
  const vigente = migracaoVigente();
  if (!vigente) {
    console.error(`Nenhuma migration define public.${FUNCAO}.`);
    return 2;
  }
  const exigidas = edgesQueExigemSegredo();
  const listadas = nomesNaMigration(readFileSync(join(DIR_MIGRATIONS, vigente), 'utf8'));
  const { faltando, sobrando } = comparar(exigidas, listadas);

  for (const nome of sobrando) {
    console.log(
      `  ~ ${nome}: listada em ${vigente} mas nao le ${MARCA} (header extra, inofensivo)`
    );
  }
  if (faltando.length) {
    console.error(
      `\n${faltando.length} edge(s) exigem ${MARCA} e ficam de fora de ${vigente}:\n` +
        faltando.map((n) => `  x ${n}`).join('\n') +
        `\nSem o header elas respondem 401 em todo disparo do cron.\n` +
        `Inclua-as na lista de public.${FUNCAO} em uma migration nova.`
    );
    return 1;
  }
  console.log(`OK: ${exigidas.length} edges exigem ${MARCA} e todas estao em ${vigente}.`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  process.exit(principal());
}
