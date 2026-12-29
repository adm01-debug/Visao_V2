/// <reference types="vite/client" />

// Contrato de variáveis de ambiente expostas ao bundle (prefixo VITE_).
// Mantido em sincronia com o uso real em src/ e com os .env* pelo gate
// scripts/check-env-contract.mjs (streaming MediaMTX + Supabase).
interface ImportMetaEnv {
  // Builtins do Vite (re-declarados para o tsc funcionar sem o pacote vite instalado)
  // Ref: https://vitejs.dev/guide/env-and-mode.html#env-variables
  readonly DEV: boolean;
  readonly PROD: boolean;
  readonly MODE: string;
  readonly BASE_URL: string;
  readonly SSR: boolean;
  // Index signature (permite import.meta.env[varName] com tipagem segura)
  readonly [key: string]: string | boolean | undefined;

  // Supabase (contrato de runtime)
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string;
  readonly VITE_SUPABASE_PROJECT_ID: string;

  // MediaMTX — streaming (os 3 nomes que useMediaMTX.ts lê)
  readonly VITE_MEDIAMTX_HLS_URL: string;
  readonly VITE_MEDIAMTX_WEBRTC_URL: string;
  readonly VITE_MEDIAMTX_RTSP_URL: string;
  /** E141: host de ENVIO (push) da camera, lido em CameraIngestPushCard. */
  readonly VITE_MEDIA_INGEST_HOST: string;

  // WebRTC/WHEP (N-027) — JSON de RTCIceServer[] (STUN/TURN). Opcional: sem ela
  // o player usa STUN público padrão.
  readonly VITE_WEBRTC_ICE_SERVERS?: string;

  // App / infraestrutura
  readonly VITE_API_URL: string;
  readonly VITE_PERF_METRICS_ENDPOINT: string;
  readonly VITE_COVERAGE_HTML_ARTIFACTS_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
