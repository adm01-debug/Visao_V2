/**
 * VISÃO - Export do mapa de calor
 *
 * O botão "Exportar" do mapa de calor nunca teve handler: ficava inerte no
 * cabeçalho da página. As linhas exportadas saem daqui (função pura) para que o
 * conteúdo do arquivo seja testável sem DOM nem download.
 */

export interface ZonaExportavel {
  id: string;
  name: string;
  total: number;
  peak: { hour: number; count: number };
  trend: 'up' | 'down' | 'stable';
}

export interface LinhaDeExportacaoDeZona extends Record<string, unknown> {
  zona: string;
  eventos: number;
  pico_hora: string;
  pico_eventos: number;
  tendencia: string;
}

const ROTULO_DE_TENDENCIA: Record<ZonaExportavel['trend'], string> = {
  up: 'Em alta',
  down: 'Em queda',
  stable: 'Estável',
};

/** Hora do pico como faixa legível ("14:00–15:00"). */
export function faixaDaHora(hora: number): string {
  const inicio = String(hora).padStart(2, '0');
  const fim = String((hora + 1) % 24).padStart(2, '0');
  return `${inicio}:00–${fim}:00`;
}

export const cabecalhosDeZona = [
  { key: 'zona' as const, label: 'Zona' },
  { key: 'eventos' as const, label: 'Eventos no período' },
  { key: 'pico_hora' as const, label: 'Hora de pico' },
  { key: 'pico_eventos' as const, label: 'Eventos no pico' },
  { key: 'tendencia' as const, label: 'Tendência' },
];

/**
 * Converte as zonas exibidas no mapa de calor nas linhas do arquivo, na mesma
 * ordem em que aparecem na tela (já ordenadas por total decrescente).
 */
export function linhasDeExportacaoDeZonas(zonas: ZonaExportavel[]): LinhaDeExportacaoDeZona[] {
  return zonas.map((zona) => ({
    zona: zona.name,
    eventos: zona.total,
    pico_hora: zona.peak.count > 0 ? faixaDaHora(zona.peak.hour) : '—',
    pico_eventos: zona.peak.count,
    tendencia: ROTULO_DE_TENDENCIA[zona.trend],
  }));
}

/** Nome do arquivo, sem extensão: escopo de câmera + período + dia. */
export function nomeDoArquivoDeExportacao(
  periodo: string,
  nomeDaCamera: string,
  hoje: Date
): string {
  const dia = hoje.toISOString().slice(0, 10);
  const escopo = nomeDaCamera
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return `mapa-de-calor_${escopo || 'todas'}_${periodo}_${dia}`;
}
