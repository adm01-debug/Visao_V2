import { describe, it, expect, vi } from 'vitest';
import { VisaoClient } from './visao-api-client';

function mockFetch(body: unknown = { ok: true }, status = 200) {
  return vi.fn(
    async (_url: string | URL | Request, _init?: RequestInit) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      })
  ) as unknown as typeof fetch;
}

describe('VisaoClient', () => {
  it('envia o token no cabecalho Authorization', async () => {
    const fetchFn = mockFetch({ status: 'ok' });
    const client = new VisaoClient({ token: 'abc', fetchFn });
    await client.health();
    const init = (fetchFn as unknown as { mock: { calls: [string, RequestInit][] } }).mock
      .calls[0][1];
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer abc');
  });

  it('monta query string e omite parametros nulos', async () => {
    const fetchFn = mockFetch({ data: [] });
    const client = new VisaoClient({ token: 't', fetchFn });
    await client.listRecordings({ status: 'ready', page: 2 });
    const url = String((fetchFn as unknown as { mock: { calls: [string][] } }).mock.calls[0][0]);
    expect(url).toContain('/v1/recordings');
    expect(url).toContain('status=ready');
    expect(url).toContain('page=2');
    expect(url).not.toContain('camera_id');
  });

  it('assina a URL de gravacao com TTL', async () => {
    const fetchFn = mockFetch({ url: 'https://x', signed: true });
    const client = new VisaoClient({ token: 't', fetchFn });
    await client.recordingUrl('11111111-1111-1111-1111-111111111111', 900);
    const url = String((fetchFn as unknown as { mock: { calls: [string][] } }).mock.calls[0][0]);
    expect(url).toContain('/v1/recordings/11111111-1111-1111-1111-111111111111/url');
    expect(url).toContain('ttl=900');
  });

  it('usa DELETE para apagar gravacao', async () => {
    const fetchFn = mockFetch({ deleted: true });
    const client = new VisaoClient({ token: 't', fetchFn });
    await client.deleteRecording('abc');
    const init = (fetchFn as unknown as { mock: { calls: [string, RequestInit][] } }).mock
      .calls[0][1];
    expect(init.method).toBe('DELETE');
  });

  it('lanca erro com status quando a resposta falha', async () => {
    const client = new VisaoClient({ token: 't', fetchFn: mockFetch({ error: 'nope' }, 404) });
    await expect(client.getCamera('x')).rejects.toThrow(/404/);
  });

  it('cobre as rotas de analytics', async () => {
    const fetchFn = mockFetch({});
    const client = new VisaoClient({ token: 't', fetchFn });
    await client.analyticsDashboard({ days: 30 });
    await client.analyticsAlerts({ days: 7, group_by: 'hour' });
    await client.analyticsRecognition({ days: 7 });
    const urls = (fetchFn as unknown as { mock: { calls: [string][] } }).mock.calls.map((c) =>
      String(c[0])
    );
    expect(urls[0]).toContain('/v1/analytics/dashboard?days=30');
    expect(urls[1]).toContain('/v1/analytics/alerts?days=7&group_by=hour');
    expect(urls[2]).toContain('/v1/analytics/recognition?days=7');
  });
});
