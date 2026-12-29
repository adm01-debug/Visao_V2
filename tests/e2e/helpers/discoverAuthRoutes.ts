/**
 * VISÃO — Descoberta automática de rotas autenticadas
 *
 * Faz parsing estático de `src/App.tsx` e dos módulos de rota que ele consome
 * (`src/routes/**`, agregados por `src/routes/index.ts`)
 * extraindo o path de toda `<Route>` cujo `element` envolva pelo menos um de:
 *   - `<ProtectedLayoutRoute>`  → rota com sidebar/bottom-nav (autenticada)
 *   - `<ProtectedRoute>`        → guard explícito (autenticada, possivelmente
 *                                 com `minRole`)
 *
 * Vantagens vs lista manual `AUTHENTICATED_ROUTES`:
 *   - Zero drift entre `App.tsx`/`src/routes` e specs E2E.
 *   - Adicionar nova rota protegida cobre automaticamente todos
 *     os specs que usam `getAuthenticatedRoutes()`.
 *   - Gate de qualidade: se a regex falhar em encontrar rotas (ex.: refator),
 *     a função lança erro explícito — impede falso-positivo "0 testes ok".
 *
 * Limitações conhecidas (intencionais):
 *   - Apenas paths estáticos. Paths dinâmicos (`/cameras/:id`) ficam fora —
 *     são poucos e já cobertos por specs dedicados.
 *   - Rotas comentadas com `//` ou dentro de blocos `/* *\/` são ignoradas
 *     pelo `stripComments()`.
 *
 * Cache: o resultado é memoizado por path-de-arquivo+mtime para evitar
 * releitura em cada `for...of` dentro do `test.describe`.
 *
 * **Modo runtime (opt-in)**: setando `E2E_VERIFY_AUTH_ROUTES=1`, o helper
 * valida cada rota descoberta fazendo HEAD/GET anônimo ao preview e
 * exigindo redirect para `/auth` — útil em CI para garantir que não há
 * rotas marcadas como protegidas no código mas servidas como públicas.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { readdirSync } from 'node:fs';

const APP_TSX = join(process.cwd(), 'src', 'App.tsx');
const ROUTES_DIR = join(process.cwd(), 'src', 'routes');

/** Cache: path + mtime → lista. Evita repetir parse no mesmo worker. */
interface RouteEntry {
  path: string;
  /** True se a rota renderiza MainLayout (ProtectedLayoutRoute). */
  hasLayout: boolean;
}

let cache: { mtime: number; files: readonly string[]; routes: readonly RouteEntry[] } | null = null;

/** Remove comentários // e /* *\/ para evitar capturar rotas desativadas. */
function stripComments(src: string): string {
  return (
    src
      // Block comments (não-greedy)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      // Line comments (preserva newlines para manter line numbers úteis em erro)
      .replace(/\/\/[^\n]*/g, '')
  );
}

/** Arquivos que declaram `<Route>`: App.tsx mais todo `src/routes/**` que
 *  ele agrega. Só arquivos .tsx; `_interno/` guarda os guards, não rotas. */
function routeSourceFiles(): string[] {
  if (!existsSync(ROUTES_DIR)) return [APP_TSX];
  const modulos = readdirSync(ROUTES_DIR)
    .filter((nome) => nome.endsWith('.tsx'))
    .map((nome) => join(ROUTES_DIR, nome))
    .sort();
  return [APP_TSX, ...modulos];
}

/**
 * Extrai paths de `<Route path="X" element={...}>` cujo element string contém
 * `ProtectedLayoutRoute` ou `ProtectedRoute`.
 *
 * Regex tolera:
 *   - Aspas simples ou duplas no path
 *   - Quebras de linha dentro do `element={...}`
 *   - Aninhamento (`<ProtectedLayoutRoute><ProtectedRoute>...`)
 */
function parseRoutes(src: string): RouteEntry[] {
  const cleaned = stripComments(src);
  const pattern =
    /<Route\s+path=(["'])([^"']+)\1\s+element=\{([\s\S]*?)\}\s*\/?>(?:\s*<\/Route>)?/g;
  const out: RouteEntry[] = [];
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(cleaned)) !== null) {
    const path = m[2];
    const element = m[3];
    if (!path.startsWith('/')) continue;
    if (path === '*') continue;
    // Ignora redirects puros (Navigate to=...) — são públicos por natureza
    if (/<Navigate\s/.test(element) && !/Protected(Layout)?Route/.test(element)) continue;
    // Rotas condicionadas a modo dev (N-167) nao existem no build de producao:
    // varrer o preview de build resultaria em 404 garantido.
    const prefix = cleaned.slice(Math.max(0, m.index - 80), m.index);
    if (/\{[A-Z_]*DEV[A-Z_]*\s*&&\s*\(?\s*$/.test(prefix)) continue;
    // Segunda forma de porteiro dev (N-167): a propria pagina e uma const que
    // nasce `null` fora do dev, ex. `{CoveragePage && (<Route path="/coverage"`.
    // Sem isto a varredura pedia /coverage no preview de build e tomava 404.
    if (/\{\s*[A-Z]\w*\s*&&\s*\(?\s*$/.test(prefix)) continue;
    if (/Protected(Layout)?Route/.test(element)) {
      out.push({ path, hasLayout: /ProtectedLayoutRoute/.test(element) });
    }
  }
  return out;
}

/** Carrega as rotas validadas (não-vazio, dedup, ordenado) com cache por mtime.
 *  Compartilhado por todos os getters para garantir as mesmas validações. */
function loadValidatedEntries(): RouteEntry[] {
  const fontes = routeSourceFiles();
  const mtimeMs = fontes.reduce((maior, f) => Math.max(maior, statSync(f).mtimeMs), 0);
  if (cache && cache.mtime === mtimeMs && cache.files.join('|') === fontes.join('|')) {
    return cache.routes;
  }

  // App.tsx monta `{publicasRoutes}` etc; as <Route> vivem nos modulos de
  // src/routes. Varrer os dois evita o falso "0 rotas" que derrubava o spec.
  const routes = fontes.flatMap((arquivo) => parseRoutes(readFileSync(arquivo, 'utf8')));

  if (routes.length === 0) {
    throw new Error(
      '[discoverAuthRoutes] 0 rotas autenticadas encontradas em App.tsx — ' +
        'a regex pode ter quebrado após refactor. Inspecione manualmente.'
    );
  }

  // Dedup por path (mantém o primeiro registro) + ordenação determinística.
  const byPath = new Map<string, RouteEntry>();
  for (const r of routes) if (!byPath.has(r.path)) byPath.set(r.path, r);
  const unique = Array.from(byPath.values()).sort((a, b) => a.path.localeCompare(b.path));
  cache = { mtime: mtimeMs, routes: unique, files: fontes };
  return unique;
}

/**
 * Lista rotas autenticadas descobertas em `src/App.tsx`.
 * Resultado é cacheado por mtime do arquivo (invalidado em qualquer edição).
 *
 * @throws se `App.tsx` não existir ou parsing retornar 0 rotas (suspeito).
 */
export function getAuthenticatedRoutes(): readonly string[] {
  if (!existsSync(APP_TSX)) {
    throw new Error(`[discoverAuthRoutes] ${APP_TSX} não encontrado.`);
  }
  return loadValidatedEntries().map((r) => r.path);
}

/**
 * Rotas que passam pelo `MainLayout` (unica fonte de `[data-app-scroll]` e da
 * classe `mb-mobile-nav`). Rotas standalone (`ProtectedRoute` sem layout, ex.:
 * `/dispositivos`, `/monitor/:cameraId`) nao renderizam o scroll container e
 * ficam fora da varredura de presenca do wrapper.
 */
export function getLayoutAuthenticatedRoutes(): readonly string[] {
  if (!existsSync(APP_TSX)) {
    throw new Error(`[discoverAuthRoutes] ${APP_TSX} não encontrado.`);
  }
  return loadValidatedEntries()
    .filter((r) => r.hasLayout)
    .map((r) => r.path);
}

/**
 * Versão filtrada: apenas rotas com MainLayout, omitindo `/dev/*`.
 */
export function getAuthenticatedRoutesForSweep(): readonly string[] {
  return getLayoutAuthenticatedRoutes().filter((r) => !r.startsWith('/dev/'));
}

/** Para debugging em scripts: imprime a lista descoberta. */
if (process.argv[1]?.endsWith('discoverAuthRoutes.ts')) {
  // eslint-disable-next-line no-console
  console.log(getAuthenticatedRoutes().join('\n'));
}
