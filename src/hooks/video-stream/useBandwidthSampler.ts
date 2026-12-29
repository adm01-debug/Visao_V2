/**
 * E145 — amostragem de banda do player HLS.
 *
 * Soma os bytes dos fragmentos carregados (`FRAG_LOADED`) e fecha uma amostra
 * por minuto de reprodução. A gravação em si é injetada: quem grava é
 * `useBandwidthMonitor().recordSample`, para o hook continuar testável sem banco.
 */
import { useCallback, useEffect, useRef, type RefObject } from 'react';

/** Intervalo entre amostras, em ms de reprodução. */
export const JANELA_AMOSTRA_MS = 60_000;

type Gravador = (input: {
  camera_id: string;
  bytes_received: number;
  bitrate_kbps: number;
  window_seconds: number;
  resolution?: string;
  stream_type?: 'main' | 'sub' | 'hls' | 'webrtc';
}) => Promise<unknown>;

interface UseBandwidthSamplerOptions {
  /** Sem `cameraId` não há o que registrar — o hook fica inerte. */
  cameraId?: string | null;
  /**
   * Reprodução ativa vinda por ref: play/pause e troca de aba mudam a cada
   * momento, e recriar o callback do HLS por isso derrubaria a conexão.
   */
  ativoRef: RefObject<boolean>;
  resolution?: string | null;
  streamType?: 'main' | 'sub' | 'hls' | 'webrtc';
  /** `recordSample` do `useBandwidthMonitor`. */
  gravar?: Gravador | null;
  /** Relógio injetável (teste com relógio simulado). */
  agora?: () => number;
}

export function useBandwidthSampler({
  cameraId,
  ativoRef,
  resolution,
  streamType = 'hls',
  gravar,
  agora = Date.now,
}: UseBandwidthSamplerOptions) {
  const bytesRef = useRef(0);
  const inicioJanelaRef = useRef<number | null>(null);

  // Cada troca de câmera começa uma janela nova com o contador zerado.
  useEffect(() => {
    bytesRef.current = 0;
    inicioJanelaRef.current = null;
  }, [cameraId]);

  /** Chamado a cada fragmento carregado; `bytes` é o tamanho do segmento. */
  const registrarFragmento = useCallback(
    (bytes: number) => {
      if (!cameraId || !ativoRef.current || !Number.isFinite(bytes) || bytes <= 0) return;
      const t = agora();
      // Relógio injetável pode devolver 0 (início do teste): só um sentinela
      // marca "janela ainda não aberta", senão 0 seria lido como ausente.
      if (inicioJanelaRef.current === null) inicioJanelaRef.current = t;
      bytesRef.current += bytes;

      const decorrido = t - inicioJanelaRef.current;
      if (decorrido < JANELA_AMOSTRA_MS) return;
      // No máximo uma linha por janela: se o evento chega 3 minutos depois, a
      // amostra representa o minuto todo, não 3.
      const totalBytes = bytesRef.current;
      inicioJanelaRef.current = t;
      bytesRef.current = 0;
      if (!gravar) return;
      void Promise.resolve()
        .then(() =>
          gravar({
            camera_id: cameraId,
            bytes_received: totalBytes,
            bitrate_kbps: Math.round((totalBytes * 8) / 1000 / (decorrido / 1000)),
            window_seconds: Math.round(decorrido / 1000),
            resolution: resolution ?? undefined,
            stream_type: streamType,
          })
        )
        // Falha de medição nunca interrompe o vídeo nem avisa o operador.
        .catch(() => undefined);
    },
    [cameraId, ativoRef, agora, gravar, resolution, streamType]
  );

  return { registrarFragmento };
}
