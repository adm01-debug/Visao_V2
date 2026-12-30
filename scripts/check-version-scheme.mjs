/**
 * E169 — um so esquema de versao.
 *
 * `package.json` e a fonte unica. Onde a versao precisa aparecer solta em
 * arquivo versionado (versao exposta pela aplicacao), ela tem que ser igual.
 * Antes: `metrics-prometheus` anunciava `version="20.0.0"` fixo enquanto o
 * pacote estava em 2.2.0 — o painel mostrava duas verdades.
 *
 * Usage: node scripts/check-version-scheme.mjs
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function ler(rel) {
  return readFileSync(resolve(root, rel), 'utf8');
}

const problemas = [];
const pkg = JSON.parse(ler('package.json'));
const versao = pkg.version;

if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(String(versao))) {
  problemas.push(`package.json: versao "${versao}" nao e semver X.Y.Z`);
}

// Toda versao declarada em codigo de servidor tem que vir do pacote.
const edge = 'supabase/functions/metrics-prometheus/index.ts';
const fonte = ler(edge);
const fixa = fonte.match(/version:\s*'(\d+\.\d+\.\d+)'/);
if (fixa && fixa[1] !== versao) {
  problemas.push(`${edge}: versao fixa ${fixa[1]} diverge de package.json (${versao})`);
}

if (problemas.length > 0) {
  console.error('✗ Esquema de versao divergente:');
  for (const p of problemas) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`✓ Esquema de versao unico: ${versao} (package.json)`);
