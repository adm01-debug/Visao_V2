/**
 * VISÃO - WHEP Connection Handler (WebRTC de baixa latência)
 *
 * Usado quando a câmera está configurada com protocolo `webrtc`. Abre a sessão
 * WHEP no MediaMTX (`POST <base>/<path>/whep` com a oferta SDP), anexa o stream
 * remoto ao `<video>` e, quando o navegador ou o servidor não colaboram, avisa
 * o chamador para cair no HLS — a tela nunca fica sem imagem por causa do
 * WebRTC.
 */
import { useCallback, useRef } from 'react';
import { cabecalhosDeLeitura, origensDeVideoAceitas } from '@/lib/leituraVideo';
import {
  montarEndpointWhep,
  lerIceServers,
  classificarFalhaWhep,
  mensagemDeFalhaWhep,
} from '@/lib/whepPlayer';

interface UseWhepConnectionOptions {
  url: string;
  videoRef: React.RefObject<HTMLVideoElement>;
  baseWebrtc?: string | null;
  autoPlay?: boolean;
  setStatus: (status: string) => void;
  setError: (code: string, details?: string, recoverable?: boolean) => void;
  clearError: () => void;
  updateState: (updates: Record<string, unknown>) => void;
  play: () => Promise<void>;
  /** Chamado quando o WHEP não abriu: o chamador decide o fallback (HLS). */
  onFallback: (motivo: string) => void;
}

export function useWhepConnection(options: UseWhepConnectionOptions) {
  const {
    url,
    videoRef,
    baseWebrtc,
    autoPlay = true,
    setStatus,
    setError,
    clearError,
    updateState,
    play,
    onFallback,
  } = options;

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const sessionUrlRef = useRef<string | null>(null);

  const closeWhep = useCallback(() => {
    const pc = pcRef.current;
    pcRef.current = null;
    if (pc) {
      try {
        pc.getSenders().forEach((sender) => {
          try {
            pc.removeTrack(sender);
          } catch {
            /* remoção de track é melhor esforço */
          }
        });
        pc.close();
      } catch {
        /* fechar peer connection nunca deve derrubar o player */
      }
    }
    const sessao = sessionUrlRef.current;
    sessionUrlRef.current = null;
    if (sessao) {
      // MediaMTX encerra a sessão no DELETE; falha aqui não afeta a UI.
      void fetch(sessao, { method: 'DELETE' }).catch(() => undefined);
    }
    const video = videoRef.current;
    if (video && video.srcObject) {
      video.srcObject = null;
    }
  }, [videoRef]);

  const connectWhep = useCallback(async () => {
    const video = videoRef.current;
    if (!video) {
      setError('UNKNOWN', 'Elemento de vídeo não encontrado');
      return;
    }
    closeWhep();

    if (typeof RTCPeerConnection === 'undefined') {
      onFallback('Este navegador não tem WebRTC disponível.');
      return;
    }

    const endpoint = montarEndpointWhep({ streamUrl: url, baseWebrtc });
    if (!endpoint) {
      onFallback('Não foi possível montar o endereço WebRTC deste stream.');
      return;
    }

    setStatus('connecting');
    clearError();

    try {
      const pc = new RTCPeerConnection({
        iceServers: lerIceServers(import.meta.env.VITE_WEBRTC_ICE_SERVERS),
      });
      pcRef.current = pc;
      pc.addTransceiver('video', { direction: 'recvonly' });
      pc.addTransceiver('audio', { direction: 'recvonly' });

      pc.ontrack = (evento) => {
        const [stream] = evento.streams;
        if (!stream) return;
        video.srcObject = stream;
        video.onloadedmetadata = () => {
          updateState({
            stats: {
              resolution: { width: video.videoWidth, height: video.videoHeight },
            },
          });
          if (autoPlay) void play();
        };
      };

      const oferta = await pc.createOffer();
      await pc.setLocalDescription(oferta);

      // E142/N-033: mesma credencial do HLS, so no dominio de video configurado.
      const cabecalhosVideo = await cabecalhosDeLeitura(
        endpoint,
        origensDeVideoAceitas(import.meta.env.VITE_VIDEO_AUTH_ORIGINS)
      );

      const resposta = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/sdp', ...cabecalhosVideo },
        body: oferta.sdp ?? '',
      });

      if (!resposta.ok) {
        const falha = classificarFalhaWhep(resposta.status);
        const mensagem = mensagemDeFalhaWhep(falha);
        closeWhep();
        setError('WEBRTC_ERROR', mensagem, true);
        onFallback(mensagem);
        return;
      }

      const sessao = resposta.headers.get('Location');
      sessionUrlRef.current = sessao ? new URL(sessao, endpoint).toString() : endpoint;

      const sdpResposta = await resposta.text();
      await pc.setRemoteDescription({ type: 'answer', sdp: sdpResposta });
      setStatus('connected');
    } catch (erro) {
      const mensagem = mensagemDeFalhaWhep('rede');
      closeWhep();
      setError('WEBRTC_ERROR', erro instanceof Error ? erro.message : mensagem, true);
      onFallback(mensagem);
    }
  }, [
    url,
    baseWebrtc,
    videoRef,
    autoPlay,
    setStatus,
    setError,
    clearError,
    updateState,
    play,
    onFallback,
    closeWhep,
  ]);

  return { connectWhep, closeWhep };
}

export default useWhepConnection;
