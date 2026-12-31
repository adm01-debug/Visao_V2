/**
 * Motivo legível de uma falha de `supabase.functions.invoke`.
 *
 * Em resposta não-2xx o cliente devolve um `FunctionsHttpError` cuja
 * `message` é SEMPRE a genérica "Edge Function returned a non-2xx status
 * code". A causa real — por exemplo `{"error":"SILICONFLOW_API_KEY is not
 * configured"}` — está no corpo da resposta, pendurado em `err.context`.
 * Mostrar só `err.message` entrega ao usuário o sintoma e esconde o motivo
 * exatamente no erro que acontece em produção.
 */

/** Campos em que as edges deste repositório colocam a causa. */
const CAMPOS_DE_MOTIVO = ['error', 'message', 'detail', 'msg', 'hint'] as const;

/** Limite do texto cru devolvido quando o corpo não é JSON. */
const LIMITE_DE_TEXTO = 200;

type ComContexto = { context?: unknown };
type RespostaParcial = {
  clone?: () => unknown;
  text?: () => Promise<string>;
  status?: number;
};

function pegarContexto(err: unknown): RespostaParcial | null {
  if (typeof err !== 'object' || err === null) return null;
  const ctx = (err as ComContexto).context;
  if (typeof ctx !== 'object' || ctx === null) return null;
  return ctx as RespostaParcial;
}

/**
 * Lê o corpo da resposta de erro. Usa `clone()` quando existe: o corpo de uma
 * `Response` só pode ser consumido uma vez, e quem chamou pode querer lê-lo.
 */
async function motivoNoCorpo(err: unknown): Promise<string | null> {
  const ctx = pegarContexto(err);
  if (!ctx) return null;

  let alvo: RespostaParcial = ctx;
  if (typeof ctx.clone === 'function') {
    try {
      const copia = ctx.clone();
      if (typeof copia === 'object' && copia !== null) alvo = copia as RespostaParcial;
    } catch {
      /* sem clone utilizável: segue com o original */
    }
  }
  if (typeof alvo.text !== 'function') return null;

  let texto: string;
  try {
    texto = await alvo.text();
  } catch {
    return null;
  }
  if (!texto) return null;

  try {
    const corpo: unknown = JSON.parse(texto);
    if (typeof corpo === 'object' && corpo !== null) {
      for (const campo of CAMPOS_DE_MOTIVO) {
        const valor = (corpo as Record<string, unknown>)[campo];
        if (typeof valor === 'string' && valor.length > 0) return valor;
      }
    }
    if (typeof corpo === 'string' && corpo.length > 0) return corpo;
  } catch {
    /* corpo não-JSON: devolve o texto cru, truncado */
  }
  return texto.slice(0, LIMITE_DE_TEXTO);
}

/** Motivo sem tocar no corpo da resposta. */
export function motivoSincronoDeErro(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const m = (err as { message: unknown }).message;
    if (typeof m === 'string' && m.length > 0) return m;
  }
  if (typeof err === 'string' && err.length > 0) return err;
  return 'motivo desconhecido';
}

/**
 * Motivo da falha, preferindo a causa que vem no corpo da resposta da edge.
 * Cai para a mensagem do erro quando não há corpo legível.
 */
export async function motivoDeErroDeEdge(err: unknown): Promise<string> {
  const doCorpo = await motivoNoCorpo(err);
  if (doCorpo) return doCorpo;
  return motivoSincronoDeErro(err);
}
