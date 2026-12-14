/**
 * Performance Metrics — Web Vitals + chunk load timing.
 *
 * - Coleta CLS, LCP, INP, FCP, TTFB via `web-vitals` v3 (INP substitui FID).
 * - Observa `PerformanceResourceTiming` para chunks JS/CSS (dispara em toda
 *   navegação lazy — permite detectar regressões de bundle e tempo até
 *   renderizar features pesadas como vendor-ml, vendor-mapbox, vendor-pdf).
 * - Sinks: console (DEV), ring-buffer em `localStorage`, e um POST para
 *   `VITE_PERF_METRICS_ENDPOINT` ou, quando `VITE_PERF_METRICS_SINK=supabase`,
 *   para a tabela `web_vitals_events` (migration 20261214140000). O envio para
 *   o Supabase e opt-in de proposito: a tabela precisa existir antes de o app
 *   comecar a bater nela, senao cada visita gera 404 no console.
 * - `window.__perf.dump()` imprime tabela agregada em qualquer ambiente.
 *
 * Uso: chame `startPerfMetrics()` uma vez no bootstrap (main.tsx).
 * Para medir tempo até uma feature pesada renderizar, use `markFeatureReady("CameraMap")`
 * ou o hook `useFeatureReadyMark("FaceRecognition")`.
 */

type MetricKind = 'web-vital' | 'chunk' | 'feature';

export interface PerfMetric {
  kind: MetricKind;
  name: string;
  value: number; // ms (ou score adimensional p/ CLS)
  detail?: Record<string, unknown>;
  ts: number;
}

const STORAGE_KEY = '__perf_metrics_v1';
const RING_MAX = 200;
const CHUNK_PATTERNS = [
  /vendor-ml/,
  /vendor-mapbox/,
  /vendor-pdf/,
  /vendor-hls/,
  /vendor-charts/,
  /vendor-radix/,
  /vendor-react/,
  /vendor-supabase/,
  /vendor-motion/,
  /vendor-date-fns/,
  /vendor-icons/,
  /vendor-query/,
  /CameraMap/,
  /FaceRecognition/,
  /useFaceAPI/,
  /useMLModels/,
];

const isBrowser = typeof window !== 'undefined';
const isDev = import.meta.env.DEV;
const endpoint = (import.meta.env.VITE_PERF_METRICS_ENDPOINT as string | undefined) ?? '';

// `navigator.sendBeacon` nao consegue mandar cabecalho, e o PostgREST aceita a
// chave na query string: sem endpoint explicito o destino padrao e a tabela
// `web_vitals_events`, que aceita INSERT de usuario logado e libera SELECT so a admin.
function resolveSink(): string {
  if (endpoint) return endpoint;
  if ((import.meta.env.VITE_PERF_METRICS_SINK as string | undefined) !== 'supabase') return '';
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
  if (!url || !key) return '';
  return `${url.replace(/\/+$/, '')}/rest/v1/web_vitals_events?apikey=${encodeURIComponent(key)}`;
}

const sinkUrl = resolveSink();

const buffer: PerfMetric[] = [];
let started = false;

function persist(m: PerfMetric): void {
  if (!isBrowser) return;
  buffer.push(m);
  if (buffer.length > RING_MAX) buffer.shift();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(buffer.slice(-RING_MAX)));
  } catch {
    /* quota — silencioso */
  }
}

/**
 * `sendBeacon` manda a requisicao com credenciais e o CORS do Supabase devolve
 * `Access-Control-Allow-Origin: *`, que o navegador recusa nesse modo -- o envio
 * falhava sempre e sujava o console. `fetch` com `keepalive` sobrevive ao
 * descarregamento da pagina e, com `credentials: 'omit'`, e aceito.
 */
function send(m: PerfMetric): void {
  if (!sinkUrl || !isBrowser) return;
  try {
    void fetch(sinkUrl, {
      method: 'POST',
      keepalive: true,
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(m),
    }).catch(() => undefined);
  } catch {
    /* sem rede: silencioso */
  }
}

function report(m: PerfMetric): void {
  persist(m);
  send(m);
  if (isDev) {
    const v =
      m.kind === 'web-vital' && m.name === 'CLS' ? m.value.toFixed(3) : `${m.value.toFixed(0)}ms`;
    // eslint-disable-next-line no-console
    console.debug(`[perf] ${m.kind}:${m.name} = ${v}`, m.detail ?? '');
  }
}

function observeChunks(): void {
  if (!isBrowser || typeof PerformanceObserver === 'undefined') return;
  try {
    const po = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.entryType !== 'resource') continue;
        const r = e as PerformanceResourceTiming;
        const url = r.name;
        if (!/\.(m?js|css)(\?|$)/.test(url)) continue;
        const file = url.split('/').pop() ?? url;
        if (!CHUNK_PATTERNS.some((re) => re.test(file))) continue;
        report({
          kind: 'chunk',
          name: file,
          value: r.duration,
          detail: {
            transferSize: r.transferSize,
            encodedBodySize: r.encodedBodySize,
            decodedBodySize: r.decodedBodySize,
            initiatorType: r.initiatorType,
            startTime: Math.round(r.startTime),
          },
          ts: Date.now(),
        });
      }
    });
    po.observe({ type: 'resource', buffered: true });
  } catch {
    /* browser sem suporte — silencioso */
  }
}

async function observeWebVitals(): Promise<void> {
  try {
    const { onCLS, onLCP, onINP, onFCP, onTTFB } = await import('web-vitals');
    const emit =
      (name: string) =>
      (m: { value: number; id: string; rating?: string; navigationType?: string }) => {
        report({
          kind: 'web-vital',
          name,
          value: m.value,
          detail: { id: m.id, rating: m.rating, navigationType: m.navigationType },
          ts: Date.now(),
        });
      };
    onCLS(emit('CLS'));
    onLCP(emit('LCP'));
    onINP(emit('INP'));
    onFCP(emit('FCP'));
    onTTFB(emit('TTFB'));
  } catch {
    /* web-vitals ausente — silencioso */
  }
}

export function markFeatureReady(name: string, detail?: Record<string, unknown>): void {
  if (!isBrowser) return;
  const now = performance.now();
  report({
    kind: 'feature',
    name,
    value: now,
    detail: { ...detail, since: 'navigationStart' },
    ts: Date.now(),
  });
}

export function getPerfBuffer(): readonly PerfMetric[] {
  return buffer;
}

export function dumpPerfMetrics(): void {
  if (!isBrowser) return;
  const rows = buffer.map((m) => ({
    kind: m.kind,
    name: m.name,
    value:
      m.kind === 'web-vital' && m.name === 'CLS' ? m.value.toFixed(3) : `${m.value.toFixed(0)}ms`,
    ts: new Date(m.ts).toISOString(),
  }));
  // eslint-disable-next-line no-console
  console.table(rows);
}

export function startPerfMetrics(): void {
  if (!isBrowser || started) return;
  started = true;
  observeChunks();
  void observeWebVitals();
  // Expor helpers globais para inspeção manual (DevTools).
  (window as unknown as { __perf: unknown }).__perf = {
    dump: dumpPerfMetrics,
    buffer: getPerfBuffer,
    markFeatureReady,
  };
}
