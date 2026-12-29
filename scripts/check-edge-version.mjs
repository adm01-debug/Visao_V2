#!/usr/bin/env node
/**
 * Atraso entre o repositorio e o que esta publicado de verdade (E098 / N-297).
 *
 * O risco que este check cobre: `check-edge-deployed.mjs` so responde "a edge
 * existe em producao?". Uma edge publicada ha semanas responde igual a uma
 * publicada agora, entao uma correcao mesclada na main pode ficar parada sem
 * ninguem perceber (ver `docs/runbooks/DeployEdgeFunctions.md`).
 *
 * Discriminador: a API de gestao devolve `updated_at` de cada funcao publicada.
 * Comparamos esse instante com o ultimo commit que tocou a pasta da edge e os
 * `_shared` que ela importa. Publicacao posterior ao commit = em dia; anterior
 * = atrasada. `verify_jwt` publicado tambem e comparado com o `config.toml`.
 *
 * Uso:
 *   npm run db:check:edge-version
 *   npm run db:check:edge-version -- --json
 *   SUPABASE_ACCESS_TOKEN=... npm run db:check:edge-version
 *
 * Saida: exit 1 se houver edge atrasada ou `verify_jwt` divergente; exit 2 se
 * nao der para medir (sem token, sem git, erro de rede). Erro de medicao nunca
 * vira "ok". O token nunca e impresso.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'supabase/functions';

/** A API de gestao devolve `updated_at` em epoch de milissegundos (numero). */
function paraMillis(valor) {
  if (typeof valor === 'number') return valor;
  if (typeof valor === 'string' && valor.trim()) {
    const n = Number(valor);
    return Number.isFinite(n) ? n : Date.parse(valor);
  }
  return NaN;
}
const SKIP = new Set(['_shared']);
const PROJECT_REF = 'pmzxbffnbenkmzpnbehb';
const TIMEOUT_MS = 20000;

const asJson = process.argv.includes('--json');
const token = process.env.SUPABASE_ACCESS_TOKEN || '';

function sair(codigo, dados) {
  if (asJson) console.log(JSON.stringify(dados, null, 2));
  process.exit(codigo);
}

if (!token) {
  sair(2, {
    erro: 'SUPABASE_ACCESS_TOKEN ausente no ambiente',
    dica: 'export SUPABASE_ACCESS_TOKEN=... (ver docs/runbooks/DeployEdgeFunctions.md)',
  });
}

function git(args) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
}

function ultimoCommit(caminhos) {
  try {
    const iso = git(['log', '-1', '--format=%cI', '--', ...caminhos]);
    return iso ? Date.parse(iso) : null;
  } catch {
    return null;
  }
}

function sharedImportados(nome) {
  const arquivo = join(ROOT, nome, 'index.ts');
  if (!existsSync(arquivo)) return [];
  const fonte = readFileSync(arquivo, 'utf8');
  const nomes = new Set();
  const re = /from\s+['"](?:\.\.\/)+_shared\/([\w-]+)/g;
  let achado = re.exec(fonte);
  while (achado) {
    nomes.add(achado[1]);
    achado = re.exec(fonte);
  }
  return [...nomes].map((n) => join(ROOT, '_shared', n)).filter((p) => existsSync(p));
}

function verifyJwtDoConfig() {
  if (!existsSync('supabase/config.toml')) return {};
  const mapa = {};
  let atual = null;
  for (const linha of readFileSync('supabase/config.toml', 'utf8').split(/\r?\n/)) {
    const secao = /^\[functions\.([\w-]+)\]/.exec(linha);
    if (secao) {
      atual = secao[1];
      continue;
    }
    if (/^\[/.test(linha)) {
      atual = null;
      continue;
    }
    if (atual) {
      const v = /^verify_jwt\s*=\s*(true|false)/.exec(linha.trim());
      if (v) mapa[atual] = v[1] === 'true';
    }
  }
  return mapa;
}

const pastas = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !SKIP.has(d.name))
  .map((d) => d.name)
  .sort();

let publicadas;
try {
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/functions`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    sair(2, {
      erro: `API de gestao respondeu ${res.status}`,
      dica: res.status === 401 ? 'token invalido ou expirado' : 'tente de novo mais tarde',
    });
  }
  const lista = await res.json();
  if (!Array.isArray(lista)) sair(2, { erro: 'resposta inesperada da API de gestao' });
  publicadas = new Map(lista.map((f) => [f.slug || f.name, f]));
} catch (err) {
  sair(2, { erro: `nao foi possivel medir: ${String(err?.message || err)}` });
}

const config = verifyJwtDoConfig();
const atrasadas = [];
const semPublicacao = [];
const divergentes = [];
let semMedida = 0;

for (const nome of pastas) {
  const pub = publicadas.get(nome);
  if (!pub) {
    semPublicacao.push({ nome, motivo: 'nao publicada (ver db:check:edge-deployed)' });
    continue;
  }
  const publicadoEm = paraMillis(pub.updated_at);
  const commitEm = ultimoCommit([join(ROOT, nome), ...sharedImportados(nome)]);
  if (!Number.isFinite(publicadoEm) || !Number.isFinite(commitEm)) {
    semMedida++;
    continue;
  }
  if (commitEm > publicadoEm + 60_000) {
    atrasadas.push({
      nome,
      commit: new Date(commitEm).toISOString(),
      publicado: new Date(publicadoEm).toISOString(),
      horas: Math.round(((commitEm - publicadoEm) / 3_600_000) * 10) / 10,
    });
  }
  const esperado = config[nome];
  const real = pub.verify_jwt;
  if (typeof esperado === 'boolean' && typeof real === 'boolean' && esperado !== real) {
    divergentes.push({ nome, config: esperado, publicado: real });
  }
}

atrasadas.sort((a, b) => b.horas - a.horas);

if (asJson) {
  console.log(
    JSON.stringify(
      {
        total: pastas.length,
        publicadas: pastas.length - semPublicacao.length,
        atrasadas,
        semPublicacao,
        divergentes,
        semMedida,
      },
      null,
      2
    )
  );
} else {
  const bar = '-'.repeat(66);
  console.log(bar);
  console.log(` VISAO \u00b7 ${pastas.length} edges no repo \u00b7 ${PROJECT_REF}`);
  console.log(bar);
  for (const a of atrasadas) {
    console.log(` ATRASADA ${a.nome.padEnd(34)} ${a.horas}h antes do commit`);
  }
  for (const d of divergentes) {
    console.log(` JWT      ${d.nome.padEnd(34)} config=${d.config} publicado=${d.publicado}`);
  }
  for (const s of semPublicacao) console.log(` NO AR    ${s.nome.padEnd(34)} ${s.motivo}`);
  console.log(bar);
  console.log(
    ` em dia=${pastas.length - semPublicacao.length - atrasadas.length - semMedida} atrasadas=${atrasadas.length} jwt=${divergentes.length} sem-publicacao=${semPublicacao.length} erro=${semMedida}`
  );
}

if (semMedida) process.exit(2);
process.exit(atrasadas.length || divergentes.length ? 1 : 0);
