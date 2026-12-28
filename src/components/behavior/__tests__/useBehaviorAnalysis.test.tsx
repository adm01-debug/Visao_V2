/**
 * A análise comportamental fabricava resultado quando a edge falhava e
 * PERSISTIA o resultado inventado em `behavior_analyses`, onde ele ficava
 * indistinguível de análise real no histórico. E a edge falha sempre hoje:
 * `detect-behavior` lê `SILICONFLOW_API_KEY`, segredo que não existe em produção
 * (medido: 9 segredos de edge, nenhum é esse).
 *
 * O caminho de upload era o pior: dizia `toast.success('Análise de upload
 * concluída')` sem avisar que o número era inventado.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const invoke = vi.fn();
const insert = vi.fn();
const from = vi.fn();
const toastError = vi.fn();
const toastSuccess = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke: (...a: unknown[]) => invoke(...a) },
    from: (...a: unknown[]) => from(...a),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1' }, loading: false }),
}));

vi.mock('sonner', () => ({
  toast: {
    error: (...a: unknown[]) => toastError(...a),
    success: (...a: unknown[]) => toastSuccess(...a),
  },
}));

vi.mock('@/lib/logger', () => ({ logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() } }));

const capture = vi.fn();
vi.mock('@/hooks/useFirstSnapshot', () => ({
  useFirstSnapshot: () => ({
    capture: (...a: unknown[]) => capture(...a),
    reset: vi.fn(),
    status: 'idle',
    publicUrl: null,
    error: null,
  }),
}));

import { useBehaviorAnalysis } from '@/components/behavior/useBehaviorAnalysis';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const ANALISE_REAL = {
  people_count: 3,
  behavioral_patterns: [
    {
      pattern_type: 'cell_phone_usage',
      confidence: 0.9,
      severity: 'high',
      people_involved: 1,
      estimated_duration_minutes: 5,
      location: 'Portaria',
      description: 'desc',
      recommendation: 'rec',
    },
  ],
  productivity_score: 70,
  zone_analysis: { productive_zones_occupied: 1, idle_zones_occupied: 0, empty_workstations: 0 },
  alerts: [],
  summary: 'analise de verdade vinda da edge',
  recommendations: ['rec'],
};

/** Linhas devolvidas por tabela; cada teste ajusta o que precisa. */
let linhasPorTabela: Record<string, unknown[]> = {};

beforeEach(() => {
  invoke.mockReset();
  insert.mockReset();
  from.mockReset();
  capture.mockReset();
  toastError.mockReset();
  toastSuccess.mockReset();
  insert.mockResolvedValue({ error: null });
  linhasPorTabela = { cameras: [], behavior_analyses: [] };

  // O mock precisa casar com a FORMA REAL das queries, senão as duas queryFn
  // estouram e `cameras`/`persistedAnalyses` ficam vazios para sempre — era o
  // caso antes, e por isso hidratação e lista de câmeras nunca eram exercidas:
  //   cameras:            .select(...).order('name')
  //   behavior_analyses:  .select(...).order('created_at', {…}).limit(50)
  from.mockImplementation((tabela: unknown) => {
    const nome = String(tabela);
    const resposta = () => Promise.resolve({ data: linhasPorTabela[nome] ?? [], error: null });
    const comLimit = Object.assign(resposta(), { limit: () => resposta() });
    return {
      insert: (...a: unknown[]) => insert(...a),
      select: () => ({
        order: () => comLimit,
      }),
      update: () => ({ eq: () => Promise.resolve({ error: null }) }),
    };
  });
});

describe('useBehaviorAnalysis — edge indisponível', () => {
  it('NÃO grava nada em behavior_analyses quando a edge falha', async () => {
    invoke.mockResolvedValue({ data: null, error: { message: 'SILICONFLOW_API_KEY ausente' } });
    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria', 'https://exemplo/snap.jpg');
    });

    expect(insert).not.toHaveBeenCalled();
  });

  it('não acrescenta resultado fabricado à lista', async () => {
    invoke.mockResolvedValue({ data: null, error: { message: 'falha' } });
    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria', 'https://exemplo/snap.jpg');
    });

    expect(result.current.analysisResults).toHaveLength(0);
  });

  it('diz a verdade: erro com o motivo, nunca sucesso', async () => {
    invoke.mockResolvedValue({ data: null, error: { message: 'SILICONFLOW_API_KEY ausente' } });
    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria', 'https://exemplo/snap.jpg');
    });

    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(
      expect.stringContaining('Análise de comportamento indisponível')
    );
    expect(toastError.mock.calls[0]?.[0]).toContain('SILICONFLOW_API_KEY ausente');
  });

  it('para de analisar (isAnalyzing volta a false) em vez de travar o botão', async () => {
    invoke.mockResolvedValue({ data: null, error: { message: 'falha' } });
    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria', 'https://exemplo/snap.jpg');
    });

    await waitFor(() => expect(result.current.isAnalyzing).toBe(false));
  });

  it('sem imagem e sem HLS público: nem chama a edge e diz o que fazer', async () => {
    capture.mockResolvedValue({ status: 'pending', reason: 'no_public_hls' });
    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria');
    });

    expect(invoke).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(expect.stringContaining('sem stream HLS público'));
    expect(toastError.mock.calls[0]?.[0]).toContain('MediaMTX');
  });
});

describe('useBehaviorAnalysis — edge disponível', () => {
  it('grava a análise que veio da edge, sem alterar o conteúdo', async () => {
    invoke.mockResolvedValue({ data: { success: true, analysis: ANALISE_REAL }, error: null });
    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria', 'https://exemplo/snap.jpg');
    });

    expect(insert).toHaveBeenCalledTimes(1);
    const gravado = insert.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(gravado.summary).toBe('analise de verdade vinda da edge');
    expect(gravado.people_count).toBe(3);
    expect(gravado.camera_name).toBe('Portaria');
    expect(toastSuccess).toHaveBeenCalledWith(expect.stringContaining('Análise concluída'));
  });

  it('a imagem enviada à edge é a da câmera, não um estoque', async () => {
    invoke.mockResolvedValue({ data: { success: true, analysis: ANALISE_REAL }, error: null });
    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria', 'https://exemplo/snap.jpg');
    });

    const corpo = (invoke.mock.calls[0]?.[1] as { body: Record<string, string> }).body;
    expect(corpo.imageUrl).toBe('https://exemplo/snap.jpg');
    expect(corpo.imageUrl).not.toContain('unsplash');
  });
});

describe('useBehaviorAnalysis — câmera sem thumbnail deixa de ser beco sem saída', () => {
  it('captura o instantâneo na hora e analisa com a imagem capturada', async () => {
    linhasPorTabela.cameras = [
      {
        id: 'cam-1',
        name: 'Portaria',
        status: 'online',
        thumbnail: null,
        // A tela so recebe o HLS publico; a URL do cofre nao desce ao browser.
        substream_url: 'https://mtx/hls/cam1.m3u8',
      },
    ];
    capture.mockResolvedValue({ status: 'done', publicUrl: 'https://bucket/cam-1.jpg' });
    invoke.mockResolvedValue({ data: { success: true, analysis: ANALISE_REAL }, error: null });

    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });
    await waitFor(() => expect(result.current.cameras).toHaveLength(1));

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria');
    });

    expect(capture).toHaveBeenCalledWith({
      cameraId: 'cam-1',
      hlsUrl: 'https://mtx/hls/cam1.m3u8',
      fallbackHlsUrl: null,
    });
    // Câmera já tem substream: não precisa de sessão efêmera do rtsp-preview.
    expect(invoke).toHaveBeenCalledTimes(1);
    const corpo = (invoke.mock.calls[0]?.[1] as { body: Record<string, string> }).body;
    expect(corpo.imageUrl).toBe('https://bucket/cam-1.jpg');
    expect(toastSuccess).toHaveBeenCalledWith(expect.stringContaining('Análise concluída'));
  });

  it('sem substream, abre sessão efêmera do rtsp-preview e encerra depois', async () => {
    linhasPorTabela.cameras = [
      { id: 'cam-1', name: 'Portaria', status: 'online', thumbnail: null, substream_url: null },
    ];
    capture.mockResolvedValue({ status: 'done', publicUrl: 'https://bucket/cam-1.jpg' });
    invoke.mockImplementation((nome: string, args: { body: Record<string, unknown> }) => {
      if (nome === 'rtsp-preview' && args.body.action === 'start') {
        return Promise.resolve({
          data: { sessionId: 'sess-1', hlsUrl: 'https://mtx/hls/prev_xyz/index.m3u8' },
          error: null,
        });
      }
      if (nome === 'rtsp-preview' && args.body.action === 'stop') {
        return Promise.resolve({ data: { stopped: true }, error: null });
      }
      return Promise.resolve({ data: { success: true, analysis: ANALISE_REAL }, error: null });
    });

    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });
    await waitFor(() => expect(result.current.cameras).toHaveLength(1));

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria');
    });

    expect(invoke).toHaveBeenCalledWith('rtsp-preview', {
      body: { action: 'start', camera_id: 'cam-1' },
    });
    expect(capture).toHaveBeenCalledWith({
      cameraId: 'cam-1',
      hlsUrl: null,
      fallbackHlsUrl: 'https://mtx/hls/prev_xyz/index.m3u8',
    });
    expect(invoke).toHaveBeenCalledWith('rtsp-preview', {
      body: { action: 'stop', sessionId: 'sess-1' },
    });
    expect(toastSuccess).toHaveBeenCalledWith(expect.stringContaining('Análise concluída'));
  });

  it('falha de captura informa o motivo real, não "gere um instantâneo primeiro"', async () => {
    capture.mockResolvedValue({ status: 'failed', reason: 'timeout ao abrir o HLS' });
    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria');
    });

    expect(invoke).not.toHaveBeenCalled();
    expect(toastError.mock.calls[0]?.[0]).toContain('timeout ao abrir o HLS');
  });
});

describe('useBehaviorAnalysis — hidratação do histórico', () => {
  it('carrega as análises persistidas (o mock antigo nunca exercia este caminho)', async () => {
    linhasPorTabela.behavior_analyses = [
      {
        id: 'a1',
        camera_id: 'cam-1',
        camera_name: 'Portaria',
        people_count: 2,
        productivity_score: 55,
        behavioral_patterns: [],
        zone_analysis: {},
        alerts: [],
        summary: 'persistida',
        recommendations: [],
        image_url: null,
        created_at: '2026-12-01T10:00:00Z',
      },
    ];

    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });

    await waitFor(() => expect(result.current.analysisResults).toHaveLength(1));
    expect(result.current.analysisResults[0]?.analysis.summary).toBe('persistida');
    expect(result.current.analysisResults[0]?.cameraName).toBe('Portaria');
  });
});

describe('useBehaviorAnalysis — causa real da falha da edge', () => {
  it('mostra a causa que vem no corpo da resposta, não a mensagem genérica', async () => {
    class ErroHttp extends Error {
      context: Response;
      constructor() {
        super('Edge Function returned a non-2xx status code');
        this.name = 'FunctionsHttpError';
        this.context = new Response(
          JSON.stringify({ error: 'SILICONFLOW_API_KEY is not configured' }),
          { status: 500 }
        );
      }
    }
    invoke.mockResolvedValue({ data: null, error: new ErroHttp() });
    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria', 'https://exemplo/snap.jpg');
    });

    expect(toastError.mock.calls[0]?.[0]).toContain('SILICONFLOW_API_KEY is not configured');
    expect(toastError.mock.calls[0]?.[0]).not.toContain('non-2xx status code');
  });
});
