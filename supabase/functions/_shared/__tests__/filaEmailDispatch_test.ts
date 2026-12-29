import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { destinatarioValido, vencida } from '../../notification-email-dispatch/regras.ts';

const agora = new Date('2026-12-29T12:00:00Z');

Deno.test('E058: pendencia com mais de 24h nao e enviada', () => {
  assertEquals(vencida('2026-12-28T11:00:00Z', agora), true); // 25 h
  assertEquals(vencida('2026-12-28T13:00:00Z', agora), false); // 23 h
});

Deno.test('E058: data invalida vira vencida (nao trava a fila)', () => {
  assertEquals(vencida('ontem', agora), true);
});

Deno.test('E058: destinatario invalido nao vai para o provedor', () => {
  assertEquals(destinatarioValido('dono@exemplo.com'), true);
  assertEquals(destinatarioValido('sem-arroba'), false);
  assertEquals(destinatarioValido(''), false);
  assertEquals(destinatarioValido(null), false);
  assertEquals(destinatarioValido('a b@c.com'), false);
});
