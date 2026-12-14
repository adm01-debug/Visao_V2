import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

async function carregarModulo() {
  vi.resetModules();
  return import('@/lib/perfMetrics');
}

describe('perfMetrics: destino das metricas', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('usa a tabela web_vitals_events quando nao ha endpoint explicito', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://exemplo.supabase.co/');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_teste');
    const beacon = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });

    const { markFeatureReady } = await carregarModulo();
    markFeatureReady('CameraMap', { cameraId: 7 });

    expect(beacon).toHaveBeenCalledTimes(1);
    const [url, blob] = beacon.mock.calls[0] as [string, Blob];
    expect(url).toBe(
      'https://exemplo.supabase.co/rest/v1/web_vitals_events?apikey=sb_publishable_teste'
    );
    expect(blob.type).toBe('application/json');
    const enviado = JSON.parse(await blob.text());
    expect(enviado).toMatchObject({ kind: 'feature', name: 'CameraMap', detail: { cameraId: 7 } });
  });

  it('respeita VITE_PERF_METRICS_ENDPOINT quando ele existe', async () => {
    vi.stubEnv('VITE_PERF_METRICS_ENDPOINT', 'https://coletor.interno/vitals');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://exemplo.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_teste');
    const beacon = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });

    const { markFeatureReady } = await carregarModulo();
    markFeatureReady('FaceRecognition');

    expect(beacon.mock.calls[0][0]).toBe('https://coletor.interno/vitals');
  });

  it('nao envia nada quando falta configuracao do Supabase', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    const beacon = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });

    const { markFeatureReady } = await carregarModulo();
    markFeatureReady('ReportExport');

    expect(beacon).not.toHaveBeenCalled();
  });
});
