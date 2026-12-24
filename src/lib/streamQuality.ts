/**
 * VISÃO — Rótulo de qualidade a partir da altura real do nível HLS.
 *
 * O player agrupava todo nível >= 1080 em "1080p" e `setQuality('1080p')` só
 * encontrava o nível de exatamente 1080 linhas. Em stream 4K (2160/1440) a opção
 * aparecia como "1080p", selecioná-la não trocava nada e o usuário não tinha como
 * pedir o nível real. Aqui o rótulo sai da altura do manifesto (N-035).
 */
import type { StreamQuality } from '@/types/streaming';

/** Alturas canônicas conhecidas, da maior para a menor. */
export const ALTURAS_QUALIDADE = [2160, 1440, 1080, 720, 480, 360] as const;

export function rotuloDeAltura(height: number): StreamQuality | null {
  if (!Number.isFinite(height) || height < 360) return null;
  const canonica = ALTURAS_QUALIDADE.find((altura) => height >= altura);
  return canonica ? (`${canonica}p` as StreamQuality) : null;
}

export function alturaDoRotulo(quality: StreamQuality): number | null {
  if (quality === 'auto') return null;
  const altura = Number.parseInt(quality, 10);
  return Number.isFinite(altura) ? altura : null;
}

/** Opções para o seletor, sem repetir rótulo, da maior para a menor. */
export function qualidadesDisponiveis(heights: number[]): StreamQuality[] {
  const rotulos = new Set<StreamQuality>();
  heights.forEach((height) => {
    const rotulo = rotuloDeAltura(height);
    if (rotulo) rotulos.add(rotulo);
  });
  const ordenados = [...rotulos].sort(
    (a, b) => (alturaDoRotulo(b) ?? 0) - (alturaDoRotulo(a) ?? 0)
  );
  return ['auto', ...ordenados];
}

/**
 * Índice do nível que atende a qualidade pedida: nível exato quando existe,
 * senão o mais próximo (empate fica com o menor, para economizar banda).
 */
export function indiceDoNivel(levels: { height: number }[], quality: StreamQuality): number {
  const alvo = alturaDoRotulo(quality);
  if (alvo === null || levels.length === 0) return -1;
  const exato = levels.findIndex((level) => level.height === alvo);
  if (exato >= 0) return exato;
  let melhor = -1;
  let melhorAltura = Number.POSITIVE_INFINITY;
  let melhorDistancia = Number.POSITIVE_INFINITY;
  levels.forEach((level, index) => {
    const distancia = Math.abs(level.height - alvo);
    const desempate = distancia === melhorDistancia && level.height < melhorAltura;
    if (distancia < melhorDistancia || desempate) {
      melhor = index;
      melhorAltura = level.height;
      melhorDistancia = distancia;
    }
  });
  return melhor;
}
