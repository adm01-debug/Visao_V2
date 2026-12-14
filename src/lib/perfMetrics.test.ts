import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

async function carregarModulo() {
  vi.resetModules();
  return import('@/lib/perfMetrics');
}

function espiaoFetch() {
  const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('perfMetrics: destino das metricas', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('envia para web_vitals_events quando VITE_PERF_METRICS_SINK=supabase', async () => {
    vi.stubEnv('VITE_PERF_METRICS_SINK', 'supabase');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://exemplo.supabase.co/');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_teste');
    const fetchMock = espiaoFetch();

    const { markFeatureReady } = await carregarModulo();
    markFeatureReady('CameraMap', { cameraId: 7 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      'https://exemplo.supabase.co/rest/v1/web_vitals_events?apikey=sb_publishable_teste'
    );

    // Credenciais fora: o CORS do Supabase devolve `*`, recusado com include.
    expect(init).toMatchObject({ method: 'POST', credentials: 'omit', keepalive: true });
    expect(JSON.parse(String(init.body))).toMatchObject({
      kind: 'feature',
      name: 'CameraMap',
      detail: { cameraId: 7 },
    });
  });

  it('respeita VITE_PERF_METRICS_ENDPOINT quando ele existe', async () => {
    vi.stubEnv('VITE_PERF_METRICS_ENDPOINT', 'https://coletor.interno/vitals');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://exemplo.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_teste');
    const fetchMock = espiaoFetch();

    const { markFeatureReady } = await carregarModulo();
    markFeatureReady('FaceRecognition');

    expect(fetchMock.mock.calls[0][0]).toBe('https://coletor.interno/vitals');
  });

  it('nao envia nada para o Supabase sem a flag VITE_PERF_METRICS_SINK', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://exemplo.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_teste');
    const fetchMock = espiaoFetch();

    const { markFeatureReady } = await carregarModulo();
    markFeatureReady('ReportExport');

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('nao envia nada quando a flag existe mas falta configuracao do Supabase', async () => {
    vi.stubEnv('VITE_PERF_METRICS_SINK', 'supabase');
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    const fetchMock = espiaoFetch();

    const { markFeatureReady } = await carregarModulo();
    markFeatureReady('ReportExport');

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
