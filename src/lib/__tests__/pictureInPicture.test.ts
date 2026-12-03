/**
 * N-029: `docs/VIDEO_STREAMING.md:148-158` documenta Picture-in-Picture desde
 * sempre e `grep -rn pictureInPicture src` dava 0.
 *
 * O exemplo do próprio doc era ingênuo — checava só
 * `document.pictureInPictureEnabled` e chamava `requestPictureInPicture()`.
 * Estes testes fixam as quatro situações reais que esse exemplo erra num painel
 * de vigilância: elemento com PiP desabilitado, vídeo sem quadro decodificado,
 * outro vídeo já em PiP, e falha de ambiente (iframe sem permissão, gesto
 * ausente).
 */
import { describe, it, expect, vi } from 'vitest';
import {
  pipSuportado,
  proximaAcaoDePip,
  alternarPip,
  ROTULOS_DE_PIP,
  READY_STATE_MINIMO,
  type DocumentoPip,
  type VideoPip,
} from '@/lib/pictureInPicture';

function doc(over: Partial<DocumentoPip> = {}): DocumentoPip {
  return {
    pictureInPictureEnabled: true,
    pictureInPictureElement: null,
    exitPictureInPicture: vi.fn().mockResolvedValue(undefined),
    ...over,
  };
}

function video(over: Partial<VideoPip> = {}): VideoPip {
  return {
    disablePictureInPicture: false,
    readyState: READY_STATE_MINIMO,
    requestPictureInPicture: vi.fn().mockResolvedValue({}),
    ...over,
  };
}

describe('pipSuportado', () => {
  it('suportado com navegador habilitado e elemento permitindo', () => {
    expect(pipSuportado(doc(), video())).toBe(true);
  });

  it('não suportado quando o navegador não habilita', () => {
    expect(pipSuportado(doc({ pictureInPictureEnabled: false }), video())).toBe(false);
    expect(pipSuportado(doc({ pictureInPictureEnabled: undefined }), video())).toBe(false);
  });

  it('não suportado quando o elemento tem disablePictureInPicture', () => {
    expect(pipSuportado(doc(), video({ disablePictureInPicture: true }))).toBe(false);
  });

  it('não suportado sem a função requestPictureInPicture', () => {
    expect(pipSuportado(doc(), video({ requestPictureInPicture: undefined }))).toBe(false);
  });

  it('não quebra com document ou video nulos (SSR, ref vazia)', () => {
    expect(pipSuportado(null, video())).toBe(false);
    expect(pipSuportado(doc(), null)).toBe(false);
    expect(pipSuportado(null, null)).toBe(false);
  });

  it('vídeo ainda carregando é suportado — "suportado" não é "pronto"', () => {
    expect(pipSuportado(doc(), video({ readyState: 0 }))).toBe(true);
  });
});

describe('proximaAcaoDePip', () => {
  it('entrar quando está pronto e nada está em PiP', () => {
    expect(proximaAcaoDePip(doc(), video())).toBe('entrar');
  });

  it('sair quando ESTE vídeo é o que está em PiP', () => {
    const v = video();
    expect(proximaAcaoDePip(doc({ pictureInPictureElement: v }), v)).toBe('sair');
  });

  it('entrar quando OUTRO vídeo está em PiP — o navegador troca, não fecha', () => {
    const outro = video();
    const esse = video();
    expect(proximaAcaoDePip(doc({ pictureInPictureElement: outro }), esse)).toBe('entrar');
  });

  it('aguardando-video enquanto não há quadro decodificado', () => {
    expect(proximaAcaoDePip(doc(), video({ readyState: 0 }))).toBe('aguardando-video');
    expect(proximaAcaoDePip(doc(), video({ readyState: 1 }))).toBe('aguardando-video');
    expect(proximaAcaoDePip(doc(), video({ readyState: undefined }))).toBe('aguardando-video');
  });

  it('readyState 2 já basta: há quadro para exibir', () => {
    expect(proximaAcaoDePip(doc(), video({ readyState: 2 }))).toBe('entrar');
  });

  it('indisponivel quando não há suporte', () => {
    expect(proximaAcaoDePip(doc({ pictureInPictureEnabled: false }), video())).toBe('indisponivel');
  });

  it('cada ação tem rótulo próprio, para tooltip e aria-label', () => {
    const rotulos = Object.values(ROTULOS_DE_PIP);
    expect(new Set(rotulos).size).toBe(rotulos.length);
    for (const r of rotulos) expect(r.length).toBeGreaterThan(10);
  });
});

describe('alternarPip', () => {
  it('entra chamando requestPictureInPicture', async () => {
    const v = video();
    const r = await alternarPip(doc(), v);
    expect(r).toEqual({ ok: true, acao: 'entrar' });
    expect(v.requestPictureInPicture).toHaveBeenCalledTimes(1);
  });

  it('sai chamando exitPictureInPicture, não request', async () => {
    const v = video();
    const d = doc({ pictureInPictureElement: v });
    const r = await alternarPip(d, v);
    expect(r).toEqual({ ok: true, acao: 'sair' });
    expect(d.exitPictureInPicture).toHaveBeenCalledTimes(1);
    expect(v.requestPictureInPicture).not.toHaveBeenCalled();
  });

  it('não chama nada quando indisponível, e explica', async () => {
    const v = video({ disablePictureInPicture: true });
    const r = await alternarPip(doc(), v);
    expect(r.ok).toBe(false);
    expect(r.acao).toBe('indisponivel');
    expect(r.motivo).toBe(ROTULOS_DE_PIP.indisponivel);
    expect(v.requestPictureInPicture).not.toHaveBeenCalled();
  });

  it('não chama nada enquanto o vídeo não tem quadro', async () => {
    const v = video({ readyState: 0 });
    const r = await alternarPip(doc(), v);
    expect(r.acao).toBe('aguardando-video');
    expect(v.requestPictureInPicture).not.toHaveBeenCalled();
  });

  it('falha de ambiente não lança: devolve o motivo (iframe sem permissão)', async () => {
    const v = video({
      requestPictureInPicture: vi
        .fn()
        .mockRejectedValue(new Error('Picture-in-Picture is not allowed in this frame')),
    });
    const r = await alternarPip(doc(), v);
    expect(r.ok).toBe(false);
    expect(r.acao).toBe('entrar');
    expect(r.motivo).toContain('not allowed');
  });

  it('falha ao sair também é tratada', async () => {
    const v = video();
    const d = doc({
      pictureInPictureElement: v,
      exitPictureInPicture: vi.fn().mockRejectedValue(new Error('no PiP window')),
    });
    const r = await alternarPip(d, v);
    expect(r.ok).toBe(false);
    expect(r.motivo).toContain('no PiP window');
  });
});
