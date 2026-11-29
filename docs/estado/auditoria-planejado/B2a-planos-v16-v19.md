# B2a — Planos de implementação V16–V19 × código atual

**Lote:** B2a (planos recentes) · **Repo:** /home/user/Visao_V2 @ `36b1dba` · **Data:** 2026-11-28 · somente leitura

**Docs lidos por inteiro:**

| Doc | Linhas |
| --- | --- |
| docs/PLANO_IMPLEMENTACAO_V16_EXAUSTIVO.md | 425 |
| docs/PLANO_IMPLEMENTACAO_V17_MELHORIAS.md | 82 |
| docs/PLANO_IMPLEMENTACAO_V18_MELHORIAS.md | 468 |
| docs/PLANO_IMPLEMENTACAO_V19_MELHORIAS.md | 1.389 (a maior parte são blocos de código-modelo; li os blocos e a prosa) |

**Totais (deduplicados dentro do lote):** 197 itens · ✅ 57 · 🟨 37 · ❌ 32 · ⚪ 71

| Doc | Itens | ✅ | 🟨 | ❌ | ⚪ |
| --- | --- | --- | --- | --- | --- |
| V16 | 90 | 13 | 8 | 20 | 49 |
| V17 | 24 | 14 | 8 | 0 | 2 |
| V18 | 54 | 17 | 9 | 9 | 19 |
| V19 (só os itens novos; duplicatas contadas na 1ª fonte) | 29 | 13 | 12 | 3 | 1 |

**Contexto que explica os números:** os 4 planos são de jan–jul/2026, do repositório antigo `adm01-debug/vis-o`.
São planos de **qualidade de engenharia** (testes, refactor, tipos, CI), não de funcionalidade de negócio.
Boa parte dos arquivos que eles mandavam testar ou refatorar **foi apagada depois** (38 de 39 libs da Fase 3
do V16 não existem mais), daí o volume de ⚪. Não há item de produto (câmera, alerta, facial) nestes 4 docs.

**Limites desta verificação:** sem `node_modules` (`ls node_modules` → não existe), então não rodei
`type-check:strict`, `lint`, `vitest` nem `simulate:detection`. Para gates usei o estado real das runs na
`main` (`gh run list -R adm01-debug/Visao_V2 -b main`, consultado em 2026-11-28). Sem acesso ao banco.

---

## 2. Itens não-✅ (🟨 / ❌ / ⚪)

### CI/CD

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Workflows `dependency-audit`, `Performance`, `Accessibility Tests`, `Security Scan`, `E2E Coverage` voltarem a funcionar | V16:209-215, V16:382, V16:414 | 🟨 | Ficam verdes na `main` (`gh run list` → `success` em 2026-11-28), mas por fachada: `.github/workflows/security-scan.yml:26-30` e `dependency-audit.yml:24-28` = `npm install … \|\| true` + `npm audit --audit-level=none \|\| true` + `continue-on-error: true`; `performance.yml:20-23`, `accessibility.yml:20-23` e `e2e-coverage.yml:20-23` = só `npm run build \|\| true`. Nenhum roda auditoria, teste de acessibilidade, medição de performance nem E2E | Rodar a checagem de verdade (audit com nível ≥ high, axe/Playwright, Lighthouse) sem `\|\| true`, ou apagar esses workflows. Hoje o "Security Scan" verde não prova nada |
| Meta "Workflows passando 34/34" | V18:451, V16:382 | 🟨 | 45 workflows (`ls .github/workflows \| wc -l`). Os 5 acima mais `cd.yml` (`\|\| true` em todos os passos, `docs/agentes/deploy-infra.md:8-10`) e `k8s-deploy.yml:36-37` (só `echo`) passam sem fazer nada | Mesmo que acima: separar o gate real da fachada |
| Gate ESLint `--max-warnings=0` em 0/0 (marcado ✅ e "corrigido") | V17:15, V17:65, V19:103 | 🟨 | Desligado: `.github/workflows/ci.yml:73-77` (step comentado, "typescript-eslint 8.x incompatível com TS 7.0"); `lint.yml:35` = `continue-on-error: true`. `package.json` tem `typescript` 6.0.3 | Voltar a ligar quando o typescript-eslint suportar a versão de TS. Até lá o "Lint" verde não prova nada |
| Opção C: manter só ci/test/lint/deploy e desligar chromatic, visual-regression, stress-test | V19:83-97 | ⚪ | Billing resolvido (as runs executam), então a opção C não era mais necessária. `chromatic.yml`, `visual-regression.yml` e `stress-test.yml` continuam existindo | — |

### Testes

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Testes de `MobileInteractions` e `LoadingState` (componentes alcançáveis) | V16:52, V16:82, V16:246, V16:268 | ❌ | Os arquivos existem e estão em reachable.txt; `find src tests -iname "MobileInteractions.test*" -o -iname "LoadingState.test*"` → 0 | Criar os 2 testes |
| Testes de 10 componentes `src/components/ui/` (BottomSheet, MotionComponents, DataTable, NotificationCenter, Notifications, EventTimeline, SearchInput, ModalProvider, CameraFocusMode, EmptyState) | V16:51-83, V16:245-269 | ❌ | Nenhum teste (`find` → 0). Os 10 arquivos estão em unreachable.txt: são código morto | Testar código morto não vale a pena. Melhor apagar ou ligar os componentes |
| Testes de GestureComponents, TouchFeedback, FloatingActionButton, ProgressiveImage, StatusIndicators, Accessibility | V16:53-81 | ⚪ | Os componentes foram apagados; `src/components/ui/index.ts:54-70` mantém os `export` comentados | Limpar as linhas comentadas em `ui/index.ts` |
| Testes dos hooks useGlobalShortcuts, useOfflineSync, useRealtimeAlertNotifications, useRuleExecutions, useSidebarStatus | V16:93-98, V16:270-284 | ❌ | Os 5 hooks existem e são alcançáveis; `find src -name "<hook>*.test.ts*"` → 0 (os testes de componente que os citam só fazem mock) | Criar os testes. Prioridade: `useRealtimeAlertNotifications` e `useOfflineSync` (caminho de alerta e offline) |
| Testes de usePerformanceMetrics, useSwipeNavigation, useUtilities, useWidgetDashboard | V16:95-101 | ⚪ | Os hooks foram apagados (`find src -iname "*usePerformanceMetrics*"` etc. → 0) | — |
| Testes das 38 libs `src/lib/{array,object,string,number,date,time,json,csv,math,regex,dom,animation,color,scroll,focus,keyboard,fullscreen,clipboard,events,formatter,api,httpClient,websocket,config,errorHandler,validator,permissions,queue,i18n,notifications,file,download,url,cookie,uuid,device,media,geolocation}.ts` | V16:111-166, V16:286-345 | ⚪ | Nenhum dos 38 arquivos existe (`ls src/lib/<n>.ts` → NOSRC em todos) | — |
| Teste de `src/lib/offlineStorage.ts` | V16:162, V16:334 | ❌ | A lib existe e é alcançável (reachable.txt:696); `find src -iname "offlineStorage.test*"` → 0 | Criar o teste |
| Teste de `ThemeContext` | V16:176, V16:346 | ❌ | `src/contexts/ThemeContext.tsx` é alcançável (reachable.txt:457); nenhum teste | Criar o teste |
| Teste de `sidebar-config` | V16:177, V16:347 | ⚪ | `src/config/sidebar-config.ts` não existe | — |
| Teste de `AutomationRulesPage` | V16:178, V16:348 | ❌ | A página é alcançável (reachable.txt:736, rota `/automation-rules`); nenhum teste | Criar o teste |
| Meta de cobertura 100% / 0 arquivos sem teste | V16:379-380, V16:409 | 🟨 | `coverage.yml` roda `npm run coverage` de verdade, mas `COVERAGE_FAIL_ON_DROP` vale `'0'` por padrão (`coverage.yml`, step "Run tests with coverage"), então queda de cobertura não falha. Cobertura real NÃO VERIFICADA (sem node_modules). O badge do README diz 85%, sem fonte | Ligar um limite mínimo de cobertura que falhe o CI |
| Teste de `GlobalSearch` (já existe) | V17:33, V17:76 | 🟨 | `src/components/__tests__/GlobalSearch.test.tsx` existe, mas `src/components/GlobalSearch.tsx` é inalcançável (unreachable) | O teste cobre código morto |
| Teste de `MainLayout` (marcado como coberto) | V17:34, V17:69 | 🟨 | O teste `src/layouts/__tests__/MainLayout.test.tsx:5` importa `src/layouts/MainLayout.tsx`, que é **inalcançável**. O layout de verdade, `src/components/layout/MainLayout.tsx` (o caminho que o doc cita, e alcançável), não tem teste | Testar o layout alcançável |
| Teste de `LazyLoad` (marcado como coberto) | V17:43, V17:69 | 🟨 | O teste existe, mas `src/components/LazyLoad.tsx` está em unreachable | Teste de código morto |
| Teste de `appStore` | V19:139-180, V19:1352 | 🟨 | `src/stores/__tests__/appStore.test.ts` existe com 4 casos, mas `src/stores/appStore.ts` está em unreachable.txt (nenhum import em produção) | A store não é usada pelo app |
| Simulação de detecção com F1=100% / MCC=1.000 | V17:17 | 🟨 | `scripts/simulate-detection-scenarios.mjs:1-30`: gera cenários sintéticos e mede um "detector de referência (heurísticas puras)" definido no próprio script. Ele só importa `node:fs` e `node:path`, nada de `src/` nem de edge. O F1 mede o script contra ele mesmo | Medir o pipeline real (edge/visão) contra um dataset rotulado. O número de hoje não diz nada sobre a qualidade de detecção do produto |
| Supabase linter com 0 achados / 0 FKs sem índice | V17:18-19 | 🟨 | NÃO VERIFICADO: não há acesso ao banco `pmzxbffnbenkmzpnbehb` nesta sessão | Rodar os advisors do Supabase no projeto oficial |
| Refactor dos 82 warnings advisory do React Compiler | V17:58, V17:78 | 🟨 | NÃO VERIFICADO: sem node_modules, e o ESLint está incompatível com o TS atual (`ci.yml:73`). Só o toggle existe (`eslint.config.js:76-80`) | Contar os warnings de novo quando o ESLint rodar |
| Reparo de `balanced-match` corrompido | V17:64 | ⚪ | É estado do `node_modules` local, não do código; hoje o install é `npm ci` pelo lockfile | — |

### Edge/Backend

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| `supabase/functions/process-automation-rules/index.test.ts` | V18:259-268, V18:416 | ❌ | A pasta só tem `index.ts` (`ls supabase/functions/process-automation-rules`). Detalhe: o único chamador é outra edge, `replay-rule-execution/index.ts:142` (edge_callers.txt:51 → 0 chamadores em src) | Criar o teste; esse é o motor de regras de automação |
| `supabase/functions/send-telegram/index.test.ts` | V18:270-281, V18:417 | ❌ | Só `index.ts`. O Telegram também não está configurado em produção (`docs/estado/_FATOS_RUNTIME.md`, segundo o BRIEF) | Criar o teste |
| Meta "Edge Functions testadas 11/11" | V18:449 | 🟨 | 75 edges (`ls supabase/functions \| grep -v '^_'`) e 8 arquivos `*.test.ts`, cobrindo 5 edges mais `_shared` (`find supabase/functions -name "*.test.ts"`). O CI só roda `deno test supabase/functions/_shared/__tests__/` (`pr-test-suite.yml:77`) | Mais testes e rodar `deno test` em todas as edges |
| `src/lib/errorReporting.ts` (endpoint externo `VITE_ERROR_REPORTING_ENDPOINT`) | V19:848-978, V19:1362 | 🟨 | Substituído por `src/lib/errorReporter.ts`: alcançável, usado por ErrorBoundary, RouteErrorBoundary, QueryProvider e App, grava em `query_telemetry` (`errorReporter.ts:102`). Mas **nenhuma migration cria `query_telemetry`**: `grep -rniE "create table( if not exists)? (public\.)?query_telemetry" supabase/migrations` → 0, confirmando `docs/estado/04-DADOS.md:115-117` | Migration com `CREATE TABLE query_telemetry` + RLS. Sem ela, um `db push` em banco limpo aborta e o relatório de erro perde o destino |
| `src/lib/crashReporting.ts` (detecção de crash/freeze, sendBeacon) | V19:982-1146, V19:1363 | ❌ | O arquivo não existe; `grep -rnE "setupFreezeDetection\|setupCrashDetection\|vis-o-last-session\|longtask" src` → 0 | Não existe detecção de travamento ou crash de sessão no front |

### i18n

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Configurar `src/i18n/index.ts` (i18next + detector) | V18:201-225, V18:407, V19:61 | 🟨 | O arquivo existe, mas está em unreachable.txt:255. `grep -rn "@/i18n\|/i18n'" src` → 0 imports; `main.tsx` não importa | Importar em `src/main.tsx` |
| `pt-BR.json` / `en-US.json` | V18:229-241, V18:408-409 | 🟨 | Existem com cerca de 1,9 KB cada (`wc -c src/i18n/locales/*.json`), ou seja, quase vazios, e não são carregados | Preencher e carregar |
| `es-ES.json` (futuro) | V18:240 | ❌ | `ls src/i18n/locales` → só en-US e pt-BR | — |
| Migrar strings (erros, sucesso, labels, botões, títulos) / i18n 100% | V18:245-254, V18:410-412, V18:448 | ❌ | `grep -rln "useTranslation" src --include=*.tsx \| grep -v test` → 0 | Toda a UI continua com strings fixas em PT |

### Performance

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| `React.memo` em `AlertCard`, `CameraCard` e `EventItem` | V18:163-171, V18:392 | 🟨 | Há 59 usos de `memo(` no total (meta 20+ batida), mas `grep memo src/components/AlertCard.tsx src/components/cameras/CameraCard.tsx` → 0, e os dois são alcançáveis. `EventItem.tsx` não existe | Memoizar os cards renderizados em lista |
| Refatorar `DashboardV2.tsx`, `RecordingsPage.tsx` e `AnalyticsPage.tsx` (>20KB) | V19:218-222 | 🟨 | Ainda grandes: `wc -c` → 22.843 B, 27.285 B e 21.502 B | Quebrar em subcomponentes |
| Meta "0 arquivos >20KB" (V18) / "outros 11 arquivos" (V19) | V18:447, V19:226 | 🟨 | 20 arquivos de produção >20KB (`find src … -size +20k`), a maioria novos: `cameras/AddCameraDialog.tsx` 72K, `ptz/PtzCalibrationPanel.tsx` 64K, `pages/NvrDetailPage.tsx` 60K, `App.tsx` 52K… | — |
| Refatorar SearchDropdown, ClipGallery, AnalysisHistoryTable, NotificationSecretsConfig, CameraWithContinuousAnalysis | V18:178-187, V19:214 | ⚪ | Os arquivos não existem mais (`find src -name "<n>.tsx"` → 0) | — |
| `src/hooks/useVirtualList.ts` | V19:646-746, V19:1360 | ❌ | O arquivo não existe. `@tanstack/react-virtual` e `react-virtuoso` estão no `package.json:379,420`, mas `grep -rn "useVirtualizer\|Virtuoso\|react-virtual" src` → 0 | Nenhuma lista longa (alertas, gravações, eventos) é virtualizada, e duas dependências estão sem uso |
| `src/hooks/useIntersectionObserver.ts` + `useLazyImage` | V19:750-844, V19:1361 | ❌ | O arquivo não existe. `IntersectionObserver` só é usado direto em `src/lib/viewportPrefetch.ts` e `src/components/IdleRoutePrefetcher.tsx` (alcançáveis), para prefetch de rotas e não para lazy de imagem | — |

### UX/Componentes · Acessibilidade · Segurança (libs utilitárias)

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| `src/lib/sanitization.ts` | V19:259-349, V19:1357 | 🟨 | Existe e está em unreachable, com 0 imports. Também exporta `sanitizeSql` (`sanitization.ts:19`), um anti-padrão (sanitizar SQL removendo aspas). Detalhe: `dompurify` está em `package.json:390`, mas `grep -rln "dompurify\|DOMPurify" src` → 0 | Apagar o arquivo ou usá-lo (sem `sanitizeSql`). O `dompurify` está sem uso |
| `src/lib/accessibility.ts` (trapFocus, contraste, anúncio a leitor de tela) | V19:353-496, V19:1358 | 🟨 | Existe (`accessibility.ts:9-126`), está em unreachable, 0 imports | Ninguém usa |
| `src/lib/cacheUtils.ts` (cache em memória/localStorage com TTL) | V19:500-642, V19:1359 | 🟨 | Existe (API diferente da planejada: `setCache`/`getCache`), está em unreachable, 0 imports fora do próprio teste `src/lib/__tests__/cacheUtils.test.ts` | Ninguém usa |
| Refatorar `as any` em useFileSystemAccess, usePerformanceMetrics, useGeolocation, ScreenCapture, useWebRTCPeer | V18:45-107, V18:366-370 | ⚪ | Os 5 arquivos não existem mais (`ls` → n) | — |
| Meta "0 `as any` em produção" | V18:443 | 🟨 | Restam 6, todos em chamada `supabase.rpc` sem tipo: `admin/LegalHoldManagerCard.tsx:40,59`, `admin/PreviewAlertStatusCard.tsx:44`, `admin/StorageTierCostsCard.tsx:50`, `admin/GlacierRestoreMonitorCard.tsx:46`, `hooks/usePreviewTelemetrySummary.ts:52` | Regenerar `types.ts` do Supabase com essas RPCs |
| try/catch nos hooks `use-toast`, `useAnalytics`, `useCopyToClipboard`, `useDebounce`, `useEventListener` | V18:113-143, V18:374-387 | ❌ | `grep -c 'try {'` → 0 nos 5. `src/hooks/use-toast.ts` é alcançável; os outros 4 estão em unreachable. `useAnalytics.ts:16` tem o comentário "Error handling should be added" | Pouco valor; a maior parte é código morto |
| try/catch em useBattery, useBlacklistAlerts, useBroadcastChannel, useCounter, useDarkMode, useDeviceMotion, useDocumentTitle, useErrorBoundary, useFeatureFlags | V18:119-130 | ⚪ | Os 9 hooks não existem mais | — |

### Outros (documentação, versão, SEO)

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Melhorar `docs/API.md` | V16:231, V16:357 | 🟨 | Existe (344 linhas), mas cita só 7 das 75 edges (loop `grep -q <edge> docs/API.md`) | Documentar as edges chamadas pelo front |
| README: atualizar badges e instruções | V16:233 | 🟨 | Os badges são estáticos e errados: `README.md:1` diz "version-11.0.0" (o package diz 2.2.0), `README.md:13` diz "React-18.3" (o real é 19.3.1, `package.json:409`), `README.md:16` diz "Tailwind-3.4" (o real é 4.3.5), `README.md:3` diz "tests-269 passing", sem fonte | Gerar os badges a partir do package e do CI |
| Version 2.2.0 no package.json alinhada ao CHANGELOG | V19:184-201, V19:1353 | 🟨 | `package.json:4` = 2.2.0, mas o maior semver do CHANGELOG é `## [3.0.0] - 2026-01-12` (`CHANGELOG.md:594`) e o CHANGELOG atual usa datas, sem versão | Decidir um esquema de versão. Hoje são 3 números diferentes (package, CHANGELOG, README) |
| Canonical URL no `index.html` | V19:1150-1161, V19:1364 | 🟨 | `index.html:41` = `https://vis-o.app/`, o domínio do nome antigo. `docs/agentes/deploy-infra.md` não cita domínio de produção. NÃO VERIFICADO se `vis-o.app` é do dono. `index.html:43-44` traz robots/googlebot `index, follow`, o que pede indexação de um SaaS privado de vigilância | Confirmar o domínio e considerar `noindex` |

### Infra/Deploy

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| `nginx.conf` (gzip, headers, SPA, `/health`) | V19:1165-1221, V19:1366 | 🟨 | Existe na raiz, mas **nada o usa**: o `Dockerfile:38` copia `docker/nginx.conf`. No arquivo da raiz, o CSP `connect-src` aponta para `supabase.atomicabr.com.br` em vez do projeto oficial `pmzxbffnbenkmzpnbehb` (`nginx.conf:32`), e há `proxy_pass http://backend:3000` (`nginx.conf:54,69`) para um serviço que não existe | Apagar ou unificar com `docker/nginx.conf` |
| `k8s/` (deployment, service, ingress, configmap, secrets, hpa) | V19:1274-1286, V19:1370 | 🟨 | Os 6 manifests existem e estão versionados. `k8s/deployment.yaml:30` usa `image: vis-o:latest` (nome antigo, tag móvel). `k8s/secrets.yaml` só tem placeholders, nenhum valor real (verificado sem imprimir). `k8s-deploy.yml` é `workflow_dispatch` e só faz `echo` (`:36-37`). Não existe cluster | Não é alvo de deploy; o real é o Vercel (`deploy-infra.md:14`) |

---

## 3. Itens ✅ (para contagem/dedup)

**V16**
- 10 PRs de dependências (#14–#23 do repo antigo) → versões atuais iguais ou acima do alvo: react-switch ^1.4.1, cypress ^16.2.1, separator ^1.2.0, scroll-area ^1.4.0, jspdf 4.2.1, progress ^1.2.1, vite-plugin-pwa ^2.0.0, alert-dialog ^1.2.1, @types/node ^26.6.6 (`package.json:350-490`) — conta 10
- Resolver billing do GitHub Actions → as runs executam na `main` (`gh run list`, 2026-11-28) (fontes: V16:219, V18:345-355, V19:65-103)
- CHANGELOG atualizado → `CHANGELOG.md:3` com entrada de 2026-11-28
- Coverage report configurado → `coverage.yml` roda `npm run coverage` (`package.json:43`); última run `success`

**V17**
- TypeScript strict com 0 erros → step `ci.yml:53`; CI `success` na `main` (o número em si NÃO VERIFICADO localmente)
- Testes unitários verdes → `ci.yml:134` `npm run test -- --run`; CI `success`
- Build + gates (critical-path, bundle-size, mobile-nav, page-content, tailwind-animations) → `package.json:28` (cadeia do build) + `ci.yml:90`
- Testes de AutomationRulesManager, RuleExecutionHistory, RuleTemplateSelector → `src/components/__tests__/*.test.tsx`; os componentes são alcançáveis — conta 3
- Testes de BottomNavigation, OfflineIndicator, SwipeableView → `src/components/__tests__/`; alcançáveis — conta 3
- recharts 3.x → `package.json:421` ^3.10.1 (fontes: V17:51, V17:77)
- Script `lint:advisory` + toggle `LINT_ADVISORY` → `package.json:148`, `eslint.config.js:76-80` (V17:58, V17:70)
- Migração de `.eslintignore` → arquivo ausente; `ignores` no `eslint.config.js`
- Índices em `event_alerts` (event_id, open parcial, org+sev+time) → `supabase/migrations/20260713105735_…sql:2-11`
- `eslint-disable` órfão removido de `useFeatureReadyMark.ts` → `grep eslint-disable` → 0

**V18**
- `src/types/file-system-access.d.ts`, `performance-memory.d.ts`, `network-information.d.ts` → existem — conta 3
- React.lazy nas rotas → 79 `lazy(` em `src/App.tsx` + 8 em `src/config/lazyRoutes.ts`
- Refatorar Sidebar (1KB), AutomationRulesManager (7KB), Dashboard (6KB), useContinuousAnalysis (9KB), MultiCameraRecognition (8KB) → todos <20KB agora — conta 5
- Instalar i18next / react-i18next / detector → `package.json:399,400,415` (V18:406, V19:28-61)
- `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1) → `CODE_OF_CONDUCT.md:71`
- Markers HACK / XXX / BUG / OPTIMIZE / DEPRECATED resolvidos → `grep -rnE "\b(TODO|FIXME|HACK|XXX)\b" src` → 0; resta só a referência histórica `RecordingsPage.tsx:93` ("BUG 39ca 0002", que descreve um fix); `ThemeContext.tsx:15` mantém um shim `toggleTheme()` deprecated com warning (fontes: V18:313-341, V19:1225-1295) — conta 5
- `docs/GITHUB_ACTIONS_BILLING.md` → existe

**V19**
- ci.yml / test.yml executam com sucesso → `gh run list` (CI `success`; obs.: os dois workflows se chamam `name: CI`, `test.yml:1`)
- React StrictMode → `src/main.tsx:3,78-80`
- Refatorar ZonesPage (10KB + `src/pages/zones/`), SettingsPage (5KB), PeoplePage (10KB), SecurityPage (6KB), CamerasPage (15KB), AlertsPage (18KB), NotificationSettingsPage (4KB), RecognitionLogsPage (11KB) → `wc -c` — conta 8
- Robots/googlebot meta → `index.html:43-44` (ver a ressalva na linha do canonical)
- 28 REVIEW markers → 0 em src (`grep`); a criação de issues NÃO VERIFICADA
- 435 TODOs → 0 em `src/` e `supabase/functions/` (`grep -rn "TODO\|FIXME"` → só falsos positivos com a palavra "TODOS")
