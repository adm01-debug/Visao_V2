/**
 * N-244 / N-335 — leitura do `health` do sistema para exibir na interface.
 *
 * A edge `health` existe desde as ondas de observabilidade (`system_health` +
 * circuit breakers) mas nunca teve chamador no produto: o operador so descobria
 * que o banco estava fora quando uma tela quebrava. Aqui fica apenas a decisao
 * pura (nivel, rotulo, validade), para o componente poder ser testado sem rede.
 */

export type NivelDeSaude = 'ok' | 'degradado' | 'parado' | 'sem-sinal';

export interface SaudeExibida {
  nivel: NivelDeSaude;
  rotulo: string;
  detalhe: string;
}

/** Consulta de minuto em minuto: barato (1 request) e suficiente para o operador. */
export const INTERVALO_CONSULTA_MS = 60_000;

/** Acima disso a resposta nao serve: melhor dizer "sem contato" que mostrar verde velho. */
export const TIMEOUT_CONSULTA_MS = 8_000;

const ROTULOS: Record<NivelDeSaude, string> = {
  ok: 'Sistema operando',
  degradado: 'Sistema degradado',
  parado: 'Sistema com falha',
  'sem-sinal': 'Sem contato com o servidor',
};

export function rotuloDoNivel(nivel: NivelDeSaude): string {
  return ROTULOS[nivel];
}

/**
 * A edge devolve `circuits: { any_open, recent_transitions }`; versoes antigas
 * devolviam lista direta. Aceitar as duas formas evita perder o sinal.
 */
function transicoesDeCircuito(payload: Record<string, unknown>): unknown[] {
  const circuitos = payload.circuits;
  if (Array.isArray(circuitos)) return circuitos;
  if (circuitos !== null && typeof circuitos === 'object') {
    const lista = (circuitos as Record<string, unknown>).recent_transitions;
    if (Array.isArray(lista)) return lista;
  }
  return [];
}

function temCircuitoAberto(payload: Record<string, unknown>): boolean {
  const circuitos = payload.circuits;
  if (circuitos === null || typeof circuitos !== 'object' || Array.isArray(circuitos)) return false;
  return (circuitos as Record<string, unknown>).any_open === true;
}

function detalheDaResposta(payload: Record<string, unknown>): string {
  const partes: string[] = [];
  const latencia = payload.latency_ms;
  if (typeof latencia === 'number' && Number.isFinite(latencia) && latencia >= 0) {
    partes.push(`resposta em ${Math.round(latencia)} ms`);
  }
  const transicoes = transicoesDeCircuito(payload);
  if (transicoes.length > 0) {
    partes.push(`${transicoes.length} transicao(oes) de circuito nos ultimos 15 min`);
  }
  if (temCircuitoAberto(payload)) {
    partes.push('circuito aberto: uma dependencia esta falhando');
  }
  const erro = payload.error;
  if (typeof erro === 'string' && erro.length > 0) {
    partes.push(erro);
  }
  return partes.join(' \u00b7 ');
}

/**
 * Traduz o JSON da edge `health` em algo exibivel. `null`/formato inesperado
 * viram `sem-sinal` em vez de "ok" — nunca inventar verde.
 */
export function interpretarSaude(payload: unknown): SaudeExibida {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { nivel: 'sem-sinal', rotulo: ROTULOS['sem-sinal'], detalhe: 'nenhuma resposta valida' };
  }
  const dados = payload as Record<string, unknown>;
  const bruto = typeof dados.status === 'string' ? dados.status.toLowerCase() : '';
  let nivel: NivelDeSaude;
  if (bruto === 'healthy' || bruto === 'ok') nivel = 'ok';
  else if (bruto === 'degraded') nivel = 'degradado';
  else if (bruto === 'unhealthy') nivel = 'parado';
  else nivel = 'sem-sinal';

  // Circuito aberto e falha real de dependencia. A edge reporta o check pontual
  // e o estado dos breakers em campos separados; verde com circuito aberto
  // esconderia exatamente o que o operador precisa ver.
  if (nivel === 'ok' && temCircuitoAberto(dados)) nivel = 'degradado';

  const detalhe = detalheDaResposta(dados);
  return {
    nivel,
    rotulo: ROTULOS[nivel],
    detalhe: detalhe || (nivel === 'sem-sinal' ? 'status desconhecido no retorno' : 'sem detalhes'),
  };
}

/** Falha de rede/timeout: sempre `sem-sinal`, com o motivo quando existir. */
export function saudeDeFalha(motivo?: string): SaudeExibida {
  return {
    nivel: 'sem-sinal',
    rotulo: ROTULOS['sem-sinal'],
    detalhe: motivo && motivo.trim() ? motivo.trim() : 'falha de rede ou tempo esgotado',
  };
}

/** `true` quando o nivel indica que algo precisa de atencao humana. */
export function exigeAtencao(nivel: NivelDeSaude): boolean {
  return nivel === 'degradado' || nivel === 'parado' || nivel === 'sem-sinal';
}
