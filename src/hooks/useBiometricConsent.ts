import { useCallback, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { DbPerson } from '@/components/people/types';

/**
 * N-170 (LGPD art. 11): o template biometrico (`face_encoding`) so pode ser
 * coletado com consentimento registrado. A versao abaixo vai para
 * `registered_persons.biometric_consent_term_version`; subir a versao quando o
 * texto do termo mudar para que o historico mostre qual redacao foi aceita.
 */
export const BIOMETRIC_CONSENT_VERSION = '2026-12-12';

export const BIOMETRIC_CONSENT_TERM =
  'Autorizo a coleta e o armazenamento do meu template biometrico facial para ' +
  'reconhecimento neste sistema. Sei que posso revogar este consentimento a ' +
  'qualquer momento, e que a revogacao apaga o template e desliga o meu ' +
  'reconhecimento (LGPD art. 8, par. 5).';

export type BiometricConsentStatus = 'granted' | 'revoked' | 'missing';

export function biometricConsentStatus(
  person: Pick<
    DbPerson,
    'biometric_consent_at' | 'biometric_consent_revoked_at' | 'face_encoding'
  > | null
): BiometricConsentStatus {
  if (!person) return 'missing';
  if (person.biometric_consent_revoked_at) return 'revoked';
  if (person.biometric_consent_at) return 'granted';
  return 'missing';
}

/**
 * `face_encoding` e `Json` no banco; a revogacao precisa apagar o template
 * junto com o carimbo, e nao apenas marcar a data.
 */
export function useBiometricConsent() {
  const [saving, setSaving] = useState(false);

  const revoke = useCallback(async (personId: string, personName?: string) => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('registered_persons')
        .update({
          biometric_consent_revoked_at: new Date().toISOString(),
          face_encoding: null,
          encoding_version: 'revoked',
        })
        .eq('id', personId);
      if (error) throw error;
      toast.success(
        personName
          ? `Consentimento de ${personName} revogado e template biometrico apagado`
          : 'Consentimento revogado e template biometrico apagado'
      );
      return true;
    } catch {
      toast.error('Nao foi possivel revogar o consentimento');
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const grant = useCallback(async (personId: string) => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('registered_persons')
        .update({
          biometric_consent_at: new Date().toISOString(),
          biometric_consent_term_version: BIOMETRIC_CONSENT_VERSION,
          biometric_consent_revoked_at: null,
        })
        .eq('id', personId);
      if (error) throw error;
      toast.success('Consentimento biometrico registrado');
      return true;
    } catch {
      toast.error('Nao foi possivel registrar o consentimento');
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  return { saving, grant, revoke };
}
