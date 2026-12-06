import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';

const inserir = vi.fn();
let usuarioAtual: { id: string } | null = { id: 'user-1' };

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: usuarioAtual }),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({ insert: (v: unknown) => inserir(v) }),
  },
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { FeedbackWidget } from '@/components/FeedbackWidget';

describe('FeedbackWidget', () => {
  beforeEach(() => {
    inserir.mockReset();
    inserir.mockResolvedValue({ error: null });
    usuarioAtual = { id: 'user-1' };
  });

  it('nao aparece para visitante sem conta', () => {
    usuarioAtual = null;
    render(<FeedbackWidget />);
    expect(screen.queryByLabelText('Abrir formulário de feedback')).toBeNull();
  });

  it('abre o formulario e grava o feedback com tipo, texto e avaliacao', async () => {
    render(<FeedbackWidget />);
    fireEvent.click(screen.getByLabelText('Abrir formulário de feedback'));

    fireEvent.click(screen.getByText('Sugestão'));
    fireEvent.change(screen.getByLabelText('Mensagem'), {
      target: { value: '  filtro por bairro  ' },
    });
    fireEvent.click(screen.getByLabelText('Gostei'));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /enviar/i }));
    });

    expect(inserir).toHaveBeenCalledTimes(1);
    expect(inserir.mock.calls[0][0]).toMatchObject({
      user_id: 'user-1',
      kind: 'feature',
      message: 'filtro por bairro',
      rating: 1,
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('desliga a avaliacao ao clicar de novo no mesmo botao', async () => {
    render(<FeedbackWidget />);
    fireEvent.click(screen.getByLabelText('Abrir formulário de feedback'));
    fireEvent.change(screen.getByLabelText('Mensagem'), { target: { value: 'teste' } });
    fireEvent.click(screen.getByLabelText('Não gostei'));
    fireEvent.click(screen.getByLabelText('Não gostei'));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /enviar/i }));
    });

    expect(inserir.mock.calls[0][0]).toMatchObject({ rating: null });
  });

  it('mantem o rascunho e mostra o erro quando o banco recusa', async () => {
    inserir.mockResolvedValue({ error: { message: 'permissao negada' } });
    render(<FeedbackWidget />);
    fireEvent.click(screen.getByLabelText('Abrir formulário de feedback'));
    fireEvent.change(screen.getByLabelText('Mensagem'), { target: { value: 'algo quebrou' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /enviar/i }));
    });

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('permissao negada')
    );
    expect((screen.getByLabelText('Mensagem') as HTMLTextAreaElement).value).toBe('algo quebrou');
  });

  it('bloqueia o envio com mensagem vazia', () => {
    render(<FeedbackWidget />);
    fireEvent.click(screen.getByLabelText('Abrir formulário de feedback'));
    expect((screen.getByRole('button', { name: /enviar/i }) as HTMLButtonElement).disabled).toBe(
      true
    );
  });
});
