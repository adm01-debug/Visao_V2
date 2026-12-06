import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { analyzeImageSchema } from '../validation.ts';

// JPEG real (magic bytes /9j/) — o schema valida assinatura, nao so tamanho
const BASE64 = 'data:image/jpeg;base64,/9j/' + 'A'.repeat(64);

Deno.test('aceita imageBase64 com analysisType valido', () => {
  const r = analyzeImageSchema.safeParse({ imageBase64: BASE64, analysisType: 'safety' });
  assertEquals(r.success, true);
});

Deno.test('analysisType ausente usa security', () => {
  const r = analyzeImageSchema.safeParse({ imageBase64: BASE64 });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.analysisType, 'security');
});

Deno.test('rejeita analysisType desconhecido', () => {
  const r = analyzeImageSchema.safeParse({ imageBase64: BASE64, analysisType: 'ppe' });
  assertEquals(r.success, false);
});

Deno.test('aceita prompt opcional de ate 4000 chars e rejeita acima', () => {
  const ok = analyzeImageSchema.safeParse({
    imageBase64: BASE64,
    analysisType: 'safety',
    prompt: 'x'.repeat(4000),
  });
  assertEquals(ok.success, true);
  const grande = analyzeImageSchema.safeParse({
    imageBase64: BASE64,
    analysisType: 'safety',
    prompt: 'x'.repeat(4001),
  });
  assertEquals(grande.success, false);
});

Deno.test('exige imagem', () => {
  const r = analyzeImageSchema.safeParse({ analysisType: 'security' });
  assertEquals(r.success, false);
});
