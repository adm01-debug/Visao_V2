import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  configDeEnvioDeEmail,
  enderecoDoRemetente,
  REMETENTE_PADRAO,
  remetenteDoAlerta,
} from '../emailRemetente.ts';

Deno.test('E058: sem variavel cai no remetente padrao', () => {
  assertEquals(remetenteDoAlerta(null), REMETENTE_PADRAO);
  assertEquals(remetenteDoAlerta('   '), REMETENTE_PADRAO);
});

Deno.test('E058: aceita nome e endereco', () => {
  assertEquals(remetenteDoAlerta('VISÃO <avisos@visao.com.br>'), 'VISÃO <avisos@visao.com.br>');
  assertEquals(enderecoDoRemetente('VISÃO <avisos@visao.com.br>'), 'avisos@visao.com.br');
});

Deno.test('E058: aceita so o endereco', () => {
  assertEquals(remetenteDoAlerta('avisos@visao.com.br'), 'avisos@visao.com.br');
  assertEquals(enderecoDoRemetente('avisos@visao.com.br'), 'avisos@visao.com.br');
});

Deno.test('E058: valor invalido nao derruba o envio', () => {
  assertEquals(remetenteDoAlerta('sem-arroba'), REMETENTE_PADRAO);
  assertEquals(remetenteDoAlerta('VISÃO <>'), REMETENTE_PADRAO);
});

Deno.test('E058: config sem chave devolve apiKey nula (edge responde 503)', () => {
  const c = configDeEnvioDeEmail((k) => (k === 'ALERT_EMAIL_FROM' ? 'x@y.com' : undefined));
  assertEquals(c.apiKey, null);
  assertEquals(c.remetente, 'x@y.com');
  assertEquals(c.responderPara, 'x@y.com');
});

Deno.test('E058: config com chave e reply_to proprio', () => {
  const c = configDeEnvioDeEmail((k) =>
    k === 'RESEND_API_KEY'
      ? 're_123'
      : k === 'ALERT_EMAIL_REPLY_TO'
        ? 'suporte@visao.app'
        : undefined
  );
  assertEquals(c.apiKey, 're_123');
  assertEquals(c.responderPara, 'suporte@visao.app');
  assertEquals(c.remetente, REMETENTE_PADRAO);
});
