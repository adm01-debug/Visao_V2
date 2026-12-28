import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { recusaPorEndereco } from '../enderecoDaCamera.ts';

const codigo = (host: unknown, porta: unknown = 80) => recusaPorEndereco(host, porta)?.error;

Deno.test('endereço externo de câmera passa', () => {
  for (const host of [
    '203.0.113.10',
    'loja.ddns.net',
    'loja.ddns.net.',
    'LOJA.ddns.net',
    'localloja.com.br',
    '172.32.0.1',
    '100.128.0.1',
    '100.63.0.1',
    '198.20.0.1',
    '192.0.1.1',
    '223.255.0.1',
  ]) {
    assertEquals(codigo(host, 8080), undefined, host);
  }
  assertEquals(codigo('203.0.113.10', '554'), undefined);
});

Deno.test('rede interna é recusada, em qualquer forma de escrever', () => {
  for (const host of [
    'localhost',
    'localhost.',
    'camera.local',
    'servico.internal.',
    '127.0.0.1',
    '127.0.0.1.',
    '10.0.0.5',
    '172.20.0.1',
    '192.168.1.64',
    '169.254.1.1',
    '0.0.0.0',
    '100.64.0.1',
    '100.127.255.1',
    '192.0.0.1',
    '198.18.0.1',
    '198.19.255.1',
    '224.0.0.1',
    '255.255.255.255',
    '2130706433', // 127.0.0.1 em um número só
    '0x7f.1',
    '[::1]',
    '[::ffff:127.0.0.1]',
    '[::ffff:169.254.1.1]',
    '[fd00::1]',
    '[fe80::1]',
    '[2001:db8::1]',
  ]) {
    assertEquals(codigo(host), 'private_host_blocked', host);
  }
});

Deno.test('a porta é um número de 1 a 65535 e nada mais', () => {
  for (const porta of [
    0,
    65536,
    -1,
    80.5,
    'abc',
    '',
    null,
    '80@127.0.0.1',
    '80@[::1]:80',
    '80/x',
    '80#',
  ]) {
    assertEquals(codigo('203.0.113.10', porta), 'invalid_endpoint', String(porta));
  }
  assertEquals(recusaPorEndereco('203.0.113.10', undefined)?.error, 'invalid_endpoint');
});

Deno.test('o endereço é só o host', () => {
  for (const host of [
    'x@127.0.0.1',
    'x:y@10.0.0.5',
    '203.0.113.10/x',
    '203.0.113.10?x',
    '203.0.113.10#x',
    '203.0.113.10:80@127.0.0.1',
    '203.0.113.10\\x',
    '::1',
    '',
  ]) {
    assertEquals(codigo(host), 'invalid_endpoint', String(host));
  }
});
