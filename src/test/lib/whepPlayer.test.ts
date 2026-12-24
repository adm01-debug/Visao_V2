/**
 * N-027 da auditoria: `grep -rn "RTCPeerConnection\|/whep" src` dava 0 — o tipo
 * `'webrtc'` existia e a URL base era montada, mas nenhum cliente abria sessão.
 * Estes testes fixam as decisões que o player não pode errar: qual endpoint
 * usar, quando uma base `localhost:8889` de desenvolvimento deve ser ignorada
 * em produção, e que ICE nunca fica sem STUN.
 */
import { describe, it, expect } from 'vitest';
import {
  ICE_SERVIDORES_PADRAO,
  baseEhLocal,
  caminhoDoStream,
  classificarFalhaWhep,
  lerIceServers,
  mensagemDeFalhaWhep,
  montarEndpointWhep,
  normalizarBaseWhep,
} from '@/lib/whepPlayer';

describe('normalizarBaseWhep', () => {
  it('remove barra final e o sufixo /whep', () => {
    expect(normalizarBaseWhep('http://stream.local:8889/')).toBe('http://stream.local:8889');
    expect(normalizarBaseWhep('https://stream.local/whep')).toBe('https://stream.local');
    expect(normalizarBaseWhep(' https://stream.local/whep/ ')).toBe('https://stream.local');
  });

  it('recusa base sem protocolo HTTP ou vazia', () => {
    expect(normalizarBaseWhep('')).toBeNull();
    expect(normalizarBaseWhep(null)).toBeNull();
    expect(normalizarBaseWhep('stream.local:8889')).toBeNull();
    expect(normalizarBaseWhep('rtsp://stream.local:8554')).toBeNull();
  });
});

describe('baseEhLocal', () => {
  it('reconhece loopback com e sem porta', () => {
    expect(baseEhLocal('http://localhost:8889')).toBe(true);
    expect(baseEhLocal('http://127.0.0.1:8889')).toBe(true);
    expect(baseEhLocal('https://stream.seudominio.com.br')).toBe(false);
  });
});

describe('caminhoDoStream', () => {
  it('descarta o nome do arquivo do HLS', () => {
    expect(caminhoDoStream('https://stream.local/cam1/index.m3u8')).toBe('cam1');
    expect(caminhoDoStream('https://stream.local/loja/cam1/index.m3u8')).toBe('loja/cam1');
  });

  it('aceita caminho direto do WebRTC e do RTSP', () => {
    expect(caminhoDoStream('http://stream.local:8889/cam1')).toBe('cam1');
    expect(caminhoDoStream('rtsp://stream.local:8554/cam1')).toBe('cam1');
  });

  it('não inventa caminho quando a URL é só o host', () => {
    expect(caminhoDoStream('https://stream.local')).toBeNull();
    expect(caminhoDoStream('https://stream.local/')).toBeNull();
    expect(caminhoDoStream('')).toBeNull();
  });
});

describe('montarEndpointWhep', () => {
  it('usa a URL como está quando já é endpoint WHEP', () => {
    expect(
      montarEndpointWhep({ streamUrl: 'https://stream.local/cam1/whep', baseWebrtc: null })
    ).toBe('https://stream.local/cam1/whep');
  });

  it('prefere a base WebRTC configurada quando ela é pública', () => {
    expect(
      montarEndpointWhep({
        streamUrl: 'https://stream.local/cam1/index.m3u8',
        baseWebrtc: 'https://webrtc.local:8889/',
      })
    ).toBe('https://webrtc.local:8889/cam1/whep');
  });

  it('ignora a base localhost de desenvolvimento quando o stream é público', () => {
    expect(
      montarEndpointWhep({
        streamUrl: 'https://stream.seudominio.com.br/cam1/index.m3u8',
        baseWebrtc: 'http://localhost:8889',
      })
    ).toBe('https://stream.seudominio.com.br/cam1/whep');
  });

  it('usa a base localhost quando o próprio stream também é local', () => {
    expect(
      montarEndpointWhep({
        streamUrl: 'http://localhost:8888/cam1/index.m3u8',
        baseWebrtc: 'http://localhost:8889',
      })
    ).toBe('http://localhost:8889/cam1/whep');
  });

  it('devolve null sem caminho identificável', () => {
    expect(montarEndpointWhep({ streamUrl: 'https://stream.local', baseWebrtc: null })).toBeNull();
    expect(montarEndpointWhep({ streamUrl: '', baseWebrtc: null })).toBeNull();
  });
});

describe('lerIceServers', () => {
  it('cai no STUN padrão sem configuração', () => {
    expect(lerIceServers(undefined)).toEqual(ICE_SERVIDORES_PADRAO);
    expect(lerIceServers('')).toEqual(ICE_SERVIDORES_PADRAO);
    expect(lerIceServers('   ')).toEqual(ICE_SERVIDORES_PADRAO);
  });

  it('cai no STUN padrão quando o JSON é inválido ou não é lista', () => {
    expect(lerIceServers('{opa')).toEqual(ICE_SERVIDORES_PADRAO);
    expect(lerIceServers('{"urls":"stun:host"}')).toEqual(ICE_SERVIDORES_PADRAO);
  });

  it('lê TURN com credencial', () => {
    const bruto = JSON.stringify([
      { urls: 'turn:turn.local:3478', username: 'u', credential: 'p' },
    ]);
    expect(lerIceServers(bruto)).toEqual([
      { urls: 'turn:turn.local:3478', username: 'u', credential: 'p' },
    ]);
  });

  it('descarta entradas sem urls e mantém as válidas', () => {
    const bruto = JSON.stringify([
      { urls: '' },
      { username: 'sem-url' },
      { urls: ['stun:a', 'turn:b'] },
    ]);
    expect(lerIceServers(bruto)).toEqual([{ urls: ['stun:a', 'turn:b'] }]);
  });

  it('não devolve lista vazia quando todas as entradas são inválidas', () => {
    expect(lerIceServers(JSON.stringify([{ urls: '' }]))).toEqual(ICE_SERVIDORES_PADRAO);
  });
});

describe('classificarFalhaWhep', () => {
  it('mapeia os status do POST /whep', () => {
    expect(classificarFalhaWhep(401)).toBe('credencial');
    expect(classificarFalhaWhep(403)).toBe('credencial');
    expect(classificarFalhaWhep(404)).toBe('stream_ausente');
    expect(classificarFalhaWhep(400)).toBe('negociacao');
    expect(classificarFalhaWhep(415)).toBe('negociacao');
    expect(classificarFalhaWhep(503)).toBe('servidor');
    expect(classificarFalhaWhep(undefined)).toBe('rede');
  });

  it('explica a falha em português e anuncia o fallback', () => {
    expect(mensagemDeFalhaWhep('credencial')).toContain('HLS');
    expect(mensagemDeFalhaWhep('stream_ausente')).toContain('HLS');
    expect(mensagemDeFalhaWhep('rede')).toContain('HLS');
  });
});
