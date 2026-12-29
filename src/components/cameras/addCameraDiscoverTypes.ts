/**
 * VISÃO — E186: tipos de descoberta compartilhados entre o diálogo de cadastro
 * e o card de descoberta ONVIF.
 *
 * Vivem num módulo próprio para o card não depender do diálogo (e o diálogo não
 * depender de si mesmo numa importação circular).
 */

export interface AutoDiscoverErrorDetail {
  code: string;
  title: string;
  hint: string;
  steps: string[];
  isLanHost: boolean;
  usedRelay: boolean;
  testedPorts: number[];
}

export interface AutoDiscoverState {
  loading: boolean;
  ok: boolean | null;
  message: string | null;
  errorDetail: AutoDiscoverErrorDetail | null;
  host: string;
  allowPrivate: boolean;
  manualMode: boolean;
  manualPort: string;
  relayAgentId: string;
  /** Perfil ONVIF/OEM resolvido pelo edge (`onvif-autodiscover`). */
  profileId: string | null;
  /** Nome amigável (ex.: "XiongMai NVR NBD80X (Usecam OEM)"). */
  profileDisplayName: string | null;
}

export interface RelayAgentOption {
  id: string;
  name: string;
  last_seen_at: string | null;
  network_cidr: string | null;
}

export interface PortProbeEntry {
  port: number;
  reachable: boolean;
  latency_ms: number | null;
  http_status: number | null;
  reason: string | null;
}

export interface PortProbeState {
  loading: boolean;
  results: PortProbeEntry[];
  summary: { open: number[]; suggested_onvif: number[]; suggested_rtsp: number[] } | null;
  nextStep: string | null;
  error: string | null;
}

/** Resultado do "Testar & descobrir" do PTZ. */
export interface DiscoverState {
  loading: boolean;
  ok: boolean | null;
  message: string | null;
  model?: string | null;
  presets?: number;
}

/** Resposta de `onvif-autodiscover` (só os campos lidos no formulário). */
export interface AutodiscoverResult {
  rtsp_primary?: string | null;
  rtsp_substream?: string | null;
  ptz_capable?: boolean | null;
  profile_id?: string | null;
  profiles?: number | null;
  onvif?: { port?: number | null } | null;
  device?: { manufacturer?: string | null; model?: string | null } | null;
}

export interface PortProbeResult {
  port: number;
  reachable: boolean;
  latency_ms: number | null;
  http_status: number | null;
  reason: string | null;
}

export interface PortProbePayload {
  error?: string | null;
  hint?: string | null;
  results?: PortProbeResult[];
  summary?: {
    open: number[];
    suggested_onvif: number[];
    suggested_rtsp: number[];
  } | null;
  next_step?: string | null;
}
