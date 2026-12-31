// Medicao com os hooks REAIS da tela. Relogio falso; o servidor e simulado com o limite atual.
import { describe, it, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { appendFileSync } from 'node:fs';
const S = vi.hoisted(() => ({
  chamadas: [] as { t: number; fn: string }[],
  limite: Infinity,
  latencia: 300,
  alertas: 0,
  historico: [] as unknown[],
  avisos: [] as string[],
  pessoas: 1,
  violacoes: 0,
}));
const passa = (fn: string) => {
  const agora = Date.now();
  const jan = Math.floor(agora / 60000);
  const n = S.chamadas.filter((c) => c.fn === fn && Math.floor(c.t / 60000) === jan).length;
  S.chamadas.push({ t: agora, fn });
  return n < S.limite;
};
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: {
      invoke: vi.fn((fn: string, o: { body: { analysisType?: string; prompt?: string } }) => {
        const ok = passa(fn);
        return new Promise((r) =>
          setTimeout(
            () =>
              r(
                ok
                  ? {
                      data:
                        fn === 'detect-faces'
                          ? { faces: [] }
                          : o.body.prompt
                            ? {
                                analysis: {
                                  items: [
                                    { type: 'helmet', status: 'missing', confidence: 0.9 },
                                    { type: 'vest', status: 'missing', confidence: 0.9 },
                                  ],
                                },
                              }
                            : {
                                success: true,
                                analysis: { people_count: 99, summary: 'x', alerts: [] },
                              },
                      error: null,
                    }
                  : {
                      data: null,
                      error: Object.assign(
                        new Error('Edge Function returned a non-2xx status code'),
                        {
                          context: new Response(JSON.stringify({ error: 'Too many requests' }), {
                            status: 429,
                          }),
                        }
                      ),
                    }
              ),
            S.latencia
          )
        );
      }),
    },
    auth: { getUser: async () => ({ data: { user: { id: 'u' } } }) },
    from: (t: string) => {
      const q: Record<string, unknown> = {};
      for (const m of ['select', 'eq', 'order', 'limit', 'gte']) q[m] = () => q;
      q.maybeSingle = async () => ({ data: null, error: null });
      q.then = (f: (x: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(f);
      q.insert = (l: unknown) => {
        if (t === 'alerts') S.alertas++;
        if (t === 'analysis_history') S.historico.push(l);
        if (t === 'ppe_violations') S.violacoes++;
        return q;
      };
      return q;
    },
  },
}));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u' } }) }));
vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
    warning: (m: string) => S.avisos.push(m),
  }),
}));
vi.mock('@/hooks/useFaceAPI', () => ({
  useFaceAPI: () => ({
    modelsLoaded: true,
    loadModels: async () => {},
    detectFaces: async () => [],
  }),
}));
vi.mock('@/hooks/useMLModels', () => {
  const v = {
    detectObjects: async () => [],
    detectPersons: async () =>
      Array.from({ length: S.pessoas }, (_, i) => ({ bbox: [i * 100, 10, 50, 100] })),
    isReady: true,
    loadModel: async () => {},
    error: null,
  };
  return { useMLModels: () => v };
});
vi.mock('@/hooks/useModelThresholds', () => ({ useModelThresholds: () => ({ thresholds: [] }) }));
import { useStreamFaceDetection } from '@/hooks/useStreamFaceDetection';
import { usePPEDetection } from '@/hooks/usePPEDetection';
import { useContinuousAnalysis } from '@/hooks/useContinuousAnalysis';
// Sem SAIDA no ambiente, a medicao vai para um arquivo padrao em vez de quebrar o teste:
// este arquivo mede, nao aprova nem reprova, e um CI sem a variavel nao pode ficar vermelho.
const SAIDA = process.env.SAIDA ?? 'medida-limite.txt';
const diz = (l: string) => appendFileSync(SAIDA, l + '\n');
const porMinuto = (m: number) =>
  S.chamadas.filter((c) => Math.floor((c.t - T0) / 60000) === m).length;
let T0 = 0;
function video() {
  const v = document.createElement('video');
  v.setAttribute('data-camera-id', 'cam');
  Object.defineProperty(v, 'readyState', { value: 4 });
  Object.defineProperty(v, 'videoWidth', { value: 640 });
  Object.defineProperty(v, 'videoHeight', { value: 480 });
  document.body.appendChild(v);
  return v;
}
beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T12:00:00Z') });
  T0 = Date.now();
  Object.assign(S, {
    chamadas: [],
    limite: Infinity,
    latencia: 300,
    alertas: 0,
    historico: [],
    avisos: [],
    pessoas: 1,
    violacoes: 0,
  });
  HTMLCanvasElement.prototype.getContext = (() => ({
    drawImage() {},
    getImageData: () => ({ data: [] }),
  })) as never;
  HTMLCanvasElement.prototype.toDataURL = () => 'data:image/jpeg;base64,AAAA';
  document.body.innerHTML = '';
});
afterEach(() => vi.useRealTimers());
const anda = async (ms: number) => {
  for (let i = 0; i < ms / 100; i++)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
};
describe('taxa real', () => {
  for (const lat of [300, 2000, 5000])
    it(`rosto ${lat}`, async () => {
      S.latencia = lat;
      video();
      const h = renderHook(() =>
        useStreamFaceDetection({ cameraId: 'cam', detectionIntervalMs: 3000 })
      );
      act(() => h.result.current.start());
      await anda(180000);
      diz(
        `rosto ao vivo, sem rosto na cena, resposta em ${lat / 1000}s: por minuto ${porMinuto(0)}, ${porMinuto(1)}, ${porMinuto(2)}`
      );
      h.unmount();
    }, 120000);
  for (const [p, lat] of [
    [1, 300],
    [2, 300],
    [5, 300],
    [2, 3000],
  ])
    it(`epi ${p} ${lat}`, async () => {
      S.pessoas = p!;
      S.latencia = lat!;
      const v = video();
      const h = renderHook(() => usePPEDetection());
      await act(async () => {
        h.result.current.startContinuousDetection?.(v as HTMLVideoElement);
      });
      await anda(120000);
      diz(
        `EPI, ${p} pessoa(s) na cena, resposta em ${lat! / 1000}s: por minuto ${porMinuto(0)}, ${porMinuto(1)}`
      );
      h.unmount();
    }, 120000);
  it('epi no limite', async () => {
    S.pessoas = 1;
    S.limite = 10;
    const v = video();
    let vio = 0;
    const h = renderHook(() =>
      usePPEDetection({
        onViolation: () => {
          vio++;
        },
      })
    );
    await act(async () => {
      h.result.current.startContinuousDetection?.(v as HTMLVideoElement);
    });
    await anda(60000);
    diz(
      `EPI com limite 10: chamadas ${S.chamadas.length}, violacoes percebidas na tela ${vio}, avisos na tela ${JSON.stringify(S.avisos)}`
    );
    h.unmount();
  }, 120000);
  for (const [cams, lim] of [
    [1, 10],
    [2, 10],
    [3, 10],
    [4, 10],
    [4, Infinity],
  ])
    it(`continua ${cams} ${lim}`, async () => {
      S.limite = lim!;
      const hs = Array.from({ length: cams! }, (_, i) =>
        renderHook(() =>
          useContinuousAnalysis({
            cameraId: `cam${i}`,
            cameraName: `C${i}`,
            getFrame: () => 'x',
            createAlerts: true,
            saveToDatabase: true,
            config: { analysisTypes: ['security'], interval: 15000 },
          })
        )
      );
      await act(async () => {
        hs.forEach((h) =>
          h.result.current.startAnalysis({
            analysisTypes: ['security'],
            interval: 15000,
            alertThresholds: { maxPeopleCount: 1 } as never,
          })
        );
      });
      await anda(59000);
      const falhas = hs.reduce(
        (n, h) => n + (h.result.current.session?.stats.failedAnalyses ?? 0),
        0
      );
      const ok = hs.reduce(
        (n, h) => n + (h.result.current.session?.stats.successfulAnalyses ?? 0),
        0
      );
      diz(
        `analise continua, ${cams} camera(s), limite ${lim}: chamadas ${S.chamadas.length}, analisadas ${ok}, recusadas ${falhas}, alertas gravados ${S.alertas}, linhas no historico ${S.historico.length}, ultimo erro so na tela: ${hs.map((h) => h.result.current.session?.lastError).filter(Boolean)[0] ?? '-'}`
      );
      hs.forEach((h) => h.unmount());
    }, 120000);
});
