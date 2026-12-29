#!/usr/bin/env node
/**
 * Sobe um banco Supabase LOCAL descartavel para os testes de tela (E2E).
 *
 * Por que existe: `.env.test` ja aponta para `http://localhost:54321`, mas nada
 * subia esse banco. Sem ele, `tests/e2e/global-setup.ts` cria usuario de teste e
 * troca o papel dele pelo `service_role` no projeto que estiver configurado Ã¢â‚¬â€ e
 * em 02/12/2026 esse projeto era o de producao (12-SESSAO Ã‚Â§5.5).
 *
 * Travas:
 *   * Nunca aponta para a nuvem: recusa se `VITE_SUPABASE_URL`/`SUPABASE_URL`
 *     do ambiente apontar para fora do loopback (`*.supabase.co` e afins).
 *   * Trabalha num diretorio proprio (`supabase/.temp/e2e-local`) com project_id
 *     `visao-e2e-local` e portas proprias. Assim nao colide com o `supabase
 *     start` de outro projeto na mesma maquina e nao encosta no `.temp` do
 *     projeto real.
 *   * So aplica migrations e seed; nao roda spec sozinho.
 *
 * Uso:
 *   node scripts/e2e-banco-local.mjs            # sobe, aplica migrations e seed, imprime as variaveis
 *   node scripts/e2e-banco-local.mjs --json     # mesma coisa, saida JSON
 *   node scripts/e2e-banco-local.mjs --parar    # derruba o banco local
 *
 * Saida: exit 0 quando o banco esta pronto; exit 1 quando falha; exit 2 quando
 * o ambiente pede a nuvem (medicao recusada) ou falta a CLI.
 */
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

const CLI = 'supabase';
const VERSION = '3.4.0'; // versao que o repo ja usa; fixa para o banco nao mudar sozinho
const SEED = 'tests/e2e/seed.local.sql';
const WORKDIR = join('supabase', '.temp', 'e2e-local');
const SEED_ESPERADO = join(WORKDIR, 'seed', 'e2e-local.sql');

// Portas fora da faixa padrao do CLI (54321-54324) para nao brigar com outro
// projeto local aberto na mesma maquina.
const PORTAS = {
  api: 54531,
  db: 54532,
  shadow: 54533,
  studio: 54534,
  inbucket: 54535,
  analytics: 54536,
};

const args = process.argv.slice(2);
const json = args.includes('--json');
const parar = args.includes('--parar');

function falhar(mensagem, codigo = 1) {
  console.error(`e2e-banco-local: ${mensagem}`);
  process.exit(codigo);
}

function ehLoopback(host) {
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '0.0.0.0';
}

/** Recusa cedo quando o ambiente aponta para a nuvem. */
function conferirAmbiente() {
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? '';
  if (!url) return;
  let host;
  try {
    host = new URL(url).hostname;
  } catch {
    falhar(`SUPABASE_URL nao e uma URL valida: ${url}`, 2);
  }
  if (!ehLoopback(host)) {
    falhar(
      `o ambiente aponta para ${host}, que nao e banco local. ` +
        'Este script so cria banco descartavel; nada de nuvem.',
      2
    );
  }
}

function rodar(comando, extras = []) {
  const r = spawnSync(CLI, ['--workdir', WORKDIR, comando, ...extras], {
    encoding: 'utf8',
    stdio: 'pipe',
  });
  if (r.status !== 0) {
    const saida = `${r.stdout ?? ''}\n${r.stderr ?? ''}`.trim().split('\n').slice(-8).join('\n');
    falhar(`\`supabase ${comando}\` falhou:\n${saida}`);
  }
  return `${r.stdout ?? ''}${r.stderr ?? ''}`;
}

/** Copia o config do repo e troca project_id e portas para o ambiente de teste. */
function montarWorkdir() {
  mkdirSync(join(WORKDIR, 'supabase'), { recursive: true });
  mkdirSync(join(WORKDIR, 'seed'), { recursive: true });
  const origem = readFileSync('supabase/config.toml', 'utf8');
  // O config do repo declara so `project_id` e os blocos de edge function.
  // Aqui entram as secoes que o `supabase start` precisa, com portas proprias.
  const destino =
    origem.replace(/^project_id\s*=\s*".*"$/m, 'project_id = "visao-e2e-local"') +
    `
[api]
port = ${PORTAS.api}
schemas = ["public", "graphql_public"]
extra_search_path = ["public", "extensions"]
max_rows = 1000

[db]
port = ${PORTAS.db}
shadow_port = ${PORTAS.shadow}
major_version = 15

[db.seed]
enabled = false

[studio]
enabled = false
port = ${PORTAS.studio}

[inbucket]
enabled = false
port = ${PORTAS.inbucket}

[auth]
enabled = true
site_url = "http://localhost:${PORTAS.api}"
jwt_expiry = 3600
enable_signup = true

[auth.email]
enable_signup = true
enable_confirmations = false

[storage]
enabled = true
file_size_limit = "50MiB"
`;
  writeFileSync(join(WORKDIR, 'supabase', 'config.toml'), destino);

  // O config referencia `functions/<nome>/index.ts` e `migrations`: os dois
  // precisam existir dentro do workdir. Link simbolico evita copiar 476
  // arquivos a cada execucao e mantem o banco espelhando o repositorio.
  const raiz = resolve(WORKDIR);
  for (const pasta of ['functions', 'migrations']) {
    const alvo = join(raiz, 'supabase', pasta);
    if (!existsSync(alvo)) symlinkSync(resolve('supabase', pasta), alvo, 'dir');
  }
  if (existsSync(SEED)) copyFileSync(SEED, SEED_ESPERADO);
}

conferirAmbiente();

const versao = spawnSync(CLI, ['--version'], { encoding: 'utf8' });
if (versao.status !== 0) {
  falhar(`CLI do Supabase nao encontrada no PATH (esperado ${CLI} ${VERSION}).`, 2);
}

if (parar) {
  rodar('stop', ['--no-backup']);
  console.log('e2e-banco-local: banco local parado.');
  process.exit(0);
}

montarWorkdir();

// Ã¢â€â‚¬Ã¢â€â‚¬ 1. Subir o banco e aplicar todas as migrations Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
rodar('start');
rodar('db', ['reset', '--local']);
if (existsSync(SEED_ESPERADO)) rodar('db', ['execute', '--local', '--file', SEED_ESPERADO]);

// Ã¢â€â‚¬Ã¢â€â‚¬ 2. Variaveis que as specs leem Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
const saida = rodar('status', ['-o', 'json']);
let chaves;
try {
  chaves = JSON.parse(saida.slice(saida.indexOf('{')));
} catch {
  falhar('nao deu para ler `supabase status -o json`.');
}

const env = {
  VITE_SUPABASE_URL: `http://localhost:${PORTAS.api}`,
  VITE_SUPABASE_PUBLISHABLE_KEY: chaves.ANON_KEY ?? chaves.PUBLISHABLE_KEY ?? '',
  SUPABASE_SERVICE_ROLE_KEY: chaves.SERVICE_ROLE_KEY ?? '',
  E2E_BANCO_LOCAL: '1',
};

if (!env.VITE_SUPABASE_PUBLISHABLE_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
  falhar('`supabase status` nao devolveu ANON_KEY nem SERVICE_ROLE_KEY.');
}

if (json) {
  console.log(JSON.stringify({ pronto: true, versao: VERSION, workdir: WORKDIR, env }, null, 2));
} else {
  console.log(`e2e-banco-local: banco pronto em ${WORKDIR} (local, descartavel).`);
  for (const [k, v] of Object.entries(env)) {
    // A service key e segredo: mostra so o prefixo.
    const valor = k === 'SUPABASE_SERVICE_ROLE_KEY' ? `${v.slice(0, 12)}...` : v;
    console.log(`  ${k}=${valor}`);
  }
  console.log(
    `\nPara rodar as specs contra ele: VITE_SUPABASE_URL=${env.VITE_SUPABASE_URL} npx playwright test`
  );
}
