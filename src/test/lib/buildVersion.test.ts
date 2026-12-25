import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() },
}));

import { checkVersion, forceBundleRefresh } from '@/lib/buildVersion';

const replace = vi.fn();
const reload = vi.fn();

function resposta(body: unknown) {
  return { ok: true, json: async () => body } as unknown as Response;
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
  sessionStorage.clear();
  replace.mockReset();
  reload.mockReset();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: {
      href: 'https://visao.example/dashboard',
      searchParams: new URLSearchParams(),
      replace,
      reload,
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('checkVersion', () => {
  it('buildId "unknown" nao recarrega a aba', async () => {
    vi.mocked(fetch).mockResolvedValue(resposta({ buildId: 'unknown' }));
    await checkVersion();
    expect(replace).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('resposta sem buildId nao recarrega', async () => {
    vi.mocked(fetch).mockResolvedValue(resposta({}));
    await checkVersion();
    expect(replace).not.toHaveBeenCalled();
  });

  it('buildId diferente recarrega uma vez so por aba', async () => {
    vi.mocked(fetch).mockResolvedValue(resposta({ buildId: 'abcdef123456' }));
    await checkVersion();
    await checkVersion();
    expect(replace).toHaveBeenCalledTimes(1);
  });
});

describe('forceBundleRefresh', () => {
  it('nao faz nada sem window', async () => {
    const original = globalThis.window;
    // @ts-expect-error simulando ambiente sem window (SSR)
    delete globalThis.window;
    await expect(forceBundleRefresh('teste')).resolves.toBeUndefined();
    globalThis.window = original;
  });
});
