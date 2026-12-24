#!/usr/bin/env node
/**
 * Orçamento Lighthouse — compara o relatório do Lighthouse com `lighthouse-budgets.json`.
 *
 * O arquivo de orçamento existia na raiz desde a V12 e nenhum workflow o lia:
 * `lighthouse.yml` fazia `npm run build || true` e imprimia "✅ Lighthouse CI
 * completed" sem rodar Lighthouse. Este script fecha o ciclo: recebe o JSON
 * que o Lighthouse gerou, mede os mesmos limites do orçamento e diz na cara o
 * que passou e o que estourou.
 *
 * Uso (o workflow .github/workflows/lighthouse.yml faz exatamente isto):
 *   npx lighthouse <url> --budget-path=lighthouse-budgets.json \
 *     --output=json --output-path=./lh-report.json --only-categories=performance
 *   node scripts/check-lighthouse-budget.mjs
 *
 * Variáveis:
 *   LH_REPORT            relatório JSON (default: lh-report.json)
 *   LH_BUDGET            orçamento (default: lighthouse-budgets.json)
 *   LIGHTHOUSE_ENFORCE   'true' derruba o job quando algum limite estoura;
 *                        sem isso o script só relata (fase de calibração).
 *
 * Sai com 1 quando falta o relatório, quando o relatório não tem as métricas
 * ou quando há violação com LIGHTHOUSE_ENFORCE=true.
 */
import { existsSync, readFileSync } from 'node:fs';

const UNIDADES = {
  'largest-contentful-paint': 'ms',
  interactive: 'ms',
  'total-blocking-time': 'ms',
  'cumulative-layout-shift': 'score',
  'first-contentful-paint': 'ms',
  'speed-index': 'ms',
};

const AUDITORIA_POR_METRICA = {
  'largest-contentful-paint': 'largest-contentful-paint',
  interactive: 'interactive',
  'total-blocking-time': 'total-blocking-time',
  'cumulative-layout-shift': 'cumulative-layout-shift',
  'first-contentful-paint': 'first-contentful-paint',
  'speed-index': 'speed-index',
};

const AUDITORIA_POR_RECURSO = {
  script: 'script',
  stylesheet: 'stylesheet',
  image: 'image',
  font: 'font',
  document: 'document',
  media: 'media',
  'third-party': 'third-party',
  total: 'total',
};

/** Formata o valor medido para a mesma unidade do orçamento. */
export function formatarValor(metric, valor) {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return '—';
  if (UNIDADES[metric] === 'score') return valor.toFixed(3);
  return `${Math.round(valor)} ms`;
}

/**
 * Extrai o que o orçamento pede a partir do relatório do Lighthouse.
 * Devolve uma lista de { tipo, rotulo, medido, limite, unidade, passou }.
 */
export function medirContraOrcamento(relatorio, orcamentos) {
  const auditorias = relatorio?.audits ?? {};
  const orcamento = Array.isArray(orcamentos) ? orcamentos[0] : orcamentos;
  if (!orcamento) throw new Error('lighthouse-budgets.json sem nenhuma entrada de orçamento');

  const linhas = [];

  for (const timing of orcamento.timings ?? []) {
    const auditoria = auditorias[AUDITORIA_POR_METRICA[timing.metric] ?? timing.metric];
    const medido = auditoria?.numericValue;
    if (medido === undefined) continue; // métrica ausente no Lighthouse atual
    const unidade = UNIDADES[timing.metric] === 'score' ? 'score' : 'ms';
    linhas.push({
      tipo: 'tempo',
      rotulo: timing.metric,
      medido,
      limite: timing.budget,
      unidade,
      passou: medido <= timing.budget,
    });
  }

  const resumo = auditorias['resource-summary']?.details?.items ?? [];
  const porTipo = new Map(resumo.map((item) => [item.resourceType, item]));

  for (const recurso of orcamento.resourceSizes ?? []) {
    const item = porTipo.get(AUDITORIA_POR_RECURSO[recurso.resourceType] ?? recurso.resourceType);
    if (!item) continue;
    const medido = item.transferSize ?? item.resourceSize ?? 0;
    const limite = recurso.budget * 1024; // orçamento em KB
    linhas.push({
      tipo: 'tamanho',
      rotulo: recurso.resourceType,
      medido,
      limite,
      unidade: 'bytes',
      passou: medido <= limite,
    });
  }

  for (const contagem of orcamento.resourceCounts ?? []) {
    const item = porTipo.get(AUDITORIA_POR_RECURSO[contagem.resourceType] ?? contagem.resourceType);
    if (!item) continue;
    const medido = item.requestCount ?? 0;
    linhas.push({
      tipo: 'contagem',
      rotulo: contagem.resourceType,
      medido,
      limite: contagem.budget,
      unidade: 'itens',
      passou: medido <= contagem.budget,
    });
  }

  return linhas;
}

function humano(linha) {
  if (linha.unidade === 'ms') return `${Math.round(linha.medido)} ms / ${linha.limite} ms`;
  if (linha.unidade === 'bytes')
    return `${(linha.medido / 1024).toFixed(0)} KB / ${linha.limite / 1024} KB`;
  if (linha.unidade === 'score') return `${linha.medido.toFixed(3)} / ${linha.limite}`;
  return `${linha.medido} / ${linha.limite}`;
}

function principal() {
  const caminhoRelatorio = process.env.LH_REPORT || 'lh-report.json';
  const caminhoOrcamento = process.env.LH_BUDGET || 'lighthouse-budgets.json';
  const enforce = (process.env.LIGHTHOUSE_ENFORCE || '').toLowerCase() === 'true';

  if (!existsSync(caminhoRelatorio)) {
    console.error(`❌ ${caminhoRelatorio} não existe. Rode o Lighthouse antes deste script.`);
    process.exit(1);
  }
  if (!existsSync(caminhoOrcamento)) {
    console.error(`❌ ${caminhoOrcamento} não existe: sem orçamento não há o que comparar.`);
    process.exit(1);
  }

  const relatorio = JSON.parse(readFileSync(caminhoRelatorio, 'utf8'));
  const orcamentos = JSON.parse(readFileSync(caminhoOrcamento, 'utf8'));
  const linhas = medirContraOrcamento(relatorio, orcamentos);

  if (linhas.length === 0) {
    console.error('❌ O relatório não trouxe nenhuma das métricas do orçamento.');
    process.exit(1);
  }

  const violacoes = linhas.filter((l) => !l.passou);

  console.log('Lighthouse x lighthouse-budgets.json');
  for (const linha of linhas) {
    console.log(`  ${linha.passou ? '✅' : '❌'} ${linha.rotulo}: ${humano(linha)}`);
  }

  const score = relatorio?.categories?.performance?.score;
  if (typeof score === 'number') {
    console.log(`  ℹ️  performance score: ${(score * 100).toFixed(0)}/100`);
  }

  if (violacoes.length === 0) {
    console.log('Orçamento respeitado.');
    return;
  }

  const resumo = `${violacoes.length} limite(s) estourado(s): ${violacoes.map((v) => v.rotulo).join(', ')}`;
  if (enforce) {
    console.error(`❌ ${resumo}`);
    process.exit(1);
  }
  // Fase de calibração: mede e relata, sem derrubar o pipeline. Isto é dito
  // explicitamente para ninguém ler "verde" como "orçamento cumprido".
  console.log(`⚠️  ${resumo} — relatório apenas (LIGHTHOUSE_ENFORCE != true).`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'))) {
  principal();
}
