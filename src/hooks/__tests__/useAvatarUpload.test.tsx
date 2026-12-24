import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

const {
  toastSuccess,
  toastError,
  uploadMock,
  fromMock,
  updateMock,
  eqMock,
  reassinarMock,
  validateMock,
  authState,
} = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  uploadMock: vi.fn(),
  fromMock: vi.fn(),
  updateMock: vi.fn(),
  eqMock: vi.fn(),
  reassinarMock: vi.fn(),
  validateMock: vi.fn(),
  authState: { user: { id: 'user-1' } as { id: string } | null },
}));

vi.mock('sonner', () => ({ toast: { success: toastSuccess, error: toastError } }));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: authState.user }),
}));

vi.mock('@/lib/file-validation', () => ({
  validateFileSignature: validateMock,
}));

vi.mock('@/lib/avatarUrl', () => ({
  reassinarUrlDoAvatar: reassinarMock,
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    storage: { from: () => ({ upload: uploadMock }) },
    from: fromMock,
  },
}));

import { useAvatarUpload } from '@/hooks/useAvatarUpload';

function fileOf(name: string, size: number, type = 'image/png'): File {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

beforeEach(() => {
  vi.clearAllMocks();
  authState.user = { id: 'user-1' };
  validateMock.mockResolvedValue(true);
  uploadMock.mockResolvedValue({ error: null });
  reassinarMock.mockResolvedValue('https://signed/avatar.png');
  eqMock.mockResolvedValue({ error: null });
  updateMock.mockReturnValue({ eq: eqMock });
  fromMock.mockReturnValue({ update: updateMock });
});

describe('useAvatarUpload', () => {
  it('recusa arquivo acima de 5MB sem subir nada', async () => {
    const { result } = renderHook(() => useAvatarUpload());

    await act(async () => {
      await result.current.uploadAvatar(fileOf('big.png', 5 * 1024 * 1024 + 1));
    });

    expect(toastError).toHaveBeenCalled();
    expect(uploadMock).not.toHaveBeenCalled();
    expect(fromMock).not.toHaveBeenCalled();
    expect(result.current.uploading).toBe(false);
  });

  it('aceita arquivo exatamente no limite de 5MB', async () => {
    const { result } = renderHook(() => useAvatarUpload());

    await act(async () => {
      await result.current.uploadAvatar(fileOf('ok.png', 5 * 1024 * 1024));
    });

    expect(uploadMock).toHaveBeenCalled();
  });

  it('recusa arquivo com assinatura invalida sem subir nada', async () => {
    validateMock.mockResolvedValue(false);
    const { result } = renderHook(() => useAvatarUpload());

    await act(async () => {
      await result.current.uploadAvatar(fileOf('fake.png', 1024));
    });

    expect(uploadMock).not.toHaveBeenCalled();
    expect(fromMock).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalled();
  });

  it('sobe no caminho do usuario com upsert e grava a URL assinada no perfil', async () => {
    const { result } = renderHook(() => useAvatarUpload());

    await act(async () => {
      await result.current.uploadAvatar(fileOf('foto.jpg', 2048, 'image/jpeg'));
    });

    expect(uploadMock).toHaveBeenCalledWith('user-1/avatar.jpg', expect.any(File), {
      upsert: true,
    });
    expect(reassinarMock).toHaveBeenCalledWith('user-1/avatar.jpg');
    expect(updateMock).toHaveBeenCalledWith({
      avatar_url: 'https://signed/avatar.png',
      updated_at: expect.any(String),
    });
    expect(eqMock).toHaveBeenCalledWith('user_id', 'user-1');
    expect(result.current.avatarUrl).toBe('https://signed/avatar.png');
    expect(toastSuccess).toHaveBeenCalled();
  });

  it('grava a URL assinada, nunca a publica do bucket privado', async () => {
    reassinarMock.mockResolvedValue('https://privado/signed?token=abc');
    const { result } = renderHook(() => useAvatarUpload());

    await act(async () => {
      await result.current.uploadAvatar(fileOf('a.png', 512));
    });

    const payload = updateMock.mock.calls[0][0];
    expect(payload.avatar_url).toBe('https://privado/signed?token=abc');
  });

  it('avisa e nao grava o perfil quando o upload falha', async () => {
    uploadMock.mockResolvedValue({ error: { message: 'boom' } });
    const { result } = renderHook(() => useAvatarUpload());

    await act(async () => {
      await result.current.uploadAvatar(fileOf('a.png', 512));
    });

    expect(toastError).toHaveBeenCalled();
    expect(fromMock).not.toHaveBeenCalled();
    expect(result.current.avatarUrl).toBeNull();
    expect(result.current.uploading).toBe(false);
  });

  it('nao faz nada sem usuario logado', async () => {
    authState.user = null;
    const { result } = renderHook(() => useAvatarUpload());

    await act(async () => {
      await result.current.uploadAvatar(fileOf('a.png', 512));
      await result.current.removeAvatar();
    });

    expect(validateMock).not.toHaveBeenCalled();
    expect(uploadMock).not.toHaveBeenCalled();
    expect(fromMock).not.toHaveBeenCalled();
  });

  it('remove limpa avatar_url do perfil e o estado local', async () => {
    const { result } = renderHook(() => useAvatarUpload());

    await act(async () => {
      await result.current.removeAvatar();
    });

    expect(updateMock).toHaveBeenCalledWith({
      avatar_url: null,
      updated_at: expect.any(String),
    });
    expect(eqMock).toHaveBeenCalledWith('user_id', 'user-1');
    expect(result.current.avatarUrl).toBeNull();
    expect(toastSuccess).toHaveBeenCalled();
    await waitFor(() => expect(result.current.uploading).toBe(false));
  });

  it('expoe setAvatarUrl para hidratar a tela com o avatar atual', () => {
    const { result } = renderHook(() => useAvatarUpload());

    act(() => {
      result.current.setAvatarUrl('https://signed/existente.png');
    });

    expect(result.current.avatarUrl).toBe('https://signed/existente.png');
  });
});
