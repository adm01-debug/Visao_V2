/**
 * N-220 — mutação que sobrevive a queda de conexão.
 *
 * `useOfflineSync.queueAction` existia desde a onda de PWA mas tinha **zero
 * chamadores**: toda mutação do produto (marcar alerta como lido, excluir)
 * tentava a rede e falhava com toast quando o operador estava sem sinal — o
 * caso mais comum em campo.
 *
 * Aqui fica o predicado mínimo, sem hook: se está offline, grava na fila que
 * `useOfflineSync` reenvia quando a conexão volta; se está online, devolve
 * `false` e quem chamou segue pelo caminho normal (rede).
 */

import { addPendingAction, type OfflineAction } from '@/lib/offlineStorage';

export type MutacaoEnfileiravel = Pick<OfflineAction, 'type' | 'table' | 'data'>;

/**
 * Predicado puro, exportado para quem precisa decidir o caminho **antes** de
 * montar o payload (ex.: gerar o `id` da linha otimista só quando offline).
 */
export function estaOffline(): boolean {
  return !navigator.onLine;
}

/**
 * @returns `true` quando a mutação foi guardada para depois. Quem chamou deve
 *          então **não** tentar a rede e avisar o operador que ficou na fila.
 */
export async function enfileirarSeOffline(acao: MutacaoEnfileiravel): Promise<boolean> {
  if (!estaOffline()) return false;
  await addPendingAction(acao);
  return true;
}

export const MENSAGEM_NA_FILA =
  'Sem conexão: a ação ficou na fila e será aplicada quando o sinal voltar.';
