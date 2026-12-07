import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageSquare, Send, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type Tipo = 'bug' | 'feature' | 'other';

const TIPOS: Array<{ valor: Tipo; rotulo: string }> = [
  { valor: 'bug', rotulo: 'Problema' },
  { valor: 'feature', rotulo: 'Sugestão' },
  { valor: 'other', rotulo: 'Outro' },
];

/**
 * N-242 — feedback do usuário sobre o próprio sistema.
 *
 * Recupera o componente removido em c171dbb33 (que nunca teve onde gravar) e
 * liga ao banco: grava em `app_feedback`, com a página de origem e o
 * user-agent, para o admin triagem em `/admin/feedback`.
 */
export function FeedbackWidget() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [aberto, setAberto] = useState(false);
  const [tipo, setTipo] = useState<Tipo>('other');
  const [mensagem, setMensagem] = useState('');
  const [nota, setNota] = useState<1 | -1 | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (!user) return null;

  const enviar = async () => {
    const texto = mensagem.trim();
    if (!texto) return;
    setEnviando(true);
    setErro(null);

    const { error } = await supabase.from('app_feedback').insert({
      user_id: user.id,
      tipo,
      mensagem: texto,
      nota,
      pagina: pathname,
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    });

    setEnviando(false);

    if (error) {
      setErro('Não foi possível enviar. Tente novamente em instantes.');
      return;
    }

    setMensagem('');
    setNota(null);
    setTipo('other');
    setAberto(false);
    toast.success('Feedback enviado. Obrigado!');
  };

  return (
    <>
      <Button
        type="button"
        onClick={() => setAberto(true)}
        aria-label="Enviar feedback"
        className={cn(
          'fixed bottom-20 right-4 z-40 h-12 w-12 rounded-full p-0 shadow-lg md:bottom-6',
          'transition-transform hover:scale-105'
        )}
      >
        <MessageSquare className="h-5 w-5" aria-hidden="true" />
      </Button>

      {aberto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-titulo"
          className="fixed inset-x-4 bottom-36 z-50 rounded-lg border bg-background p-4 shadow-xl md:inset-x-auto md:bottom-24 md:right-6 md:w-80"
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 id="feedback-titulo" className="font-semibold">
              Enviar feedback
            </h3>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setAberto(false)}
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="mb-3 flex gap-2">
            {TIPOS.map((t) => (
              <Button
                key={t.valor}
                type="button"
                size="sm"
                variant={tipo === t.valor ? 'default' : 'outline'}
                onClick={() => setTipo(t.valor)}
              >
                {t.rotulo}
              </Button>
            ))}
          </div>

          <Textarea
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
            placeholder="Descreva o que aconteceu ou o que você gostaria de ter…"
            maxLength={2000}
            rows={4}
            aria-label="Mensagem do feedback"
          />

          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex gap-1" role="group" aria-label="Avaliação">
              <Button
                type="button"
                size="sm"
                variant={nota === 1 ? 'default' : 'outline'}
                aria-pressed={nota === 1}
                onClick={() => setNota(nota === 1 ? null : 1)}
              >
                👍
              </Button>
              <Button
                type="button"
                size="sm"
                variant={nota === -1 ? 'default' : 'outline'}
                aria-pressed={nota === -1}
                onClick={() => setNota(nota === -1 ? null : -1)}
              >
                👎
              </Button>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={enviar}
              disabled={!mensagem.trim() || enviando}
            >
              <Send className="mr-2 h-4 w-4" aria-hidden="true" />
              {enviando ? 'Enviando…' : 'Enviar'}
            </Button>
          </div>

          {erro && (
            <p role="alert" className="mt-2 text-xs text-destructive">
              {erro}
            </p>
          )}
        </div>
      )}
    </>
  );
}

export default FeedbackWidget;
