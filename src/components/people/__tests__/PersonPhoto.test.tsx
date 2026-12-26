import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const createSignedUrl = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { storage: { from: () => ({ createSignedUrl }) } },
}));

import { PersonPhotoImg } from '../PersonPhoto';

const assinado = (path: string) => `https://x.supabase.co/sign/person-photos/${path}?token=t`;

beforeEach(() => {
  createSignedUrl.mockReset();
  createSignedUrl.mockImplementation(async (path: string) => ({
    data: { signedUrl: assinado(path) },
    error: null,
  }));
});

const foto = (photo: string | null) => (
  <PersonPhotoImg photo={photo} alt="Ana" fallback={<span>sem foto</span>} />
);

describe('PersonPhotoImg', () => {
  it('mostra o fallback ate ter o link e depois a foto por link assinado', async () => {
    render(foto('user-1/a.jpg'));
    expect(screen.getByText('sem foto')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByAltText('Ana')).toHaveAttribute('src', assinado('user-1/a.jpg'))
    );
  });

  it('sem permissao continua no fallback', async () => {
    createSignedUrl.mockResolvedValue({ data: null, error: { message: 'Object not found' } });
    render(foto('user-2/b.jpg'));
    await waitFor(() => expect(createSignedUrl).toHaveBeenCalled());
    expect(screen.getByText('sem foto')).toBeInTheDocument();
    expect(screen.queryByAltText('Ana')).toBeNull();
  });

  it('falha de rede nao quebra a tela', async () => {
    createSignedUrl.mockRejectedValue(new Error('rede'));
    render(foto('user-1/a.jpg'));
    await waitFor(() => expect(createSignedUrl).toHaveBeenCalled());
    expect(screen.getByText('sem foto')).toBeInTheDocument();
  });

  it('ao trocar de pessoa nunca mostra a foto da anterior', async () => {
    const { rerender } = render(foto('user-1/a.jpg'));
    await screen.findByAltText('Ana');
    createSignedUrl.mockImplementation(() => new Promise(() => {}));
    rerender(foto('user-1/b.jpg'));
    expect(screen.queryByAltText('Ana')).toBeNull();
    expect(screen.getByText('sem foto')).toBeInTheDocument();
  });

  it('previa local aparece na hora, sem assinar', () => {
    render(foto('data:image/png;base64,iVBORw0KGgo='));
    expect(screen.getByAltText('Ana')).toHaveAttribute('src', 'data:image/png;base64,iVBORw0KGgo=');
    expect(createSignedUrl).not.toHaveBeenCalled();
  });
});
