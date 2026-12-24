import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const evaluateRules = vi.fn();
const checkThresholds = vi.fn();
const createAlertInDatabase = vi.fn();
const saveHistoryToDatabase = vi.fn();
const executeAnalysis = vi.fn();
const probeMotion = vi.fn();

vi.mock('@/hooks/analysis/useRuleEvaluation', () => ({
  useRuleEvaluation: (...args: unknown[]) => {
    // o 4o argumento e o probe de movimento (N-003)
    (globalThis as { __motionArg?: unknown }).__motionArg = args[3];
    return { evaluateRules };
  },
}));
vi.mock('@/hooks/analysis/useThresholdChecker', () => ({
  useThresholdChecker: () => ({ checkThresholds }),
}));
vi.mock('@/hooks/analysis/useAnalysisPersistence', () => ({
  useAnalysisPersistence: () => ({ createAlertInDatabase, saveHistoryToDatabase }),
}));
vi.mock('@/hooks/analysis/useAnalysisExecution', () => ({
  useAnalysisExecution: () => ({ executeAnalysis }),
}));
vi.mock('@/hooks/useModelThresholds', () => ({
  useModelThresholds: () => ({ thresholds: {} }),
}));
vi.mock('@/hooks/analysis/useMotionProbe', () => ({
  useMotionProbe: (getFrame: unknown) => {
    (globalThis as { __motionFrame?: unknown }).__motionFrame = getFrame;
    return { probe: probeMotion, reset: vi.fn(), lastResult: null };
  },
}));

import { useContinuousAnalysis } from '@/hooks/useContinuousAnalysis';

const getFrame = () => 'data:image/jpeg;base64,AAA';
const getMotionFrame = () => null;

beforeEach(() => {
  vi.clearAllMocks();
  (globalThis as Record<string, unknown>).__motionArg = undefined;
  (globalThis as Record<string, unknown>).__motionFrame = undefined;
});

describe('useContinuousAnalysis', () => {
  it('comeca sem sessao e sem historico', () => {
    const { result } = renderHook(() => useContinuousAnalysis({ cameraId: 'cam-1', getFrame }));
    expect(result.current.session).toBeNull();
    expect(result.current.history).toEqual([]);
    expect(result.current.isAnalyzing).toBe(false);
  });

  it('repassa getMotionFrame ao useMotionProbe (N-003)', () => {
    renderHook(() => useContinuousAnalysis({ cameraId: 'cam-1', getFrame, getMotionFrame }));
    expect((globalThis as Record<string, unknown>).__motionFrame).toBe(getMotionFrame);
  });

  it('repassa o probe de movimento como 4o argumento do useRuleEvaluation (N-003)', () => {
    renderHook(() => useContinuousAnalysis({ cameraId: 'cam-1', getFrame, getMotionFrame }));
    expect((globalThis as Record<string, unknown>).__motionArg).toBe(probeMotion);
  });

  it('nao inicia a sessao sem autoStart', () => {
    const { result } = renderHook(() => useContinuousAnalysis({ cameraId: 'cam-1', getFrame }));
    expect(result.current.session).toBeNull();
  });

  it('startAnalysis cria a sessao e exportHistory devolve copia', () => {
    const { result } = renderHook(() => useContinuousAnalysis({ cameraId: 'cam-1', getFrame }));
    act(() => result.current.startAnalysis({ interval: 60000 }));
    expect(result.current.session).not.toBeNull();
    expect(result.current.session?.cameraId).toBe('cam-1');
    const exported = result.current.exportHistory();
    expect(Array.isArray(exported)).toBe(true);
    exported.push({} as never);
    expect(result.current.exportHistory()).toHaveLength(0);
  });
});
