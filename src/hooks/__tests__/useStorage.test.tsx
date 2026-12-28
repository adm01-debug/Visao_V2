import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const upload = vi.fn();
const getPublicUrl = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { storage: { from: () => ({ upload, getPublicUrl }) } },
}));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'user-1' } }) }));
vi.mock('@/lib/imageOptimization', () => ({ optimizeImage: async (f: File) => f }));

import { useStorage, STORAGE_BUCKETS } from '../useStorage';

beforeEach(() => {
  upload.mockReset();
  upload.mockImplementation(async (path: string) => ({ data: { path }, error: null }));
  getPublicUrl.mockReset();
});

describe('useStorage', () => {
  it('upload devolve so o caminho, na pasta do usuario, sem endereco fixo', async () => {
    const { result } = renderHook(() => useStorage());
    const file = new File(['x'], 'rosto.jpg', { type: 'image/jpeg' });
    let saida: Awaited<ReturnType<typeof result.current.upload>> = null;
    await act(async () => {
      saida = await result.current.upload(file, { bucket: STORAGE_BUCKETS.PERSON_PHOTOS });
    });
    expect(saida).toMatchObject({ path: expect.stringMatching(/^user-1\/.+\.jpg$/) });
    expect(saida).not.toHaveProperty('url');
    expect(getPublicUrl).not.toHaveBeenCalled();
  });

  it('acha o arquivo antigo a trocar pelo caminho cru e pelo endereco', () => {
    const { result } = renderHook(() => useStorage());
    const extrair = (v: string) => result.current.extractPathFromUrl('person-photos', v);
    expect(extrair('user-1/a.jpg')).toBe('user-1/a.jpg');
    expect(
      extrair('https://x.supabase.co/storage/v1/object/public/person-photos/user-1/a.jpg')
    ).toBe('user-1/a.jpg');
    expect(
      extrair('https://x.supabase.co/storage/v1/object/sign/person-photos/user-1/a.jpg?token=t')
    ).toBe('user-1/a.jpg');
    expect(extrair('https://exemplo.com/a.jpg')).toBeNull();
    expect(extrair('')).toBeNull();
  });
});
