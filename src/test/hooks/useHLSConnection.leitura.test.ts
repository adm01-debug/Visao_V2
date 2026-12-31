/**
 * E142 / N-033 — o hls.js 1.7 espera a promessa de `xhrSetup` antes de abrir e
 * enviar a requisicao. Este teste fixa a ordem que impede o video de dar 401:
 * a requisicao e aberta e o cabecalho de leitura sai antes do envio, com o
 * token da sessao e so no dominio de video configurado.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const getSession = vi.hoisted(() => vi.fn());
const hlsSpy = vi.hoisted(() => ({ config: null as Record<string, unknown> | null }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { auth: { getSession } },
}));

vi.mock('@/lib/lazyHls', async () => {
  const FakeHls = class {
    static Events = {
      MEDIA_ATTACHED: 'MEDIA_ATTACHED',
      MANIFEST_PARSED: 'MANIFEST_PARSED',
      LEVEL_SWITCHED: 'LEVEL_SWITCHED',
      ERROR: 'ERROR',
      FRAG_BUFFERED: 'FRAG_BUFFERED',
      FRAG_LOADED: 'FRAG_LOADED',
    };
    static ErrorTypes = { NETWORK_ERROR: 'networkError', MEDIA_ERROR: 'mediaError' };
    static isSupported = () => true;
    constructor(config: Record<string, unknown>) {
      hlsSpy.config = config;
    }
    on() {}
    loadSource() {}
    attachMedia() {}
    destroy() {}
    recoverMediaError() {}
  };
  return { getHls: async () => FakeHls };
});

import {
  useHLSConnection,
  type UseHLSConnectionOptions,
} from '@/hooks/video-stream/useHLSConnection';

const token = `cabecalho.${btoa(JSON.stringify({ exp: 1900000000 })).replace(/\+/g, '-').replace(/\//g, '_')}.assinatura`;

function opcoes(url: string): UseHLSConnectionOptions {
  const noop = vi.fn();
  return {
    url,
    videoRef: { current: document.createElement('video') },
    setStatus: noop,
    setError: noop,
    clearError: noop,
    updateState: noop,
    updateStats: noop,
    play: vi.fn(async () => undefined),
    connectionStartRef: { current: 0 },
    onReconnect: noop,
  };
}

describe('useHLSConnection — credencial de leitura (E142)', () => {
  const ambiente = import.meta.env as Record<string, string | undefined>;
  const origensAntes = ambiente.VITE_VIDEO_AUTH_ORIGINS;

  beforeEach(() => {
    hlsSpy.config = null;
    getSession.mockResolvedValue({ data: { session: { access_token: token } } });
    ambiente.VITE_VIDEO_AUTH_ORIGINS = 'https://video.visao.app';
    // jsdom nao implementa os codecs do HLS: sem isto o hook sai cedo, antes do hls.js.
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
  });

  afterEach(() => {
    if (origensAntes === undefined) delete ambiente.VITE_VIDEO_AUTH_ORIGINS;
    else ambiente.VITE_VIDEO_AUTH_ORIGINS = origensAntes;
    vi.clearAllMocks();
  });

  it('abre a requisicao e poe o token antes do envio', async () => {
    const url = 'https://video.visao.app/cam/index.m3u8';
    const { result, unmount } = renderHook(() => useHLSConnection(opcoes(url)));

    await act(async () => {
      await result.current.connectHLS();
    });

    const xhrSetup = hlsSpy.config?.xhrSetup as
      | ((xhr: XMLHttpRequest, url: string) => Promise<void> | void)
      | undefined;
    expect(xhrSetup).toBeTypeOf('function');

    const chamadas: string[] = [];
    const xhr = {
      open: vi.fn(() => chamadas.push('open')),
      setRequestHeader: vi.fn((chave: string) => chamadas.push(`header:${chave}`)),
    } as unknown as XMLHttpRequest;

    await xhrSetup!(xhr, url);

    expect(chamadas[0]).toBe('open');
    expect(chamadas).toEqual(['open', 'header:x-visao-leitura']);
    expect(xhr.setRequestHeader).toHaveBeenCalledWith('x-visao-leitura', token);
    unmount();
  });

  it('dominio fora da lista configurada vai sem token', async () => {
    const url = 'https://atacante.example/cam/index.m3u8';
    const { result, unmount } = renderHook(() => useHLSConnection(opcoes(url)));

    await act(async () => {
      await result.current.connectHLS();
    });

    const xhrSetup = hlsSpy.config?.xhrSetup as (xhr: XMLHttpRequest, url: string) => Promise<void>;
    const xhr = { open: vi.fn(), setRequestHeader: vi.fn() } as unknown as XMLHttpRequest;
    await xhrSetup(xhr, url);

    expect(xhr.open).toHaveBeenCalledWith('GET', url, true);
    expect(xhr.setRequestHeader).not.toHaveBeenCalled();
    unmount();
  });
});
