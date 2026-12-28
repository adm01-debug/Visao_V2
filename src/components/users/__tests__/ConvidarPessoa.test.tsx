import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const invoke = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: (...a: unknown[]) => invoke(...a) } },
}));

import { ConvidarPessoa } from '../ConvidarPessoa';

const papeis = {
  admin: 'Administrador',
  manager: 'Gerente',
  operator: 'Operador',
  viewer: 'Visualizador',
};

async function preencheEEnvia() {
  const user = userEvent.setup();
  const onConvidada = vi.fn();
  render(<ConvidarPessoa papeis={papeis} onConvidada={onConvidada} />);
  await user.click(screen.getByRole('button', { name: 'Convidar pessoa' }));
  await user.type(screen.getByLabelText('Nome'), 'Ana');
  await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
  await user.click(screen.getByRole('button', { name: 'Gerar convite' }));
  return { user, onConvidada };
}

describe('ConvidarPessoa', () => {
  beforeEach(() => invoke.mockReset());

  it('cria como visualizador por padrão, mostra o link e copia', async () => {
    invoke.mockResolvedValue({ data: { link: 'https://app/x#convite=abc' }, error: null });
    const { user, onConvidada } = await preencheEEnvia();

    expect(invoke).toHaveBeenCalledWith('admin-users', {
      method: 'POST',
      body: { action: 'invite', email: 'ana@exemplo.com', full_name: 'Ana', role: 'viewer' },
    });
    expect(await screen.findByLabelText('Link do convite')).toHaveValue(
      'https://app/x#convite=abc'
    );
    expect(onConvidada).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Copiar link' }));
    expect(await screen.findByText('Copiado')).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe('https://app/x#convite=abc');
  });

  it('mostra o motivo que veio do servidor e não mostra link', async () => {
    invoke.mockResolvedValue({
      data: null,
      error: Object.assign(new Error('non-2xx'), {
        context: new Response(JSON.stringify({ error: 'Essa pessoa já tem conta.' })),
      }),
    });
    const { onConvidada } = await preencheEEnvia();
    expect(await screen.findByText('Essa pessoa já tem conta.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Link do convite')).toBeNull();
    expect(onConvidada).not.toHaveBeenCalled();
  });
});
