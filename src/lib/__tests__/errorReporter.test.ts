import { afterEach, describe, expect, it, vi } from 'vitest';

const insert = vi.hoisted(() => vi.fn());
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: { id: 'u-1' } } }) },
    from: () => ({ insert }),
  },
}));

import { errorReporter } from '../errorReporter';

describe('errorReporter', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('grava a página do erro sem o que vem depois de ? ou #', async () => {
    insert.mockResolvedValue({ error: null });
    window.history.replaceState(null, '', '/reset-password?origem=x#convite=segredo123');
    errorReporter.captureGlobalError(new Error('falhou'));
    await errorReporter.flush();

    expect(insert).toHaveBeenCalledTimes(1);
    const linhas = insert.mock.calls[0]?.[0];
    expect(linhas[0].rpc_name).toBe(`${window.location.origin}/reset-password`);
    expect(JSON.stringify(linhas)).not.toMatch(/segredo123|origem/);
  });
});
