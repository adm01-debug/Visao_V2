import { describe, it, expect } from 'vitest';
import { dataUrlParaBlob, erroDoUpload, nomeDoArquivo } from '@/lib/snapshotPersist';

const JPEG_1PX =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==';

describe('dataUrlParaBlob', () => {
  it('converte um data URL de JPEG em Blob do mesmo tipo', async () => {
    const blob = dataUrlParaBlob(JPEG_1PX);
    expect(blob).not.toBeNull();
    expect(blob?.type).toBe('image/jpeg');
    expect(blob!.size).toBeGreaterThan(0);
    const bytes = new Uint8Array(await blob!.arrayBuffer());
    expect(bytes[0]).toBe(0xff);
    expect(bytes[1]).toBe(0xd8);
  });

  it('devolve null para entrada vazia, nula ou que nao e data URL', () => {
    expect(dataUrlParaBlob(null)).toBeNull();
    expect(dataUrlParaBlob(undefined)).toBeNull();
    expect(dataUrlParaBlob('')).toBeNull();
    expect(dataUrlParaBlob('https://exemplo/x.jpg')).toBeNull();
    expect(dataUrlParaBlob('data:text/plain;base64,QUJD')).toBeNull();
  });

  it('devolve null quando o base64 esta corrompido', () => {
    expect(dataUrlParaBlob('data:image/png;base64,%%%nao-e-base64%%%')).toBeNull();
  });
});

describe('nomeDoArquivo', () => {
  it('usa o id da camera e o timestamp em ms', () => {
    const agora = new Date('2026-12-08T12:00:00.000Z');
    expect(nomeDoArquivo('abc-123', agora)).toBe(`snapshot_abc-123_${agora.getTime()}.jpg`);
  });
});

describe('erroDoUpload', () => {
  it('traduz os motivos conhecidos', () => {
    expect(erroDoUpload(new Error('no_session'))).toBe('sessão expirada');
    expect(erroDoUpload('401 Unauthorized')).toBe('sessão expirada');
    expect(erroDoUpload(new Error('429 rate limited'))).toBe('muitas capturas em pouco tempo');
    expect(erroDoUpload(new Error('File exceeds 10 MB'))).toBe('imagem grande demais');
    expect(erroDoUpload(new Error('checksum divergente'))).toBe('imagem corrompida');
  });

  it('mantem mensagens desconhecidas curtas e nunca devolve vazio', () => {
    expect(erroDoUpload(new Error('erro estranho do servidor'))).toBe('erro estranho do servidor');
    expect(erroDoUpload(undefined)).toBe('falha_upload');
    expect(erroDoUpload('')).toBe('falha ao salvar');
  });
});
