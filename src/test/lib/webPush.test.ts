import { describe, it, expect } from 'vitest';
import {
  base64UrlParaBytes,
  chaveVapidValida,
  extrairAssinatura,
  mesmaAssinatura,
  erroDeAssinaturaSemHandler,
  descreverErroAssinatura,
} from '@/lib/webPush';

// 65 bytes: 0x04 + 64 bytes arbitrários, em base64url
const bytesChave = new Uint8Array(65);
bytesChave[0] = 0x04;
for (let i = 1; i < 65; i += 1) bytesChave[i] = i;
const chaveValida = Buffer.from(bytesChave).toString('base64url');

describe('base64UrlParaBytes', () => {
  it('converte base64url com padding implícito', () => {
    expect(Array.from(base64UrlParaBytes('AQAB'))).toEqual([1, 0, 1]);
    expect(Array.from(base64UrlParaBytes('-_-_'))).toEqual([251, 255, 191]);
  });
});

describe('chaveVapidValida', () => {
  it('aceita chave P-256 sem compressão de 65 bytes', () => {
    expect(chaveVapidValida(chaveValida)).toBe(true);
  });

  it('recusa vazio, chave curta e chave sem o prefixo 0x04', () => {
    expect(chaveVapidValida('')).toBe(false);
    expect(chaveVapidValida(null)).toBe(false);
    expect(chaveVapidValida(Buffer.from([1, 2, 3]).toString('base64url'))).toBe(false);
    const semPrefixo = new Uint8Array(65).fill(9);
    expect(chaveVapidValida(Buffer.from(semPrefixo).toString('base64url'))).toBe(false);
  });

  it('recusa texto que não é base64', () => {
    expect(chaveVapidValida('não-é-base64!!')).toBe(false);
  });
});

describe('extrairAssinatura', () => {
  const assinatura = {
    toJSON: () => ({
      endpoint: 'https://push.example/abc',
      keys: { p256dh: 'pk', auth: 'au' },
    }),
    endpoint: 'https://push.example/abc',
  } as unknown as PushSubscription;

  it('devolve endpoint e chaves', () => {
    expect(extrairAssinatura(assinatura)).toEqual({
      endpoint: 'https://push.example/abc',
      keys: { p256dh: 'pk', auth: 'au' },
    });
  });

  it('devolve null quando o navegador omite as chaves', () => {
    const incompleta = {
      toJSON: () => ({ endpoint: 'https://push.example/abc' }),
      endpoint: 'https://push.example/abc',
    } as unknown as PushSubscription;
    expect(extrairAssinatura(incompleta)).toBeNull();
    expect(extrairAssinatura(null)).toBeNull();
  });
});

describe('mesmaAssinatura', () => {
  it('compara pelo endpoint', () => {
    const a = { endpoint: 'e1', keys: { p256dh: 'x', auth: 'y' } };
    const b = { endpoint: 'e1', keys: { p256dh: 'x', auth: 'y' } };
    const c = { endpoint: 'e2', keys: { p256dh: 'x', auth: 'y' } };
    expect(mesmaAssinatura(a, b)).toBe(true);
    expect(mesmaAssinatura(a, c)).toBe(false);
    expect(mesmaAssinatura(a, null)).toBe(false);
  });
});

describe('mensagens de erro', () => {
  it('traduz a falha de service worker inativo', () => {
    const erro = new Error('Registration failed - no active Service Worker');
    expect(erroDeAssinaturaSemHandler(erro)).toBe(true);
    expect(descreverErroAssinatura(erro)).toContain('service worker');
  });

  it('preserva a mensagem de outros erros', () => {
    expect(descreverErroAssinatura(new Error('Permission denied'))).toBe('Permission denied');
    expect(descreverErroAssinatura(undefined)).toContain('Não foi possível');
  });
});
