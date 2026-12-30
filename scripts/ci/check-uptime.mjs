#!/usr/bin/env node
/**
 * VISAO - E070: quando o sistema cai, o aviso vira issue, sem custo mensal.
 *
 * Consulta so o que ja e publico: a edge `health` (responde 200 ou 503) e a
 * pagina inicial. Nada de service_role nem JWT: se o sistema estiver fora, uma
 * sonda autenticada tambem falharia, e o alerta nunca sairia.
 *
 * Saida (JSON na ultima linha, para o workflow ler):
 *   estado = 'caiu'       todas as tentativas falharam agora
 *         | 'continua_fora' todas as tentativas falharam e ja havia issue aberta
 *         | 'voltou'       respondeu agora e havia issue aberta
 *         | 'tudo_certo'   respondeu agora e nao havia issue aberta
 *   exit 0 sempre que a sonda rodou; exit 1 so quando nao deu para sondar
 *   (URL invalida), porque ai a culpa e da configuracao, nao do sistema.
 */
import process from 'node:process';

// Endereco oficial conferido em 29/12/2026: `vis-o.app` nao resolve em DNS.
export const ALVO_PADRAO = 'https://visao-v2-kappa.vercel.app';

/**
 * Os dois enderecos publicos de verdade. `vis-o.app`, que aparece em
 * `k8s/ingress.yaml`, na documentacao e nos planos antigos, NAO resolve em DNS
 * (conferido em 29/12/2026: `curl` devolve 000 e `getent hosts` nao acha).
 * `visao.app` responde 200, mas e de terceiro (site de CAD), nao do dono.
 * Nao acrescente nenhum dos dois aqui.
 */
export const ALVOS_OFICIAIS = [
  'https://visao-v2-kappa.vercel.app',
  'https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1/health',
];
export const TENTATIVAS = 3;
export const ESPERA_MS = 20_000;
export const TIMEOUT_MS = 10_000;

/** Uma sonda: considera ok apenas 2xx. Qualquer outra coisa e "fora". */
export async function sondar(url, { fetchImpl = fetch, timeoutMs = TIMEOUT_MS } = {}) {
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      signal: controle.signal,
      redirect: 'follow',
      headers: { 'user-agent': 'visao-uptime/1' },
    });
    // O corpo nao interessa, mas precisa ser consumido para liberar o socket.
    await res.text().catch(() => '');
    return { ok: res.status >= 200 && res.status < 300, status: res.status, erro: null };
  } catch (err) {
    return {
      ok: false,
      status: null,
      erro: err?.name === 'AbortError' ? 'timeout' : String(err?.message ?? err),
    };
  } finally {
    clearTimeout(relogio);
  }
}

/** Tenta `alvos` inteiros, `TENTATIVAS` vezes cada, com espera entre as rodadas. */
export async function sondarComRetentativa(
  alvos,
  {
    fetchImpl = fetch,
    tentativas = TENTATIVAS,
    esperaMs = ESPERA_MS,
    dormir = dormirMs,
    timeoutMs = TIMEOUT_MS,
  } = {}
) {
  const rodadas = [];
  for (let i = 1; i <= tentativas; i++) {
    const resultados = [];
    for (const alvo of alvos)
      resultados.push({ alvo, ...(await sondar(alvo, { fetchImpl, timeoutMs })) });
    rodadas.push(resultados);
    if (resultados.every((r) => r.ok)) return { ok: true, rodadas, tentativasUsadas: i };
    if (i < tentativas) await dormir(esperaMs);
  }
  return { ok: false, rodadas, tentativasUsadas: tentativas };
}

function dormirMs(ms) {
  return new Promise((resolver) => setTimeout(resolver, ms));
}

/**
 * Decide o que fazer a partir do resultado da sonda e do que ja esta aberto.
 * Puro, para o teste cobrir os quatro estados sem rede.
 */
export function decidir({ ok, jaAberto }) {
  if (!ok && jaAberto) return 'continua_fora';
  if (!ok) return 'caiu';
  if (jaAberto) return 'voltou';
  return 'tudo_certo';
}

/** Primeira falha util para a issue: a primeira rodada que nao passou. */
export function primeiroFalho(rodadas) {
  for (const rodada of rodadas ?? []) {
    const falha = rodada.find((r) => !r.ok);
    if (falha) return falha;
  }
  return null;
}

function urlValida(valor) {
  try {
    const url = new URL(valor);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

async function principal() {
  const saida = process.env.GITHUB_OUTPUT;
  const alvos = (process.env.UPTIME_URLS || ALVO_PADRAO)
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((u) => u.trim());
  const invalidas = alvos.filter((u) => !urlValida(u));
  if (alvos.length === 0 || invalidas.length > 0) {
    console.error(`URL invalida para a sonda: ${invalidas.join(', ') || '(vazia)'}`);
    process.exit(1);
  }
  const jaAberto = String(process.env.UPTIME_ABERTO || '').toLowerCase() === 'true';
  const pedidas = Number(process.env.UPTIME_TENTATIVAS || TENTATIVAS);
  const tentativas = Number.isFinite(pedidas) && pedidas >= 1 ? Math.trunc(pedidas) : TENTATIVAS;
  const resultado = await sondarComRetentativa(alvos, { tentativas });
  const estado = decidir({ ok: resultado.ok, jaAberto });
  const falha = primeiroFalho(resultado.rodadas);
  const resumo = {
    estado,
    ok: resultado.ok,
    tentativasUsadas: resultado.tentativasUsadas,
    alvos,
    falha,
    rodadas: resultado.rodadas,
  };
  if (saida) {
    const linhas = [
      `estado=${estado}`,
      `ok=${resultado.ok}`,
      `alvo_falho=${falha?.alvo ?? ''}`,
      `status_falho=${falha?.status ?? ''}`,
      `erro_falho=${(falha?.erro ?? '').replace(/\n/g, ' ')}`,
    ];
    const { appendFileSync } = await import('node:fs');
    appendFileSync(saida, linhas.join('\n') + '\n');
  }
  console.log(JSON.stringify(resumo));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  principal().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
