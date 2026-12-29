#!/usr/bin/env node
/**
 * Sobe um banco Supabase LOCAL descartavel para os testes de tela (E2E).
 *
 * Por que existe: `.env.test` aponta para `http://localhost:54321`, mas nada
 * subia esse banco. Sem ele, `tests/e2e/global-setup.ts` cria usuario de teste e
 * troca o papel dele pelo `service_role` no projeto que estiver configurado â€” e
 * em 02/12/2026 esse projeto era o de producao (12-SESSAO Â§5.5).
 *
 * Travas:
 *   * Nunca aponta para a nuvem: recusa se `VITE_SUPABASE_URL`/`SUPABASE_URL`
 *     do ambiente apontar para fora do loopback (`*.supabase.co` e afins).
 *   * Trabalha num diretorio proprio (`supabase/.temp/e2e-local`), com
 *     project_id `visao-e2e-local` e portas proprias: nao colide com o
 *     `supabase start` de outro projeto na mesma maquina.
 *   * So aplica migrations; nao roda spec sozinho.
 *
 * Uso:
 *   node scripts/e2e-banco-local.mjs            # sobe e imprime as variaveis
 *   node scripts/e2e-banco-local.mjs --json     # mesma coisa, saida JSON
 *   node scripts/e2e-banco-local.mjs --parar    # derruba o banco local
 *
 * Saida: exit 0 quando o banco esta pronto; exit 1 quando falha; exit 2 quando
 * o ambiente pede a nuvem (medicao recusada) ou falta a CLI.
 *
 * LIMITE CONHECIDO (medido em 29/12/2026): o `db reset` aplica as migrations
 * como `postgres`, que nao e dono de `auth.users`. A
 * `20261208193000_bootstrap_perfil_signup.sql` recria um gatilho nessa tabela e
 * para em `must be owner of relation users`. O banco sobe com o schema publico
 * aplicado ate a migration 20261208192000 e o script termina com exit 1 e a
 * causa na mao. Producao nao passa por `db reset`, por isso nao e afetada.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const CLI = 'supabase';
const VERSION = '3.4.0'; // versao que o repo ja usa; fixa para o banco nao mudar sozinho
const WORKDIR = join('supabase', '.temp', 'e2e-local');

// Portas fora da faixa padrao do CLI (54321-54324) para nao brigar com outro
// projeto local aberto na mesma maquina.
const PORTAS = { api: 54531, db: 54532, shadow: 54533 };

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

/** Roda a CLI no workdir de teste. `permitirErro` devolve a saida sem sair. */
function rodar(comando, extras = [], permitirErro = false) {
  const r = spawnSync(CLI, ['--workdir', WORKDIR, comando, ...extras], {
    encoding: 'utf8',
    stdio: 'pipe',
  });
  const saida = `${r.stdout ?? ''}\n${r.stderr ?? ''}`.trim();
  if (r.status !== 0 && !permitirErro) {
    falhar(`\`supabase ${comando}\` falhou:\n${saida.split('\n').slice(-8).join('\n')}`);
  }
  return { ok: r.status === 0, saida };
}

/** Copia o config do repo, troca o project_id e acrescenta as secoes de porta. */
function montarWorkdir() {
  mkdirSync(join(WORKDIR, 'supabase'), { recursive: true });

  // O config do repo declara so `project_id` e os blocos de edge function.
  // Aqui entram as secoes que o `supabase start` precisa, com portas proprias.
  const destino =
    readFileSync('supabase/config.toml', 'utf8').replace(
      /^project_id\s*=\s*".*"$/m,
      'project_id = "visao-e2e-local"'
    ) +
    [
      '',
      '[api]',
      `port = ${PORTAS.api}`,
      'schemas = ["public", "graphql_public"]',
      'extra_search_path = ["public", "extensions"]',
      'max_rows = 1000',
      '',
      '[db]',
      `port = ${PORTAS.db}`,
      `shadow_port = ${PORTAS.shadow}`,
      'major_version = 15',
      '',
      '[db.seed]',
      'enabled = false',
      '',
      '[studio]',
      'enabled = false',
      '',
      '[inbucket]',
      'enabled = false',
      '',
      '[auth]',
      'enabled = true',
      `site_url = "http://localhost:${PORTAS.api}"`,
      'jwt_expiry = 3600',
      'enable_signup = true',
      '',
      '[auth.email]',
      'enable_signup = true',
      'enable_confirmations = false',
      '',
      '[storage]',
      'enabled = true',
      'file_size_limit = "50MiB"',
      '',
    ].join('\n');
  writeFileSync(join(WORKDIR, 'supabase', 'config.toml'), destino);

  // O config referencia `functions/<nome>/index.ts` e `migrations`: os dois
  // precisam existir dentro do workdir. Link simbolico evita copiar 476
  // arquivos a cada execucao e mantem o banco espelhando o repositorio.
  for (const pasta of ['functions', 'migrations']) {
    const alvo = join(resolve(WORKDIR), 'supabase', pasta);
    if (!existsSync(alvo)) symlinkSync(resolve('supabase', pasta), alvo, 'dir');
  }
}

conferirAmbiente();

const versao = spawnSync(CLI, ['--version'], { encoding: 'utf8' });
if (versao.status !== 0) falhar(`CLI do Supabase nao encontrada no PATH (esperado ${CLI} ${VERSION}).`, 2);

if (parar) {
  rodar('stop', ['--no-backup']);
  console.log('e2e-banco-local: banco local parado.');
  process.exit(0);
}

montarWorkdir();

// â”€â”€ 1. Subir o banco e aplicar todas as migrations â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
rodar('start');

// `db push --local` aplica migrations por cima do banco ja de pe: se uma
// migration para no meio, as anteriores ficam gravadas e a causa aparece no
// erro em vez de derrubar os containers (o que `start` fazia).
const migrations = rodar('db', ['push', '--local'], true);

const saida = rodar('status', ['-o', 'json']);
let chaves;
try {
  chaves = JSON.parse(saida.saida.slice(saida.saida.indexOf('{')));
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
    console.log(`  ${k}=${k === 'SUPABASE_SERVICE_ROLE_KEY' ? `${v.slice(0, 12)}...` : v}`);
  }
  console.log(`\nPara rodar as specs contra ele: VITE_SUPABASE_URL=${env.VITE_SUPABASE_URL} npx playwright test`);
}