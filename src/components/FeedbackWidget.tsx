/**
 * N-242 — widget flutuante de feedback.
 * Original em 991c34ab67; apagado em c171dbb33 e recuperado aqui com
 * persistência real (tabela `user_feedback`), acessibilidade e estados
 * de erro/loading. Só aparece para quem está autenticado.
 */
import { useState } from 'react';
import { MessageSquare, ThumbsUp, ThumbsDown, Send, X, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  useSubmitFeedback,
  limitarMensagem,
  mensagemValida,
  normalizarAvaliacao,
  type FeedbackKind,
} from '@/hooks/useSubmitFeedback';
import { toast } from 'sonner';

const TIPOS: { valor: FeedbackKind; rotulo: string }[] = [
  { valor: 'bug', rotulo: 'Problema' },
  { valor: 'feature', rotulo: 'Sugestão' },
  { valor: 'other', rotulo: 'Outro' },
];

export function FeedbackWidget() {
  const { user } = useAuth();
  const { enviar, enviando, erro } = useSubmitFeedback();
  const [aberto, setAberto] = useState(false);
  const [tipo, setTipo] = useState<FeedbackKind>('other');
  const [mensagem, setMensagem] = useState('');
  const [avaliacao, setAvaliacao] = useState<1 | -1 | null>(null);

  if (!user) return null;

  const podeEnviar = mensagemValida(mensagem) && !enviando;

  const handleSubmit = async () => {
    const ok = await enviar({ kind: tipo, message: mensagem, rating: avaliacao ?? undefined });
    if (!ok) return;
    setMensagem('');
    setAvaliacao(null);
    setTipo('other');
    setAberto(false);
    toast.success('Feedback enviado. Obrigado!');
  };

  return (
    <>
      {!aberto && (
        <button
          type="button"
          onClick={() => setAberto(true)}
          aria-label="Abrir formulário de feedback"
          className="fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <MessageSquare className="h-5 w-5" />
        </button>
      )}

      {aberto && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="feedback-titulo"
          className="fixed bottom-6 right-6 z-50 w-80 max-w-[calc(100vw-3rem)] rounded-lg border bg-background p-4 shadow-xl"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 id="feedback-titulo" className="font-semibold">
              Enviar feedback
            </h3>
            <button type="button" onClick={() => setAberto(false)} aria-label="Fechar feedback">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mb-3 flex gap-2" role="group" aria-label="Tipo de feedback">
            {TIPOS.map(({ valor, rotulo }) => (
              <button
                key={valor}
                type="button"
                aria-pressed={tipo === valor}
                onClick={() => setTipo(valor)}
                className={`rounded px-3 py-1 text-sm transition-colors ${
                  tipo === valor
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted hover:bg-muted/70'
                }`}
              >
                {rotulo}
              </button>
            ))}
          </div>

          <label htmlFor="feedback-mensagem" className="sr-only">
            Mensagem
          </label>
          <textarea
            id="feedback-mensagem"
            value={mensagem}
            onChange={(e) => setMensagem(limitarMensagem(e.target.value))}
            placeholder="Descreva seu feedback..."
            aria-invalid={erro !== null}
            className="h-24 w-full resize-none rounded border p-2 text-sm"
          />
          <p className="mt-1 text-right text-xs text-muted-foreground">{mensagem.length}/2000</p>

          {erro && (
            <p role="alert" className="mt-1 text-xs text-destructive">
              {erro}
            </p>
          )}

          <div className="mt-3 flex items-center justify-between">
            <div className="flex gap-2">
              <button
                type="button"
                aria-pressed={avaliacao === 1}
                aria-label="Gostei"
                onClick={() =>
                  setAvaliacao(normalizarAvaliacao(avaliacao === 1 ? null : 1) ?? null)
                }
                className={`rounded p-2 ${avaliacao === 1 ? 'bg-primary/15 text-primary' : 'hover:bg-muted'}`}
              >
                <ThumbsUp className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-pressed={avaliacao === -1}
                aria-label="Não gostei"
                onClick={() =>
                  setAvaliacao(normalizarAvaliacao(avaliacao === -1 ? null : -1) ?? null)
                }
                className={`rounded p-2 ${avaliacao === -1 ? 'bg-destructive/15 text-destructive' : 'hover:bg-muted'}`}
              >
                <ThumbsDown className="h-5 w-5" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!podeEnviar}
              className="flex items-center gap-2 rounded bg-primary px-4 py-2 text-primary-foreground transition-opacity disabled:opacity-50"
            >
              {enviando ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Enviar
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default FeedbackWidget;
