#!/usr/bin/env node
/**
 * Gera SDK TypeScript a partir de public/openapi.yaml.
 * Saída: src/sdk/visao-api.d.ts (tipos) + src/sdk/visao-api-client.ts (cliente).
 * Uso: `npm run sdk:generate` — regenera os dois arquivos.
 *      `npm run sdk:check`    — falha se estiverem fora de sincronia com o contrato.
 * Requer: `openapi-typescript` (devDependency) instalado.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const INPUT = resolve(ROOT, 'public/openapi.yaml');
const OUT_DIR = resolve(ROOT, 'src/sdk');
const OUT_TYPES = resolve(OUT_DIR, 'visao-api.d.ts');
const OUT_CLIENT = resolve(OUT_DIR, 'visao-api-client.ts');

// `--check` não regrava arquivos: falha se o SDK versionado divergir do contrato.
const CHECK_ONLY = process.argv.includes('--check');

// Saída do openapi-typescript não passa pelo Prettier (é AST em memória), então
// normalizamos aqui — determinístico e independente do ambiente. O restante da
// formatação é aplicado por scripts/format-sdk.mjs com o Prettier do repo.
const PRETTIER_CONFIG = JSON.stringify({ singleQuote: true });

/** Converte chaves `"..."` em `'...'` (mesmo formato do Prettier com singleQuote). */
function normalizarAspas(source) {
  const q = String.fromCharCode(39);
  return source.replace(/"([^"\\]*)":/g, (_, chave) => `${q}${chave}${q}:`);
}

function checkGenerated(file, esperado) {
  const atual = existsSync(file) ? readFileSync(file, 'utf8') : null;
  if (atual === esperado) return true;
  console.error(`❌ ${file} está desatualizado em relação a public/openapi.yaml`);
  return false;
}

if (!existsSync(INPUT)) {
  console.error(`❌ ${INPUT} não encontrado`);
  process.exit(1);
}
mkdirSync(OUT_DIR, { recursive: true });

console.log('→ Gerando tipos via openapi-typescript…');
let tiposGerados;
try {
  // execFileSync sem shell: o caminho vem de fileURLToPath e nunca passa por
  // interpretacao de shell (o CodeQL acusa injecao via ambiente no execSync).
  const cli = resolve(ROOT, 'node_modules/openapi-typescript/bin/cli.js');
  if (!existsSync(cli)) {
    console.error('⚠ openapi-typescript não instalado. Rode: bun install (ou npm install)');
    process.exit(1);
  }
  const saida = execFileSync(process.execPath, [cli, INPUT], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, PRETTIER_CONFIG },
  });
  // openapi-typescript@7 grava em arquivo e nao emite stdout; `saida` cobre versoes futuras.
  tiposGerados = saida.trim() ? saida : readFileSync(OUT_TYPES, 'utf8');
} catch {
  console.error('⚠ openapi-typescript falhou. Rode: bun install (ou npm install)');
  process.exit(1);
}
// Gravamos sempre: o Prettier abaixo formata o arquivo em disco, e é esse
// resultado formatado que o `--check` compara com a versão versionada.
const tiposAntigos = existsSync(OUT_TYPES) ? readFileSync(OUT_TYPES, 'utf8') : null;
writeFileSync(OUT_TYPES, normalizarAspas(tiposGerados));

const clientSource = `/**
 * VISÃO API v1 — cliente TypeScript autogerado.
 * Regerar: \`node scripts/generate-api-sdk.mjs\`
 */
import type { paths } from "./visao-api";

const DEFAULT_BASE = "https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1/public-api";

export interface VisaoClientOptions {
  baseUrl?: string;
  token: string;
  fetchFn?: typeof fetch;
}

type MethodOf<P extends keyof paths> = keyof paths[P] & string;

export class VisaoClient {
  private baseUrl: string;
  private token: string;
  private fetchFn: typeof fetch;
  constructor(opts: VisaoClientOptions) {
    this.baseUrl = (opts.baseUrl ?? DEFAULT_BASE).replace(/\\/$/, "");
    this.token = opts.token;
    this.fetchFn = opts.fetchFn ?? fetch;
  }
  private async request<T>(method: string, path: string, body?: unknown, query?: Record<string, string | number | undefined>): Promise<T> {
    const url = new URL(this.baseUrl + path);
    if (query) for (const [k, v] of Object.entries(query)) if (v !== null && v !== undefined) url.searchParams.set(k, String(v));
    const res = await this.fetchFn(url.toString(), {
      method,
      headers: {
        "Authorization": \`Bearer \${this.token}\`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(\`VISÃO API \${res.status}: \${await res.text()}\`);
    return res.json() as Promise<T>;
  }
  // High-level helpers
  health() { return this.request<{ status: string; version: string }>("GET", "/v1/health"); }
  status() { return this.request<{ status: string; cameras_visible: number }>("GET", "/v1/status"); }
  listCameras(q: { page?: number; limit?: number; filter?: string; order?: string } = {}) {
    return this.request("GET", "/v1/cameras", undefined, q);
  }
  getCamera(id: string) { return this.request("GET", \`/v1/cameras/\${id}\`); }
  armCamera(id: string, reason?: string) { return this.request("POST", \`/v1/cameras/\${id}/arm\`, { reason }); }
  disarmCamera(id: string, reason: string) { return this.request("POST", \`/v1/cameras/\${id}/disarm\`, { reason }); }
  acknowledgeAlert(id: string) { return this.request("POST", \`/v1/alerts/\${id}/acknowledge\`); }
  panic(input: { camera_id?: string; description?: string } = {}) { return this.request("POST", "/v1/panic", input); }
  clipUrl(id: string, ttl = 3600) { return this.request("GET", \`/v1/clips/\${id}/url\`, undefined, { ttl }); }
  createCamera(input: { name: string; location: string; latitude?: number; longitude?: number }) {
    return this.request('POST', "/v1/cameras", input);
  }
  updateCamera(
    id: string,
    input: {
      name?: string;
      location?: string;
      latitude?: number | null;
      longitude?: number | null;
      version?: number;
    }
  ) {
    return this.request('PATCH', \`/v1/cameras/\${id}\`, input);
  }
  deleteCamera(id: string) {
    return this.request('DELETE', \`/v1/cameras/\${id}\`);
  }
  listZones(q: { camera_id?: string } = {}) {
    return this.request('GET', "/v1/zones", undefined, q);
  }
  createZone(input: {
    camera_id: string;
    name: string;
    type: 'intrusion' | 'loitering' | 'counting' | 'perimeter' | 'exclusion';
    points: Array<{ x: number; y: number }>;
    color?: string;
    is_active?: boolean;
  }) {
    return this.request('POST', "/v1/zones", input);
  }
  updateZone(
    id: string,
    input: {
      name?: string;
      type?: 'intrusion' | 'loitering' | 'counting' | 'perimeter' | 'exclusion';
      points?: Array<{ x: number; y: number }>;
      color?: string;
      is_active?: boolean;
    }
  ) {
    return this.request('PATCH', \`/v1/zones/\${id}\`, input);
  }
  deleteZone(id: string) {
    return this.request('DELETE', \`/v1/zones/\${id}\`);
  }
  listPeople(q: { page?: number; limit?: number; filter?: string; order?: string } = {}) {
    return this.request('GET', "/v1/people", undefined, q);
  }
  getPerson(id: string) {
    return this.request('GET', \`/v1/people/\${id}\`);
  }
  createPerson(input: {
    name: string;
    list_type?: 'none' | 'whitelist' | 'blacklist' | 'vip';
    role?: string;
    department?: string;
    notes?: string;
    photo_url?: string;
    is_active?: boolean;
  }) {
    return this.request('POST', "/v1/people", input);
  }
  updatePerson(
    id: string,
    input: {
      name?: string;
      list_type?: 'none' | 'whitelist' | 'blacklist' | 'vip';
      role?: string;
      department?: string;
      notes?: string;
      photo_url?: string;
      is_active?: boolean;
    }
  ) {
    return this.request('PATCH', \`/v1/people/\${id}\`, input);
  }
  deletePerson(id: string) {
    return this.request('DELETE', \`/v1/people/\${id}\`);
  }
  getAlert(id: string) {
    return this.request('GET', \`/v1/alerts/\${id}\`);
  }
  deleteAlert(id: string) {
    return this.request('DELETE', \`/v1/alerts/\${id}\`);
  }
  createRecording(input: {
    camera_id: string;
    file_url: string;
    start_time: string;
    end_time: string;
    duration?: number;
    thumbnail_url?: string;
  }) {
    return this.request('POST', "/v1/recordings", input);
  }
  listEvents(q: { from?: string; to?: string; filter?: string; page?: number; limit?: number } = {}) {
    return this.request("GET", "/v1/events", undefined, q);
  }
  eventsSummary(q: { from?: string; to?: string; filter?: string } = {}) {
    return this.request("GET", "/v1/events/summary", undefined, q);
  }
  listRecordings(q: { status?: string; camera_id?: string; from?: string; to?: string; page?: number; limit?: number } = {}) {
    return this.request("GET", "/v1/recordings", undefined, q);
  }
  recordingUrl(id: string, ttl = 3600) { return this.request("GET", \`/v1/recordings/\${id}/url\`, undefined, { ttl }); }
  deleteRecording(id: string) { return this.request("DELETE", \`/v1/recordings/\${id}\`); }
  analyticsDashboard(q: { days?: number } = {}) { return this.request("GET", "/v1/analytics/dashboard", undefined, q); }
  analyticsAlerts(q: { days?: number; group_by?: "day" | "hour" } = {}) { return this.request("GET", "/v1/analytics/alerts", undefined, q); }
  analyticsRecognition(q: { days?: number; group_by?: "day" | "hour" } = {}) { return this.request("GET", "/v1/analytics/recognition", undefined, q); }
  identifyFace(input: {
    image_base64?: string;
    image_url?: string;
    threshold?: number;
    limit?: number;
  }) {
    return this.request("POST", "/v1/recognition/identify", input);
  }
  compareFaces(input: {
    image1_base64?: string;
    image2_base64?: string;
    image1?: string;
    image2?: string;
    threshold?: number;
  }) {
    return this.request("POST", "/v1/recognition/compare", input);
  }
}

export type { paths } from "./visao-api";
export type Paths<P extends keyof paths, M extends MethodOf<P>> = paths[P][M];
`;

const clienteAnterior = existsSync(OUT_CLIENT) ? readFileSync(OUT_CLIENT, 'utf8') : null;
writeFileSync(OUT_CLIENT, clientSource);

// Aplica o Prettier do repo; sem ele o SDK muda de formato conforme o ambiente.
try {
  execFileSync(process.execPath, [resolve(__dirname, 'format-sdk.mjs'), '--write'], {
    stdio: 'inherit',
  });
} catch {
  process.exit(1);
}

const clienteNovo = readFileSync(OUT_CLIENT, 'utf8');
const tiposNovos = readFileSync(OUT_TYPES, 'utf8');

if (CHECK_ONLY) {
  // Restaura o versionado: o `--check` valida sem deixar o working tree sujo.
  if (tiposAntigos !== null) writeFileSync(OUT_TYPES, tiposAntigos);
  if (clienteAnterior !== null) writeFileSync(OUT_CLIENT, clienteAnterior);
  if (!checkGenerated(OUT_TYPES, tiposNovos)) process.exitCode = 1;
  else console.log(`✓ tipos conferidos: ${OUT_TYPES}`);
  if (!checkGenerated(OUT_CLIENT, clienteNovo)) process.exitCode = 1;
  else console.log(`✓ cliente conferido: ${OUT_CLIENT}`);
} else {
  console.log(`✅ SDK gerado:\n   ${OUT_TYPES}\n   ${OUT_CLIENT}`);
}
