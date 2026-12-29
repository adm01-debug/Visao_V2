/**
 * VISÃO — veredito de entrega por canal de aviso (N-374).
 *
 * Antes, `send-alert-notification` dizia `success: true` para o WhatsApp sem
 * olhar o status HTTP e o resumo final usava `.every()` sobre os canais que
 * tinham entrado no laço: com `channels: ["push"]` a lista ficava vazia e o
 * `every` de array vazio devolvia `true` — um alerta crítico que não chegou a
 * ninguém era registrado como entregue.
 *
 * Aqui a decisão é uma função pura, testável sem rede.
 */

export interface ResultadoDeCanal {
  success: boolean;
  error?: string;
  entregues?: number;
  recusados?: number;
}

/** Canais que esta edge realmente entrega. `push` e `sound` são do app. */
export const CANAIS_ENTREGUES_PELA_EDGE = [
  'email',
  'telegram',
  'whatsapp',
  'sms',
  'webhook',
] as const;

/** Canais que o usuário pode escolher mas que não saem daqui. */
export const CANAIS_DO_APP = ['push', 'sound'] as const;

const MOTIVO_SEM_IMPLEMENTACAO =
  'Canal entregue pelo app via Realtime: esta edge nao envia nada por ele';

/**
 * Resultado para um canal solicitado que esta edge não implementa.
 * Devolve `success: false` e um motivo legível: o chamador precisa saber que
 * nada saiu, em vez de contar o canal como entregue.
 */
export function canalNaoImplementado(canal: string): ResultadoDeCanal {
  if ((CANAIS_DO_APP as readonly string[]).includes(canal)) {
    return { success: false, error: MOTIVO_SEM_IMPLEMENTACAO };
  }
  return { success: false, error: `Canal desconhecido: ${canal}` };
}

/** Status HTTP 2xx = aceito pelo provedor. */
export function statusAceito(status: number): boolean {
  return status >= 200 && status < 300;
}

export interface ResultadoWhatsApp {
  success: boolean;
  entregues: number;
  recusados: number;
  error?: string;
}

/**
 * Veredito do WhatsApp a partir do status HTTP de cada telefone.
 *
 * Sucesso exige ao menos um 2xx. Antes o corpo do laço descartava a resposta:
 * 400 do provedor (número inválido, instância desconectada) virava entrega.
 */
export function vereditoWhatsApp(
  respostas: ReadonlyArray<{ telefone: string; status?: number; erro?: string }>
): ResultadoWhatsApp {
  const entregues: string[] = [];
  const recusados: string[] = [];
  for (const r of respostas) {
    if (r.erro) recusados.push(`${r.telefone}: ${r.erro}`);
    else if (r.status !== undefined && statusAceito(r.status)) entregues.push(r.telefone);
    else recusados.push(`${r.telefone}: HTTP ${r.status ?? 'sem resposta'}`);
  }
  const base = { entregues: entregues.length, recusados: recusados.length };
  if (entregues.length === 0) {
    return {
      success: false,
      ...base,
      error: recusados.length > 0 ? recusados.join('; ') : 'Nenhum telefone para entregar',
    };
  }
  return { success: true, ...base };
}

/**
 * Veredito do Telegram: a API responde 200 com `{ ok: false, description }`
 * para erro de negócio, então status sozinho não basta.
 */
export function vereditoTelegram(resposta: {
  status: number;
  corpo?: unknown;
  erro?: string;
}): ResultadoDeCanal {
  if (resposta.erro) return { success: false, error: resposta.erro };
  const corpo = (resposta.corpo ?? {}) as { ok?: boolean; description?: string };
  if (!statusAceito(resposta.status)) {
    return { success: false, error: `HTTP ${resposta.status} ${corpo.description ?? ''}`.trim() };
  }
  if (corpo.ok === false) {
    return { success: false, error: corpo.description ?? 'Telegram recusou a mensagem' };
  }
  return { success: true };
}

/**
 * Resumo geral. Lista vazia NUNCA vira sucesso: se nenhum canal entregou, o
 * alerta não chegou a ninguém.
 */
export function resumoDoEnvio(results: Record<string, ResultadoDeCanal>): {
  allSuccessful: boolean;
  entreguesEm: string[];
  semEntrega: string[];
} {
  const nomes = Object.keys(results);
  const entreguesEm = nomes.filter((n) => results[n].success);
  const semEntrega = nomes.filter((n) => !results[n].success);
  return { allSuccessful: nomes.length > 0 && semEntrega.length === 0, entreguesEm, semEntrega };
}
