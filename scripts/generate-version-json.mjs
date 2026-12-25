/**
 * Confere o `dist/version.json` gerado pelo plugin `visao-version-json` do
 * `vite.config.ts`. O arquivo nasce do proprio BUILD_ID injetado no bundle;
 * aqui so se valida que ele existe e nao saiu como "unknown" — antes o id era
 * procurado dentro do JS compilado, falhava calado e a aba recarregava sozinha.
 *
 * Usage: node scripts/generate-version-json.mjs
 * Chamado pelo `npm run build` logo depois do `vite build`.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const versionPath = resolve(process.cwd(), 'dist', 'version.json');

function falhar(motivo) {
  console.error(`[version.json] ${motivo}`);
  process.exit(1);
}

if (!existsSync(versionPath)) {
  falhar('dist/version.json nao foi gerado pelo build.');
}

let payload;
try {
  payload = JSON.parse(readFileSync(versionPath, 'utf-8'));
} catch (err) {
  falhar(`dist/version.json ilegivel: ${err.message}`);
}

const buildId = typeof payload?.buildId === 'string' ? payload.buildId : '';
if (!/^[a-f0-9]{12}$/.test(buildId)) {
  falhar(`buildId invalido em dist/version.json: "${buildId}".`);
}

console.log(`[version.json] OK: buildId=${buildId}`);
