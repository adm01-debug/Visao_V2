#!/usr/bin/env node
/**
 * Formata os arquivos gerados em src/sdk com o Prettier do repo.
 * O openapi-typescript não aplica o Prettier a ASTs em memória; esta etapa
 * garante que o resultado siga .prettierrc (singleQuote, printWidth 100).
 * Uso: `node scripts/format-sdk.mjs [--check] [arquivo...]`
 */
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PRETTIER = resolve(ROOT, 'node_modules/prettier/bin/prettier.cjs');
const PADRAO = ['src/sdk/visao-api.d.ts', 'src/sdk/visao-api-client.ts'];

const args = process.argv.slice(2);
const check = args.includes('--check');
const arquivos = args.filter((a) => !a.startsWith('--'));
const alvos = (arquivos.length ? arquivos : PADRAO).map((f) => resolve(ROOT, f));

try {
  execFileSync(process.execPath, [PRETTIER, ...(check ? ['--check'] : ['--write']), ...alvos], {
    stdio: 'inherit',
  });
} catch {
  console.error(
    check
      ? '❌ SDK fora do padrão do Prettier. Rode: npm run sdk:generate'
      : '⚠ Prettier falhou. Rode: bun install (ou npm install)'
  );
  process.exit(1);
}
