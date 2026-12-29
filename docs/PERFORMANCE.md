# ⚡ Desempenho — o que o código faz e o que foi medido

Este é o guia único de desempenho. Cada número aqui tem a origem. Onde não houve medição, a
coluna diz **não medido** — em vez de marcar como cumprido.

## 1. Métricas Core Web Vitals: medidas de verdade

O navegador mede em `src/lib/perfMetrics.ts` e grava na tabela `web_vitals_events`
(migration `20261214140000_web_vitals_events.sql`). A edge `perf-metrics-sink` é o sink que
responde 202.

| Métrica  | Alvo (Google) | Medido em 27/12/2026            | Situação   |
| -------- | ------------- | ------------------------------- | ---------- |
| **LCP**  | ≤ 2.500 ms    | **p75 760 ms** (3.842 amostras) | dentro     |
| **INP**  | ≤ 200 ms      | **p75 112 ms** (130 amostras)   | dentro     |
| **CLS**  | ≤ 0,1         | **p75 0,0** (529 amostras)      | dentro     |
| **FCP**  | —             | p75 296 ms (24.413 amostras)    | referência |
| **TTFB** | —             | p75 3,1 ms (24.489 amostras)    | referência |

Janela de 7 dias, lida com `percentile_cont(0.75)` — a consulta está em
[MONITORING.md](MONITORING.md). O detalhe de negócio e os chunks de fornecedor ficam em
[SLO.md](SLO.md).

**FID não é mais medido.** Ele foi substituído pelo **INP**, que o Google adotou como métrica
oficial de resposta a interação. Guias antigos mostravam FID com visto verde; era informação
morto.

**Nota honesta sobre o INP:** 130 amostras é pouco, porque o INP só existe quando o usuário
interage. LCP, FCP e TTFB têm amostra grande e são confiáveis.

## 2. O que roda no carregamento

| Recurso                    | Como está                                                                                     |
| -------------------------- | --------------------------------------------------------------------------------------------- |
| **Service Worker**         | `public/sw.js`, com aviso de migração em `src/components/PWAMigrationBanner.tsx`              |
| **Cache HTTP**             | `Cache-Control: immutable` em `/assets`, `no-store` em `/sw.js` (`vercel.json`)               |
| **Cache em memória (LRU)** | **não existe mais.** `src/lib/cacheUtils.ts` foi apagado na E081: não tinha nenhum importador |
| **IndexedDB**              | usado pela fila offline, não como cache de resposta                                           |

Se um guia antigo prometia "cache LRU de resposta", ele descrevia código morto.

## 3. React Query — o valor real

`src/App.tsx:46-48`:

```ts
staleTime: 5 * 60 * 1000,      // 5 minutos
retry: 3,
retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
```

- **`staleTime` de 5 min**, não 30. A diferença importa: 5 min é o tempo até o dado ser
  considerado velho e voltar a buscar ao montar a tela.
- **`retry: 3`**, não 1. Três tentativas com espera crescente (1 s, 2 s, 4 s… até 30 s); é o
  comportamento desejado, não um erro a corrigir.
- **`cacheTime`** não é definido no app, então vale o padrão da lib. Não cite número específico.

## 4. Limites de build que o CI cobra

### Tamanho de bundle — `scripts/check-bundle-size.mjs`

| Limite           | Valor        | Razão                                               |
| ---------------- | ------------ | --------------------------------------------------- |
| por chunk (cru)  | **2.200 KB** | `vendor-mapbox` e `vendor-ml` ~1.750 KB + 25% folga |
| por chunk (gzip) | **600 KB**   | `vendor-mapbox` gzip ~486 KB + 25% folga            |
| total JS (cru)   | **10 MB**    | medido ~8,47 MB + 18% folga                         |
| total JS (gzip)  | **3.000 KB** | medido ~2.407 KB + 25% folga                        |

O build falha acima disso. Para subir um limite é preciso justificar no commit.

### Orçamento Lighthouse — `lighthouse-budgets.json`

| Item                    | Orçamento    |
| ----------------------- | ------------ |
| LCP                     | 2.500 ms     |
| Interactive             | 3.500 ms     |
| CLS                     | 0,1          |
| Total Blocking Time     | 300 ms       |
| script                  | 350 KB       |
| stylesheet              | 80 KB        |
| image                   | 500 KB       |
| font                    | 120 KB       |
| **total da página**     | **1.200 KB** |
| requisições a terceiros | 15           |

**Estes são orçamentos, não medições.** Quem os transforma em número medido é o job de
Lighthouse no CI; o resultado por execução fica na aba Actions.

## 5. Onde o peso está

O que domina o bundle são `vendor-ml`, `vendor-charts` e `vendor-radix`. Todos carregam fora do
caminho crítico (`React.lazy` + `IdleRoutePrefetcher`), e por isso o LCP medido é 3,3× melhor que
o limite do Google mesmo com o total de JS alto.

## 6. Como medir de novo

```bash
npm run build                 # gera dist/
node scripts/check-bundle-size.mjs   # confere os limites da seção 4
```

Para Web Vitals, use a consulta SQL de [MONITORING.md](MONITORING.md) na tabela
`web_vitals_events` e atualize a tabela da seção 1 com a data da leitura.

---

_Última atualização: 30/12/2026 (etapa E192)._
