/**
 * Uma VITE_* vazia no ambiente não pode vencer o valor do arquivo `.env`.
 *
 * O Vite dá precedência a `process.env` sobre os arquivos `.env`. Uma variável
 * declarada no painel do Vercel **sem valor** chega como string vazia, vence o
 * `.env.production` e o bundle sai sem configuração. Foi assim que o site de
 * produção passou a servir tela branca em 2026-12-02: `supabaseUrl is
 * required`, `#root` sem filhos, e a URL do projeto em 0 dos 14 chunks — com o
 * build local do mesmo commit embutindo-a 6 vezes.
 *
 * Variável vazia não é configuração: é ausência de configuração. Removê-la de
 * `process.env` antes de o Vite resolver a env devolve a precedência ao
 * arquivo, que é o que o repo versiona de propósito.
 *
 * Usado por `vite.config.ts` (no build real) e por
 * `scripts/check-supabase-build-env.mjs` (no gate), para que os dois resolvam
 * a env do mesmo jeito.
 */
export function stripEmptyViteEnv(env = process.env) {
  const removidas = [];
  for (const nome of Object.keys(env)) {
    if (!nome.startsWith('VITE_')) continue;
    if (String(env[nome] ?? '').trim() !== '') continue;
    delete env[nome];
    removidas.push(nome);
  }
  return removidas;
}
