#!/usr/bin/env node
/**
 * Lighthouse local — sobe `vite preview`, roda o Lighthouse e compara com o orçamento.
 *
 * `docs/ACCESSIBILITY.md` e `docs/PERFORMANCE_OPTIMIZATION.md` mandam rodar
 * `npm run lighthouse` desde a V10, mas o script nunca existiu. Este é ele: faz
 * localmente o mesmo caminho do `.github/workflows/lighthouse.yml` (build servido
 * -> Lighthouse -> `scripts/check-lighthouse-budget.mjs`), sem depender de runner.
 *
 * Uso:
 *   npm run build            # gera o dist/ medido
 *   npm run lighthouse       # usa dist/ já existente
 *   npm run lighthouse -- --build   # builda antes de medir
 *
 * Variáveis: LH_PORT (default 4173), LH_URL, LIGHTHOUSE_ENFORCE (repassada ao
 * comparador), CHROME_PATH (repassada ao Lighthouse).
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, realpathSync } from 'node:fs';
import { once } from 'node:events';
import { homedir, release, tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const PORT = Number(process.env.LH_PORT || 4173);
const URL = process.env.LH_URL || `http://127.0.0.1:${PORT}/`;
const RELATORIO = process.env.LH_REPORT || 'lh-report.json';
const ORCAMENTO = process.env.LH_BUDGET || 'lighthouse-budgets.json';

// node_modules das worktrees é symlink para o node_modules real; o npx daqui
// carrega o lighthouse pela plataforma do link (win32), não a do processo.
const DIR_NODE_MODULES = existsSync('node_modules') ? realpathSync('node_modules') : process.cwd();
const NODE_MODULES = existsSync(join(DIR_NODE_MODULES, 'node_modules'))
  ? join(DIR_NODE_MODULES, 'node_modules')
  : DIR_NODE_MODULES;
const PREFIXO_NPX = `--prefix=${DIR_NODE_MODULES}`;
const BIN = join(NODE_MODULES, '.bin');

// --chrome-flags precisa ser UM argumento: vírgula separa as flags (espaço
// viraria uma flag só, ignorada).
const EXECUTAR = {
  win32: { npm: 'npm.cmd', npx: 'npx.cmd' },
}[process.platform] ?? { npm: 'npm', npx: 'npx' };

/**
 * O chrome-launcher 1.x marca WSL por `is-wsl` e, nesse caso, `prepare()` chama
 * `makeWin32TmpDir()` com caminho derivado de LOCALAPPDATA — que não existe
 * dentro do WSL. O resultado é `ENOENT: mkdtemp 'undefined:/Users/...'` antes
 * de o Chrome abrir. `launch()` só passa a opção `userDataDir` adiante se ela
 * estiver definida, então defini-la desliga esse ramo sem tocar em arquivo de
 * dependência. Fora do WSL nada muda.
 */
async function abrirChrome() {
  // O chrome-launcher embutido no lighthouse que o npx resolveu no WSL está
  // com o ramo win32 ativo e aborta em mkdtemp 'undefined:/Users/...'. Em vez
  // de remendar dependência, abrimos o Chrome aqui e mandamos o Lighthouse só
  // se conectar a ele (--port), que é o caminho oficial para Chrome externo.
  const binario = caminhoChrome();
  if (!binario) return undefined;
  const perfil = join(tmpdir(), `lh-profile-${process.pid}`);
  mkdirSync(perfil, { recursive: true });
  const chrome = spawn(
    binario,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--remote-debugging-port=0',
      `--user-data-dir=${perfil}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );
  const porta = await new Promise((resolver, rejeitar) => {
    const prazo = setTimeout(() => rejeitar(new Error('Chrome não abriu em 30s.')), 30000);
    const ler = (pedaco) => {
      const achado = /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\/devtools\/browser/.exec(
        String(pedaco)
      );
      if (achado) {
        clearTimeout(prazo);
        resolver(Number(achado[1]));
      }
    };
    chrome.stderr.on('data', ler);
    chrome.on('exit', () => {
      clearTimeout(prazo);
      rejeitar(new Error('Chrome encerrou antes de abrir a porta de depuração.'));
    });
  });
  return { porta, encerrar: () => chrome.kill('SIGTERM'), perfil };
}

function falhar(mensagem) {
  console.error(`❌ ${mensagem}`);
  process.exit(1);
}

// O chrome-launcher detecta WSL por `os.release()` e, nesse caso, sempre monta
// o user-data-dir em formato win32 derivado de LOCALAPPDATA — que não existe
// dentro do WSL. Sem o override, o Lighthouse morre com `mkdtemp undefined:...`.
// Rodando no próprio Windows (npm run lighthouse no PowerShell) nada disso vale.
function rodar(comando, argumentos, opcoes = {}) {
  const filho = spawn(comando, argumentos, { stdio: 'inherit', shell: false, ...opcoes });
  return filho;
}

/**
 * O chrome-launcher marca WSL por `os.release()` e, nesse caso, sempre monta o
 * user-data-dir em formato win32 a partir de LOCALAPPDATA — que não existe
 * dentro do WSL. Sem conserto, o Lighthouse morre antes de abrir o Chrome:
 *   Runtime error encountered: ENOENT: mkdtemp 'undefined:/Users/undefined/...'
 * A correção é entregar o user-data-dir pronto por `--chrome-flags`, que o
 * launcher só repassa. Fora do WSL nada disso é aplicado.
 */
export function ehWsl() {
  return process.platform === 'linux' && release().toLowerCase().includes('microsoft');
}

export function flagsDoChrome() {
  return '--headless=new,--no-sandbox';
}

export function caminhoChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  if (!ehWsl()) return undefined;
  const base = join(homedir(), '.cache', 'puppeteer', 'chrome');
  if (!existsSync(base)) return undefined;
  const versoes = readdirSync(base)
    .filter((nome) => nome.startsWith('linux-'))
    .sort();
  for (const versao of versoes.reverse()) {
    const candidato = join(base, versao, 'chrome-linux64', 'chrome');
    if (existsSync(candidato)) return candidato;
  }
  return undefined;
}

async function esperarResposta(url, limiteMs = 60000) {
  const inicio = Date.now();
  while (Date.now() - inicio < limiteMs) {
    try {
      const resposta = await fetch(url, { signal: AbortSignal.timeout(3000) });
      if (resposta.ok) return true;
    } catch {
      // servidor ainda subindo
    }
    await new Promise((resolver) => setTimeout(resolver, 500));
  }
  return false;
}

async function principais() {
  if (!existsSync(ORCAMENTO)) falhar(`${ORCAMENTO} não existe na raiz do repositório.`);

  if (args.includes('--build')) {
    const build = rodar(EXECUTAR.npm, ['run', 'build']);
    const [codigoBuild] = await once(build, 'exit');
    if (codigoBuild !== 0) falhar(`npm run build saiu com ${codigoBuild}.`);
  }

  if (!existsSync('dist/index.html')) {
    falhar(
      'dist/index.html não existe: rode `npm run build` (ou `npm run lighthouse -- --build`).'
    );
  }

  const preview = rodar(join(BIN, 'vite'), [
    'preview',
    '--host',
    '127.0.0.1',
    '--port',
    String(PORT),
    '--strictPort',
  ]);
  const encerrar = () => {
    if (!preview.killed) preview.kill('SIGTERM');
  };
  process.on('exit', encerrar);

  try {
    if (!(await esperarResposta(URL))) falhar(`vite preview não respondeu em ${URL}.`);
    console.log(`▶ Lighthouse em ${URL}`);

    const chrome = await abrirChrome();
    const conexao = chrome ? [`--port=${chrome.porta}`] : [];
    const lighthouse = rodar(EXECUTAR.npx, [
      PREFIXO_NPX,
      '--yes',
      'lighthouse@12',
      URL,
      '--quiet',
      '--output=json',
      `--output-path=${RELATORIO}`,
      `--budget-path=${ORCAMENTO}`,
      '--only-categories=performance',
      `--chrome-flags=${flagsDoChrome()}`,
      ...conexao,
    ]);
    const [codigoLighthouse] = await once(lighthouse, 'exit');
    chrome?.encerrar();
    if (codigoLighthouse !== 0) falhar(`Lighthouse saiu com ${codigoLighthouse}.`);

    const comparador = rodar(process.execPath, ['scripts/check-lighthouse-budget.mjs'], {
      env: { LH_REPORT: RELATORIO, LH_BUDGET: ORCAMENTO },
    });
    const [codigoComparador] = await once(comparador, 'exit');
    process.exitCode = codigoComparador ?? 1;
  } finally {
    encerrar();
  }
}

principais().catch((erro) => falhar(erro?.message || String(erro)));
