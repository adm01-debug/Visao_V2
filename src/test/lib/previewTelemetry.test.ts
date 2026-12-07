import { describe, it, expect, vi, beforeEach } from 'vitest';
import { logPreviewEvent, __resetPreviewTelemetryCache } from '@/lib/previewTelemetry';

const insertMock = vi.fn(async () => ({ error: null }));
const getUserMock = vi.fn(async () => ({ data: { user: { id: 'user-1' } } }));
const onAuthStateChangeMock = vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getUser: () => getUserMock(),
      onAuthStateChange: (cb: () => void) => onAuthStateChangeMock(cb),
    },
    from: () => ({ insert: (payload: unknown) => insertMock(payload as never) }),
  },
}));

vi.mock('@/lib/browserInfo', () => ({
  detectBrowser: () => ({
    browser: 'Chrome',
    browserVersion: '120',
    os: 'Linux',
    networkType: 'wifi',
  }),
  resolutionBucket: () => '1080p',
}));

describe('logPreviewEvent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    __resetPreviewTelemetryCache();
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } });
  });

  it('grava o evento com user_id, camera e classificacoes do navegador', async () => {
    await logPreviewEvent({ eventType: 'started', cameraId: 'cam-1', protocol: 'hls' } as never);

    expect(insertMock).toHaveBeenCalledTimes(1);
    const payload = insertMock.mock.calls[0]?.[0] as unknown as Record<string, unknown>;
    expect(payload.user_id).toBe('user-1');
    expect(payload.camera_id).toBe('cam-1');
    expect(payload.event_type).toBe('started');
    expect(payload.browser).toBe('Chrome');
    expect(payload.resolution).toBe('1080p');
  });

  it('nao instrumenta usuario anonimo', async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });
    await logPreviewEvent({ eventType: 'failed', errorCode: 'NETWORK_ERROR' });
    expect(insertMock).not.toHaveBeenCalled();
  });

  it('nunca lanca quando o insert falha', async () => {
    insertMock.mockResolvedValueOnce({ error: { message: 'boom' } } as never);
    await expect(logPreviewEvent({ eventType: 'stopped' })).resolves.toBeUndefined();
  });

  it('invalida o cache de user_id quando a sessao muda', async () => {
    await logPreviewEvent({ eventType: 'started' });
    await logPreviewEvent({ eventType: 'stopped' });
    expect(getUserMock).toHaveBeenCalledTimes(1);

    getUserMock.mockResolvedValue({ data: { user: { id: 'user-2' } } });
    const chamadas = onAuthStateChangeMock.mock.calls as unknown as Array<[() => void]>;
    expect(chamadas.length).toBeGreaterThan(0);
    chamadas[0]![0]();
    await logPreviewEvent({ eventType: 'started' });

    expect(getUserMock).toHaveBeenCalledTimes(2);
    const payloads = insertMock.mock.calls as unknown as Array<[Record<string, unknown>]>;
    expect(payloads[payloads.length - 1]![0].user_id).toBe('user-2');
  });
});
