import { useCallback, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export type FeedbackKind = 'bug' | 'feature' | 'other';

export interface FeedbackDraft {
  kind: FeedbackKind;
  message: string;
  /** 1 = gostei, -1 = não gostei, ausente = sem avaliação. */
  rating?: number;
}

export const FEEDBACK_MAX_LENGTH = 2000;

export function limitarMensagem(texto: string): string {
  return texto.slice(0, FEEDBACK_MAX_LENGTH);
}

export function mensagemValida(texto: string): boolean {
  return texto.trim().length > 0 && texto.length <= FEEDBACK_MAX_LENGTH;
}

export function normalizarAvaliacao(rating: number | null | undefined): -1 | 1 | undefined {
  if (rating === 1 || rating === -1) return rating;
  return undefined;
}

/** O PostgrestError é um objeto simples (não herda de Error). */
function mensagemDeErro(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === 'object' && 'message' in err) {
    const { message } = err as { message?: unknown };
    if (typeof message === 'string' && message.trim()) return message;
  }
  return 'Não foi possível enviar o feedback.';
}

export function useSubmitFeedback() {
  const { user } = useAuth();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const enviar = useCallback(
    async (draft: FeedbackDraft): Promise<boolean> => {
      if (!user) {
        setErro('Entre na sua conta para enviar feedback.');
        return false;
      }
      if (!mensagemValida(draft.message)) {
        setErro(`Escreva uma mensagem de até ${FEEDBACK_MAX_LENGTH} caracteres.`);
        return false;
      }

      setEnviando(true);
      setErro(null);
      try {
        const { error } = await supabase.from('user_feedback').insert({
          user_id: user.id,
          kind: draft.kind,
          message: draft.message.trim(),
          rating: normalizarAvaliacao(draft.rating) ?? null,
          page_path: typeof window === 'undefined' ? null : window.location.pathname,
          user_agent: typeof navigator === 'undefined' ? null : navigator.userAgent.slice(0, 500),
        });
        if (error) throw error;
        return true;
      } catch (err) {
        setErro(mensagemDeErro(err));
        return false;
      } finally {
        setEnviando(false);
      }
    },
    [user]
  );

  return { enviar, enviando, erro, limparErro: () => setErro(null) };
}
