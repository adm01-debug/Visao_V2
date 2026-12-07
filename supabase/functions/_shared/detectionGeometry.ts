/**
 * Geometria das detecções devolvidas por `analyze-image`.
 *
 * O avaliador de regras com perímetro (`hooks/zone-detection/matchesRuleZone.ts`)
 * precisa da caixa do objeto para saber se ele está dentro da zona da regra. O
 * provedor de visão responde texto livre em JSON, então a caixa é normalizada
 * aqui, antes de sair da edge: coordenadas em 0..1, números finitos, largura e
 * altura positivas. Caixa inválida é descartada (o campo sai) — o consumidor
 * então trata a regra como "sem prova espacial" em vez de adivinhar.
 */

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

function numeroNoIntervalo(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (value < 0 || value > 1) return null;
  return value;
}

/** Normaliza uma caixa vinda do modelo. Devolve null quando não dá para confiar. */
export function normalizeBoundingBox(raw: unknown): BoundingBox | null {
  if (!raw || typeof raw !== 'object') return null;
  const box = raw as Record<string, unknown>;
  const x = numeroNoIntervalo(box.x ?? box.left);
  const y = numeroNoIntervalo(box.y ?? box.top);
  const width = numeroNoIntervalo(box.width ?? box.w);
  const height = numeroNoIntervalo(box.height ?? box.h);
  if (x === null || y === null || width === null || height === null) return null;
  if (width <= 0 || height <= 0) return null;
  if (x + width > 1.0001 || y + height > 1.0001) return null;
  return { x, y, width, height };
}

/**
 * Aplica `normalizeBoundingBox` em cada detecção, preservando o resto do objeto.
 * Detecção sem caixa válida continua na lista, só sem `bounding_box`.
 */
export function sanitizeDetections(raw: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item) => {
      const box = normalizeBoundingBox(item.bounding_box);
      if (!box) {
        const { bounding_box: _descartado, ...resto } = item as Record<string, unknown>;
        return resto;
      }
      return { ...item, bounding_box: box };
    });
}
