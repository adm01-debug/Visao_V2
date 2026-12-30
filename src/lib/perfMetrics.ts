/**
 * Performance Metrics — Web Vitals + chunk load timing.
 *
 * - Coleta CLS, LCP, INP, FCP, TTFB via `web-vitals` v3 (INP substitui FID).
 * - Observa `PerformanceResourceTiming` para chunks JS/CSS (dispara em toda
 *   navegação lazy — permite detectar regressões de bundle e tempo até
 *   renderizar features pesadas como vendor-ml, vendor-mapbox, vendor-pdf).
 * - Sinks: console (DEV), ring-buffer em `localStorage`, e um POST para
 *   `VITE_PERF_METRICS_ENDPOINT` ou, quando `VITE_PERF_METRICS_SINK=supabase`,
 *   um INSERT em `web_vitals_events` (migration 20261214140000) pelo cliente do
 *   app, so quando ha sessao: a policy e `to authenticated` e um POST anonimo
 *   volta 401 e suja o console. O envio para o Supabase e opt-in de proposito.
 * - Travamento da thread (longtask > 2 s, no maximo 1 por minuto) e fechamento
 *   inesperado da sessao vem de `sessionHeartbeat.ts`; aqui so entra o registro.
 * - `window.__perf.dump()` imprime tabela agregada em qualquer ambiente.
 *
 * Uso: chame `startPerfMetrics()` uma vez no bootstrap (main.tsx).
 * Para medir tempo até uma feature pesada renderizar, use `markFeatureReady("CameraMap")`
 * ou o hook `useFeatureReadyMark("FaceRecognition")`.
 */

import { startSessionHeartbeat } from './sessionHeartbeat';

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

// Sem endpoint explicito o destino padrao e a tabela `web_vitals_events`, cuja
// policy de INSERT e `to authenticated`: um POST solto com a chave anonima (sem
// `Authorization`) volta 401 e suja o console de quem nao esta logado. Por isso o
// caminho do Supabase passa pelo cliente do app, que carrega o JWT da sessao e
// ignora o envio quando nao ha sessao.
const sinkSupabase = !endpoint && import.meta.env.VITE_PERF_METRICS_SINK === 'supabase';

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
 * Teste automático e máquina de desenvolvimento não enviam: o build de produção leva o endpoint real, e as
 * suítes E2E faziam ~240 mil chamadas por dia à edge, estourando a cota da organização (30/12/2026).
 */
function navegadorDeTeste(): boolean {
  return (
    navigator.webdriver === true || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
  );
}

/**
 * `sendBeacon` manda a requisicao com credenciais e o CORS do Supabase devolve
 * `Access-Control-Allow-Origin: *`, que o navegador recusa nesse modo -- o envio
 * falhava sempre e sujava o console. `fetch` com `keepalive` sobrevive ao
 * descarregamento da pagina e, com `credentials: 'omit'`, e aceito.
 */
function send(m: PerfMetric): void {
  if (!isBrowser || navegadorDeTeste()) return;
  if (endpoint) {
    try {
      void fetch(endpoint, {
        method: 'POST',
        keepalive: true,
        credentials: 'omit',
        // `text/plain` dispensa o preflight, que também é cobrado como chamada; a edge lê JSON do corpo.
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(m),
      }).catch(() => undefined);
    } catch {
      /* sem rede: silencioso */
    }
    return;
  }
  if (sinkSupabase) void sendToSupabase(m);
}

async function sendToSupabase(m: PerfMetric): Promise<void> {
  try {
    const { supabase } = await import('@/integrations/supabase/client');
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;
    // `types.ts` e gerado antes desta tabela existir; o cast evita regenerar o
    // arquivo inteiro so para uma tabela de telemetria.
    const tabela = supabase as unknown as {
      from: (nome: string) => { insert: (valor: unknown) => Promise<unknown> };
    };
    await tabela.from('web_vitals_events').insert(m);
  } catch {
    /* best-effort: metrica de tela nunca derruba a aplicacao */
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

/**
 * Registra um evento de `feature` para quem precisa reportar sem importar o
 * buffer inteiro -- e o gancho que `sessionHeartbeat.ts` usa.
 */
export function registrarFeaturePerf(nome: string, detalhe: Record<string, unknown>): void {
  if (!isBrowser) return;
  report({
    kind: 'feature',
    name: nome,
    value: Math.round(performance.now()),
    detail: detalhe,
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
  startSessionHeartbeat(registrarFeaturePerf);
  // Expor helpers globais para inspeção manual (DevTools).
  (window as unknown as { __perf: unknown }).__perf = {
    dump: dumpPerfMetrics,
    buffer: getPerfBuffer,
    markFeatureReady,
  };
}
