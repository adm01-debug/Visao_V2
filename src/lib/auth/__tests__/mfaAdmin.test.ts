import { describe, it, expect } from 'vitest';
import { mfaAdminObrigatorio, INICIO_MFA_ADMIN } from '@/lib/auth/mfaAdmin';

describe('mfaAdminObrigatorio', () => {
  it('desligada enquanto a data de inicio esta no futuro', () => {
    expect(mfaAdminObrigatorio(new Date('2026-12-26T00:00:00Z'), '2027-01-15T00:00:00Z')).toBe(
      false
    );
  });

  it('ligada a partir da data de inicio', () => {
    expect(mfaAdminObrigatorio(new Date('2027-01-15T00:00:00Z'), '2027-01-15T00:00:00Z')).toBe(
      true
    );
    expect(mfaAdminObrigatorio(new Date('2027-02-01T00:00:00Z'), '2027-01-15T00:00:00Z')).toBe(
      true
    );
  });

  it('desligada com off, null ou data invalida', () => {
    expect(mfaAdminObrigatorio(new Date('2030-01-01T00:00:00Z'), 'off')).toBe(false);
    expect(mfaAdminObrigatorio(new Date('2030-01-01T00:00:00Z'), null)).toBe(false);
    expect(mfaAdminObrigatorio(new Date('2030-01-01T00:00:00Z'), 'nao-e-data')).toBe(false);
  });

  it('sem parametro, usa a data padrao da decisao D26', () => {
    expect(INICIO_MFA_ADMIN).toBe('2027-01-15T00:00:00Z');
    expect(mfaAdminObrigatorio(new Date('2026-01-01T00:00:00Z'))).toBe(false);
  });
});
