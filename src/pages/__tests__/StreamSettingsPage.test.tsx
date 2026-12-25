import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.fn();
const mediamtx = vi.fn();

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke: (...a: unknown[]) => invoke(...a) },
    from: () => ({
      select: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }) }),
    }),
  },
}));

vi.mock('@/hooks/useMediaMTX', () => ({
  useMediaMTX: (o: unknown) => {
    mediamtx(o);
    return { refresh: vi.fn() };
  },
}));

const CAMERA = { id: 'cam-1', name: 'Portaria', stream_url: '' };

vi.mock('@/hooks/useCameras', () => ({
  useCameras: () => ({
    cameras: [CAMERA],
    loading: false,
    updateCamera: vi.fn(),
    fetchCameras: vi.fn(),
  }),
}));

vi.mock('@/hooks/useCameraVault', () => ({
  useCameraVault: () => ({ storeCredentials: vi.fn() }),
}));
vi.mock('@/hooks/useCameraFrameTap', () => ({
  useCameraFrameTap: () => ({ publicar: vi.fn(), ultima: vi.fn() }),
}));
vi.mock('@/hooks/useMLModels', () => ({
  useMLModels: () => ({ loaded: false, loading: false, load: vi.fn(), models: {} }),
  getPoseDetectionModule: vi.fn(),
}));
vi.mock('@/hooks/useFaceAPI', () => ({
  useFaceAPI: () => ({ loaded: false, loading: false, load: vi.fn(), models: {} }),
}));
vi.mock('@/hooks/useVisionDashboard', () => ({
  useVisionDashboard: () => ({ inputs: [], ledger: [], ultimoCicloMs: null }),
}));

import StreamSettingsPage from '../StreamSettingsPage';

function montar() {
  return render(
    <MemoryRouter initialEntries={['/stream-settings?camera=cam-1']}>
      <StreamSettingsPage />
    </MemoryRouter>
  );
}

const campoUrl = () => document.querySelector('input.font-mono') as HTMLInputElement;
const botaoTestar = () =>
  document.querySelector('button[aria-label^="Testar conex"]') as HTMLElement;

async function testar(url: string) {
  montar();
  await waitFor(() => expect(campoUrl()).not.toBeNull());
  fireEvent.change(campoUrl(), { target: { value: url } });
  await act(async () => {
    fireEvent.click(botaoTestar());
  });
}

describe('StreamSettingsPage - teste de stream', () => {
  beforeEach(() => {
    invoke.mockReset();
    mediamtx.mockReset();
    vi.restoreAllMocks();
  });

  it('consulta o MediaMTX uma unica vez (sem polling de 5s na tela de configuracao)', async () => {
    vi.useFakeTimers();
    montar();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(mediamtx).toHaveBeenCalledWith(expect.objectContaining({ autoRefresh: false }));
    vi.useRealTimers();
  });

  it('RTSP passa pela edge e so marca conectado quando ela confirma', async () => {
    invoke.mockResolvedValue({ data: { ok: true }, error: null });
    await testar('rtsp://192.168.1.10:554/live');

    expect(invoke).toHaveBeenCalledWith('validate-rtsp-stream', {
      body: { rtsp_url: 'rtsp://192.168.1.10:554/live' },
    });
    await waitFor(() => expect(document.querySelector('[aria-label="Nao verificado"]')).toBeNull());
  });

  it('RTSP recusado pela edge vira erro, nunca sucesso', async () => {
    invoke.mockResolvedValue({ data: { ok: false, error: 'timeout' }, error: null });
    await testar('rtsp://192.168.1.10:554/live');

    await waitFor(() => expect(document.querySelector('.text-destructive')).not.toBeNull());
    expect(document.querySelector('[aria-label="Nao verificado"]')).toBeNull();
  });

  it('HLS com 404 vira erro', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 404 }));
    await testar('http://midia.local/cam1/index.m3u8');

    await waitFor(() => expect(document.querySelector('.text-destructive')).not.toBeNull());
  });

  it('HLS valido (200 com #EXTM3U) e aceito', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('#EXTM3U\n#EXT-X-VERSION:3\n', { status: 200 })
    );
    await testar('http://midia.local/cam1/index.m3u8');

    await waitFor(() => expect(document.querySelector('.text-destructive')).toBeNull());
    expect(document.querySelector('[aria-label="Nao verificado"]')).toBeNull();
  });

  it('sem conseguir falar com o servidor (CORS) informa desconhecido', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await testar('http://midia.local/cam1/index.m3u8');

    await waitFor(() =>
      expect(document.querySelector('[aria-label="Nao verificado"]')).not.toBeNull()
    );
  });
});
