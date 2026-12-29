#!/usr/bin/env node
/**
 * Gate CI — declaracao das edges no `supabase/config.toml`.
 *
 * Risco que este gate cobre: o `supabase functions deploy` le o
 * `verify_jwt` do `config.toml`. Funcao sem bloco volta para o padrao
 * (`verify_jwt = true`) no proximo envio pelo CLI, e todas as edges chamadas
 * sem sessao de usuario (webhooks, relatorios do navegador, crons, link publico
 * de evidencia) passam a responder 401. Isso ja derrubou relatorio, agente e
 * Telegram em producao.
 *
 * Medido em 2026-12-29: 90 pastas de edge, 90 blocos, 0 divergencia.
 *
 * Duas travas:
 *   1. ESTATICA (sempre roda): toda pasta em `supabase/functions/` tem bloco no
 *      `config.toml`, todo bloco tem pasta, e todo bloco declara `verify_jwt`.
 *   2. REMOTA (so com `--api`): o valor declarado e igual ao que vale em
 *      producao, segundo a API de gestao do Supabase.
 *
 * Uso:
 *   npm run check:edge-config
 *   npm run check:edge-config -- --api
 *   SUPABASE_ACCESS_TOKEN=... npm run check:edge-config -- --api
 *
 * Saida: exit 0 quando esta tudo declarado; exit 1 quando ha divergencia;
 * exit 2 quando `--api` foi pedido e nao houve como medir (sem token, erro de
 * rede, timeout). Erro de medicao nunca vira "ok".
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const FUNCTIONS_DIR = 'supabase/functions';
const CONFIG = 'supabase/config.toml';
const PROJECT_ID = process.env.SUPABASE_PROJECT_ID ?? 'pmzxbffnbenkmzpnbehb';
const INTERNAS = new Set(['_shared']);

const args = process.argv.slice(2);
const usarApi = args.includes('--api');
const json = args.includes('--json');

function pastasDeEdge() {
  return readdirSync(FUNCTIONS_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !INTERNAS.has(e.name))
    .map((e) => e.name)
    .sort();
}

/** Le os blocos `[functions.<nome>]` do config.toml e o `verify_jwt` de cada um. */
function blocosDoConfig(texto) {
  const linhas = texto.split(/\r?\n/);
  const blocos = new Map();
  let atual = null;
  for (const linha of linhas) {
    const abre = linha.match(/^\s*\[functions\.([A-Za-z0-9_-]+)\]\s*$/);
    if (abre) {
      atual = abre[1];
      blocos.set(atual, { verifyJwt: undefined, linha: blocos.size + 1 });
      continue;
    }
    if (/^\s*\[/.test(linha)) {
      atual = null;
      continue;
    }
    const vj = linha.match(/^\s*verify_jwt\s*=\s*(true|false)/);
    if (atual && vj) blocos.get(atual).verifyJwt = vj[1] === 'true';
  }
  return blocos;
}

async function verifyJwtEmProducao(token) {
  const resposta = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_ID}/functions`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(30000),
  });
  if (!resposta.ok) throw new Error(`API respondeu ${resposta.status}`);
  const lista = await resposta.json();
  if (!Array.isArray(lista)) throw new Error('API nao devolveu uma lista de funcoes');
  return new Map(lista.map((f) => [f.slug, Boolean(f.verify_jwt)]));
}

const problemas = [];
const pastas = pastasDeEdge();
const blocos = blocosDoConfig(readFileSync(CONFIG, 'utf8'));

for (const pasta of pastas) {
  const bloco = blocos.get(pasta);
  if (!bloco) problemas.push(`sem bloco no config.toml: [functions.${pasta}]`);
  else if (bloco.verifyJwt === undefined) {
    problemas.push(`bloco sem verify_jwt declarado: [functions.${pasta}]`);
  }
}
for (const nome of blocos.keys()) {
  if (!pastas.includes(nome))
    problemas.push(`bloco sem pasta em ${FUNCTIONS_DIR}/: [functions.${nome}]`);
}

let medido = null;
if (usarApi) {
  const token = process.env.SUPABASE_ACCESS_TOKEN ?? '';
  if (!token) {
    console.error(
      'check-edge-config: --api pede SUPABASE_ACCESS_TOKEN; sem ele nao ha como medir.'
    );
    process.exit(2);
  }
  let producao;
  try {
    producao = await verifyJwtEmProducao(token);
  } catch (erro) {
    console.error(`check-edge-config: nao deu para medir a producao (${erro.message}).`);
    process.exit(2);
  }
  medido = producao.size;
  for (const [nome, bloco] of blocos) {
    if (!producao.has(nome)) {
      problemas.push(`declarada no config.toml mas ausente em producao: ${nome}`);
      continue;
    }
    if (producao.get(nome) !== bloco.verifyJwt) {
      problemas.push(
        `${nome}: config.toml diz verify_jwt=${bloco.verifyJwt}, producao diz ${producao.get(nome)}`
      );
    }
  }
  for (const nome of producao.keys()) {
    if (!blocos.has(nome)) problemas.push(`em producao mas sem bloco no config.toml: ${nome}`);
  }
}

if (json) {
  console.log(
    JSON.stringify(
      { pastas: pastas.length, blocos: blocos.size, producao: medido, problemas },
      null,
      2
    )
  );
} else if (problemas.length === 0) {
  const sufixo = usarApi ? ` e ${medido} em producao` : '';
  console.log(
    `check-edge-config: ok — ${pastas.length} pastas de edge, ${blocos.size} blocos no config.toml${sufixo}`
  );
} else {
  console.error(`check-edge-config: ${problemas.length} problema(s)`);
  for (const p of problemas) console.error(`  - ${p}`);
}
process.exit(problemas.length === 0 ? 0 : 1);
