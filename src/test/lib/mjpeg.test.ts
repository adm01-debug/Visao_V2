import { describe, expect, it } from 'vitest';
import { montarSrcMjpeg, urlRenderizavelEmImg } from '@/lib/mjpeg';

describe('montarSrcMjpeg', () => {
  it('acrescenta o nonce sem mexer no caminho', () => {
    expect(montarSrcMjpeg('http://cam.local:8080/video.mjpg', 123)).toBe(
      'http://cam.local:8080/video.mjpg?_ts=123'
    );
  });

  it('preserva query ja existente', () => {
    expect(montarSrcMjpeg('http://cam.local/stream?ch=2', 9)).toBe(
      'http://cam.local/stream?ch=2&_ts=9'
    );
  });

  it('troca o nonce anterior em vez de acumular', () => {
    expect(montarSrcMjpeg('http://cam.local/stream?_ts=1&ch=2', 7)).toBe(
      'http://cam.local/stream?_ts=7&ch=2'
    );
  });

  it('devolve vazio quando nao ha URL', () => {
    expect(montarSrcMjpeg('', 1)).toBe('');
    expect(montarSrcMjpeg('   ', 1)).toBe('');
  });
});

describe('urlRenderizavelEmImg', () => {
  it('aceita http e https', () => {
    expect(urlRenderizavelEmImg('http://cam/video.mjpg')).toBe(true);
    expect(urlRenderizavelEmImg('HTTPS://cam/video.mjpg')).toBe(true);
  });

  it('recusa rtsp e caminho relativo', () => {
    expect(urlRenderizavelEmImg('rtsp://cam/video')).toBe(false);
    expect(urlRenderizavelEmImg('/video.mjpg')).toBe(false);
  });
});
