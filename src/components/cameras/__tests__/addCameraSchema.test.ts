import { describe, expect, it } from 'vitest';
import { stripUrlCredentials } from '../addCameraSchema';

describe('stripUrlCredentials (N-004)', () => {
  it('remove usuario e senha embutidos da URL RTSP', () => {
    expect(stripUrlCredentials('rtsp://admin:s3nh4@10.0.0.9:554/cam/realmonitor')).toBe(
      'rtsp://10.0.0.9:554/cam/realmonitor'
    );
  });

  it('remove credencial com caracteres escapados', () => {
    const saida = stripUrlCredentials(
      'rtsp://user%40casa:p%40ss@192.168.0.10/Streaming/Channels/101'
    );
    expect(saida).toBe('rtsp://192.168.0.10/Streaming/Channels/101');
    expect(saida).not.toContain('p%40ss');
  });

  it('devolve a URL intacta quando nao ha credencial', () => {
    const url = 'rtsp://10.0.0.9:554/cam/realmonitor';
    expect(stripUrlCredentials(url)).toBe(url);
  });

  it('devolve o texto original quando a URL e invalida', () => {
    expect(stripUrlCredentials('nao-e-url')).toBe('nao-e-url');
  });
});
