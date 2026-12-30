import { assertEquals, assert } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { maskSecrets, maskString, maskPii, maskPiiString } from '../maskSecrets.ts';

Deno.test('maskString oculta user:pass simples', () => {
  assertEquals(
    maskString('rtsp://admin:Secret1!@cam.local:554/live'),
    'rtsp://***:***@cam.local:554/live'
  );
});

Deno.test('maskString é robusto a @ na senha (Fortress 4)', () => {
  assertEquals(maskString('rtsp://admin:p@ssw0rd@10.0.0.1/live'), 'rtsp://***:***@10.0.0.1/live');
  assertEquals(maskString('rtsp://admin:p@ss:wo@rd@host:554/x'), 'rtsp://***:***@host:554/x');
});

Deno.test('maskString mantém URL sem credenciais', () => {
  assertEquals(maskString('http://public/live'), 'http://public/live');
  assertEquals(maskString('https://api.example.com/v1/x'), 'https://api.example.com/v1/x');
});

Deno.test('maskString mascara múltiplas URLs na mesma linha', () => {
  const s = 'primary=rtsp://a:b@h1/s sub=rtsp://c:d@h2/s open=http://x/y';
  const out = maskString(s);
  assert(!out.includes(':b@') && !out.includes(':d@'));
  assert(out.includes('://***:***@h1'));
  assert(out.includes('://***:***@h2'));
  assert(out.includes('http://x/y'));
});

Deno.test('maskString mascara query params sensíveis', () => {
  assertEquals(maskString('https://x/y?password=hunter2&z=1'), 'https://x/y?password=***&z=1');
  assertEquals(
    maskString('https://x/y?token=abc.def&apikey=xyz'),
    'https://x/y?token=***&apikey=***'
  );
});

Deno.test('maskString mascara Authorization Bearer', () => {
  assertEquals(maskString('Authorization: Bearer eyJhbGci.foo.bar'), 'Authorization: Bearer ***');
});

Deno.test('maskSecrets percorre objeto e array', () => {
  const obj = {
    level: 'info',
    urls: ['rtsp://u:p@h/1', 'http://open/2', 'rtsp://a:b@c@x/y'],
    meta: { primary: 'rtsps://a:b@x/y' },
  };
  const out = JSON.stringify(maskSecrets(obj));
  assert(!out.includes(':p@'));
  assert(!out.includes(':b@x'));
  assert(out.includes('://***:***@'));
});

Deno.test('maskSecrets redige chaves sensíveis independente do valor', () => {
  const out = maskSecrets({
    password: 'hunter2',
    token: 'abc',
    api_key: 'k',
    nested: { secret: 'x' },
  }) as Record<string, unknown>;
  assertEquals(out.password, '***');
  assertEquals(out.token, '***');
  assertEquals(out.api_key, '***');
  assertEquals((out.nested as Record<string, unknown>).secret, '***');
});

Deno.test('maskSecrets é null-safe', () => {
  assertEquals(maskSecrets(null), null);
  assertEquals(maskSecrets(undefined), undefined);
});

// E039 ? mascaramento de dado pessoal (placa, e-mail, telefone, chatId, nome, CPF)
Deno.test('maskPii mascara e-mail preservando o dominio', () => {
  const r = maskPiiString('falha ao enviar para joaquim.ataides@promobrindes.com.br');
  assertEquals(r.includes('joaquim.ataides@'), false);
  assertEquals(r.includes('@promobrindes.com.br'), true);
});

Deno.test('maskPii mascara placa Mercosul e placa antiga', () => {
  assertEquals(maskPiiString('veiculo ABC1D23 entrou'), 'veiculo ABC1**3 entrou');
  assertEquals(maskPiiString('veiculo ABC1234 entrou').includes('ABC1234'), false);
});

Deno.test('maskPii mascara telefone e CPF', () => {
  const tel = maskPiiString('contato (11) 98765-4321');
  assertEquals(tel.includes('98765'), false);
  const cpf = maskPiiString('documento 123.456.789-00');
  assertEquals(cpf.includes('456'), false);
});

Deno.test('maskPii mascara por chave em objetos e arrays', () => {
  const entrada = {
    plate: 'ABC1D23',
    email: 'fulano@teste.com',
    full_name: 'Joaquim Ataides',
    chatId: '123456789',
    cpf: '12345678900',
    camera: 'Portao 1',
  };
  const r = maskPii(entrada) as Record<string, string>;
  assertEquals(r.plate.includes('ABC1D23'), false);
  assertEquals(r.email.includes('fulano@'), false);
  assertEquals(r.full_name.includes('Joaquim'), false);
  assertEquals(r.chatId, '***6789');
  assertEquals(r.cpf.includes('12345678900'), false);
  assertEquals(r.camera, 'Portao 1');
});

Deno.test('maskPii nao altera valor sem dado pessoal', () => {
  assertEquals(maskPiiString('camera nao respondeu em 30s'), 'camera nao respondeu em 30s');
});

Deno.test('maskString oculta o token do bot do Telegram, na URL ou solto', () => {
  const chave = '123456789:' + 'AbC-_'.repeat(7);
  for (const texto of [
    `error sending request for url (https://api.telegram.org/bot${chave}/sendMessage)`,
    `fetch https://api.telegram.org/bot${chave}/sendPhoto aborted after 10000ms`,
    `token ${chave} recusado`,
  ]) {
    const saida = maskString(texto);
    assert(!saida.includes('AbC'), saida);
    assert(!saida.includes('123456789'), saida);
  }
  assertEquals(maskString('https://x.com/bots/lista'), 'https://x.com/bots/lista');
  assertEquals(maskString('https://x.com/bot/lista 10:30'), 'https://x.com/bot/lista 10:30');
});
