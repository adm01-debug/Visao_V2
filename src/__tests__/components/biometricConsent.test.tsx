import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const toastError = vi.fn();
vi.mock('sonner', () => ({
  toast: {
    error: (...args: unknown[]) => toastError(...args),
    success: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  },
}));

vi.mock('@/hooks/useStorage', () => ({
  STORAGE_BUCKETS: { PERSON_PHOTOS: 'person-photos' },
  useStorage: () => ({
    upload: vi.fn(),
    remove: vi.fn(),
    error: null,
    progress: 0,
    isUploading: false,
    clearError: vi.fn(),
    extractPathFromUrl: vi.fn(() => null),
    validateFile: vi.fn(() => ({ valid: true, message: 'OK' })),
  }),
}));

vi.mock('@/hooks/useFaceDetection', () => ({
  useFaceDetection: () => ({
    isProcessing: false,
    error: null,
    modelsLoaded: true,
    detectFaces: vi.fn(async () => []),
    validateImageQuality: vi.fn(() => ({ isValid: true, issues: [] })),
    generateEncoding: vi.fn(async () => null),
  }),
}));

vi.mock('@/components/WebcamCapture', () => ({
  WebcamCapture: () => null,
}));

import { PersonFormDialog } from '@/components/people/PersonFormDialog';
import { BIOMETRIC_CONSENT_VERSION, biometricConsentStatus } from '@/hooks/useBiometricConsent';
import type { DbPerson } from '@/components/people/types';

const ENCODING = { encoding: [0.1, 0.2, 0.3] } as unknown as DbPerson['face_encoding'];

function person(overrides: Partial<DbPerson> = {}): DbPerson {
  return {
    id: 'p-1',
    user_id: 'u-1',
    name: 'Maria Souza',
    department: 'Portaria',
    role: 'Recepcionista',
    face_encoding: ENCODING,
    photo_url: 'https://example.test/photo.jpg',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    list_type: 'whitelist',
    notes: null,
    encoding_version: 'v1',
    encoding_migrated_at: null,
    biometric_consent_at: null,
    biometric_consent_term_version: null,
    biometric_consent_revoked_at: null,
    ...overrides,
  };
}

describe('biometricConsentStatus', () => {
  it('assume missing quando o consentimento nunca foi registrado', () => {
    expect(biometricConsentStatus(person())).toBe('missing');
  });

  it('assume granted quando ha data de consentimento', () => {
    expect(biometricConsentStatus(person({ biometric_consent_at: '2026-12-01T10:00:00Z' }))).toBe(
      'granted'
    );
  });

  it('revogacao vence o consentimento anterior', () => {
    expect(
      biometricConsentStatus(
        person({
          biometric_consent_at: '2026-12-01T10:00:00Z',
          biometric_consent_revoked_at: '2026-12-05T10:00:00Z',
        })
      )
    ).toBe('revoked');
  });
});

describe('PersonFormDialog e o consentimento biometrico (N-170)', () => {
  beforeEach(() => {
    toastError.mockClear();
  });

  it('bloqueia salvar quando a pessoa tem template biometrico sem consentimento', async () => {
    const onSave = vi.fn(async () => undefined);
    const user = userEvent.setup();
    render(<PersonFormDialog person={person()} isOpen onClose={vi.fn()} onSave={onSave} />);

    await user.click(screen.getByRole('button', { name: /salvar/i }));

    expect(onSave).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(
      'Registre o consentimento biometrico antes de salvar a foto'
    );
  });

  it('grava o consentimento junto com o cadastro quando o checkbox e marcado', async () => {
    const onSave = vi.fn(async () => undefined);
    const user = userEvent.setup();
    render(<PersonFormDialog person={person()} isOpen onClose={vi.fn()} onSave={onSave} />);

    await user.click(screen.getByLabelText(/Consentimento biometrico/i));
    await user.click(screen.getByRole('button', { name: /salvar/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const payload = onSave.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.biometric_consent_at).toEqual(expect.any(String));
    expect(payload.biometric_consent_term_version).toBe(BIOMETRIC_CONSENT_VERSION);
    expect(payload.biometric_consent_revoked_at).toBeNull();
  });

  it('nao regrava o consentimento de quem ja consentiu', async () => {
    const onSave = vi.fn(async () => undefined);
    const user = userEvent.setup();
    render(
      <PersonFormDialog
        person={person({
          biometric_consent_at: '2026-12-01T10:00:00Z',
          biometric_consent_term_version: BIOMETRIC_CONSENT_VERSION,
        })}
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    await user.click(screen.getByRole('button', { name: /salvar/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const payload = onSave.mock.calls[0][0] as Record<string, unknown>;
    expect(payload).not.toHaveProperty('biometric_consent_at');
  });

  it('reabre o consentimento quando o cadastro anterior foi revogado', async () => {
    const onSave = vi.fn(async () => undefined);
    const user = userEvent.setup();
    render(
      <PersonFormDialog
        person={person({
          biometric_consent_at: '2026-12-01T10:00:00Z',
          biometric_consent_revoked_at: '2026-12-05T10:00:00Z',
        })}
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    expect(screen.getByText(/Consentimento revogado/i)).toBeTruthy();
    await user.click(screen.getByLabelText(/Consentimento biometrico/i));
    await user.click(screen.getByRole('button', { name: /salvar/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const payload = onSave.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.biometric_consent_revoked_at).toBeNull();
    expect(payload.biometric_consent_at).toEqual(expect.any(String));
  });
});
