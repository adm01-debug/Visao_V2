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
import { readFileSync } from 'node:fs';
import { loadEnv } from 'vite';

const MODE = process.env.NODE_ENV === 'development' ? 'development' : 'production';

/** As duas que `src/integrations/supabase/client.ts` passa para createClient(). */
const OBRIGATORIAS = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'];

// Uma VITE_* vazia no ambiente nao pode vencer o valor do arquivo .env.
//
// O Vite da precedencia a process.env sobre os arquivos .env. Uma variavel
// declarada no painel do Vercel SEM valor chega como string vazia, vence o
// .env.production e o bundle sai sem configuracao. Foi assim que o site de
// producao passou a servir tela branca em 2026-12-02: "supabaseUrl is
// required", #root sem filhos, e a URL do projeto em 0 dos 14 chunks, com o
// build local do mesmo commit embutindo-a 6 vezes.
//
// Variavel vazia nao e configuracao: e ausencia de configuracao. Removê-la de
// process.env devolve a precedencia ao arquivo, que e o que o repo versiona de
// proposito.
//
// As 6 linhas estao duplicadas em vite.config.ts e em
// scripts/check-supabase-build-env.mjs de proposito: o contrato de
// scripts/automation.config.json exige que todo caller de um helper seja ele
// mesmo um arquivo registrado, e vite.config.ts nao fica em scripts/. Duplicar
// 6 linhas transparentes custa menos que distorcer o registro. Se mexer em uma,
// mexa na outra.
// O gate precisa resolver igual ao build, senao reprova um build que iria
// funcionar.
for (const nome of Object.keys(process.env)) {
  if (!nome.startsWith('VITE_')) continue;
  if (String(process.env[nome] ?? '').trim() !== '') continue;
  delete process.env[nome];
}
const env = loadEnv(MODE, process.cwd(), '');

// Modo de teste do job E2E (e2e-playwright.yml): o banco local de teste sobe em
// http://localhost:54531 e o gate recusaria a URL local. O workflow declara
// VITE_BUILD_ENV_MODO=test e VITE_BUILD_ENV_OVERRIDE_LOCAL=<e2e-env.json>, o mesmo
// arquivo de onde as VITE_* sairam para o GITHUB_ENV. O modo de leitura dos arquivos
// .env continua "production" (MODE); so o valor esperado da URL muda. Sem o arquivo
// ou com a URL fora do loopback, o gate continua recusando como sempre.
const TESTE_LOCAL = process.env.VITE_BUILD_ENV_MODO === 'test';
const URL_LOCAL = /^http:\/\/(localhost|127\.0\.0\.1):\d{1,5}$/;
const OVERRIDE_LOCAL = (process.env.VITE_BUILD_ENV_OVERRIDE_LOCAL ?? '').trim();
let envDoTeste = {};
if (TESTE_LOCAL) {
  let bruto = '';
  try {
    bruto = readFileSync(OVERRIDE_LOCAL, 'utf8');
  } catch {
    bruto = '';
  }
  try {
    envDoTeste = JSON.parse(bruto).env ?? {};
  } catch {
    envDoTeste = {};
  }
  if (!URL_LOCAL.test(String(envDoTeste.VITE_SUPABASE_URL ?? ''))) {
    envDoTeste = {};
  }
}

const falhas = [];

for (const nome of OBRIGATORIAS) {
  const valor = (TESTE_LOCAL ? (envDoTeste[nome] ?? '') : (env[nome] ?? '')).trim();
  if (!valor) {
    falhas.push(
      `${nome} resolve para vazio no modo "${MODE}". ` +
        `O arquivo .env pode ter o valor, mas process.env.${nome} vazio ganha dele ` +
        `(é o caso de uma variável declarada no painel do Vercel sem valor).`
    );
  }
}

const url = TESTE_LOCAL
  ? String(envDoTeste.VITE_SUPABASE_URL ?? '').trim()
  : (env.VITE_SUPABASE_URL ?? '').trim();
if (TESTE_LOCAL) {
  // URL local do banco de teste: o loopback ja foi conferido acima.
} else if (url && !/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/.test(url)) {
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
