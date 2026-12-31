import { assertEquals } from 'jsr:@std/assert@1';
import { getCorsHeaders } from '../cors.ts';

function comOrigem(origin: string) {
  return new Request('https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1/health', {
    method: 'OPTIONS',
    headers: { origin },
  });
}

const PRODUCAO = 'https://visao-v2-kappa.vercel.app';

Deno.test('origem de producao devolve ela mesma (E040)', () => {
  assertEquals(getCorsHeaders(comOrigem(PRODUCAO))['Access-Control-Allow-Origin'], PRODUCAO);
});

Deno.test('previa da Vercel devolve ela mesma (E040)', () => {
  const previa = 'https://visao-v2-git-feat-cors-promo-brindes-2027.vercel.app';
  assertEquals(getCorsHeaders(comOrigem(previa))['Access-Control-Allow-Origin'], previa);
});

Deno.test('localhost devolve ele mesmo (E040)', () => {
  assertEquals(
    getCorsHeaders(comOrigem('http://localhost:5173'))['Access-Control-Allow-Origin'],
    'http://localhost:5173',
  );
});

Deno.test('origem desconhecida recebe a de producao (E040)', () => {
  assertEquals(
    getCorsHeaders(comOrigem('https://site-qualquer.example.com'))['Access-Control-Allow-Origin'],
    PRODUCAO,
  );
});

Deno.test('enderecos abandonados do Lovable nao sao mais aceitos (E040)', () => {
  for (const abandonada of [
    'https://id-preview--76579cc3-ec2f-4e92-bdb3-20d12f2c763d.lovable.app',
    'https://76579cc3-ec2f-4e92-bdb3-20d12f2c763d.lovableproject.com',
    'https://outro-projeto.lovable.app',
    'https://visao-v2-promo-brindes-2027.vercel.app',
  ]) {
    assertEquals(
      getCorsHeaders(comOrigem(abandonada))['Access-Control-Allow-Origin'],
      PRODUCAO,
      abandonada + ' nao deveria receber a propria origem',
    );
  }
});

Deno.test('sem Origin devolve a de producao e Vary: Origin (E040)', () => {
  const h = getCorsHeaders();
  assertEquals(h['Access-Control-Allow-Origin'], PRODUCAO);
  assertEquals(h.Vary, 'Origin');
});
