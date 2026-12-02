#!/usr/bin/env node
/**
 * Gate de build — o bundle não sai sem a configuração do Supabase.
 *
 * Por que existe: em 2026-12-02 o site de produção servia TELA BRANCA.
 * `#root` sem filhos e, no console, `supabaseUrl is required`. O bundle
 * publicado não tinha a URL do projeto em nenhum chunk, enquanto o build
 * local do MESMO commit (`caafd1a`) a embutia 6 vezes — ou seja, no build do
 * Vercel as `VITE_SUPABASE_*` chegavam vazias e sobrescreviam o
 * `.env.production`, que tem o valor certo desde 2026-11-19.
 *
 * O `check:env-contract` não pega isso: ele confere se os NOMES existem nos
 * arquivos `.env`, não o valor que o build de fato resolve. Uma variável
 * declarada no painel do Vercel com valor vazio passa por aquele gate e
 * produz um bundle que não boota.
 *
 * Este gate roda antes do `vite build` e resolve a env exatamente como o Vite
 * vai resolver (arquivos `.env` + `process.env`, com `process.env` ganhando).
 * Se a URL ou a chave vierem vazias, o build FALHA — alto e claro, em vez de
 * publicar uma tela branca.
 *
 * Falhar o build é de propósito: um deploy que não boota é pior que um deploy
 * que não acontece.
 */
import { loadEnv } from 'vite';
import { stripEmptyViteEnv } from './vite-env-precedence.mjs';

const MODE = process.env.NODE_ENV === 'development' ? 'development' : 'production';

/** As duas que `src/integrations/supabase/client.ts` passa para createClient(). */
const OBRIGATORIAS = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'];

// Mesma resolução do build: o vite.config.ts remove as VITE_* vazias do
// ambiente antes de resolver, para o arquivo .env ter precedência. O gate
// precisa fazer o mesmo, senão reprova um build que iria funcionar.
stripEmptyViteEnv();
const env = loadEnv(MODE, process.cwd(), '');

const falhas = [];

for (const nome of OBRIGATORIAS) {
  const valor = (env[nome] ?? '').trim();
  if (!valor) {
    falhas.push(
      `${nome} resolve para vazio no modo "${MODE}". ` +
        `O arquivo .env pode ter o valor, mas process.env.${nome} vazio ganha dele ` +
        `(é o caso de uma variável declarada no painel do Vercel sem valor).`
    );
  }
}

const url = (env.VITE_SUPABASE_URL ?? '').trim();
if (url && !/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/.test(url)) {
  falhas.push(
    `VITE_SUPABASE_URL = "${url}" não tem a forma https://<ref>.supabase.co ` +
      `(<ref> = 20 caracteres minúsculos/dígitos).`
  );
}

if (falhas.length > 0) {
  console.error('✗ check:supabase-build-env — o bundle sairia sem configuração do Supabase\n');
  for (const f of falhas) console.error(`  • ${f}`);
  console.error(
    '\n  Consequência se isto passasse: createClient() lança "supabaseUrl is required",' +
      '\n  o React não monta e o site serve tela branca.' +
      '\n\n  Onde corrigir: Vercel > Project > Settings > Environment Variables' +
      '\n  (ou o .env do modo, se o build for local).'
  );
  process.exit(1);
}

console.log(`✓ check:supabase-build-env — VITE_SUPABASE_* resolvidas no modo "${MODE}".`);
