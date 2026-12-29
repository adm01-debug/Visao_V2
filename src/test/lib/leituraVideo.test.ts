/**
 * E142 / N-033 — o video so toca para quem tem acesso.
 *
 * O `mediamtx.yml` endurecido exige usuario para assistir. Estes testes fixam
 * as duas decisoes do front que nao podem errar: o token nunca sai para um host
 * fora de `VITE_VIDEO_AUTH_ORIGINS`, e sem sessao a requisicao vai sem
 * credencial (o servidor responde 401) em vez de levar um token qualquer.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const getSession = vi.hoisted(() => vi.fn());

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { auth: { getSession } },
}));

import {
  HEADER_TOKEN_LEITURA,
  cabecalhosDeLeitura,
  origensDeVideoAceitas,
  urlPodeReceberToken,
} from '@/lib/leituraVideo';

const jwpHtml = (payload: Record<string, unknown>) =>
  `cabecalho.${btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_')}.assinatura`;

describe('origensDeVideoAceitas', () => {
  it('aceita lista separada por virgula e normaliza para origin', () => {
    const origens = origensDeVideoAceitas('https://video.visao.app/player, https://cdn.visao.app');
    expect(origens).toEqual(['https://video.visao.app', 'https://cdn.visao.app']);
  });

  it('sem configuracao nao aceita nenhum host', () => {
    expect(origensDeVideoAceitas(undefined)).toEqual([]);
    expect(origensDeVideoAceitas('')).toEqual([]);
    expect(origensDeVideoAceitas(true)).toEqual([]);
  });

  it('descarta entrada invalida sem derrubar as demais', () => {
    expect(origensDeVideoAceitas('nao-e-url, https://video.visao.app')).toEqual([
      'https://video.visao.app',
    ]);
  });
});

describe('urlPodeReceberToken', () => {
  const origens = ['https://video.visao.app'];

  it('aceita stream do dominio configurado', () => {
    expect(urlPodeReceberToken('https://video.visao.app/cam/index.m3u8', origens)).toBe(true);
  });

  it('recusa outro dominio mesmo que o caminho pareca o mesmo', () => {
    expect(urlPodeReceberToken('https://atacante.example/cam/index.m3u8', origens)).toBe(false);
  });

  it('recusa quando nao ha dominio configurado', () => {
    expect(urlPodeReceberToken('https://video.visao.app/cam/index.m3u8', [])).toBe(false);
  });
});

describe('cabecalhosDeLeitura', () => {
  const origens = ['https://video.visao.app'];

  beforeEach(() => {
    getSession.mockReset();
  });

  it('manda o token da sessao no dominio autorizado', async () => {
    const token = jwpHtml({ sub: 'u1', exp: 1_900_000_000 });
    getSession.mockResolvedValue({ data: { session: { access_token: token } } });

    const cabecalhos = await cabecalhosDeLeitura('https://video.visao.app/cam/index.m3u8', origens);
    expect(cabecalhos[HEADER_TOKEN_LEITURA]).toBe(token);
  });

  it('nao consulta a sessao para dominio fora da lista', async () => {
    const cabecalhos = await cabecalhosDeLeitura(
      'https://atacante.example/cam/index.m3u8',
      origens
    );
    expect(cabecalhos).toEqual({});
    expect(getSession).not.toHaveBeenCalled();
  });

  it('sem sessao vai sem credencial, em vez de inventar token', async () => {
    getSession.mockResolvedValue({ data: { session: null } });
    const cabecalhos = await cabecalhosDeLeitura('https://video.visao.app/cam/index.m3u8', origens);
    expect(cabecalhos).toEqual({});
  });
});
