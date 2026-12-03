/**
 * Provedor de visão (LLM multimodal) das edges de IA — um lugar só.
 *
 * Por que existe: sete edges — `detect-behavior`, `analyze-image`,
 * `process-frame`, `analyze-license-plate`, `generate-face-encoding`,
 * `detect-faces` e `compare-faces` — tinham a mesma URL
 * (`https://ai.gateway.lovable.dev/v1/chat/completions`), a mesma string de
 * modelo (`google/gemini-1.5-flash`) e a mesma leitura de `LOVABLE_API_KEY`
 * copiadas. Trocar de provedor exigia editar sete arquivos e acertar sete
 * mensagens de erro. Agora é este arquivo.
 *
 * Preferência: **SiliconFlow**, por decisão do dono. A API é compatível com a
 * da OpenAI no endpoint `/v1/chat/completions` e no formato de visão
 * (`content: [{type:'text'}, {type:'image_url', image_url:{url}}]`, aceitando
 * URL pública ou `data:image/...;base64,`), então o corpo das chamadas não
 * muda — só a base, o modelo e a chave.
 *
 * Região: a plataforma global é `https://api.siliconflow.com/v1` e a da China é
 * `https://api.siliconflow.cn/v1`. A chave é atrelada à região da conta, por
 * isso a base é configurável por `SILICONFLOW_BASE_URL`: trocar de região não
 * exige novo deploy de código.
 *
 * Fallback: enquanto `SILICONFLOW_API_KEY` não existir, o Lovable continua
 * valendo se `LOVABLE_API_KEY` existir. Nenhuma edge regride na troca, e o
 * `nome` devolvido deixa no log qual provedor atendeu.
 *
 * Variáveis de ambiente:
 *   - `SILICONFLOW_API_KEY`       — chave (preferida)
 *   - `SILICONFLOW_BASE_URL`      — opcional, padrão `https://api.siliconflow.com/v1`
 *   - `SILICONFLOW_VISION_MODEL`  — opcional, padrão `Qwen/Qwen2.5-VL-72B-Instruct`
 *   - `LOVABLE_API_KEY`           — fallback
 */

export type NomeDeProvedor = 'siliconflow' | 'lovable';

export interface ProvedorDeVisao {
  nome: NomeDeProvedor;
  /** URL completa de chat completions, pronta para o `fetch`. */
  endpoint: string;
  /** Valor do header `Authorization`, já com o prefixo. */
  authorization: string;
  /** String de `model` do corpo da requisição. */
  modelo: string;
}

export interface ProvedorAusente {
  erro: 'vision_provider_not_configured';
  /** Mensagem pronta para a resposta da edge, nomeando o segredo que falta. */
  detalhe: string;
}

export const BASE_SILICONFLOW_PADRAO = 'https://api.siliconflow.com/v1';
export const MODELO_SILICONFLOW_PADRAO = 'Qwen/Qwen2.5-VL-72B-Instruct';
export const BASE_LOVABLE = 'https://ai.gateway.lovable.dev/v1';
export const MODELO_LOVABLE = 'google/gemini-1.5-flash';

const DETALHE_AUSENTE =
  'Nenhum provedor de visão configurado: defina SILICONFLOW_API_KEY ' +
  '(ou, no modo antigo, LOVABLE_API_KEY) nos segredos das edge functions.';

/** Remove barras finais para a base nunca gerar `//v1//chat`. */
function normalizarBase(base: string): string {
  return base.replace(/\/+$/, '');
}

function lerEnv(nome: string): string | null {
  try {
    const valor = Deno.env.get(nome);
    return valor && valor.trim().length > 0 ? valor.trim() : null;
  } catch {
    // Ambiente sem permissão de env (teste, por exemplo): trata como ausente.
    return null;
  }
}

/**
 * Resolve o provedor a partir do ambiente. Devolve `ProvedorAusente` quando
 * nenhuma chave está configurada — a edge responde 500 com `detalhe`, que já
 * nomeia o segredo a cadastrar, em vez de uma mensagem presa a um provedor.
 */
export function resolverProvedorDeVisao(): ProvedorDeVisao | ProvedorAusente {
  const chaveSilicon = lerEnv('SILICONFLOW_API_KEY');
  if (chaveSilicon) {
    const base = normalizarBase(lerEnv('SILICONFLOW_BASE_URL') ?? BASE_SILICONFLOW_PADRAO);
    return {
      nome: 'siliconflow',
      endpoint: `${base}/chat/completions`,
      authorization: `Bearer ${chaveSilicon}`,
      modelo: lerEnv('SILICONFLOW_VISION_MODEL') ?? MODELO_SILICONFLOW_PADRAO,
    };
  }

  const chaveLovable = lerEnv('LOVABLE_API_KEY');
  if (chaveLovable) {
    return {
      nome: 'lovable',
      endpoint: `${BASE_LOVABLE}/chat/completions`,
      authorization: `Bearer ${chaveLovable}`,
      modelo: MODELO_LOVABLE,
    };
  }

  return { erro: 'vision_provider_not_configured', detalhe: DETALHE_AUSENTE };
}

/** Estreita o resultado de `resolverProvedorDeVisao`. */
export function provedorAusente(
  resultado: ProvedorDeVisao | ProvedorAusente
): resultado is ProvedorAusente {
  return 'erro' in resultado;
}

/** Headers padrão da chamada, sem repetir o `Content-Type` em sete arquivos. */
export function headersDoProvedor(p: ProvedorDeVisao): Record<string, string> {
  return {
    Authorization: p.authorization,
    'Content-Type': 'application/json',
  };
}
