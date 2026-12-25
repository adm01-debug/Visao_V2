import { describe, it, expect, vi, beforeEach } from 'vitest';

const createSignedUrl = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    storage: {
      from: vi.fn(() => ({ createSignedUrl })),
    },
  },
}));

import {
  extrairCaminhoDaMiniatura,
  assinarUrlDaMiniatura,
  assinarUrlsDaMiniatura,
} from '../cameraThumbnailUrl';

beforeEach(() => {
  createSignedUrl.mockReset();
  createSignedUrl.mockResolvedValue({
    data: {
      signedUrl: 'https://x.supabase.co/storage/v1/object/sign/camera-snapshots/a.jpg?token=t',
    },
    error: null,
  });
});

describe('extrairCaminhoDaMiniatura', () => {
  it('aceita o caminho cru gravado agora', () => {
    expect(extrairCaminhoDaMiniatura('user-1/cam-1/1700000000_a.jpg')).toBe(
      'user-1/cam-1/1700000000_a.jpg'
    );
  });

  it('recupera o caminho de uma URL antiga do bucket privado', () => {
    expect(
      extrairCaminhoDaMiniatura(
        'https://x.supabase.co/storage/v1/object/public/camera-snapshots/user-1/cam-1/a.jpg'
      )
    ).toBe('user-1/cam-1/a.jpg');
  });

  it('mantem imagem externa como esta', () => {
    const externa = 'https://exemplo.com/foto.png';
    expect(extrairCaminhoDaMiniatura(externa)).toBeNull();
    expect(extrairCaminhoDaMiniatura(null)).toBeNull();
  });
});

describe('assinarUrlDaMiniatura', () => {
  it('assina o caminho e devolve a URL assinada', async () => {
    const url = await assinarUrlDaMiniatura('user-1/cam-1/a.jpg');
    expect(createSignedUrl).toHaveBeenCalledWith('user-1/cam-1/a.jpg', expect.any(Number));
    expect(url).toContain('token=t');
  });

  it('devolve a URL externa sem chamar o storage', async () => {
    const externa = 'https://exemplo.com/foto.png';
    expect(await assinarUrlDaMiniatura(externa)).toBe(externa);
    expect(createSignedUrl).not.toHaveBeenCalled();
  });

  it('em falha devolve o valor original em vez de sumir com a imagem', async () => {
    createSignedUrl.mockResolvedValue({ data: null, error: { message: 'forbidden' } });
    expect(await assinarUrlDaMiniatura('user-1/cam-1/a.jpg')).toBe('user-1/cam-1/a.jpg');
  });

  it('assina a lista preservando camera sem miniatura', async () => {
    const lista = [{ thumbnail: 'user-1/cam-1/a.jpg' }, { thumbnail: null }, {}];
    const saida = await assinarUrlsDaMiniatura(lista);
    expect(saida[0].thumbnail).toContain('token=t');
    expect(saida[1].thumbnail).toBeNull();
    expect(saida[2]).toEqual({});
    expect(createSignedUrl).toHaveBeenCalledTimes(1);
  });
});
