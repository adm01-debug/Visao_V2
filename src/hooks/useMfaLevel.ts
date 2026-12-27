import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface MfaLevel {
  /** Nivel atual da sessao: aal1 (so senha) ou aal2 (senha + codigo). */
  currentLevel: 'aal1' | 'aal2' | null;
  /** A conta tem fator verificado? Se true e currentLevel for aal1, falta o codigo. */
  temFator: boolean;
  loading: boolean;
}

/** Le o nivel de garantia da sessao (MFA) e se a conta tem fator cadastrado. */
export function useMfaLevel(): MfaLevel {
  const { user } = useAuth();
  const [estado, setEstado] = useState<MfaLevel>({
    currentLevel: null,
    temFator: false,
    loading: true,
  });

  useEffect(() => {
    let ativo = true;
    if (!user) {
      setEstado({ currentLevel: null, temFator: false, loading: false });
      return;
    }
    (async () => {
      const [{ data: nivel }, { data: fatores }] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
      ]);
      if (!ativo) return;
      setEstado({
        currentLevel: (nivel?.currentLevel as 'aal1' | 'aal2' | null) ?? null,
        temFator: (fatores?.totp ?? []).some((f) => f.status === 'verified'),
        loading: false,
      });
    })();
    return () => {
      ativo = false;
    };
  }, [user]);

  return estado;
}
