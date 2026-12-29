import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const h = vi.hoisted(() => ({ invoke: vi.fn(), toast: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: (...a: unknown[]) => h.invoke(...a) } },
}));
vi.mock('@/hooks/use-toast', () => ({ toast: (...a: unknown[]) => h.toast(...a) }));

import { ReativarConta } from '@/components/users/ReativarConta';

describe('ReativarConta', () => {
  beforeEach(() => vi.clearAllMocks());

  it('pede a reativação e avisa a lista', async () => {
    h.invoke.mockResolvedValue({ data: { success: true }, error: null });
    const onReativada = vi.fn();
    render(<ReativarConta userId="u1" email="ana@empresa.com" onReativada={onReativada} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Reativar a conta de ana@empresa.com' })
    );
    await waitFor(() => expect(onReativada).toHaveBeenCalledTimes(1));
    expect(h.invoke).toHaveBeenCalledWith('admin-users', {
      method: 'POST',
      body: { action: 'unblock', user_id: 'u1' },
    });
  });

  it('mostra o motivo da recusa e não mexe na lista', async () => {
    h.invoke.mockResolvedValue({
      error: {
        message: 'Edge function returned a non-2xx status code',
        context: { json: async () => ({ error: 'Essa conta já está ativa.' }) },
      },
    });
    const onReativada = vi.fn();
    render(<ReativarConta userId="u1" email="ana@empresa.com" onReativada={onReativada} />);
    await userEvent.click(screen.getByRole('button'));
    await waitFor(() =>
      expect(h.toast).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'Essa conta já está ativa.' })
      )
    );
    expect(onReativada).not.toHaveBeenCalled();
  });
});
