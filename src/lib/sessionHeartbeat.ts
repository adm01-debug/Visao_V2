/**
 * Session Heartbeat — rastro de travamento e de fechamento inesperado da tela.
 *
 * O perfMetrics mede o que a tela faz enquanto responde; nao registra o caso em
 * que a aba congela por segundos (vigilancia aberta de madrugada) nem o caso em
 * que a janela morre sem aviso. Este modulo cobre os dois:
 *
 * - travamento: um `setInterval` de 1 s mede o atraso real entre disparos. Se o
 *   atraso passar de `LIMIAR_TRAVAMENTO_MS` (2 s), a thread principal ficou
 *   bloqueada. Registra no maximo 1 evento por minuto para nao inundar.
 * - batimento: a cada 10 s grava `{rota, ts, limpo:false}` em `sessionStorage`.
 *   Em `pagehide` marca `limpo:true`. Na abertura, se o batimento anterior nao
 *   estava limpo, a sessao terminou sem descarregar -- registra `session_crash`.
 *
 * Nao envia e-mail, id de camera nem conteudo da tela: o `detail` leva so a rota
 * e a duracao, como a etapa E162 exige.
 */

export const LIMIAR_TRAVAMENTO_MS = 2000;
export const INTERVALO_MIN_ENTRE_EVENTOS_MS = 60_000;
export const INTERVALO_BATIMENTO_MS = 10_000;
export const CHAVE_BATIMENTO = '__session_heartbeat_v1';

export interface Batimento {
  rota: string;
  ts: number;
  limpo: boolean;
}

export interface RegistroTravamento {
  duracaoMs: number;
  rota: string;
}

type Registrar = (nome: string, detalhe: Record<string, unknown>) => void;

const isBrowser = typeof window !== 'undefined';

function rotaAtual(): string {
  if (!isBrowser) return '';
  return window.location.pathname + window.location.search;
}

export function lerBatimentoAnterior(
  storage: Pick<Storage, 'getItem'> = sessionStorage
): Batimento | null {
  try {
    const cru = storage.getItem(CHAVE_BATIMENTO);
    if (!cru) return null;
    const valor = JSON.parse(cru) as Partial<Batimento>;
    if (typeof valor?.ts !== 'number' || typeof valor?.rota !== 'string') return null;
    return { rota: valor.rota, ts: valor.ts, limpo: valor.limpo === true };
  } catch {
    return null;
  }
}

export function gravarBatimento(
  limpo: boolean,
  storage: Pick<Storage, 'setItem'> = sessionStorage,
  agora: number = Date.now()
): void {
  try {
    const valor: Batimento = { rota: rotaAtual(), ts: agora, limpo };
    storage.setItem(CHAVE_BATIMENTO, JSON.stringify(valor));
  } catch {
    /* quota ou modo privado — silencioso */
  }
}

/**
 * Cria o detector de travamento sem agendar nada. Devolve a funcao que processa
 * um intervalo observado e responde se ele virou evento -- e o ponto de teste.
 */
export function criarDetectorDeTravamento(
  registrar: Registrar,
  relogio: () => number = () => Date.now(),
  rota: () => string = rotaAtual
): (atrasoMs: number) => RegistroTravamento | null {
  let ultimoEvento = Number.NEGATIVE_INFINITY;
  return (atrasoMs: number) => {
    if (atrasoMs < LIMIAR_TRAVAMENTO_MS) return null;
    const agora = relogio();
    if (agora - ultimoEvento < INTERVALO_MIN_ENTRE_EVENTOS_MS) return null;
    ultimoEvento = agora;
    const registro: RegistroTravamento = { duracaoMs: Math.round(atrasoMs), rota: rota() };
    registrar('main_thread_freeze', { ...registro });
    return registro;
  };
}

/**
 * Registra a sessao anterior se ela morreu sem `pagehide`. Devolve o registro
 * quando houve fechamento inesperado -- e o ponto de teste.
 */
export function registrarSaidaInesperada(
  registrar: Registrar,
  storage: Pick<Storage, 'getItem'> = sessionStorage,
  agora: number = Date.now()
): Batimento | null {
  const anterior = lerBatimentoAnterior(storage);
  if (!anterior || anterior.limpo) return null;
  const idadeS = Math.round((agora - anterior.ts) / 1000);
  // Batimento velho demais nao prova queda: a aba ficou dias em segundo plano.
  if (idadeS < 0 || idadeS > 86_400) return null;
  registrar('session_crash', { rota: anterior.rota, idadeS });
  return anterior;
}

export interface ControleBatimento {
  parar: () => void;
}

export function startSessionHeartbeat(registrar: Registrar): ControleBatimento {
  if (!isBrowser) return { parar: () => undefined };

  registrarSaidaInesperada(registrar);
  gravarBatimento(false);

  const detectar = criarDetectorDeTravamento(registrar);
  let anterior = Date.now();
  const pulso = window.setInterval(() => {
    const agora = Date.now();
    detectar(agora - anterior - 1000);
    anterior = agora;
  }, 1000);

  const batimento = window.setInterval(() => gravarBatimento(false), INTERVALO_BATIMENTO_MS);
  const marcarSaida = () => gravarBatimento(true);
  window.addEventListener('pagehide', marcarSaida);

  return {
    parar: () => {
      window.clearInterval(pulso);
      window.clearInterval(batimento);
      window.removeEventListener('pagehide', marcarSaida);
    },
  };
}
