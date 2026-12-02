/**
 * A análise comportamental fabricava resultado quando a edge falhava e
 * PERSISTIA o resultado inventado em `behavior_analyses`, onde ele ficava
 * indistinguível de análise real no histórico. E a edge falha sempre hoje:
 * `detect-behavior` lê `LOVABLE_API_KEY`, segredo que não existe em produção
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

beforeEach(() => {
  invoke.mockReset();
  insert.mockReset();
  from.mockReset();
  toastError.mockReset();
  toastSuccess.mockReset();
  insert.mockResolvedValue({ error: null });
  // `select` é usado pela hidratação do histórico; devolve vazio.
  from.mockImplementation(() => ({
    insert: (...a: unknown[]) => insert(...a),
    select: () => ({
      eq: () => ({ order: () => ({ limit: () => Promise.resolve({ data: [], error: null }) }) }),
    }),
  }));
});

describe('useBehaviorAnalysis — edge indisponível', () => {
  it('NÃO grava nada em behavior_analyses quando a edge falha', async () => {
    invoke.mockResolvedValue({ data: null, error: { message: 'LOVABLE_API_KEY ausente' } });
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
    invoke.mockResolvedValue({ data: null, error: { message: 'LOVABLE_API_KEY ausente' } });
    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria', 'https://exemplo/snap.jpg');
    });

    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(
      expect.stringContaining('Análise de comportamento indisponível')
    );
    expect(toastError.mock.calls[0]?.[0]).toContain('LOVABLE_API_KEY ausente');
  });

  it('para de analisar (isAnalyzing volta a false) em vez de travar o botão', async () => {
    invoke.mockResolvedValue({ data: null, error: { message: 'falha' } });
    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria', 'https://exemplo/snap.jpg');
    });

    await waitFor(() => expect(result.current.isAnalyzing).toBe(false));
  });

  it('sem imagem, nem chama a edge — antes analisava uma foto de estoque da Unsplash', async () => {
    const { result } = renderHook(() => useBehaviorAnalysis(), { wrapper });

    await act(async () => {
      await result.current.analyzeCamera('cam-1', 'Portaria');
    });

    expect(invoke).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(expect.stringContaining('Sem imagem da câmera'));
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
