/**
 * Layouts de mosaico — fonte única.
 *
 * N-030 da auditoria: `docs/LAYOUTS.md:34-41` e `docs/VIDEO_STREAMING.md:80-89`
 * descrevem os MESMOS seis layouts — `1x1`, `2x1`, `2x2`, `3x2`, `3x3`, `4x4` —
 * e o sistema oferecia `1x1`, `2x2`, `3x3`, `4x4`, `1+5` e `2+8`: faltavam
 * exatamente o **Dual (2x1)** e o **Six (3x2)**, os dois mais usados em
 * comparação lado a lado e em visão geral de turno.
 *
 * Pior: o tipo `MonitorLayout` e o mapa `LAYOUT_SLOTS` estavam **duplicados**
 * em `src/hooks/useMonitorGroups.ts:12-21` e em
 * `src/lib/views/favoriteViewRestore.ts:16-25`, com os mesmos valores escritos
 * duas vezes. Acrescentar layout exigia acertar os dois e lembrar da classe de
 * grade num terceiro arquivo. Agora os dois reexportam daqui.
 *
 * `1+5` e `2+8` ficam: são layouts de destaque (uma câmera grande e as demais
 * em volta) que o produto já tinha e que nenhum documento pede para remover.
 */

export type MonitorLayout = '1x1' | '2x1' | '2x2' | '3x2' | '3x3' | '4x4' | '1+5' | '2+8';

/** Quantidade de células de cada layout. */
export const LAYOUT_SLOTS: Record<MonitorLayout, number> = {
  '1x1': 1,
  '2x1': 2,
  '2x2': 4,
  '3x2': 6,
  '3x3': 9,
  '4x4': 16,
  '1+5': 6,
  '2+8': 10,
};

/** Nome que o operador vê, igual ao das tabelas dos dois documentos. */
export const LAYOUT_LABELS: Record<MonitorLayout, string> = {
  '1x1': 'Single — 1 câmera',
  '2x1': 'Dual — 2 câmeras, comparação',
  '2x2': 'Quad — 4 câmeras',
  '3x2': 'Six — 6 câmeras, visão geral',
  '3x3': 'Nine — 9 câmeras, vigilância',
  '4x4': 'Sixteen — 16 câmeras, central',
  '1+5': 'Destaque 1+5 — uma grande e cinco',
  '2+8': 'Destaque 2+8 — duas grandes e oito',
};

/** Ordem de exibição: dos menores aos maiores, com os de destaque no fim. */
export const MONITOR_LAYOUTS: readonly MonitorLayout[] = [
  '1x1',
  '2x1',
  '2x2',
  '3x2',
  '3x3',
  '4x4',
  '1+5',
  '2+8',
];

/**
 * Classes de grade. Em telas estreitas tudo colapsa para uma ou duas colunas —
 * mosaico de 16 células num celular não mostra nada útil.
 */
const GRID_CLASSES: Record<MonitorLayout, string> = {
  '1x1': 'grid grid-cols-1 gap-3',
  '2x1': 'grid grid-cols-1 sm:grid-cols-2 gap-3',
  '2x2': 'grid grid-cols-1 sm:grid-cols-2 gap-3',
  '3x2': 'grid grid-cols-2 sm:grid-cols-3 gap-3',
  '3x3': 'grid grid-cols-2 sm:grid-cols-3 gap-3',
  '4x4': 'grid grid-cols-2 sm:grid-cols-4 gap-3',
  '1+5': 'grid grid-cols-2 sm:grid-cols-3 gap-3',
  '2+8': 'grid grid-cols-2 sm:grid-cols-5 gap-3',
};

export function gridClassDoLayout(layout: MonitorLayout | string): string {
  return GRID_CLASSES[layout as MonitorLayout] ?? 'grid grid-cols-2 gap-3';
}

/**
 * Valida valor vindo do banco ou da URL. `monitor_groups.layout` é `TEXT` com
 * CHECK, mas o front não deve confiar: linha antiga ou projeto sem a migration
 * aplicada pode trazer valor fora da lista.
 */
export function ehMonitorLayout(valor: unknown): valor is MonitorLayout {
  // `valor in LAYOUT_SLOTS` percorreria o prototipo e aceitaria 'toString',
  // 'constructor' e 'hasOwnProperty' como layout — e `LAYOUT_SLOTS['toString']`
  // devolveria uma funcao, que vaza para quem calcula capacidade de celulas.
  // `isMonitorLayout` em `favoriteViewRestore.ts` ja usava `hasOwnProperty`;
  // aqui a checagem e a mesma.
  return typeof valor === 'string' && Object.prototype.hasOwnProperty.call(LAYOUT_SLOTS, valor);
}

/** Layout seguro para renderizar, com queda para `2x2`. */
export function layoutOuPadrao(valor: unknown): MonitorLayout {
  return ehMonitorLayout(valor) ? valor : '2x2';
}
