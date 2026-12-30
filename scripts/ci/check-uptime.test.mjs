// E070 — estados da sonda de disponibilidade: caiu, continua fora, voltou.
import test from 'node:test';
import assert from 'node:assert/strict';
import { decidir, primeiroFalho, sondar, sondarComRetentativa } from './check-uptime.mjs';

const ok =
  (status = 200) =>
  async () =>
    new Response('ok', { status });
const fora = () => async () => {
  throw new Error('ECONNREFUSED');
};
const resposta = (status) => async () => new Response('x', { status });

test('decidir: sem issue aberta e fora do ar abre (caiu)', () => {
  assert.equal(decidir({ ok: false, jaAberto: false }), 'caiu');
});

test('decidir: fora do ar e ja com issue aberta so comenta (continua_fora)', () => {
  assert.equal(decidir({ ok: false, jaAberto: true }), 'continua_fora');
});

test('decidir: voltou ao ar com issue aberta fecha (voltou)', () => {
  assert.equal(decidir({ ok: true, jaAberto: true }), 'voltou');
});

test('decidir: no ar e sem issue aberta nao faz nada (tudo_certo)', () => {
  assert.equal(decidir({ ok: true, jaAberto: false }), 'tudo_certo');
});

test('sondar: 503 e "fora", nao um detalhe interno do health', async () => {
  const r = await sondar('https://exemplo.test/health', { fetchImpl: resposta(503) });
  assert.equal(r.ok, false);
  assert.equal(r.status, 503);
});

test('sondar: 200 e "no ar"', async () => {
  const r = await sondar('https://exemplo.test', { fetchImpl: ok(200) });
  assert.deepEqual({ ok: r.ok, status: r.status }, { ok: true, status: 200 });
});

test('sondar: erro de rede nao lanca, vira falha com motivo', async () => {
  const r = await sondar('https://exemplo.test', { fetchImpl: fora() });
  assert.equal(r.ok, false);
  assert.match(r.erro, /ECONNREFUSED/);
});

test('sonda desiste na terceira tentativa e conta quantas usou', async () => {
  let chamadas = 0;
  const r = await sondarComRetentativa(['https://a.test'], {
    fetchImpl: async () => {
      chamadas += 1;
      throw new Error('fora');
    },
    esperaMs: 1,
  });
  assert.equal(r.ok, false);
  assert.equal(r.tentativasUsadas, 3);
  assert.equal(chamadas, 3);
});

test('sonda para de tentar assim que tudo responde', async () => {
  let chamadas = 0;
  const r = await sondarComRetentativa(['https://a.test', 'https://b.test'], {
    fetchImpl: async () => {
      chamadas += 1;
      return new Response('ok', { status: 200 });
    },
    esperaMs: 1,
  });
  assert.equal(r.ok, true);
  assert.equal(r.tentativasUsadas, 1);
  assert.equal(chamadas, 2);
});

test('sonda nao espera de verdade quando esperaMs e zero', async () => {
  const inicio = Date.now();
  await sondarComRetentativa(['https://a.test'], { fetchImpl: fora(), esperaMs: 0 });
  assert.ok(Date.now() - inicio < 2000, 'a sonda dormiu mais que o necessario');
});

test('primeiroFalho traz o alvo e o status da primeira rodada quebrada', () => {
  const falha = primeiroFalho([
    [{ alvo: 'https://a.test', ok: true, status: 200 }],
    [{ alvo: 'https://a.test', ok: false, status: 503, erro: null }],
  ]);
  assert.equal(falha.alvo, 'https://a.test');
  assert.equal(falha.status, 503);
});

test('primeiroFalho devolve null quando tudo passou', () => {
  assert.equal(primeiroFalho([[{ alvo: 'https://a.test', ok: true, status: 200 }]]), null);
});
