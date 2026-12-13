import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { parseIdleTimeoutMinutes } from '@/lib/auth/sessionIdle';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  /** `'idle'` registra que a saída veio da regra de inatividade, para avisar uma vez. */
  signOut: (reason?: 'manual' | 'idle') => Promise<void>;
  /** Minutos de inatividade tolerados (`VITE_SESSION_TIMEOUT`); 0 desliga a regra. */
  idleTimeoutMinutes: number;
  /** Momento da saída por inatividade, lido por `SessionIdleGuard`. */
  idleExpiredAt: number | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = React.forwardRef<HTMLDivElement, { children: ReactNode }>(
  function AuthProvider({ children }, _ref) {
    const [user, setUser] = useState<User | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);
    const [idleExpiredAt, setIdleExpiredAt] = useState<number | null>(null);
    const idleTimeoutMinutes = parseIdleTimeoutMinutes(
      import.meta.env.VITE_SESSION_TIMEOUT as string | undefined
    );

    useEffect(() => {
      // Set up auth state listener FIRST
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        // Um novo login limpa a marca da saída anterior por inatividade.
        if (session?.user) setIdleExpiredAt(null);
        setLoading(false);
      });

      // THEN check for existing session
      supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      });

      return () => subscription.unsubscribe();
    }, []);

    const signUp = async (email: string, password: string, fullName?: string) => {
      const redirectUrl = `${window.location.origin}/`;

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: fullName,
          },
        },
      });

      return { error: error as Error | null };
    };

    const signIn = async (email: string, password: string) => {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      return { error: error as Error | null };
    };

    const signOut = async (reason?: 'manual' | 'idle') => {
      if (reason === 'idle') setIdleExpiredAt(Date.now());
      await supabase.auth.signOut();
    };
    return (
      <AuthContext.Provider
        value={{
          user,
          session,
          loading,
          signUp,
          signIn,
          signOut,
          idleTimeoutMinutes,
          idleExpiredAt,
        }}
      >
        {children}
      </AuthContext.Provider>
    );
  }
);

AuthProvider.displayName = 'AuthProvider';

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
