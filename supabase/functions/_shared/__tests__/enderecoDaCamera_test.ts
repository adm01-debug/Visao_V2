import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { recusaPorEndereco } from '../enderecoDaCamera.ts';

const url = (host: string, porta: string | number = 80) =>
  `http://${host}:${porta}/onvif/device_service`;

Deno.test('endereço externo de câmera passa', () => {
  for (const host of ['203.0.113.10', 'loja.ddns.net', '172.32.0.1']) {
    assertEquals(recusaPorEndereco(url(host, 8080)), null);
  }
});

Deno.test('rede interna é recusada com explicação, em qualquer forma de escrever', () => {
  for (const host of [
    'localhost',
    '127.0.0.1',
    '10.0.0.5',
    '172.20.0.1',
    '192.168.1.64',
    '169.254.1.1',
    '0.0.0.0',
    '2130706433', // 127.0.0.1 em um número só
    '0x7f.1',
  ]) {
    assertEquals(recusaPorEndereco(url(host))?.error, 'private_host_blocked', host);
  }
});

Deno.test('o destino conferido é o da URL montada, não o do campo endereço', () => {
  assertEquals(
    recusaPorEndereco(url('203.0.113.10', '80@127.0.0.1'))?.error,
    'private_host_blocked'
  );
  assertEquals(recusaPorEndereco(url('203.0.113.10', 'abc'))?.error, 'invalid_endpoint');
});
