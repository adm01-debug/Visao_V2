# A3 — Guias de frontend/UX: planejado × implementado

Repo `/home/user/Visao_V2` @ `36b1dba` · somente leitura · 2026-11-28.
Método: leitura integral dos 37 docs (`cat -n`), `grep`/`find` em `src/`, `reachable.txt`/`unreachable.txt`/`routes.txt`.
Executados de fato (somente leitura): `node scripts/check-mobile-nav.mjs` → exit 0 ("66 páginas limpas, 0 com wrapper
customizado, 65 rotas autenticadas mapeadas"); `node scripts/check-page-content.mjs` → "65/65 páginas autenticadas usam
<PageContent>". (O primeiro reescreveu o timestamp de `reports/mobile-nav/report.{html,json}`; restaurei com `git checkout`.)
Não há `node_modules` → build, Storybook, Vitest e Playwright **NÃO EXECUTADOS**.

## 1. Cabeçalho

**Docs lidos (37, 4.320 linhas):** ACCESSIBILITY.md (134) · ACCESSIBILITY_GUIDE.md (65) · I18N_GUIDE.md (85) ·
INTERNATIONALIZATION_GUIDE.md (29) · LANGUAGE_POLICY.md (110) · THEMING.md (224) · MOBILE_GUIDE.md (97) ·
MOBILE_NAV_VISUAL_TESTING.md (83) · FILTER_SYSTEM.md (91) · LAYOUTS.md (535) · LOADING_STATES_CHECKLIST.md (46) ·
PAGE_CONTENT_STANDARD.md (94) · SKELETON_VALIDATION.md (135) · COMPONENTS.md (155) · COMPONENTS_CATALOG.md (104) ·
COMPONENT_LIBRARY.md (239) · HOOKS.md (52) · HOOKS_REFERENCE.md (103) · CUSTOM_HOOKS_GUIDE.md (90) ·
STATE_MANAGEMENT.md (78) · STATE_MANAGEMENT_GUIDE.md (60) · ROUTING_GUIDE.md (71) · CACHING_GUIDE.md (27) ·
ERROR_HANDLING_GUIDE.md (54) · PERFORMANCE.md (134) · PERFORMANCE_GUIDE.md (50) · PERFORMANCE_OPTIMIZATION.md (127) ·
CLS_MONITORING.md (114) · STORYBOOK.md (162) · TYPES.md (181) · FOLDER_STRUCTURE.md (50) ·
adr/0001-feature-based-modules.md (24) · REFACTORING_LARGE_FILES.md (105) · REFATORACAO_ARQUIVOS_GRANDES.md (119) ·
QA-MANUAL-RESPONSIVIDADE.md (271) · VISUAL_BASELINE_CONVENTION.md (104) · CODE_EXAMPLES.md (118).

**Totais (itens deduplicados): 196 extraídos — ✅ 92 · 🟨 69 · ❌ 28 · ⚪ 7.**
(Itens agrupados quando são a mesma lacuna; ex.: 9 hooks utilitários mortos = 1 linha. Contagem: §2 = 104 linhas, §3 = 92.)

Achados que mais pesam:
- **Bug de navegação real:** não existe rota `/cameras/:id`; `src/pages/NvrDetailPage.tsx:897,1158,1345` (alcançável) linka
  "Abrir canal" para `/cameras/${id}` → cai no 404.
- **Gates "6 camadas" na prática não protegem rotas logadas:** `ci.yml` não injeta `E2E_TEST_EMAIL/PASSWORD` → smoke,
  runtime e visual dão `skip`; visual/overlap/axe com `continue-on-error: true`; 0 PNG de baseline no repo;
  `lighthouse.yml` nunca roda Lighthouse.
- **Muito do que os guias descrevem é código morto:** 18/18 stores Zustand, i18n inteiro, 9 hooks utilitários,
  `src/components/widgets/` (0/19), `lib/lazyLoad.tsx`, `lib/cacheUtils.ts`, `lib/accessibility.ts`, `Dashboard.tsx` + `dashboard/*`.
- **Performance prometida não existe:** 0 virtualização de listas (2 libs instaladas sem uso); bundle ~8,47 MB / ~2,4 MB gz
  contra a meta de ~350 KB gz; métricas "Atual ✅" sem medição de campo.

## 2. Itens não-✅

### i18n

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
|---|---|---|---|---|
| Config i18next em `src/i18n/index.ts` (detector, fallback pt-BR, supportedLngs) | I18N_GUIDE.md:9-29; INTERNATIONALIZATION_GUIDE.md:5,23-25; FOLDER_STRUCTURE.md:22-23 | 🟨 | `src/i18n/index.ts` está em unreachable.txt; `grep -rln "@/i18n\|react-i18next" src` → só o próprio arquivo; `src/main.tsx` não importa | Nunca inicializa. Decidir: apagar (política PT-BR) ou ligar no `main.tsx` |
| `useTranslation()`/`t()` com interpolação e plural | I18N_GUIDE.md:33-61; INTERNATIONALIZATION_GUIDE.md:9-16 | ❌ | `grep -rln useTranslation src` → só o re-export `src/i18n/index.ts`; `grep -rnE "\bt\(['\"][a-z]+\.[a-zA-Z.]+['\"]" src` → 0 | Nenhum componente traduz |
| Locales pt-BR/en-US e suporte a en-US | I18N_GUIDE.md:63-81; INTERNATIONALIZATION_GUIDE.md:18-21 | 🟨 | `src/i18n/locales/pt-BR.json` (1.949 B) e `en-US.json` (1.867 B) sem consumidor | UI 100% PT-BR fixo; en-US não existe para o usuário |
| LANGUAGE_POLICY: sem `src/i18n/`, sem `locales/*.json`, sem dep i18n no package.json | LANGUAGE_POLICY.md:11-34,84-88 | 🟨 | pasta `src/i18n/` existe; `package.json:399-400,415` (i18next, i18next-browser-languagedetector, react-i18next) | A política é violada pelo resíduo; os docs se contradizem (I18N_GUIDE de jan/2026 × POLICY "permanente") |

### Acessibilidade

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Conformidade WCAG 2.1 A/AA "✅ Completo" | ACCESSIBILITY.md:9-13; ACCESSIBILITY_GUIDE.md:1 | 🟨 | NÃO VERIFICADO: `.github/workflows/a11y-axe.yml:27-29` roda axe com `continue-on-error: true`; sem credenciais E2E as rotas logadas dão skip | Gate axe bloqueante + usuário E2E no CI |
| Contraste 7:1 / 4.5:1 / 3:1 "✅" | ACCESSIBILITY.md:52-58; THEMING.md:197-203 | 🟨 | NÃO VERIFICADO: nenhum teste de contraste alcançável (`meetsContrastAA` só em `lib/accessibility.ts`, UNREACH) | Medição real |
| `FocusTrap` (focus-trap-react) em modais | ACCESSIBILITY.md:41-48; ACCESSIBILITY_GUIDE.md:43-49 | 🟨 | `focus-trap-react` ausente do package.json; `src/components/FocusTrap.tsx` e `src/contexts/a11y/components.tsx:74` UNREACH. Os modais usam o Radix Dialog (que já prende o foco) | O componente documentado é código morto; o doc deve apontar o Radix |
| `trapFocus`, `getFocusableElements`, `announceToScreenReader`, `meetsContrastAA` (`lib/accessibility.ts`) | ACCESSIBILITY_GUIDE.md:14-33 | 🟨 | `src/lib/accessibility.ts:9-117` existe, UNREACH, 0 importadores de produção | Sem uso |
| `<A11yAnnouncer />` | ACCESSIBILITY_GUIDE.md:51-55 | ❌ | `grep -rn A11yAnnouncer src` → 0 (o anúncio real é `ui/RouteAnnouncer.tsx`, alcançável) | Não existe |
| Componente `<SkipLink />` | ACCESSIBILITY_GUIDE.md:37-41 | 🟨 | `components/common/SkipLink.tsx` só reexportado (`common/index.ts:16`); `grep "<SkipLink" src` → 0. O skip link real está inline em `layout/MainLayout.tsx:45-50` | Componente sem uso |
| `@media (prefers-contrast: high)` | THEMING.md:215-219 | 🟨 | `grep "@media (prefers-contrast" src/*.css` → 0; a detecção só existe em `contexts/accessibility.tsx:65,93` e `hooks/useMediaQuery.ts:57` (ambos UNREACH); existe o tema manual `.theme-contrast` (`index.css:230`) | Não respeita a preferência do SO |
| `npm run lighthouse` | ACCESSIBILITY.md:125-126; PERFORMANCE_OPTIMIZATION.md:121 | ❌ | script ausente; `.github/workflows/lighthouse.yml:20-25` = `npm install … \|\| true`, `npm run build \|\| true` e imprime "✅ Lighthouse CI completed", sem rodar Lighthouse | O workflow é só fachada |
| `npm run test:a11y` / axe-core | ACCESSIBILITY.md:128-129; ACCESSIBILITY_GUIDE.md:57-61 | 🟨 | script ausente; `tests/e2e/a11y-axe-critical-routes.spec.ts` existe e roda em `a11y-axe.yml:28` com continue-on-error | Não bloqueia nada |
| `@storybook/addon-a11y` + stories com `parameters.a11y` | ACCESSIBILITY.md:122-123; STORYBOOK.md:81,145-158 | 🟨 | em `package.json:444` e `.storybook/main.ts:8`, mas o Storybook não roda (ver UX) e 0 stories usam `a11y` | — |

### Mobile/PWA/Offline

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Alvos de toque ≥44×44 px | MOBILE_GUIDE.md:18-21 | 🟨 | utilitário `.touch-target` (`index.css:554-555`) usado em só 2 arquivos alcançáveis | Adoção |
| Imagens `loading="lazy"` | MOBILE_GUIDE.md:27,34-41; PERFORMANCE.md:59-61 | 🟨 | 8 de 26 arquivos alcançáveis com `<img>` | Parcial |
| `srcSet` responsivo | MOBILE_GUIDE.md:38-39; PERFORMANCE_OPTIMIZATION.md:79-80 | ❌ | `srcSet` em arquivos alcançáveis → 0 | — |
| WebP via `<picture>` | PERFORMANCE.md:63-67; PERFORMANCE_OPTIMIZATION.md:79 | ❌ | `<picture>` → 0; `image/webp` só aparece no encode de capturas (WebcamCapture, PersonFormDialog, UploadPlanDialog) | — |
| `useSwipe` (`@/hooks/useSwipe`) | MOBILE_GUIDE.md:45-54 | 🟨 | existe em `src/components/ui/mobile/useSwipe.ts`; o único consumidor, `components/Dashboard.tsx:10,62`, está UNREACH | Nenhuma tela viva usa |
| `usePullToRefresh` | MOBILE_GUIDE.md:56-66 | 🟨 | o hook não existe; o componente `ui/mobile/PullToRefresh.tsx` só é usado em `Dashboard.tsx:105` (UNREACH) | Nenhuma tela viva usa |
| Service Worker com cache de assets | MOBILE_GUIDE.md:70-72; PERFORMANCE_GUIDE.md:14 | ⚪ | `public/sw.js:1-3`: "Push-only… NEVER caches app shell or API responses" — decisão consciente (proteção anti-conteúdo-velho em `lib/buildVersion.ts`) | O PERFORMANCE_GUIDE afirma "implementado": falso |
| Fila de requisições offline | MOBILE_GUIDE.md:73 | 🟨 | `queueAction` (`hooks/useOfflineSync.ts:310-329`) + `addPendingAction` no IndexedDB existem; `grep queueAction src` fora do hook → 0 chamadores | Nenhuma mutação usa a fila |
| Background Sync (`registration.sync.register`) | MOBILE_GUIDE.md:76-82 | ❌ | `grep "sync.register" src public` → 0 | — |
| Prompt de instalação PWA (`beforeinstallprompt`) | MOBILE_GUIDE.md:84-93 | ❌ | `grep beforeinstallprompt src` → 0 | — |

### UX/Componentes (filtros, layouts, catálogo, Storybook, loading)

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Persistência de filtros por usuário (`user_filter_preferences`) entre navegadores | FILTER_SYSTEM.md:9-11,77-80 | 🟨 | tabela + RLS + UNIQUE + trigger em `supabase/migrations/20260422191622_2582a6b8-….sql:2-38`; o hook grava (`useManagedFilters.ts:91,121`); a tabela está **vazia** em produção (`docs/estado/_FATOS_RUNTIME.md:87`) | NÃO VERIFICADO se a gravação funciona; sem uso real |
| Migrar Recordings, LicensePlate (histórico) e AnalysisHistoryPanel para `useManagedFilters` | FILTER_SYSTEM.md:85-86 | 🟨 | `grep -c useManagedFilters` → 0 em `pages/RecordingsPage.tsx`, `pages/LicensePlatePage.tsx`, `components/AnalysisHistoryPanel.tsx` | 3 telas sem confirmação/undo/persistência |
| `useFilterStore` (Zustand) com toast + undo | FILTER_SYSTEM.md:88-91 | 🟨 | `src/stores/filterStore.ts` UNREACH; `grep useFilterStore` fora de `stores/` → 0 | Camada de compatibilidade morta |
| Layouts de grid Dual 2×1 e Six 3×2 | LAYOUTS.md:34-41 | ❌ | `favorite-views/FavoriteArrangementGrid.tsx:41-58` só tem 1x1, 2x2, 3x3, 4x4, 1+5, 2+8; `'2x1'`/`'3x2'` só em `stores/settingsStore.ts` (UNREACH) | — |
| `PageWrapper` | LAYOUTS.md:81-92 | ❌ | 0 definições | — |
| `PageHeader` (title/breadcrumbs/actions) em toda página | LAYOUTS.md:83-87,315 | 🟨 | `common/PageHeader.tsx` alcançável via barrel; `<PageHeader` em 0 arquivos alcançáveis | Nenhuma página usa |
| Form/FormSection/FormField/FormActions | LAYOUTS.md:111-126 | ❌ | FormSection/FormActions: 0 definições; `ui/form.tsx` (shadcn) UNREACH | — |
| `SplitPane` | LAYOUTS.md:130-134 | ❌ | 0 definições; a dependência `react-resizable-panels` (`package.json:418`) não tem nenhum import | — |
| Atributo `data-dynamic` em widgets ao vivo (máscara nos snapshots) | LAYOUTS.md:390; MOBILE_NAV_VISUAL_TESTING.md:44-52 | 🟨 | a spec aplica a máscara (`mobile-nav-visual.spec.ts:230,245`), mas `grep -rl data-dynamic src` → 0 | Snapshots instáveis com timestamps e contadores |
| `CameraGrid` (layout/onSelect) | COMPONENTS.md:45-49; COMPONENTS_CATALOG.md:26-32 | 🟨 | `components/CameraGrid.tsx` UNREACH; o `CameraGrid` de `cameras/EnhancedCameraGrid.tsx:251` só passa pelo barrel e tem 0 usos JSX alcançáveis | — |
| `AlertList` | COMPONENTS_CATALOG.md:48-50 | ❌ | 0 definições/arquivos | — |
| `PPEDetectionOverlay` | COMPONENTS_CATALOG.md:76-78 | ❌ | 0 (existe `ppe/PPERealtimeTab.tsx`, outro componente) | — |
| `ActivityChart` | COMPONENTS_CATALOG.md:90-92 | ❌ | 0 | — |
| `AlertsWidget` / widgets do dashboard | COMPONENTS_CATALOG.md:94-96 | 🟨 | `widgets/AlertsListWidget.tsx` UNREACH; `src/components/widgets/` tem 0/19 arquivos alcançáveis | Biblioteca de widgets inteira morta |
| Container, Stack/HStack/VStack, Chip, DatePicker, FileUpload, CircularProgress, Rating | COMPONENT_LIBRARY.md:5-18,52-57,100-110,166-170,220-224 | ❌ | 0 definições de cada (`grep -rE "export (function\|const) <Nome>"`) | — |
| `Card hover` | COMPONENT_LIBRARY.md:24-32 | ❌ | `ui/card.tsx` sem prop `hover` | — |
| `Table data/columns` (DataTable) | COMPONENT_LIBRARY.md:40-50 | 🟨 | `components/DataTable.tsx` e `ui/DataTable.tsx` UNREACH | — |
| `Pagination` | COMPONENT_LIBRARY.md:120-124 | 🟨 | `components/Pagination.tsx` e `ui/pagination.tsx` UNREACH | — |
| `ProgressBar` | COMPONENT_LIBRARY.md:160-164 | 🟨 | exportado de `ui/LoadingState.tsx` (alcançável), 0 usos | — |
| `Drawer` | COMPONENT_LIBRARY.md:182-188 | 🟨 | `ui/drawer.tsx` UNREACH (o usado é `Sheet`) | — |
| `Timeline` | COMPONENT_LIBRARY.md:208-212 | 🟨 | `components/Timeline.tsx` UNREACH | — |
| `Stepper` | COMPONENT_LIBRARY.md:214-218 | 🟨 | `ui/StepIndicator.tsx` UNREACH | — |
| Storybook "276 stories, 100% cobertura" | COMPONENTS.md:132-135; STORYBOOK.md:65-71 | ❌ | 16 arquivos `.stories.tsx` com 16 stories; 14 deles em `src/components/widgets/` (0/19 alcançáveis) → as stories documentam código morto | — |
| `npm run storybook` / `build-storybook` | STORYBOOK.md:9-23; COMPONENTS_CATALOG.md:98-104 | 🟨 | scripts em `package.json:31,77`, mas o pacote `storybook` (CLI) não está no package.json nem no lockfile (`grep -c '"node_modules/storybook"' package-lock.json` → 0); `addon-links`/`addon-interactions` em `.storybook/main.ts:5-7` não instalados; `addon-essentials` 8.6.19 com `@storybook/react` 10.6.7. NÃO EXECUTADO | Provavelmente não sobe |
| `addon-themes`, decorator `ThemeProvider`, play functions | STORYBOOK.md:82,86-97,131-141 | ❌ | addon-themes ausente; `.storybook/preview.ts` sem `decorators`; `grep "play:"` nas stories → 0 | — |
| Simular falha de chunk lazy (aba "Lazy chunk failure", `visao:skeleton-fail`) | LOADING_STATES_CHECKLIST.md:19,28-31,45-46 | 🟨 | a flag (`lib/skeletonFailureFlag.ts:16`) só é consumida por `lib/lazyLoad.tsx:9` (UNREACH) e pela UI de dev; `App.tsx` usa `lazy()` puro | O toggle não tem efeito em `/cameras`, `/alerts` e `/zones` |
| Cadeia dupla `SkeletonErrorBoundary` → Suspense → skeleton em `lib/lazyLoad.tsx` | SKELETON_VALIDATION.md:52-75 | 🟨 | `lib/lazyLoad.tsx` UNREACH; `App.tsx:201` `<Suspense fallback={<PageLoader />}>` = `SplashScreen` (`App.tsx:145-147`) | Rotas não usam a cadeia |
| Skeletons de página (Cameras/Alerts/Zones) como fallback de `React.lazy` no App | SKELETON_VALIDATION.md:37-41 | 🟨 | `App.tsx` não referencia esses skeletons; só `ProtectedRoute.tsx:28` (Dashboard) e a página de dev | — |
| `TabsSkeleton` | SKELETON_VALIDATION.md:25,33 | 🟨 | `skeletons/TabsSkeleton.tsx` UNREACH, 0 importadores | — |

### Hooks e estado

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| `useFaceRecognition` | HOOKS.md:19 | 🟨 | `hooks/useFaceRecognition.ts` UNREACH | — |
| `useClipRecorder` | HOOKS.md:28 | ❌ | só `hooks/clip-recorder/types.ts` + `useClipStorage.ts`; `useFrameBuffer.ts:17` cita o hook como futuro | — |
| `useSettings` | HOOKS.md:35 | 🟨 | `hooks/useSettings.ts` e `contexts/SettingsContext.tsx` UNREACH | — |
| `useKeyboardShortcuts` | HOOKS.md:36 | 🟨 | UNREACH; o ativo é `hooks/useGlobalShortcuts.ts` | — |
| `useCamera` | HOOKS_REFERENCE.md:5-9 | 🟨 | UNREACH (o usado é `useCameras`, 20 usos) | — |
| Hooks utilitários useToggle, useDisclosure, useAsync, useForm, useScript, useTitle, useLocalStorage, useDebounce, useMediaQuery | CUSTOM_HOOKS_GUIDE.md:11-62; HOOKS_REFERENCE.md:71-97 | 🟨 | os 9 em unreachable.txt; o único importador, `src/hooks/index.ts`, também UNREACH | Código morto |
| useFetch, useVirtualList, useIntersectionObserver/useLazyImage, useFieldArray | CUSTOM_HOOKS_GUIDE.md:25-29,66-79; PERFORMANCE_OPTIMIZATION.md:24-34,69-75; HOOKS_REFERENCE.md:99-103 | ❌ | 0 definições; `hooks/useOnScreen.ts` UNREACH; `useFieldArray` → 0 | — |
| Estado global em Zustand (`src/stores/`: authStore, appStore, uiStore, cameraStore, alertStore, settingsStore) com devtools/persist | STATE_MANAGEMENT.md:5-75; STATE_MANAGEMENT_GUIDE.md:5-56; FOLDER_STRUCTURE.md:29 | 🟨 | os 18 arquivos de `src/stores` estão em unreachable.txt; nenhum arquivo alcançável importa `zustand`; o estado real é React Query (117 arquivos alcançáveis) + Context | Stores mortos; a dep `zustand` (`package.json:434`) não tem uso em runtime |

### Rotas

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| `/cameras/:id` (detalhe da câmera) | ROUTING_GUIDE.md:12,35-36 | ❌ | routes.txt só tem `/cameras`, `/cameras/:id/status`, `/cameras/novo`, `/cameras/frota`; `pages/NvrDetailPage.tsx:897,1158,1345` (alcançável) linka `/cameras/${c.id}` → `path="*"` (404); também `GlobalSearch.tsx:153` e `widgets/CamerasGridWidget.tsx:38` (UNREACH) | **Bug visível:** "Abrir canal" no NVR leva ao 404 |

### Performance / cache / erros

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| `setMemoryCache`/`getMemoryCache`/`setLocalCache`/`getLocalCache`/`memoize`/`memoizeAsync` (`lib/cacheUtils`) | CACHING_GUIDE.md:3-23; PERFORMANCE_OPTIMIZATION.md:50-65 | ❌ | `src/lib/cacheUtils.ts` UNREACH e só exporta `setCache`/`getCache`/`clearCache`/`clearAllMemoryCache` (`:20-87`) | A API documentada não existe |
| React Query `cacheTime` 30 min | PERFORMANCE.md:107-117 | 🟨 | `App.tsx:134-140` só define `staleTime` 5 min; `gcTime` fica no padrão | — |
| Cache em memória (LRU) | PERFORMANCE_GUIDE.md:16 | ❌ | `grep -rliE "\bLRU\b" src` → 0 | — |
| Cache HTTP | PERFORMANCE_GUIDE.md:15 | 🟨 | `vercel.json` sem `headers`; NÃO VERIFICADO em produção (deploy Vercel falhando — AGENTS.md) | — |
| `ErrorFallback` | ERROR_HANDLING_GUIDE.md:9-15 | 🟨 | `components/ErrorFallback.tsx` UNREACH (o `ErrorBoundary` tem fallback próprio) | — |
| Metas LCP/FID/CLS/TTI com "Atual ✅" | PERFORMANCE.md:7-14; PERFORMANCE_GUIDE.md:26-33; PERFORMANCE_OPTIMIZATION.md:113-117 | 🟨 | NÃO VERIFICADO: `lib/perfMetrics.ts` coleta web-vitals só em localStorage; o envio exige `VITE_PERF_METRICS_ENDPOINT` (`perfMetrics.ts:50`), ausente do `.env.example`; nenhum dado de campo. O FID foi substituído pelo INP | Telemetria real |
| Virtual scrolling (`@tanstack/react-virtual` / `useVirtualList`) | PERFORMANCE.md:42-53; PERFORMANCE_GUIDE.md:23 | ❌ | 0 imports de `@tanstack/react-virtual` ou `react-virtuoso` em `src`; deps em `package.json:379,420` sem uso | Listas longas sem virtualização |
| Bundle: initial < 200 KB, vendor < 500 KB, total ~350 KB gz | PERFORMANCE.md:72-81; PERFORMANCE_GUIDE.md:35-39 | ❌ | `scripts/check-bundle-size.mjs:18-23`: total atual "~8.47 MB" bruto / "~2407 KB gzipped"; limites 10 MB / 3.000 KB gz | Cerca de 7× acima da meta |
| CLS em produção: `logger.warn` com telemetria | CLS_MONITORING.md:67-73 | 🟨 | `clsMonitor.ts:207` chama `logger.warn`; em produção o logger só faz `console.warn` (`logger.ts:39,94`) | Nada chega ao backend |
| Regressão de CLS (`test:cls-regression`) | CLS_MONITORING.md:77-95 | 🟨 | a spec existe; `grep cls-regression .github/workflows` → 0 | Nunca roda no CI |
| Meta: nenhum componente > 10/15 KB, nenhum hook > 10 KB | REFACTORING_LARGE_FILES.md:101-105; REFATORACAO_ARQUIVOS_GRANDES.md:112 | ❌ | `find src -name '*.tsx' -size +10k` → 81 (31 > 15 KB, 15 > 20 KB: AddCameraDialog 72 KB, PtzCalibrationPanel 65 KB, NvrDetailPage 58 KB, App.tsx 52 KB); 6 hooks > 10 KB | O "Resultado Final ✅" é falso |
| Sidebar: SidebarUser + useSidebar | REFATORACAO_ARQUIVOS_GRANDES.md:17-23; REFACTORING_LARGE_FILES.md:32-40 | 🟨 | `Sidebar.tsx` 1.117 B, SidebarNav/Footer/Mobile ✅; SidebarUser e useSidebar → 0 (existe `useSidebarState`) | — |
| AutomationRulesManager → `AutomationRules/RuleList` + `RuleEditor` | REFATORACAO_ARQUIVOS_GRANDES.md:25-30 | 🟨 | `AutomationRulesManager.tsx` 8.074 B (o doc diz 6,5 KB); RuleList → 0; `components/RuleEditor.tsx` UNREACH | — |
| Dashboard.tsx + `dashboard/*` (Stats, Alerts, ControlsBar, CameraGrid, StreamCameraCard) | REFATORACAO_ARQUIVOS_GRANDES.md:32-40 | 🟨 | os 6 arquivos UNREACH; `/dashboard` usa `pages/DashboardV2.tsx` (22.843 B) | Refatoração feita em código morto |
| ClipGallery → `clips/ClipCard, ClipRow, ClipGalleryFilters, VideoPlayerModal` | REFATORACAO_ARQUIVOS_GRANDES.md:51-58 | 🟨 | ClipGallery não existe; ClipRow, ClipGalleryFilters e VideoPlayerModal → 0; `clips/ClipCard.tsx` UNREACH | — |

### Arquitetura / pastas / tipos / exemplos

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| ADR 0001: uma pasta por feature em `src/components/<feature>/` com hooks e tipos locais; features só se cruzam via `lib/` ou `ui/` | adr/0001-feature-based-modules.md:13-18 | 🟨 | 74 pastas de feature, mas 118 `.tsx` soltos na raiz de `src/components` e 179 hooks centralizados em `src/hooks`; 7 imports cruzados em 5 arquivos (ex.: `cameras/CameraDetailView.tsx` → `@/components/ptz/`) | Adoção parcial |
| Árvore de pastas | FOLDER_STRUCTURE.md:13-37 | 🟨 | `components/feedback` e `tests/integration` não existem; `src/services` só tem README; alcançáveis: utils 0/1, providers 1/7, middleware 0/6, layouts 0/6, stores 0/18, contexts 6/15 | Pastas vazias ou mortas |
| `AlertType` = intrusion/blacklist/ppe_missing/zone_violation/plate_detected | TYPES.md:38 | 🟨 | `types/surveillance.ts:1` = `'security' \| 'productivity' \| 'safety' \| 'intrusion'` | Doc ou tipo divergente |
| Person/PersonGroup/RecognitionMatch | TYPES.md:47-63 | 🟨 | Person só em `types/faceRecognition/types.ts` (UNREACH); PersonGroup e RecognitionMatch → 0 | — |
| Recording/RecordingType | TYPES.md:91-103 | 🟨 | Recording só em `stores/recordingStore.ts` (UNREACH); RecordingType → 0 | — |
| ApiResponse/PaginatedResponse/PaginationMeta | TYPES.md:139-154 | 🟨 | `types/api.d.ts` com 0 usos; PaginationMeta → 0 | — |
| `Optional<T>`, `AsyncState<T>` | TYPES.md:171-176 | ❌ | 0 definições (o `Nullable` existe, `types/global.d.ts:5`) | — |
| `sanitizeHtml`/`stripHtml` | CODE_EXAMPLES.md:85-93 | 🟨 | `lib/sanitization.ts` UNREACH, 0 importadores de produção | Sanitização não usada |
| `withCircuitBreaker` | CODE_EXAMPLES.md:95-106 | 🟨 | `lib/resilience.ts:102` UNREACH (só `__tests__`) | — |

### Testes / CI (gates de layout, visual e QA)

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| `check:mobile-nav` e `check:page-content` rodam no `prebuild` | LAYOUTS.md:246; PAGE_CONTENT_STANDARD.md:67 | 🟨 | o `prebuild` (`package.json:15`) não inclui os dois; só o CI (`ci.yml:65,68`) | — |
| `check:page-content --strict` quando PENDING_MIGRATION estiver vazio | PAGE_CONTENT_STANDARD.md:68,83 | 🟨 | `check-page-content.mjs:36` já tem `PENDING_MIGRATION = new Set([])`; `ci.yml:68` continua sem `--strict` | Uma flag |
| Runtime de padding (`test:mobile-nav-runtime`) e smoke (`test:smoke`) | LAYOUTS.md:248-256,278-292; QA-MANUAL-RESPONSIVIDADE.md:130-135 | 🟨 | rodam em `ci.yml:98,129`, mas o `ci.yml` não define `E2E_TEST_EMAIL/PASSWORD` → todas as rotas autenticadas dão skip (`tests/e2e/helpers/authSession.ts:20-26`) | Cobertura real ≈ 0 nas rotas logadas |
| Overlap BottomNav (`test:mobile-nav-overlap`) + baselines | LAYOUTS.md:258-270 | 🟨 | `ci.yml:107` com continue-on-error; `find tests -name '*.png'` → 0 | Gerar e commitar baselines |
| Regressão visual 16 rotas + baselines + artifact de diffs | MOBILE_NAV_VISUAL_TESTING.md:19-65; VISUAL_BASELINE_CONVENTION.md:5-36 | 🟨 | `ci.yml:113-114` com continue-on-error; `tests/e2e/__screenshots__` não existe; upload do artifact é `if: failure()` (`ci.yml:119`) e nunca dispara, porque o passo não derruba o job | Baselines + gate real |
| `UPDATE_VISUAL_BASELINES=1` | VISUAL_BASELINE_CONVENTION.md:86-87 | ❌ | `grep UPDATE_VISUAL_BASELINES` em playwright.config.ts, tests, scripts e package.json → 0 | — |
| `qa:visual-snapshots` + `report:qa-screenshots` | QA-MANUAL-RESPONSIVIDADE.md:227-241 | 🟨 | scripts existem (`package.json:114-115`) mas não estão em nenhum workflow | Só manual |
| RBAC `/users` coberto por `auth.spec.ts` via `npm run test:e2e` | QA-MANUAL-RESPONSIVIDADE.md:41,136 | 🟨 | `tests/e2e/auth.spec.ts:3-6` força contexto anônimo (não compara admin × não-admin); `test:e2e` = `cypress run` (`package.json:80`), não Playwright | Teste de RBAC real |
| Lint zero-warnings no CI e no pre-push | QA-MANUAL-RESPONSIVIDADE.md:9,138; SKELETON_VALIDATION.md:79 | 🟨 | ESLint comentado em `ci.yml:70-74`; no `.husky/pre-push`, `lint:ci \|\| echo …` não bloqueia | — |
| Orçamento de bundle ≤ 600 kB/chunk e ≤ 2 MB total, no CI e no pre-push | QA-MANUAL-RESPONSIVIDADE.md:9,139 | 🟨 | `check-bundle-size.mjs:19-22`: 2.200 KB bruto / 600 KB gz por chunk e 10 MB total; o pre-push não roda | Doc otimista |
| `check:skeletons` com ESLint `--max-warnings 0` | SKELETON_VALIDATION.md:21-27 | 🟨 | `validate-skeletons.mjs:216-218`: qualquer falha do eslint vira "⚠ skipped" (não fatal); CI com `--skip-build` (`ci.yml:80`) | — |
| QA visual manual ao vivo | QA-MANUAL-RESPONSIVIDADE.md:20,265-271 | 🟨 | o próprio doc registra "PENDENTE" (3 tentativas: tela branca e proxy 502) | Nunca executado |

### Outros (⚪ obsoletos/substituídos)

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| CUSTOM_WRAPPER_ALLOWLIST com 13 páginas (DashboardV2, Heatmap, Analytics…) | LAYOUTS.md:225; QA-MANUAL-RESPONSIVIDADE.md:30-43 | ⚪ | `check-mobile-nav.mjs:46` = `new Set([])`; o script, rodado, diz "0 páginas com wrapper customizado"; 65/65 usam PageContent | Atualizar o doc |
| `tests/e2e/helpers/auth.ts` com `loginAsTestUser` | MOBILE_NAV_VISUAL_TESTING.md:67-77 | ⚪ | substituído por `helpers/authSession.ts` (`gotoAuthenticated`) — QA-MANUAL-RESPONSIVIDADE.md:166-170 | — |
| Incidente react-dom 18.3.1 × 19 | QA-MANUAL-RESPONSIVIDADE.md:98-118 | ⚪ | `package.json:409,411` = react/react-dom 19.3.1 | — |
| `@dnd-kit/utilities` no package.json | QA-MANUAL-RESPONSIVIDADE.md:120-122 | ⚪ | removido; substituto local `src/lib/dnd-utilities.ts` | — |
| Tabela "⏳ Pendente" dos 10 arquivos grandes | REFACTORING_LARGE_FILES.md:7-18 | ⚪ | superada por REFATORACAO_ARQUIVOS_GRANDES.md (mesmos 10 arquivos, status por item acima) | — |
| Métrica FID | PERFORMANCE.md:12; PERFORMANCE_GUIDE.md:31 | ⚪ | `perfMetrics.ts:4`: "INP substitui FID" | — |

## 3. Itens ✅ (nome — evidência curta)

1. Skip link para o conteúdo — `layout/MainLayout.tsx:45-50,62`
2. `sr-only` + `aria-live` — 40 arquivos alcançáveis com `aria-live`
3. `prefers-reduced-motion` — `index.css:794`
4. Teclado Tab/Enter/Esc/setas — primitivas Radix alcançáveis (`ui/dialog`, `select`, `dropdown-menu`, `tabs`)
5. Forms com label — `ui/label.tsx` alcançável
6. Skeletons primitivos `aria-hidden` — `ui/skeleton.tsx:23-106`
7. Shell estável com `aria-busy`/`aria-live` — `CamerasPage.tsx:279`, `AlertsPage.tsx:421`, `ZonesPage.tsx:216`
8. `SkeletonFallback` com `aria-busy` e 5 variantes — `skeletons/SkeletonFallback.tsx:15,34`
9. Política PT-BR: textos fixos sem `t()` — 0 chamadas `t('a.b')`
10. Tema light/dark/system com `storageKey` `visao-theme` — `ThemeProvider.tsx`, `App.tsx:180`, `settings/GeneralSettingsTab.tsx:25-82`
11. CSS vars + `.dark` + Tailwind `darkMode: ['class']` — `tailwind.config.ts:4`, `index.css:9,90`
12. Badge success/warning/destructive — `ui/badge.tsx:14-19`
13. Tokens de cor de severidade — `index.css:53-57`
14. Variantes de Button (6) — `ui/button.tsx:10-30`
15. Breakpoints Tailwind sm…2xl — padrão do Tailwind
16. Indicador offline — `sidebar/components/SidebarFooter.tsx:57`
17. IndexedDB offline (cache de alertas/câmeras/pessoas) — `lib/offlineStorage.ts:29` via `useOfflineSync`
18. Manifest PWA — `index.html:36`
19. SW registrado (push) — `main.tsx:14-16`
20. `useManagedFilters`: modal, toast detalhado, undo 10 s, debounce 800 ms — `useManagedFilters.ts:32-33,185,213`
21. Filtros migrados: Alerts, Cameras, RecognitionLogs, People, Zones — 5 importadores alcançáveis
22. Logado vs. deslogado nos filtros (só localStorage) — `useManagedFilters.ts:91-121`
23. Sidebar com seções — `sidebar/config/categories.ts:59+`
24. Grid 1x1/2x2/3x3/4x4 — `favorite-views/FavoriteArrangementGrid.tsx:41-46`
25. Layout de modal (Dialog) — `ui/dialog.tsx` alcançável
26. Navegação inferior mobile (= MobileNav) — `BottomNavigation.tsx`, 11 usos
27. `mb-mobile-nav` uma única vez no MainLayout — `MainLayout.tsx:64`; check-mobile-nav exit 0
28. Fallback CSS em 3 níveis fora de `@layer` — `index.css:868-884`
29. ALLOWLIST de páginas standalone — `check-mobile-nav.mjs:30-41`
30. Heurística + snapshot do `check:mobile-nav` — rodado, exit 0; CI `ci.yml:65`
31. Snapshot `.mobile-nav-snapshot.json` — `scripts/.mobile-nav-snapshot.json`
32. `check:page-content` com 65/65 páginas — rodado; CI `ci.yml:68`
33. STANDALONE_ALLOWLIST — `check-page-content.mjs:20-31`
34. `PageContent` com `maxWidth`/`spacing` — `MainLayout.tsx:117-146`
35. `PageMeta` nas páginas — 66 páginas
36. `mobileNavGuard` em DEV — `main.tsx:70,74`
37. Opt-in `data-scroll-container` / opt-out `data-no-mobile-nav-pad` — `index.css:877-884`
38. JSDoc nas páginas standalone — 6 páginas com o cabeçalho
39. `/acesso-negado` e demais standalones fora do layout — routes.txt
40. Helper `detectOverlap` + tolerâncias 0,02/0,2 — `tests/e2e/helpers/detectOverlap.ts`, `mobile-nav-visual.spec.ts:227-245`
41. `snapshotPathTemplate` + `snapshotName`/`routeToSlug` — `playwright.config.ts:81`, `helpers/snapshotName.ts`
42. Script `seed:e2e-user` — `package.json:119`
43. `global-setup` + `E2E_AUTH_REQUIRED` — `tests/e2e/global-setup.ts`, `authSession.ts:346`
44. Critérios do menu mobile (hamburger, sidebar oculta, drawer fecha, Cmd+K) — `SidebarMobile.tsx:29`, `Sidebar.tsx:34`, `SidebarContent.tsx:57`, `useSidebarState.ts:99`
45. `/users` com `minRole="admin"` — `App.tsx:773`
46. RELEASE-REGRESSION-CHECKLIST — `docs/RELEASE-REGRESSION-CHECKLIST.md`
47. Rota `/dev/loading-states` com 4 abas e reset — `App.tsx:967`, `LoadingStatesChecklistPage.tsx:136,179-182`
48. Skeletons de marca (13) — `src/components/skeletons/*`, 12 alcançáveis
49. Logs do `SkeletonErrorBoundary` (route/failingComponent/boundaryName) — `SkeletonErrorBoundary.tsx:65-67`
50. Botão flutuante `SkeletonFailureToggleButton` (existe; efeito nulo, ver §2) — alcançável
51. `clsMonitor` + `startCLSMonitor` — `main.tsx:69,73`
52. `CLSBadge` em DEV + `?nocls=1` — `App.tsx:35-36`, `debug/CLSBadge.tsx`
53. Toast `useCLSAlert` — `hooks/useCLSAlert.ts`, `MainLayout.tsx:41`
54. `CLSShiftOverlay` com Alt+Shift+L e localStorage — `debug/CLSShiftOverlay.tsx`
55. Log por navegação + `__clsNavLog` + exportar NDJSON — `lib/navigationCLSLog.ts:26,141,154`, `CLSReportPage.tsx:260`
56. Rota `/cls-report` — `App.tsx:959`
57. Primitivas shadcn base (Button, Card, Dialog, Input, Select, Badge, Table, Sheet, Toast) — reachable.txt
58. `VideoStreamPlayer` (= CameraPlayer/HLSPlayer) — 7 usos alcançáveis
59. PTZControls → `ptz/PtzControlPanel` — alcançável
60. `AlertCard` — `components/AlertCard.tsx`
61. AlertBadge → `SeverityBadge` — alcançável
62. AlertTimeline → `AlertsTimelinePage` — rota `/alerts-timeline`
63. `ZoneEditor` / `ZoneOverlay` — 2 e 3 usos alcançáveis
64. `FaceRecognitionOverlay` — 6 usos
65. LicensePlateReader → `LicensePlateRecognition` — alcançável
66. `StatsCard` — 1 uso
67. EmptyState / ErrorState / LoadingSpinner — `components/common/*`
68. Checkbox, Switch, RadioGroup, Slider, Tabs, Tooltip, Accordion, Select, Input (API composicional) — `ui/*` alcançáveis
69. Breadcrumb → `Breadcrumbs.tsx` — usado no Header
70. Toast → `sonner` (`toast.success`) — `ui/sonner.tsx`
71. Alert / Skeleton shadcn — `ui/alert.tsx`, `ui/skeleton.tsx`
72. Modal → Dialog; Dropdown → DropdownMenu — alcançáveis
73. Hooks de dados useAlerts (`createAlert`), useCameras, useRules, usePlateDetections — `useAlerts.ts:83`; 5/20/4/3 usos
74. `useNotifications` (permissão + edge `send-alert-notification`) — `useNotifications.ts:196,225`
75. useFaceDetection (`detectFaces`), useZoneDetection, usePPEDetection — alcançáveis
76. useVideoStream; `useMediaMTX` via edge `mediamtx-proxy` — `useMediaMTX.ts:80`
77. useOnboardingTour, useFaceAPI, useMLModels (tf webgl/wasm), useHeatmap (`heatmap_snapshots`) — `useMLModels.ts:82-94`, `useHeatmap.tsx:218`
78. usePTZ → `usePtzControl` (9 usos); usePeople → `usePeopleData`; useZones → `useZoneCRUD`
79. `useAuth` + cliente supabase — 47 usos
80. Estado de servidor via React Query — 117 arquivos alcançáveis
81. React Router + 79 `lazy()` + `ProtectedRoute`/`ProtectedLayoutRoute` — `App.tsx`
82. `/login` → `/auth` e `/` → Index — `App.tsx:211`; routes.txt
83. `staleTime` 5 min + retry com backoff exponencial — `App.tsx:134-140`
84. ErrorBoundary + SectionErrorBoundary + withRouteErrorBoundary — `MainLayout.tsx:51-68`
85. Reporte central de erros (= reportError/setupCrashDetection) → `query_telemetry` — `App.tsx:32`, `errorReporter.ts:102,157-163`; 24 linhas (`_FATOS_RUNTIME.md:44`)
86. Coleta web-vitals (local) — `perfMetrics.ts:121`, `main.tsx:71`
87. `React.memo`/`useMemo`/`useCallback` — 41 arquivos alcançáveis com memo
88. Análise de bundle (`build:analyze` + visualizer) — `package.json:13`, `vite.config.ts:5`
89. Ajuste de buffer HLS — `hooks/video-stream/useHLSConnection.ts:85`
90. Índice de alertas por data — `supabase/migrations/20260712202125_….sql:7-8`
91. Refatorações concluídas: SearchDropdown removido; `useContinuousAnalysis` + `analysis/*` (4 hooks, alcançáveis); AnalysisHistoryPanel + Filters; MultiCameraRecognition (9,1 KB); NotificationSecretsConfig e CameraWithContinuousAnalysis removidos
92. Tipos e geração: Camera/CameraStatus, Zone/ZoneType/Point, UserRole = enum `app_role` (`integrations/supabase/types.ts:10898`), NotificationConfig, Nullable; `db:generate` (`package.json:49`); convenção de nomes e pastas núcleo (`components/{ui,admin,alerts,cameras,recognition,common,layout}`, `supabase/functions|migrations`, `tests/e2e`)

### Divergências de nome/caminho (o código funciona, o doc aponta o lugar errado)

- `useTheme` de `@/hooks/useDarkMode` (não existe) → `@/contexts/ThemeProvider`; `systemTheme` → `resolvedTheme`.
- `useSwipe` de `@/hooks/useSwipe` → `@/components/ui/MobileInteractions`.
- `reportError` (`@/lib/errorReporting`) / `setupCrashDetection` (`@/lib/crashReporting`) → `errorReporter` (`@/lib/errorReporter`).
- `HLSPlayer` / `CameraPlayer` → `VideoStreamPlayer`; `PTZControls` → `PtzControlPanel`; `AlertBadge` → `SeverityBadge`;
  `LicensePlateReader` → `LicensePlateRecognition`; `AppLayout` → `MainLayout`; `MobileNav` → `BottomNavigation`.
- `usePTZ` → `usePtzControl`; `usePeople` → `usePeopleData`; `useZones` → `useZoneCRUD`;
  `useFaceDetection().detect` → `detectFaces`.
- `npm run build -- --analyze` → `npm run build:analyze`.
- `components/camera/` → `components/cameras/`.
- O visual cobre 18 rotas, não 16; `/automation` → `/automation-rules`.
- Standalones reais também incluem `PricingPage`, `ApiDocsPage` e `DetachedMonitorPage`.
