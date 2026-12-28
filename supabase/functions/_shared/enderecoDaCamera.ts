import { urlPermitida } from './webhookUrlGuard.ts';

/** Faixas de IPv4 que não são da internet e a trava dos webhooks não cobre. */
const FAIXAS_INTERNAS: ((a: number, b: number, c: number) => boolean)[] = [
  (a) => a === 0 || a >= 224,
  (a, b) => a === 100 && b >= 64 && b <= 127,
  (a, b, c) => a === 192 && b === 0 && c === 0,
  (a, b) => a === 198 && (b === 18 || b === 19),
];

function redeInterna(nome: string): boolean {
  // Todo IPv6 chega entre colchetes; nenhuma câmera é cadastrada assim.
  if (nome.startsWith('[') || /(^|\.)(localhost|local|internal)$/.test(nome)) return true;
  if (!urlPermitida(new URL(`http://${nome}/`)).ok) return true;
  const ipv4 = nome.match(/^(\d+)\.(\d+)\.(\d+)\.\d+$/);
  if (!ipv4) return false;
  const [a, b, c] = ipv4.slice(1).map(Number) as [number, number, number];
  return FAIXAS_INTERNAS.some((faixa) => faixa(a, b, c));
}

/**
 * A função roda na nuvem: endereço da rede interna não leva à câmera. Confere o destino que a
 * chamada teria de fato, e não o texto digitado. `null` quando pode seguir.
 */
export function recusaPorEndereco(
  host: unknown,
  porta: unknown
): { error: string; hint: string } | null {
  const invalido = { error: 'invalid_endpoint', hint: 'Confira o endereço e a porta da câmera.' };
  const numero = /^\d{1,5}$/.test(String(porta)) ? Number(porta) : 0;
  if (numero < 1 || numero > 65535) return invalido;
  let destino: URL;
  try {
    destino = new URL(`http://${host}:${numero}/`);
  } catch {
    return invalido;
  }
  // Só host: usuário, caminho ou busca no campo do endereço mudariam o destino.
  if (destino.href !== `http://${destino.host}/`) return invalido;
  if (!redeInterna(destino.hostname.replace(/\.+$/, ''))) return null;
  return {
    error: 'private_host_blocked',
    hint: 'Esse endereço é da rede interna e a nuvem não chega até ele. Use o endereço externo da câmera ou o Agente Local.',
  };
}
