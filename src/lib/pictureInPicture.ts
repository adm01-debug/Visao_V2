/**
 * Picture-in-Picture — N-029 da auditoria.
 *
 * `docs/VIDEO_STREAMING.md:148-158` documenta o recurso desde sempre e
 * `grep -rn pictureInPicture src` dava **0**. O exemplo do doc também era
 * ingênuo: checava só `document.pictureInPictureEnabled` e chamava
 * `requestPictureInPicture()` direto, o que falha em quatro situações reais
 * de um painel de vigilância —
 *
 *   1. o elemento tem `disablePictureInPicture` (alguns players o ligam);
 *   2. o vídeo ainda não tem faixa de vídeo decodificada (`readyState` baixo),
 *      e o navegador recusa com `InvalidStateError`;
 *   3. já existe OUTRO vídeo em PiP — o navegador permite um só, então a ação
 *      correta pode ser trocar, não abrir;
 *   4. em iframe sem `allow="picture-in-picture"` a API existe mas é negada.
 *
 * A lógica de decisão fica aqui, pura, para poder ser testada sem navegador.
 */

/** Só o que esta lógica precisa de `document` — facilita o teste. */
export interface DocumentoPip {
  pictureInPictureEnabled?: boolean;
  pictureInPictureElement?: unknown;
  exitPictureInPicture?: () => Promise<void>;
}

/** Só o que esta lógica precisa de um `<video>`. */
export interface VideoPip {
  disablePictureInPicture?: boolean;
  readyState?: number;
  requestPictureInPicture?: () => Promise<unknown>;
}

/** `HTMLMediaElement.HAVE_CURRENT_DATA` — há quadro decodificado para exibir. */
export const READY_STATE_MINIMO = 2;

export type AcaoDePip = 'entrar' | 'sair' | 'indisponivel' | 'aguardando-video';

/**
 * O navegador e o elemento suportam PiP?
 *
 * Não confunde "suportado" com "pronto": vídeo ainda carregando é suportado,
 * mas não pode entrar agora — isso é `proximaAcaoDePip`.
 */
export function pipSuportado(doc: DocumentoPip | null, video: VideoPip | null): boolean {
  if (!doc || !video) return false;
  if (doc.pictureInPictureEnabled !== true) return false;
  if (video.disablePictureInPicture === true) return false;
  return typeof video.requestPictureInPicture === 'function';
}

/**
 * O que o botão deve fazer agora.
 *
 * `sair` quando ESTE vídeo é o que está em PiP. Quando outro vídeo está em PiP,
 * a ação segue sendo `entrar`: o navegador troca sozinho, e tratar como `sair`
 * fecharia a janela do vídeo errado.
 */
export function proximaAcaoDePip(doc: DocumentoPip | null, video: VideoPip | null): AcaoDePip {
  if (!pipSuportado(doc, video)) return 'indisponivel';
  if (doc!.pictureInPictureElement === video) return 'sair';
  const pronto = video!.readyState ?? 0;
  if (pronto < READY_STATE_MINIMO) return 'aguardando-video';
  return 'entrar';
}

export const ROTULOS_DE_PIP: Record<AcaoDePip, string> = {
  entrar: 'Abrir em janela flutuante',
  sair: 'Fechar janela flutuante',
  indisponivel: 'Janela flutuante não suportada neste navegador',
  'aguardando-video': 'Aguardando o vídeo carregar para abrir a janela flutuante',
};

/**
 * Executa a ação. Devolve o que de fato aconteceu, para o chamador registrar no
 * log em vez de supor. Nunca lança: PiP falha por motivo de ambiente (gesto do
 * usuário, iframe sem permissão) e isso não pode derrubar o player.
 */
export async function alternarPip(
  doc: DocumentoPip | null,
  video: VideoPip | null
): Promise<{ ok: boolean; acao: AcaoDePip; motivo?: string }> {
  const acao = proximaAcaoDePip(doc, video);
  if (acao === 'indisponivel' || acao === 'aguardando-video') {
    return { ok: false, acao, motivo: ROTULOS_DE_PIP[acao] };
  }
  try {
    if (acao === 'sair') {
      await doc!.exitPictureInPicture?.();
    } else {
      await video!.requestPictureInPicture?.();
    }
    return { ok: true, acao };
  } catch (err) {
    return {
      ok: false,
      acao,
      motivo: err instanceof Error ? err.message : 'falha desconhecida ao alternar PiP',
    };
  }
}
