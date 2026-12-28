/**
 * Uma função que declara o mesmo nome duas vezes no topo do arquivo nem carrega: a plataforma
 * responde 503 BOOT_ERROR a toda chamada. Foi o que derrubou quatro funções em 27/12/2026.
 */
import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';

const PASTA = new URL('../../', import.meta.url);

/** Nomes declarados mais de uma vez no topo do arquivo (imports, const, let, class e function). */
function nomesRepetidos(fonte: string): string[] {
  const texto = fonte.replace(/\/\*[\s\S]*?\*\//g, '');
  const nomes: string[] = [];
  for (const m of texto.matchAll(/^import\s+(?!type\b)([\s\S]*?)\s+from\s+['"]/gm)) {
    const chaves = m[1].match(/\{([\s\S]*)\}/)?.[1] ?? '';
    for (const item of chaves.replace(/\/\/.*$/gm, '').split(',')) {
      const nome = item.trim();
      if (nome && !nome.startsWith('type ')) nomes.push(nome.split(/\s+as\s+/).pop()!);
    }
    const fora = m[1].replace(/\{[\s\S]*\}/, '').replace(/\*\s+as\s+/, '');
    nomes.push(
      ...fora
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean)
    );
  }
  for (const m of texto.matchAll(/^(?:export\s+)?(?:const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) {
    nomes.push(m[1]);
  }
  const funcoes = [
    ...texto.matchAll(
      /^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)[^\n]*/gm
    ),
  ].filter((m) => !m[0].trimEnd().endsWith(';'));
  nomes.push(...funcoes.map((m) => m[1]));
  return [...new Set(nomes.filter((n, i) => nomes.indexOf(n) !== i))].sort();
}

Deno.test('o verificador enxerga a repetição que derruba a função', () => {
  const quebrada = `import { createLogger } from './logger.ts';
const log = createLogger('x');
const log = (nivel: string) => log.info(nivel);`;
  assertEquals(nomesRepetidos(quebrada), ['log']);
  assertEquals(nomesRepetidos(`import { a } from './a.ts';\nconst b = 1;\nfunction c() {}`), []);
});

Deno.test('nenhuma função declara o mesmo nome duas vezes no topo', async () => {
  const falhas: string[] = [];
  let lidas = 0;
  for await (const pasta of Deno.readDir(PASTA)) {
    if (!pasta.isDirectory || pasta.name.startsWith('_')) continue;
    const arquivo = new URL(`${pasta.name}/index.ts`, PASTA);
    const fonte = await Deno.readTextFile(arquivo).catch(() => null);
    if (fonte === null) continue;
    lidas++;
    const repetidos = nomesRepetidos(fonte);
    if (repetidos.length > 0) falhas.push(`${pasta.name}: ${repetidos.join(', ')}`);
  }
  assertEquals(falhas, []);
  assertEquals(lidas > 50, true, `só ${lidas} funções lidas`);
});
