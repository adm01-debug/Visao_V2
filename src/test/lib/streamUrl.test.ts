import { describe, expect, it } from 'vitest';
import { urlEfetivaDoStream } from '@/lib/streamUrl';

describe('urlEfetivaDoStream', () => {
  it('devolve string vazia quando a camera nao tem URL (sem stream de teste)', () => {
    expect(urlEfetivaDoStream(undefined)).toBe('');
    expect(urlEfetivaDoStream(null)).toBe('');
    expect(urlEfetivaDoStream('')).toBe('');
    expect(urlEfetivaDoStream('   ')).toBe('');
  });

  it('devolve a URL configurada sem espacos nas pontas', () => {
    expect(urlEfetivaDoStream('  https://cdn.exemplo/cam.m3u8 ')).toBe(
      'https://cdn.exemplo/cam.m3u8'
    );
  });
});
