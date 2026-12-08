/**
 * N-244 — consulta a edge publica `health`.
 *
 * Separado de `systemStatus.ts` (decisao pura, testavel sem rede) e do
 * componente para nao misturar export de componente com helper.
 */
import {
  TIMEOUT_CONSULTA_MS,
  interpretarSaude,
  saudeDeFalha,
  type SaudeExibida,
} from '@/lib/systemStatus';

const URL_DA_SAUDE = `${import.meta.env.VITE_SUPABASE_URL ?? ''}/functions/v1/health`;
const CHAVE_ANONIMA = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';

export async function consultarSaude(sinal?: AbortSignal): Promise<SaudeExibida> {
  if (!URL_DA_SAUDE.startsWith('http')) {
    return saudeDeFalha('endereco do Supabase ausente na build');
  }
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), TIMEOUT_CONSULTA_MS);
  const propagar = () => controle.abort();
  sinal?.addEventListener('abort', propagar);
  try {
    const resposta = await fetch(URL_DA_SAUDE, {
      method: 'GET',
      headers: { apikey: CHAVE_ANONIMA, Accept: 'application/json' },
      signal: controle.signal,
    });
    // 503 tambem traz corpo util (`status: unhealthy`): ler sempre.
    const corpo = await resposta.json().catch(() => null);
    if (corpo === null) {
      return saudeDeFalha(`health respondeu ${resposta.status} sem JSON`);
    }
    return interpretarSaude(corpo);
  } catch (erro) {
    const motivo =
      erro instanceof Error && erro.name === 'AbortError'
        ? 'tempo esgotado ao consultar o health'
        : erro instanceof Error
          ? erro.message
          : undefined;
    return saudeDeFalha(motivo);
  } finally {
    clearTimeout(timer);
    sinal?.removeEventListener('abort', propagar);
  }
}
