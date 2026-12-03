/**
 * Testes do seam de visão (`visionProvider.ts`).
 *
 * Rodar: `deno test --allow-env supabase/functions/_shared/__tests__/visionProvider_test.ts`
 * (o `--allow-env` só é necessário porque os testes leem `Deno.env`; as edges
 * rodam com env liberado pelo runtime do Supabase).
 */
import { assertEquals, assert } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  resolverProvedorDeVisao,
  provedorAusente,
  headersDoProvedor,
  BASE_SILICONFLOW_PADRAO,
  BASE_LOVABLE,
  MODELO_LOVABLE,
  MODELO_SILICONFLOW_PADRAO,
} from '../visionProvider.ts';

const VARIAVEIS = [
  'SILICONFLOW_API_KEY',
  'SILICONFLOW_BASE_URL',
  'SILICONFLOW_VISION_MODEL',
  'LOVABLE_API_KEY',
] as const;

function limparEnv() {
  for (const nome of VARIAVEIS) Deno.env.delete(nome);
}

function comEnv(vars: Record<string, string>, fn: () => void) {
  limparEnv();
  for (const [nome, valor] of Object.entries(vars)) Deno.env.set(nome, valor);
  try {
    fn();
  } finally {
    limparEnv();
  }
}

Deno.test('sem nenhuma chave devolve provedor ausente nomeando o segredo', () => {
  limparEnv();
  const resultado = resolverProvedorDeVisao();
  assert(provedorAusente(resultado));
  assertEquals(resultado.erro, 'vision_provider_not_configured');
  assert(resultado.detalhe.includes('SILICONFLOW_API_KEY'));
});

Deno.test('SILICONFLOW_API_KEY tem precedência sobre LOVABLE_API_KEY', () => {
  comEnv({ SILICONFLOW_API_KEY: 'sk-silicon', LOVABLE_API_KEY: 'sk-lovable' }, () => {
    const provedor = resolverProvedorDeVisao();
    assert(!provedorAusente(provedor));
    assertEquals(provedor.nome, 'siliconflow');
    assertEquals(provedor.endpoint, `${BASE_SILICONFLOW_PADRAO}/chat/completions`);
    assertEquals(provedor.modelo, MODELO_SILICONFLOW_PADRAO);
  });
});

Deno.test('só LOVABLE_API_KEY mantém o fallback antigo', () => {
  comEnv({ LOVABLE_API_KEY: 'sk-lovable' }, () => {
    const provedor = resolverProvedorDeVisao();
    assert(!provedorAusente(provedor));
    assertEquals(provedor.nome, 'lovable');
    assertEquals(provedor.endpoint, `${BASE_LOVABLE}/chat/completions`);
    assertEquals(provedor.modelo, MODELO_LOVABLE);
  });
});

Deno.test('base e modelo da SiliconFlow são configuráveis', () => {
  comEnv(
    {
      SILICONFLOW_API_KEY: 'sk-silicon',
      SILICONFLOW_BASE_URL: 'https://api.siliconflow.cn/v1/',
      SILICONFLOW_VISION_MODEL: 'meu/modelo',
    },
    () => {
      const provedor = resolverProvedorDeVisao();
      assert(!provedorAusente(provedor));
      assertEquals(provedor.endpoint, 'https://api.siliconflow.cn/v1/chat/completions');
      assertEquals(provedor.modelo, 'meu/modelo');
    }
  );
});

Deno.test('chave em branco é tratada como ausente', () => {
  comEnv({ SILICONFLOW_API_KEY: '   ', LOVABLE_API_KEY: '' }, () => {
    assert(provedorAusente(resolverProvedorDeVisao()));
  });
});

Deno.test('headersDoProvedor monta Authorization e Content-Type', () => {
  comEnv({ SILICONFLOW_API_KEY: 'sk-silicon' }, () => {
    const provedor = resolverProvedorDeVisao();
    assert(!provedorAusente(provedor));
    assertEquals(headersDoProvedor(provedor), {
      Authorization: 'Bearer sk-silicon',
      'Content-Type': 'application/json',
    });
  });
});
