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

function mockarCliente(comSessao: boolean) {
  const insertMock = vi.fn().mockResolvedValue({ error: null });
  vi.doMock('@/integrations/supabase/client', () => ({
    supabase: {
      auth: {
        getSession: vi
          .fn()
          .mockResolvedValue({ data: { session: comSessao ? { access_token: 'x' } : null } }),
      },
      from: vi.fn(() => ({ insert: insertMock })),
    },
  }));
  return { insertMock };
}

describe('perfMetrics: destino das metricas', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('envia para web_vitals_events pelo cliente quando ha sessao', async () => {
    vi.stubEnv('VITE_PERF_METRICS_SINK', 'supabase');
    const { insertMock } = mockarCliente(true);

    const { markFeatureReady } = await carregarModulo();
    markFeatureReady('CameraMap', { cameraId: 7 });
    await vi.waitFor(() => expect(insertMock).toHaveBeenCalledTimes(1));

    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'feature', name: 'CameraMap' })
    );
  });

  it('nao envia nada quando nao ha sessao', async () => {
    // A policy de INSERT e `to authenticated`: sem sessao o POST voltaria 401 e
    // sujaria o console de quem nao esta logado.
    vi.stubEnv('VITE_PERF_METRICS_SINK', 'supabase');
    const { insertMock } = mockarCliente(false);

    const { markFeatureReady } = await carregarModulo();
    markFeatureReady('ReportExport');
    await Promise.resolve();

    expect(insertMock).not.toHaveBeenCalled();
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
    const fetchMock = espiaoFetch();
    const { insertMock } = mockarCliente(true);

    const { markFeatureReady } = await carregarModulo();
    markFeatureReady('ReportExport');
    await Promise.resolve();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(insertMock).not.toHaveBeenCalled();
  });
});
