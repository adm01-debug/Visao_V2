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
 *     project_id `visao-e2e-local` e portas proprias (54531/54532): nao colide
 *     com o `supabase start` de outro projeto na mesma maquina.
 *   * So prepara o banco; nao roda spec sozinho.
 *
 * Uso:
 *   node scripts/e2e-banco-local.mjs            # sobe e imprime as variaveis
 *   node scripts/e2e-banco-local.mjs --json     # mesma coisa, saida JSON
 *   node scripts/e2e-banco-local.mjs --parar    # derruba o banco local
 *
 * Saida: exit 0 quando o banco esta pronto; exit 1 quando falha; exit 2 quando
 * o ambiente pede a nuvem (medicao recusada) ou falta CLI/psql.
 *
 * Duas migrations nao rodam num banco reconstruido do zero (medido em
 * 29/12/2026), e o script as pula de proposito:
 *   * `20261203210000_espalha_crons_startup_timeout` mexe por `jobid` fixo;
 *     a PR #926 neutraliza essa migration.
 *   * `20261208193000_bootstrap_perfil_signup` recria gatilho em `auth.users`,
 *     tabela do `supabase_auth_admin`; o dono do banco local nao pode altera-la.
 *     Na nuvem quem aplica migrations tem esse privilegio. O seed cria usuario
 *     pelo GoTrue, que ja grava em `profiles`.
 */
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

const CLI = 'supabase';
const VERSION = '2.115.0'; // versao que o repo usa; fixa para o banco nao mudar sozinho
const WORKDIR = join('supabase', '.temp', 'e2e-local');
const PROJECT_ID = 'visao-e2e-local';
const SEED = 'tests/e2e/seed.local.sql';

// Portas fora da faixa padrao do CLI (54321-54324) para nao brigar com outro
// projeto local aberto na mesma maquina.
const PORTAS = { api: 54531, db: 54532, shadow: 54533 };

const MIGRATIONS_PULADAS = ['20261203210000', '20261208193000'];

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

function precisa(comando, dica) {
  const r = spawnSync(comando, ['--version'], { encoding: 'utf8' });
  if (r.status !== 0) falhar(`\`${comando}\` nao encontrada no PATH (${dica}).`, 2);
}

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
  mkdirSync(join(WORKDIR, 'seed'), { recursive: true });

  // O config do repo declara so `project_id` e os blocos de edge function.
  // Aqui entram as secoes que o `supabase start` precisa, com portas proprias.
  // `db.migrations.enabled = false` evita que o `start` aplique migrations por
  // conta propria (ele derrubava os containers no primeiro erro); o script
  // aplica depois, arquivo por arquivo.
  const destino =
    readFileSync('supabase/config.toml', 'utf8').replace(
      /^project_id\s*=\s*".*"$/m,
      `project_id = "${PROJECT_ID}"`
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
      '[db.migrations]',
      'enabled = false',
      '',
      '[db.seed]',
      'enabled = false',
      '',
      '[studio]',
      'enabled = false',
      '',
      '[local_smtp]',
      'enabled = false',
      '',
      '[auth]',
      'enabled = true',
      `site_url = "http://localhost:${PORTAS.api}"`,
      'jwt_expiry = 3600',
      '',
      '[auth.email]',
      'enabled = true',
      'enable_confirmations = false',
      '',
      '[storage]',
      'enabled = true',
      'file_size_limit = "50MiB"',
      '',
    ].join('\n');
  writeFileSync(join(WORKDIR, 'supabase', 'config.toml'), destino);

  // O config referencia `functions/<nome>/index.ts`: o caminho precisa existir
  // dentro do workdir. Link simbolico evita copiar 90 pastas a cada execucao e
  // mantem o banco espelhando o repositorio.
  const funcoes = join(resolve(WORKDIR), 'supabase', 'functions');
  if (!existsSync(funcoes)) symlinkSync(resolve('supabase', 'functions'), funcoes, 'dir');
}

/** Aplica as migrations numa sessao unica de psql. */
function aplicarMigrations() {
  const pasta = resolve('supabase', 'migrations');
  if (!existsSync(pasta)) return { aplicadas: 0, erros: [] };

  const arquivos = readdirSync(pasta)
    .filter((nome) => nome.endsWith('.sql'))
    .sort()
    .filter((nome) => !MIGRATIONS_PULADAS.some((prefixo) => nome.startsWith(prefixo)));

  if (!arquivos.length) return { aplicadas: 0, erros: [] };

  // Uma sessao so: o que uma migration define (search_path, funcoes) precisa
  // continuar valendo para a seguinte, como no aplicador oficial.
  const roteiro = join(resolve(WORKDIR), 'seed', 'migrations.sql');
  writeFileSync(
    roteiro,
    arquivos.map((nome) => `\\echo MIGRACAO ${nome}\n\\i ${join(pasta, nome)}`).join('\n') + '\n'
  );

  const psql = spawnSync(
    'psql',
    [
      '-h',
      '127.0.0.1',
      '-p',
      String(PORTAS.db),
      '-U',
      'postgres',
      '-d',
      'postgres',
      '-q',
      '-f',
      roteiro,
    ],
    { encoding: 'utf8', env: { ...process.env, PGPASSWORD: 'postgres' }, stdio: 'pipe' }
  );

  const linha = `${psql.stdout ?? ''}\n${psql.stderr ?? ''}`.split('\n');
  const erros = linha.filter((l) => /^ERROR:/.test(l));
  const concluidas = linha.filter((l) => /^MIGRACAO /.test(l)).length;

  return { aplicadas: concluidas, total: arquivos.length, erros };
}

conferirAmbiente();
precisa(CLI, `esperado ${CLI} ${VERSION}`);
precisa('psql', 'instale `postgresql-client`');

if (parar) {
  rodar('stop', ['--no-backup']);
  console.log('e2e-banco-local: banco local parado.');
  process.exit(0);
}

montarWorkdir();

// â”€â”€ 1. Subir o banco â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Sem `logflare`/`vector` (analytics) e sem `supavisor`: o teste de tela le
// dados pela API e nao precisa de telemetria do banco local.
rodar('start', ['--exclude', 'logflare,vector,supavisor']);

// â”€â”€ 2. Aplicar as migrations â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const resultado = aplicarMigrations();
if (resultado.erros.length) {
  falhar(
    `${resultado.erros.length} erro(s) ao aplicar migrations:\n${resultado.erros.slice(-5).join('\n')}`
  );
}

// â”€â”€ 3. Variaveis que as specs leem â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Saida crua: o `status` escreve avisos no stderr e o JSON no stdout.
const bruto = spawnSync(CLI, ['--workdir', WORKDIR, 'status', '-o', 'json'], {
  encoding: 'utf8',
  stdio: 'pipe',
});
let chaves;
try {
  chaves = JSON.parse(bruto.stdout.slice(bruto.stdout.indexOf('{')));
} catch {
  falhar(`nao deu para ler \`supabase status -o json\`:\n${(bruto.stderr ?? '').slice(-300)}`);
}

const serviceKey = chaves.SERVICE_ROLE_KEY ?? chaves.SECRET_KEY ?? '';
const env = {
  VITE_SUPABASE_URL: `http://localhost:${PORTAS.api}`,
  VITE_SUPABASE_PUBLISHABLE_KEY: chaves.ANON_KEY ?? chaves.PUBLISHABLE_KEY ?? '',
  SUPABASE_SERVICE_ROLE_KEY: serviceKey,
  E2E_BANCO_LOCAL: '1',
};

if (!env.VITE_SUPABASE_PUBLISHABLE_KEY || !serviceKey) {
  falhar('`supabase status` nao devolveu chave publica nem service role.');
}

if (json) {
  console.log(
    JSON.stringify(
      { pronto: true, versao: VERSION, workdir: WORKDIR, migrations: resultado, env },
      null,
      2
    )
  );
} else {
  console.log(`e2e-banco-local: banco pronto em ${WORKDIR} (local, descartavel).`);
  console.log(`  migrations aplicadas: ${resultado.aplicadas}`);
  for (const [k, v] of Object.entries(env)) {
    // A service key e segredo: mostra so o prefixo.
    console.log(`  ${k}=${k === 'SUPABASE_SERVICE_ROLE_KEY' ? `${v.slice(0, 12)}...` : v}`);
  }
  console.log(
    `\nPara rodar as specs contra ele: VITE_SUPABASE_URL=${env.VITE_SUPABASE_URL} npx playwright test`
  );
}
