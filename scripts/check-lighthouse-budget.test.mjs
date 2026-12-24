import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { medirContraOrcamento, formatarValor } from './check-lighthouse-budget.mjs';

const orcamento = JSON.parse(
  readFileSync(new URL('../lighthouse-budgets.json', import.meta.url), 'utf8')
);

const relatorioFactory = (overrides = {}) => ({
  categories: { performance: { score: 0.72 } },
  audits: {
    'largest-contentful-paint': { numericValue: 1800 },
    'total-blocking-time': { numericValue: 120 },
    'cumulative-layout-shift': { numericValue: 0.05 },
    'resource-summary': {
      details: {
        items: [
          { resourceType: 'script', transferSize: 300 * 1024, requestCount: 42 },
          { resourceType: 'total', transferSize: 900 * 1024, requestCount: 90 },
          { resourceType: 'third-party', transferSize: 10 * 1024, requestCount: 3 },
        ],
      },
    },
    ...overrides,
  },
});

test('mede cada limite do orçamento do repositório', () => {
  const linhas = medirContraOrcamento(relatorioFactory(), orcamento);
  const rotulos = linhas.map((l) => l.rotulo);

  assert.ok(rotulos.includes('largest-contentful-paint'));
  assert.ok(rotulos.includes('total-blocking-time'));
  assert.ok(rotulos.includes('cumulative-layout-shift'));
  assert.ok(rotulos.includes('script'));
  assert.ok(rotulos.includes('total'));
  assert.ok(rotulos.includes('third-party'));
});

test('relatório dentro do orçamento não gera violação', () => {
  const linhas = medirContraOrcamento(relatorioFactory(), orcamento);
  assert.deepEqual(
    linhas.filter((l) => !l.passou),
    []
  );
});

test('LCP acima de 2500 ms é violação', () => {
  const linhas = medirContraOrcamento(
    relatorioFactory({ 'largest-contentful-paint': { numericValue: 4200 } }),
    orcamento
  );
  const lcp = linhas.find((l) => l.rotulo === 'largest-contentful-paint');
  assert.equal(lcp.passou, false);
  assert.equal(lcp.limite, 2500);
});

test('CLS acima de 0.1 é violação', () => {
  const linhas = medirContraOrcamento(
    relatorioFactory({ 'cumulative-layout-shift': { numericValue: 0.23 } }),
    orcamento
  );
  assert.equal(linhas.find((l) => l.rotulo === 'cumulative-layout-shift').passou, false);
});

test('bundle de script maior que o orçamento é violação em bytes', () => {
  const relatorio = relatorioFactory({
    'resource-summary': {
      details: { items: [{ resourceType: 'script', transferSize: 500 * 1024, requestCount: 80 }] },
    },
  });
  const script = medirContraOrcamento(relatorio, orcamento).find((l) => l.rotulo === 'script');
  assert.equal(script.passou, false);
  assert.equal(script.limite, 350 * 1024);
});

test('métrica ausente no relatório é ignorada em vez de virar violação falsa', () => {
  const relatorio = relatorioFactory({ 'total-blocking-time': { numericValue: undefined } });
  const linhas = medirContraOrcamento(relatorio, orcamento);
  assert.equal(
    linhas.some((l) => l.rotulo === 'total-blocking-time'),
    false
  );
});

test('orçamento vazio é erro explícito', () => {
  assert.throws(() => medirContraOrcamento(relatorioFactory(), []), /sem nenhuma entrada/);
});

test('formata cada unidade do jeito que sai no log', () => {
  assert.equal(formatarValor('largest-contentful-paint', 1834.4), '1834 ms');
  assert.equal(formatarValor('cumulative-layout-shift', 0.1), '0.100');
  assert.equal(formatarValor('largest-contentful-paint', undefined), '—');
});
