import { describe, it, expect, vi, beforeEach } from 'vitest';

const createSignedUrl = vi.fn();
const from = vi.fn(() => ({ createSignedUrl }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { storage: { from: (...args: unknown[]) => from(...(args as [])) } },
}));

import { extrairCaminhoDaFoto, assinarUrlDaFoto } from '../personPhotoUrl';

const BASE = 'https://x.supabase.co/storage/v1/object';

beforeEach(() => {
  from.mockClear();
  createSignedUrl.mockReset();
  createSignedUrl.mockResolvedValue({
    data: { signedUrl: `${BASE}/sign/person-photos/user-1/a.jpg?token=novo` },
    error: null,
  });
});

describe('extrairCaminhoDaFoto', () => {
  it('aceita o caminho cru gravado agora', () => {
    expect(extrairCaminhoDaFoto('user-1/a.jpg')).toBe('user-1/a.jpg');
  });

  it('recupera o caminho de um endereco antigo, assinado ou nao', () => {
    expect(extrairCaminhoDaFoto(`${BASE}/public/person-photos/user-1/a.jpg`)).toBe('user-1/a.jpg');
    expect(extrairCaminhoDaFoto(`${BASE}/sign/person-photos/user-1/a%20b.jpg?token=t`)).toBe(
      'user-1/a b.jpg'
    );
  });

  it('nao trata como nosso o que vem de outro lugar', () => {
    expect(extrairCaminhoDaFoto('https://exemplo.com/person-photos/a.jpg')).toBeNull();
    expect(extrairCaminhoDaFoto(`${BASE}/public/avatars/user-1/a.jpg`)).toBeNull();
    expect(extrairCaminhoDaFoto('data:image/png;base64,iVBORw0KGgo=')).toBeNull();
    expect(extrairCaminhoDaFoto('blob:https://exemplo.com/1')).toBeNull();
    expect(extrairCaminhoDaFoto('')).toBeNull();
    expect(extrairCaminhoDaFoto(null)).toBeNull();
  });
});

describe('assinarUrlDaFoto', () => {
  it('assina no bucket da foto com validade curta', async () => {
    const url = await assinarUrlDaFoto('user-1/a.jpg');
    expect(from).toHaveBeenCalledWith('person-photos');
    const [path, ttl] = createSignedUrl.mock.calls[0] as [string, number];
    expect(path).toBe('user-1/a.jpg');
    expect(ttl).toBeLessThanOrEqual(300);
    expect(url).toContain('/object/sign/person-photos/');
  });

  it('sem permissao devolve null, nunca o endereco que nao abre', async () => {
    createSignedUrl.mockResolvedValue({ data: null, error: { message: 'Object not found' } });
    expect(await assinarUrlDaFoto('user-1/a.jpg')).toBeNull();
    expect(await assinarUrlDaFoto(`${BASE}/public/person-photos/user-1/a.jpg`)).toBeNull();
  });

  it('imagem externa passa direto, sem pedido de assinatura', async () => {
    expect(await assinarUrlDaFoto('https://exemplo.com/a.jpg')).toBe('https://exemplo.com/a.jpg');
    expect(await assinarUrlDaFoto(null)).toBeNull();
    expect(createSignedUrl).not.toHaveBeenCalled();
  });
});
