/**
 * A URL do provedor de IA, a string de modelo e a leitura de `LOVABLE_API_KEY`
 * estavam copiadas em sete edges. Estes testes fixam o seam novo: preferência
 * pela SiliconFlow, fallback para o Lovable enquanto a chave nova não existir,
 * e erro que nomeia o segredo a cadastrar em vez de culpar um provedor.
 */
import { assert, assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  resolverProvedorDeVisao,
  provedorAusente,
  headersDoProvedor,
  BASE_SILICONFLOW_PADRAO,
  MODELO_SILICONFLOW_PADRAO,
  BASE_LOVABLE,
  MODELO_LOVABLE,
} from '../visionProvider.ts';

const CHAVES = [
  'SILICONFLOW_API_KEY',
  'SILICONFLOW_BASE_URL',
  'SILICONFLOW_VISION_MODEL',
  'LOVABLE_API_KEY',
];

function limpar(): void {
  for (const k of CHAVES) Deno.env.delete(k);
}

Deno.test('sem nenhuma chave, devolve erro que nomeia o segredo a cadastrar', () => {
  limpar();
  const r = resolverProvedorDeVisao();
  assert(provedorAusente(r));
  assertEquals(r.erro, 'vision_provider_not_configured');
  assert(r.detalhe.includes('SILICONFLOW_API_KEY'), 'o erro precisa nomear a chave nova');
  assert(r.detalhe.includes('LOVABLE_API_KEY'), 'e mencionar o modo antigo');
});

Deno.test('com SILICONFLOW_API_KEY, usa a base e o modelo padrão da SiliconFlow', () => {
  limpar();
  Deno.env.set('SILICONFLOW_API_KEY', 'sk-teste');
  const r = resolverProvedorDeVisao();
  assert(!provedorAusente(r));
  assertEquals(r.nome, 'siliconflow');
  assertEquals(r.endpoint, `${BASE_SILICONFLOW_PADRAO}/chat/completions`);
  assertEquals(r.modelo, MODELO_SILICONFLOW_PADRAO);
  assertEquals(r.authorization, 'Bearer sk-teste');
  limpar();
});

Deno.test('a região é configurável sem novo deploy: SILICONFLOW_BASE_URL manda', () => {
  limpar();
  Deno.env.set('SILICONFLOW_API_KEY', 'sk-teste');
  Deno.env.set('SILICONFLOW_BASE_URL', 'https://api.siliconflow.cn/v1');
  const r = resolverProvedorDeVisao();
  assert(!provedorAusente(r));
  assertEquals(r.endpoint, 'https://api.siliconflow.cn/v1/chat/completions');
  limpar();
});

Deno.test('barra final na base não gera caminho duplicado', () => {
  limpar();
  Deno.env.set('SILICONFLOW_API_KEY', 'sk-teste');
  Deno.env.set('SILICONFLOW_BASE_URL', 'https://api.siliconflow.cn/v1///');
  const r = resolverProvedorDeVisao();
  assert(!provedorAusente(r));
  assertEquals(r.endpoint, 'https://api.siliconflow.cn/v1/chat/completions');
  limpar();
});

Deno.test('o modelo de visão é trocável por variável', () => {
  limpar();
  Deno.env.set('SILICONFLOW_API_KEY', 'sk-teste');
  Deno.env.set('SILICONFLOW_VISION_MODEL', 'Qwen/Qwen2-VL-72B-Instruct');
  const r = resolverProvedorDeVisao();
  assert(!provedorAusente(r));
  assertEquals(r.modelo, 'Qwen/Qwen2-VL-72B-Instruct');
  limpar();
});

Deno.test('sem a chave nova, o Lovable continua atendendo — nenhuma edge regride', () => {
  limpar();
  Deno.env.set('LOVABLE_API_KEY', 'lov-teste');
  const r = resolverProvedorDeVisao();
  assert(!provedorAusente(r));
  assertEquals(r.nome, 'lovable');
  assertEquals(r.endpoint, `${BASE_LOVABLE}/chat/completions`);
  assertEquals(r.modelo, MODELO_LOVABLE);
  limpar();
});

Deno.test('com as duas chaves, a SiliconFlow ganha', () => {
  limpar();
  Deno.env.set('LOVABLE_API_KEY', 'lov-teste');
  Deno.env.set('SILICONFLOW_API_KEY', 'sk-teste');
  const r = resolverProvedorDeVisao();
  assert(!provedorAusente(r));
  assertEquals(r.nome, 'siliconflow');
  limpar();
});

Deno.test('chave em branco conta como ausente', () => {
  limpar();
  Deno.env.set('SILICONFLOW_API_KEY', '   ');
  Deno.env.set('LOVABLE_API_KEY', '');
  assert(provedorAusente(resolverProvedorDeVisao()));
  limpar();
});

Deno.test('headers saem completos, sem repetir Content-Type em sete arquivos', () => {
  limpar();
  Deno.env.set('SILICONFLOW_API_KEY', 'sk-teste');
  const r = resolverProvedorDeVisao();
  assert(!provedorAusente(r));
  assertEquals(headersDoProvedor(r), {
    Authorization: 'Bearer sk-teste',
    'Content-Type': 'application/json',
  });
  limpar();
});

Deno.test('a chave nunca aparece no endpoint nem no modelo', () => {
  limpar();
  Deno.env.set('SILICONFLOW_API_KEY', 'sk-segredo-nao-vaze');
  const r = resolverProvedorDeVisao();
  assert(!provedorAusente(r));
  assert(!r.endpoint.includes('sk-segredo'), 'segredo vazou no endpoint');
  assert(!r.modelo.includes('sk-segredo'), 'segredo vazou no modelo');
  limpar();
});
