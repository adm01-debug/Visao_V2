import { describe, it, expect, vi } from 'vitest';
import {
  LIMIAR_TRAVAMENTO_MS,
  INTERVALO_MIN_ENTRE_EVENTOS_MS,
  CHAVE_BATIMENTO,
  criarDetectorDeTravamento,
  registrarSaidaInesperada,
  gravarBatimento,
  lerBatimentoAnterior,
} from './sessionHeartbeat';

function storageFalso(inicial: Record<string, string> = {}) {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (k: string) => dados[k] ?? null,
    setItem: (k: string, v: string) => {
      dados[k] = v;
    },
  };
}

describe('criarDetectorDeTravamento', () => {
  it('ignora atraso abaixo de 2 s', () => {
    const registrar = vi.fn();
    const detectar = criarDetectorDeTravamento(
      registrar,
      () => 0,
      () => '/alertas'
    );
    expect(detectar(LIMIAR_TRAVAMENTO_MS - 1)).toBeNull();
    expect(registrar).not.toHaveBeenCalled();
  });

  it('registra main_thread_freeze com duracao e rota, sem mais nada', () => {
    const registrar = vi.fn();
    const detectar = criarDetectorDeTravamento(
      registrar,
      () => 0,
      () => '/camera/1'
    );
    const r = detectar(2500);
    expect(r).toEqual({ duracaoMs: 2500, rota: '/camera/1' });
    expect(registrar).toHaveBeenCalledWith('main_thread_freeze', {
      duracaoMs: 2500,
      rota: '/camera/1',
    });
    const detalhe = registrar.mock.calls[0][1];
    expect(Object.keys(detalhe).sort()).toEqual(['duracaoMs', 'rota']);
  });

  it('respeita o limite de 1 evento por minuto', () => {
    const registrar = vi.fn();
    let agora = 0;
    const detectar = criarDetectorDeTravamento(
      registrar,
      () => agora,
      () => '/'
    );
    detectar(3000);
    detectar(3000); // mesmo instante: bloqueado
    agora = INTERVALO_MIN_ENTRE_EVENTOS_MS - 1;
    detectar(3000); // ainda dentro do minuto: bloqueado
    expect(registrar).toHaveBeenCalledTimes(1);
    agora = INTERVALO_MIN_ENTRE_EVENTOS_MS;
    detectar(3000); // passou o minuto: entra
    expect(registrar).toHaveBeenCalledTimes(2);
  });
});

describe('registrarSaidaInesperada', () => {
  it('nao registra nada quando nao ha batimento anterior', () => {
    const registrar = vi.fn();
    expect(registrarSaidaInesperada(registrar, storageFalso(), Date.now())).toBeNull();
    expect(registrar).not.toHaveBeenCalled();
  });

  it('nao registra nada quando a saida anterior foi limpa', () => {
    const registrar = vi.fn();
    const st = storageFalso();
    gravarBatimento(false, st, 1_000);
    gravarBatimento(true, st, 1_100);
    expect(registrarSaidaInesperada(registrar, st, 2_000)).toBeNull();
    expect(registrar).not.toHaveBeenCalled();
  });

  it('marca session_crash quando a saida anterior nao foi limpa', () => {
    const registrar = vi.fn();
    const st = storageFalso();
    gravarBatimento(false, st, 10_000);
    const batimento = JSON.parse(st.dados[CHAVE_BATIMENTO]);
    const anterior = registrarSaidaInesperada(registrar, st, 10_000 + 90_000);
    expect(anterior).not.toBeNull();
    expect(registrar).toHaveBeenCalledTimes(1);
    expect(registrar.mock.calls[0][0]).toBe('session_crash');
    expect(registrar.mock.calls[0][1]).toEqual({ rota: batimento.rota, idadeS: 90 });
    expect(Object.keys(registrar.mock.calls[0][1]).sort()).toEqual(['idadeS', 'rota']);
  });

  it('ignora batimento velho demais, que nao prova queda', () => {
    const registrar = vi.fn();
    const st = storageFalso();
    gravarBatimento(false, st, 1);
    expect(registrarSaidaInesperada(registrar, st, 1 + 90_000_000)).toBeNull();
    expect(registrar).not.toHaveBeenCalled();
  });

  it('so devolve o batimento quando ele tem ts e rota validos', () => {
    const st = storageFalso({ [CHAVE_BATIMENTO]: '{"rota":"/x"}' });
    expect(lerBatimentoAnterior(st)).toBeNull();
    const quebrado = storageFalso({ [CHAVE_BATIMENTO]: 'nao e json' });
    expect(lerBatimentoAnterior(quebrado)).toBeNull();
  });
});
