/**
 * VISÃO — E187: tipos de canal do detalhe do NVR.
 *
 * Compartilhados entre a página e os componentes das abas Lista, Mosaico e
 * Tela cheia. Nenhum campo novo — os mesmos do select em `NvrDetailPage`.
 */

export interface NvrRow {
  id: string;
  name: string;
  location: string | null;
  brand: string;
  host: string;
  rtsp_port: number;
  channel_count: number;
  agent_id: string | null;
  notes: string | null;
  created_at: string;
}

export interface NvrChannelRow {
  id: string;
  name: string;
  status: string | null;
  channel_number: number | null;
}

export type StatusFilter = 'all' | 'online' | 'offline';
export type SortMode = 'channel-asc' | 'channel-desc' | 'name-asc';
export type MosaicCols = '2' | '3' | '4';
export type CycleSeconds = 0 | 5 | 10 | 30;
export type AutoRefreshSeconds = 0 | 10 | 30 | 60;
