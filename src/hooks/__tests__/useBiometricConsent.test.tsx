import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

const { toastSuccess, toastError, updateMock, eqMock } = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  updateMock: vi.fn(),
  eqMock: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: { success: toastSuccess, error: toastError },
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ update: updateMock }) },
}));

import {
  BIOMETRIC_CONSENT_VERSION,
  biometricConsentStatus,
  useBiometricConsent,
} from '@/hooks/useBiometricConsent';

beforeEach(() => {
  vi.clearAllMocks();
  eqMock.mockReturnValue(Promise.resolve({ error: null }));
  updateMock.mockReturnValue({ eq: eqMock });
});

describe('biometricConsentStatus (LGPD art. 11)', () => {
  it('trata pessoa ausente como sem consentimento', () => {
    expect(biometricConsentStatus(null)).toBe('missing');
  });

  it('revogacao prevalece sobre consentimento anterior', () => {
    expect(
      biometricConsentStatus({
        biometric_consent_at: '2026-12-01T10:00:00Z',
        biometric_consent_revoked_at: '2026-12-05T10:00:00Z',
        face_encoding: null,
      })
    ).toBe('revoked');
  });

  it('carimbo de consentimento sem revogacao e granted', () => {
    expect(
      biometricConsentStatus({
        biometric_consent_at: '2026-12-01T10:00:00Z',
        biometric_consent_revoked_at: null,
        face_encoding: null,
      })
    ).toBe('granted');
  });

  it('sem carimbo e sem revogacao e missing', () => {
    expect(
      biometricConsentStatus({
        biometric_consent_at: null,
        biometric_consent_revoked_at: null,
        face_encoding: null,
      })
    ).toBe('missing');
  });
});

describe('useBiometricConsent', () => {
  it('grant grava carimbo, versao do termo e limpa a revogacao', async () => {
    const { result } = renderHook(() => useBiometricConsent());

    await act(async () => {
      await result.current.grant('p1');
    });

    expect(updateMock).toHaveBeenCalledWith({
      biometric_consent_at: expect.any(String),
      biometric_consent_term_version: BIOMETRIC_CONSENT_VERSION,
      biometric_consent_revoked_at: null,
    });
    expect(eqMock).toHaveBeenCalledWith('id', 'p1');
    expect(toastSuccess).toHaveBeenCalled();
    expect(result.current.saving).toBe(false);
  });

  it('grant devolve false e avisa quando o banco recusa', async () => {
    eqMock.mockReturnValue(Promise.resolve({ error: { message: 'rls' } }));
    const { result } = renderHook(() => useBiometricConsent());

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.grant('p1');
    });

    expect(ok).toBe(false);
    expect(toastError).toHaveBeenCalled();
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it('revoke apaga o template biometrico junto com o carimbo', async () => {
    const { result } = renderHook(() => useBiometricConsent());

    await act(async () => {
      await result.current.revoke('p1');
    });

    const payload = updateMock.mock.calls[0][0];
    expect(payload.biometric_consent_revoked_at).toEqual(expect.any(String));
    expect(payload.face_encoding).toBeNull();
    expect(payload.encoding_version).toBe('revoked');
    expect(eqMock).toHaveBeenCalledWith('id', 'p1');
  });

  it('revoke devolve false quando o banco recusa', async () => {
    eqMock.mockReturnValue(Promise.resolve({ error: { message: 'rls' } }));
    const { result } = renderHook(() => useBiometricConsent());

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.revoke('p1');
    });

    expect(ok).toBe(false);
    expect(toastError).toHaveBeenCalled();
  });

  it('volta saving para false depois de cada operacao', async () => {
    const { result } = renderHook(() => useBiometricConsent());

    expect(result.current.saving).toBe(false);
    await act(async () => {
      await result.current.grant('p1');
    });
    await waitFor(() => expect(result.current.saving).toBe(false));
  });
});
