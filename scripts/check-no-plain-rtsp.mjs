#!/usr/bin/env node
/**
 * Wave Fortress 3 - Gate CI: stream_url e service_role only.
 *
 * Workers nao podem ler a coluna direto (use resolve-camera-url) e telas do
 * browser nao podem consumir o valor (use thumbnail + HLS publico). O gate
 * olha o uso real do campo, nao select('*'): o dado so vaza quando alguem
 * le .stream_url de uma camera.
 *
 * Allowlist: camera-credentials-vault e resolve-camera-url (donos legitim@s do dado).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const WORKERS_ROOT = 'supabase/functions';
const FRONTEND_ROOT = 'src';
const ALLOW_FUNCTIONS = new Set(['camera-credentials-vault', 'resolve-camera-url']);

// Preview de video no browser: o <video> precisa da URL do stream e nao existe
// coluna publica equivalente. Entram aqui ate a coluna publica existir.
// TODO(N-015b): trocar por camera_streams_publico e remover do allowlist.
const ALLOW_PENDING = new Set([
  'src/components/recognition/CameraFeedCard.tsx',
  'src/components/MultiCameraRecognition.tsx',
]);

// Tipos gerados e schemas descrevem a coluna, nao transportam o dado.
const ALLOW_FILES = new Set([
  'src/integrations/supabase/types.ts',
  'src/lib/schemas.ts',
  'src/components/cameras/types.ts',
  'src/components/dashboard/types.ts',
  'src/hooks/useCameraStreamUrl.ts',
]);
const ALLOW_MARKERS = ['.test.', '.spec.', '/__tests__/', '/tests/'];

// Worker: select() pedindo a coluna. Browser: leitura do valor.
const WORKER_PATTERN = /select\([^)]*\bstream_url\b|\.stream_url\b/i;
const FRONT_PATTERNS = [/\.stream_url\b/, /streamUrl:\s*\w+\.stream_url\b/];

const offenders = [];

function isAllowedFile(p) {
  const norm = p.split('\\').join('/');
  if (ALLOW_FILES.has(norm) || ALLOW_PENDING.has(norm)) return true;
  const rel = '/' + norm;
  return ALLOW_MARKERS.some((m) => rel.includes(m));
}

function scanFile(p, label, patterns) {
  if (isAllowedFile(p)) return;
  const src = readFileSync(p, 'utf8');
  const lines = src.split('\n');
  const hits = [];
  lines.forEach((line, i) => {
    // Comentario nao movimenta dado: documentar o cofre e permitido. A comparacao
    // ignora espacos: o CRLF do checkout Windows nao pode esconder o `//` indentado
    // nem disparar falso positivo por causa do `\r`.
    const code = line
      .replace(/\r$/, '')
      .replace(/^\s*\/\/.*$/, '')
      .replace(/\/\*.*?\*\//g, '');
    if (!code.trim()) return;
    if (patterns.some((re) => re.test(code))) hits.push(i + 1);
  });
  if (hits.length) offenders.push(`${p} (${label}: linha ${hits.join(', ')})`);
}

function walk(dir, label, patterns) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, label, patterns);
    else if (/\.tsx?$/.test(name)) scanFile(p, label, patterns);
  }
}

for (const fn of readdirSync(WORKERS_ROOT)) {
  if (fn.startsWith('_') || fn === 'README.md') continue;
  const p = join(WORKERS_ROOT, fn);
  if (!statSync(p).isDirectory()) continue;
  if (ALLOW_FUNCTIONS.has(fn)) continue;
  walk(p, `function: ${fn}`, [WORKER_PATTERN]);
}

walk(FRONTEND_ROOT, 'src', FRONT_PATTERNS);

if (offenders.length) {
  console.error('stream_url cru vazando (worker ou browser):');
  offenders.forEach((o) => console.error('  -', o));
  console.error(
    '\nWorkers: use resolve-camera-url (service_role). Telas: use thumbnail e o HLS publico.'
  );
  process.exit(1);
}
console.log('check-no-plain-rtsp: stream_url nao vaza para workers nem para o browser.');
