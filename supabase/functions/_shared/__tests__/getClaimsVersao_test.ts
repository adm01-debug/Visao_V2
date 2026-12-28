/**
 * `auth.getClaims` não existe no supabase-js 2.45: a função carrega, mas toda chamada com login
 * quebra com "getClaims is not a function". Era o caso da promote-test-executions.
 */
import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';

const PASTA = new URL('../../', import.meta.url);
/** Menor versão 2.x fixada que o repositório já provou ter `getClaims`. */
const MENOR_QUE_TEM = 49;

Deno.test('quem chama getClaims usa uma versão do supabase-js que tem getClaims', async () => {
  const falhas: string[] = [];
  let chamam = 0;
  for await (const pasta of Deno.readDir(PASTA)) {
    if (!pasta.isDirectory || pasta.name.startsWith('_')) continue;
    const arquivo = new URL(`${pasta.name}/index.ts`, PASTA);
    const fonte = await Deno.readTextFile(arquivo).catch(() => '');
    if (!fonte.includes('.getClaims(')) continue;
    chamam++;
    for (const m of fonte.matchAll(/@supabase\/supabase-js@2\.(\d+)/g)) {
      if (Number(m[1]) < MENOR_QUE_TEM) falhas.push(`${pasta.name}: 2.${m[1]}`);
    }
  }
  assertEquals(falhas, []);
  assertEquals(chamam > 0, true);
});
