import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

/**
 * E156 — a configuração salva pelo usuário precisa chegar ao reconhecimento
 * ao vivo. Antes o detector usava 0.6 fixo e ignorava o que a tela gravava.
 */

const linhaSalva = vi.fn();
const filtros: Record<string, unknown> = {};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        is: (coluna: string, valor: unknown) => {
          filtros[coluna] = valor;
          return {
            order: () => ({
              limit: () => ({
                maybeSingle: () => linhaSalva(),
              }),
            }),
          };
        },
      }),
    }),
  },
}));

import {
  useFaceRecognitionConfig,
  configDaLinha,
  CONFIG_PADRAO,
  MATCH_THRESHOLD_PADRAO,
} from '@/hooks/useFaceRecognitionConfig';

beforeEach(() => {
  linhaSalva.mockReset();
  for (const k of Object.keys(filtros)) delete filtros[k];
});

describe('configuração de reconhecimento facial (E156)', () => {
  it('o detector lê a regra global do usuário (camera_id nulo)', async () => {
    linhaSalva.mockResolvedValue({
      data: { match_threshold: 0.42, enabled: true, alert_on_unknown: true },
      error: null,
    });

    const { result } = renderHook(() => useFaceRecognitionConfig());

    await waitFor(() => expect(result.current.carregada).toBe(true));
    expect(filtros.camera_id).toBeNull();
    expect(result.current.config.matchThreshold).toBe(0.42);
    expect(result.current.config.matchThreshold).not.toBe(MATCH_THRESHOLD_PADRAO);
    expect(result.current.config.alertOnUnknown).toBe(true);
  });

  it('sem configuração salva, mantém o padrão de 0.6 e não trava o player', async () => {
    linhaSalva.mockResolvedValue({ data: null, error: null });

    const { result } = renderHook(() => useFaceRecognitionConfig());

    await waitFor(() => expect(result.current.carregada).toBe(true));
    expect(result.current.config).toEqual(CONFIG_PADRAO);
  });

  it('erro de rede não derruba a detecção', async () => {
    linhaSalva.mockRejectedValue(new Error('offline'));

    const { result } = renderHook(() => useFaceRecognitionConfig());

    await waitFor(() => expect(result.current.carregada).toBe(true));
    expect(result.current.config).toEqual(CONFIG_PADRAO);
  });

  it('usa a tolerância que o usuário salvou, não o 0.6 fixo', () => {
    expect(configDaLinha({ match_threshold: 0.42 }).matchThreshold).toBe(0.42);
  });

  it('não aceita tolerância 0, que faria qualquer rosto casar', () => {
    expect(configDaLinha({ match_threshold: 0 }).matchThreshold).toBe(MATCH_THRESHOLD_PADRAO);
  });

  it('preserva o resto do que o usuário escolheu', () => {
    const config = configDaLinha({
      match_threshold: 0.5,
      enabled: false,
      alert_on_unknown: true,
      alert_cooldown: 120,
      max_faces_per_frame: 3,
    });
    expect(config).toEqual({
      matchThreshold: 0.5,
      enabled: false,
      alertOnUnknown: true,
      alertCooldown: 120,
      maxFacesPerFrame: 3,
    });
  });

  it('linha vazia do banco cai inteira no padrão', () => {
    expect(configDaLinha({ match_threshold: null, alert_cooldown: null })).toEqual(CONFIG_PADRAO);
  });
});
