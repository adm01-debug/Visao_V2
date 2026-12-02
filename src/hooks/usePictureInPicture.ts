/**
 * Hook de Picture-in-Picture para os players de vídeo.
 *
 * A decisão de "o que o botão faz agora" vive em `@/lib/pictureInPicture`,
 * pura e testada. Aqui ficam só as partes que precisam do DOM: assinar os
 * eventos `enterpictureinpicture`/`leavepictureinpicture` (a janela pode ser
 * fechada pelo próprio navegador, sem passar pelo nosso botão) e reagir ao
 * `loadeddata` (um stream de câmera costuma montar o `<video>` antes de ter
 * quadro, e sem isso o botão ficaria desabilitado para sempre).
 */
import { useCallback, useEffect, useState, type RefObject } from 'react';
import { logger } from '@/lib/logger';
import {
  alternarPip,
  proximaAcaoDePip,
  ROTULOS_DE_PIP,
  type AcaoDePip,
} from '@/lib/pictureInPicture';

export interface UsePictureInPictureReturn {
  /** Ação que o botão executa agora. */
  acao: AcaoDePip;
  /** Rótulo pronto para `tooltip`/`aria-label`. */
  rotulo: string;
  /** Este vídeo está na janela flutuante. */
  ativo: boolean;
  /** O botão deve estar desabilitado. */
  desabilitado: boolean;
  alternar: () => Promise<void>;
}

export function usePictureInPicture(
  videoRef: RefObject<HTMLVideoElement | null>
): UsePictureInPictureReturn {
  const [acao, setAcao] = useState<AcaoDePip>('indisponivel');

  const recalcular = useCallback(() => {
    const doc = typeof document === 'undefined' ? null : document;
    setAcao(proximaAcaoDePip(doc, videoRef.current));
  }, [videoRef]);

  useEffect(() => {
    recalcular();
    const video = videoRef.current;
    if (!video) return;

    // `enter`/`leave` cobrem o fechamento pela janela do navegador, que não
    // passa pelo nosso botão. `loadeddata` cobre o stream que montou sem
    // quadro ainda: sem ele o botão ficava desabilitado para sempre.
    const eventos: Array<keyof HTMLVideoElementEventMap> = [
      'enterpictureinpicture',
      'leavepictureinpicture',
      'loadeddata',
      'emptied',
    ];
    for (const e of eventos) video.addEventListener(e, recalcular);
    return () => {
      for (const e of eventos) video.removeEventListener(e, recalcular);
    };
  }, [videoRef, recalcular]);

  const alternar = useCallback(async () => {
    const doc = typeof document === 'undefined' ? null : document;
    const r = await alternarPip(doc, videoRef.current);
    if (!r.ok) {
      logger.warn('picture-in-picture nao alternou', { acao: r.acao, motivo: r.motivo });
    }
    recalcular();
  }, [videoRef, recalcular]);

  return {
    acao,
    rotulo: ROTULOS_DE_PIP[acao],
    ativo: acao === 'sair',
    desabilitado: acao === 'indisponivel' || acao === 'aguardando-video',
    alternar,
  };
}
