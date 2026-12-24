# Lote B2b — Planos de implementação antigos × código atual

Repo `/home/user/Visao_V2` @ `36b1dba` (somente leitura). `node_modules` ausente → nada foi compilado, testado ou executado; todo "passa/compila" é **NÃO VERIFICADO**.

## 1. Cabeçalho

| Doc (em `docs/`) | Linhas | Abreviação |
| --- | --- | --- |
| `PLANO_IMPLEMENTACAO_2024-12-27.md` | 415 | **P1** |
| `PLANO_IMPLEMENTACAO_COMPLETO_2024-12-27.md` | 530 | **P2** |
| `PLANO_IMPLEMENTACAO_V10.md` | 437 | **V10** |
| `PLANO_IMPLEMENTACAO_V12.md` | 439 | **V12** |
| `MIGRATION_PLAN.md` | 338 | **MP** |
| `MIGRATION.md` | 197 | **MG** |

Todos foram lidos por inteiro (2.356 linhas).

**Totais (após deduplicar dentro do lote): 685 itens. ✅ 133 · 🟨 155 · ❌ 184 · ⚪ 213**

Como contei:

- **Dedup.** Os 48 hooks de P1 §1.3 estão todos dentro dos 117 de P2 §1.2 (verificado com `comm`). Os 23 services de P1 §1.4 são os mesmos de P2 §2.2. Os stores de P2 estão contidos nos de P1. Contexts e edge tests aparecem em P1 e P2 e contam uma vez. Os testes de componentes de P1 §2.1, V10 §2.1 e V12 §7 dão 63 nomes únicos, mais 48 primitivos de `ui/`.
- **Agrupamento.** Itens de teste de mesmo resultado viram uma linha só, com a lista de nomes e a contagem. Cada nome conta como um item.
- **Método.** Script `scratchpad/b2b/chk.py`:
  - casa o basename do arquivo-fonte em `git ls-files`;
  - cruza com `reachable.txt`;
  - procura um `*.test|spec|cy.*` de mesmo nome, ou um teste que importe o módulo.
- **⚪ "alvo inexistente".** Usei quando o plano pede o *teste* de um módulo que não existe mais no código (grep zero). Um teste para algo inexistente não é um gap. Mas a consciência da remoção é **NÃO VERIFICADA**: o histórico tem só 53 commits, sem os deletes.

---

## 2. Itens não-✅

### Infra/Deploy e Segurança HTTP

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| X-Frame-Options | P1:38,49 | 🟨 | Só em `public/_headers:2`. `vercel.json:1-6` não tem `headers`. `vite.config.ts` sem `server.headers` (grep `X-Frame` = 0). Vercel é o único alvo real (`docs/agentes/deploy-infra.md:14-16`) e não lê `_headers`, que é formato Netlify/CF Pages. | Declarar `headers` no `vercel.json`. Aplicação em produção NÃO VERIFICADA por request real. |
| Strict-Transport-Security | P1:40 | 🟨 | Idem: `public/_headers:7` apenas. Não é possível via `<meta>`. | Idem. |
| X-Content-Type-Options | P1:39,50 | 🟨 | `index.html:9` usa `<meta http-equiv>`, que o navegador ignora para esse header. Header real só em `_headers:3`. | Idem. |
| X-XSS-Protection | P1:51 | 🟨 | Só `_headers:4`. | Idem (o header é legado; pode ser descartado). |
| Permissions-Policy | P1:53 | 🟨 | `index.html:10-13` via `<meta http-equiv>`, que navegadores não aplicam. `_headers:5` não serve no Vercel. | Mover para o `vercel.json`. |
| Middleware `helmet` | V12:180 | ❌ | `src/middleware/helmet.ts` ausente. O pacote `helmet` está em `dependencies` com 0 imports (as 8 refs "helmet" são EPI, ex. `src/hooks/ppe/types.ts:6`). | Helmet é Express e não serve a SPA. O real gap são os headers no `vercel.json` (linhas acima). |
| CSP report endpoint | P1:37 (contexto) | 🟨 | `public/_headers:12-13`: `Report-To`/`Reporting-Endpoints` → `fsisdfdwlbfeadwfqpir...` (projeto antigo, morto). `index.html:39` também faz preconnect ao host antigo. | Apontar para `pmzxbffnbenkmzpnbehb` e servir pelo Vercel. |
| `public/_headers` | V10:340 | 🟨 | Existe (1.762 B), mas não é aplicado no Vercel (ver acima). | Idem. |
| `public/_redirects` | V10:341 | 🟨 | Existe (39 B), formato Netlify. O SPA rewrite real está em `vercel.json:5`. | Morto no alvo atual. |
| Deploy: Vercel | V10:352; V10:416 | 🟨 | `vercel.json` existe. `deploy-infra.md:20-23`: "deploy do Vercel está falhando, inclusive na `main`". | Corrigir o build no Vercel. |
| Deploy: Fly/Render/Railway/Heroku/Procfile/Netlify/App Engine/Cloudflare | V10:347-355 | 🟨 ×8 | Todos os 8 arquivos existem na raiz (`fly.toml` 216 B, `render.yaml` 208 B, …). `deploy-infra.md:8`: "Nenhum workflow deste repo faz deploy". | Alvos declarativos que nunca publicam. Escolher um e apagar o resto. |
| "Deploy funcionando" | V10:416 | ❌ | `deploy-infra.md:20-23`. | Idem Vercel. |
| `public/og-image.png` | V10:336; V12:167 | ❌ | Arquivo ausente, mas referenciado em `index.html:32` (`og:image`) e `:55` (`twitter:image`). | Preview social quebrado. Criar o asset. |
| `public/twitter-image.png` | V10:337; V12:168 | ❌ | Ausente. `index.html:55` aponta para `/og-image.png`, também ausente. | Criar o asset. |
| `apple-touch-icon.png` | V10:334; V12:166 | 🟨 | Existe em `public/icons/apple-touch-icon.png`, mas não está linkado em `index.html` (grep `apple-touch` = 0). | Adicionar `<link rel="apple-touch-icon">`. |
| `maskable-icon.png` | V10:335 | 🟨 | Existe em `public/icons/`, mas nenhuma referência em `public/manifest.json`, que usa `purpose: "maskable any"` nos ícones normais. | Asset órfão. |
| `public/offline.html` | V12:165 | ⚪ | Ausente. O SW é push-only por decisão: `public/sw.js:1-3` "NEVER caches app shell". | — |
| *(achado extra)* manifest PWA com refs quebradas | V10:321 (PWA) | 🟨 | `public/manifest.json:70,77,84,89,95` → `shortcut-*.png` e `screenshots/*.png` inexistentes. | Criar os assets ou remover as entradas. |
| "PWA/Lighthouse 90+/100" | V10:414,425-428 | 🟨 | `lighthouse.yml` é stub: `npm run build \|\| true` + `echo ✅` (`chromatic.yml:20-25` é idêntico). `lighthouse-budgets.json` não é referenciado por nenhum workflow (grep = 0). | Rodar Lighthouse de verdade. |
| "Bundle < 500 KB" | V10:429 | 🟨 | `size-limit` sem config (`package.json` sem chave `size-limit`, sem `.size-limit*`). `size.yml:20-25` é stub. | Configurar orçamento e gate. |

### CI/CD

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Workflows Chromatic, Lighthouse, Bundle size, Semantic release | V10:156-162 | 🟨 ×4 | Os 4 são cópias idênticas (`diff` só muda o nome): install `\|\| true` + build `\|\| true` + `echo "✅ … completed"` (`chromatic.yml:20-25`). Nunca falham, não fazem o que dizem. | Implementar ou apagar. Hoje dão falsa sensação de gate. |
| Preview deploys | V10:160 | 🟨 | `preview.yml:16` `npm run build \|\| true` e escreve "✅ Preview ready". Não publica nada. | Usar o Preview nativo do Vercel. |
| `e2e.yml` | V10:159 | ⚪ | Removido de propósito: `e2e-playwright.yml:6-8` "A main tinha um segundo workflow de E2E (e2e.yml)… Agora é um só". | — |
| Renovate config | V10:146 | 🟨 | `.github/renovate.json` e `renovate.json` (raiz) coexistem e diferem (`diff -q`). O Dependabot é quem abre PRs (`AGENTS.md`). App Renovate instalado: NÃO VERIFICADO. | Escolher um bot. |
| ESLint rules no-console / no-debugger / prefer-const / eqeqeq / rules-of-hooks | V10:50-53,58 | 🟨 ×5 | Configuradas como `error` (`eslint.config.js:44-47,69`), mas o ESLint está comentado no CI (`ci.yml:73-77`). | Religar o ESLint no CI. |
| `@typescript-eslint/no-explicit-any` | V10:55 | ❌ | `eslint.config.js:66` = `'off'`. | Ligar como `warn`. |
| `@typescript-eslint/no-floating-promises` | V10:57 | ❌ | `eslint.config.js:68` = `'off'`. | Ligar (exige type-aware lint). |
| `no-unused-vars` | V10:54 | ⚪ | `eslint.config.js:48-52` troca por `unused-imports/no-unused-vars`. | — |
| `react-hooks/exhaustive-deps` | V10:59 | ⚪ | `eslint.config.js:70-72` `off`, com justificativa escrita. | — |
| "ESLint sem erros / Lint sem warnings" | P2:501; V10:410 | 🟨 | ESLint fora do CI (`ci.yml:73-77`). `lint:ci` existe (`package.json:67`). | Idem. |
| Coverage thresholds 80% | V10:44 | 🟨 | `vitest.config.ts:24-45` sem `thresholds`. Há gate de baseline (`coverage-baseline.json`), mas `coverage.yml:49` `COVERAGE_FAIL_ON_DROP … '0'`: não falha por padrão. | Thresholds reais e gate que falha. |
| Cobertura ≥80% / 90% / 100% (metas) | P1:375-380; P2:485-488,505-509; V10:411,424; V12:374 | ❌ | `coverage-baseline.json:5-9`: statements 7,92%, branches 6,36%, functions 5,15%, lines 8,71%. | ~72 pp abaixo da meta. |
| Scripts `storybook` / `build-storybook` | V10:128-129; V10:412 | 🟨 ×2 | Scripts existem (`package.json:31,77`), mas o pacote `storybook` (CLI) não está no `package.json` nem no lock (grep `"node_modules/storybook"` = 0). `@storybook/addon-essentials ^8` está misturado com `react-vite ^10` (`package.json:445-446`). | Provavelmente não sobe. NÃO VERIFICADO (sem `node_modules`). |
| TS `noUnusedLocals: true` | V10:34 | ❌ | `false` em `tsconfig.json:15` e `tsconfig.strict.json:12`. | Ligar. |
| TS `noUnusedParameters: true` | V10:35 | 🟨 | `true` só em `tsconfig.strict.json:13`. `false` em `tsconfig.json:16`. | — |
| "TypeScript strict 100%" | P2:489; V10:430 | 🟨 | `tsconfig.app.json:13` `noImplicitAny: false` (usado por `type-check:full`, `package.json:96`). O strict config desliga `exactOptionalPropertyTypes`/`noUnusedLocals` (`tsconfig.strict.json:12,16-17`). | — |
| "Build sem erros TS" | P2:500; MP:336 | 🟨 | NÃO VERIFICADO: `node_modules` ausente; nada executado. | Rodar `npm run type-check:strict` e `npm run build`. |
| Axe (aria-labels / contraste) | P2:329-330 | 🟨 ×2 | `a11y-axe.yml:27-29`: o step Axe tem `continue-on-error: true`. Nunca reprova. | Tornar bloqueante. |

### Testes

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Testes de hooks **alcançáveis** sem teste (22): useAlerts, useCameras, useContinuousAnalysis, useFaceAPI, useFaceDetection, useFaceRecognitionAlerts, useHeatmap, useImageAnalysis, useMapboxToken, useMediaMTX, useNotifications, useOnboardingTour, useOnlineStatus, usePPEDetection, usePlateDetections, useRealtimeAlerts, useRealtimeRecognition, useRules, useStorage, useStreamFaceDetection, useVideoStream, useZoneDetection | P1:72-121; P2:76-194,373-436 | ❌ ×22 | Fonte em `src/hooks/<nome>.ts[x]`, em `reachable.txt`. Nenhum `*.test/spec` de mesmo nome nem teste que importe o hook. `src/hooks/__tests__/` só tem `useFrameBuffer`, `useMLModels.error` e `useMotionMasks`. | Criar os testes. Prioridade: os de alerta, reconhecimento e MediaMTX. |
| Testes de hooks **mortos** sem teste (29): useAnalytics, useAsync, useClipboard, useCopyToClipboard, useDebounce, useEventListener, useFaceRecognition, useFullscreen, useInfiniteScroll, useInterval, useKeyboardShortcuts, useLatest, useLocalStorage, useLongPress, useMediaQuery, useMount, useMounted, useNetworkState, useOffline, useOnScreen, usePerformance, useScrollPosition, useSettings, useSpeechRecognition, useSpeechSynthesis, useThrottle, useTimeout, useToggle, useWindowSize | idem | ❌ ×29 | Fonte existe, mas está em `unreachable.txt`. Sem teste. | Apagar os hooks mortos em vez de testá-los. |
| Testes de hooks cujo hook não existe (65): useAmbientLight, useAnalysisConfigs, useAsyncReducer, useBattery, useBlacklistAlerts, useBroadcastChannel, useCameraSnapshots, useClipRecorder, useCounter, useDarkMode, useDeviceMotion, useDocumentTitle, useErrorBoundary, useFeatureFlags, useFileSystemAccess, useGamepad, useGeolocation, useGlobalStreaming, useHeatmapSnapshots, useIPRestriction, useIdleDetection, useIndexedDB, useIndexedDBSync, useInstallPrompt, useIsFirstRender, useKeyPress, useMediaRecorder, useNetworkStatus, useNotificationFlow, useNotificationHistory, useNotificationPermission, useNotificationTemplates, useOnClickOutside, usePPEConfigs, usePWA, usePageTracking, usePermission, usePermissions, usePictureInPicture, usePolling, usePrevious, usePrint, useRecordingConfigs, useRecordingSessions, useRecordings, useReducerWithMiddleware, useRetry, useRuleActions, useRuleViolations, useScreenShare, useServiceWorker, useSessionStorage, useShare, useSpeech, useStreamRecordings, useUnmount, useUpdateEffect, useUpdatePrompt, useVibration, useVoice, useWakeLock, useWebGL, useWebRTCPeer, useWebSocket, useWebWorker | idem; V10:91-92 | ⚪ ×65 | Nenhum arquivo e nenhum `export (function\|const) <nome>` em `src/` (grep vazio). | — (alvo removido) |
| Testes de services (23): aiService … websocketService | P1:136-160; P2:233-257 | ⚪ ×23 | `src/services/` só tem `README.md` (`docs/estado/02-LOGICA.md:69`). O README lista 35 serviços fictícios. | Apagar/corrigir o `src/services/README.md`. |
| Testes de stores existentes (16 + index): aiStore, alertStore, analyticsStore, authStore, cameraStore, filterStore, integrationStore, mediaStore, notificationStore, playbackStore, recordingStore, settingsStore, syncStore, themeStore, uiStore, userStore, index | P1:264-286; P2:205-224 | ❌ ×17 | Fontes em `src/stores/*.ts`, todas não alcançáveis (`grep -c '^src/stores' reachable.txt` = 0; grep `from '@/stores` fora de `src/stores` = 0). Único teste: `src/stores/__tests__/appStore.test.ts`, fora da lista. | Os stores são código morto. Apagar, não testar. |
| Testes de stores inexistentes (4): offlineStore, queueStore, reportStore, searchStore | P1:275,277,279,280 | ⚪ ×4 | Sem arquivo. | — |
| Testes de contexts (8): AnalyticsContext, AuthContext, CameraContext, NotificationContext, SettingsContext, ThemeProvider, UserContext, accessibility | P1:292-302; P2:284-294 | ❌ ×8 | Não existe `src/contexts/__tests__`. AuthContext, NotificationContext e ThemeProvider são alcançáveis; os outros 5 estão em `unreachable.txt`. `tests/e2e/accessibility.spec.ts` é varredura de página, não teste do context. | Testar AuthContext (alcançável e crítico). |
| Teste AlertContext | P1:294 | ⚪ | Sem `src/contexts/AlertContext*`. | — |
| Testes de integrations (23): anthropic, aws, azure, bitrix24Integration, discord, email, ffmpeg, firebase, gcp, google-calendar, gstreamer, mercadopago, microsoft-graph, openai, s3, slack, sms, stripe, twitch, webrtc, whatsapp, youtube, zoom | P1:310-335 | ⚪ ×23 | `src/integrations/` = `supabase/`, `lovable/`, `index.ts` e `README.md`. Nenhum dos 23. | — |
| Teste da integração supabase | P1:335 | ❌ | `src/integrations/supabase/client.ts` existe, sem teste próprio. | — |
| Testes das edge functions (9): analyze-image, analyze-license-plate, check-ip, compare-faces, detect-faces, generate-face-encoding, get-mapbox-token, send-alert-notification, send-telegram | P1:60-66; P2:265-275,465-473 | ❌ ×9 | Cada pasta só tem `index.ts`. Os testes de edge existentes são outros: admin-slow-queries, health, run-retention, validate-rtsp-stream, `_shared`. | Criar. Prioridade: send-alert-notification e compare-faces (3 chamadores alcançáveis cada). |
| Testes de componentes existentes sem teste (15): AccessDenied, Dock, FloatingAction, Gauge, Head, LazyComponent, LiveRegion, Meta, Spotlight, Timeline, CameraGrid, ErrorFallback, KeyboardShortcuts, LazyImage, Tooltip | P1:177-228; V10:78-85; V12:202-213 | ❌ ×15 | Fonte em `src/components/<nome>.tsx`. 14 estão em `unreachable.txt`; só `components/common/Tooltip.tsx` é alcançável. Nenhum teste. | A maioria é código morto: apagar. |
| Testes de componentes inexistentes (47): A11yAnnouncer, AddressAutocomplete, AriaLive, AudioPlayer, Changelog, CodeEditor, CodeSplitBoundary, ColorPickerAdvanced, CommandPalette, Confetti, ContextualHelp, FeedbackWidget, FileUploadZone, Gantt, Hotkeys, ImageCropper, ImageGallery, InstallBanner, JsonLd, Kanban, MaskedInput, MediaRecorder, MiniCalendar, NetworkStatus, Parallax, PhoneInput, ScreenReader, SearchHighlight, ShareButton, SignaturePad, Sparkline, SpeechToText, Stepper, TagsInput, TextToSpeech, Tree, VideoRecorder, VirtualList, Wizard, DevTools, InfiniteScroll, IPWhitelistManager, OpenGraph, SEO, ScreenReaderOnly, StructuredData, TwitterCard | idem | ⚪ ×47 | Sem arquivo-fonte (`chk.py` → `SRC=-`). | — |
| Testes de primitivos `ui/` sem teste (42): accordion, alert-dialog, aspect-ratio, avatar, breadcrumb, calendar, card, carousel, checkbox, collapsible, combobox, command, context-menu, dialog, drawer, dropdown-menu, form, hover-card, input, input-otp, label, menubar, navigation-menu, pagination, popover, progress, radio-group, scroll-area, select, separator, sidebar, skeleton, slider, sonner, switch, table, tabs, textarea, toast, toggle, toggle-group, tooltip | V12:214-261 | ❌ ×42 | `src/components/ui/__tests__/` só tem `variant-props.test.tsx`, que importa apenas button, badge e sheet. | Baixo valor (shadcn/Radix). |
| Testes `ui/` data-table, date-picker, resizable | V12:229,230,245 | ⚪ ×3 | `src/components/ui/{data-table,date-picker,resizable}.tsx` ausentes. | — |
| E2E com spec Cypress dedicado (12): Alerts, Analytics, Auth, Cameras, DashboardV2, FaceRecognition, LicensePlate, People, Recordings, Reports, Settings, Zones | P1:234-258 | 🟨 ×12 | `cypress/e2e/{alerts,analytics,auth,cameras,dashboard,face-recognition,license-plate,people,recordings,reports,settings,zones}.cy.ts` existem, mas **Cypress não roda em nenhum workflow** (`grep -n cypress .github/workflows/*.yml` = 0). `test:e2e` = `cypress run` (`package.json:80`). Playwright só visita as rotas. | Portar para Playwright ou ligar Cypress no CI. Se os specs passam: NÃO VERIFICADO. |
| E2E só por varredura de rota Playwright (9): AcessoNegado, Heatmap, Index, NotFound, NotificationSettings, PPE, RecognitionLogs, Security, TelegramSettings | P1:236-257 | 🟨 ×9 | A rota aparece em `tests/e2e/*.spec.ts` (ex. `/ppe` em 1 spec, `/heatmap` em `smoke-pages.spec.ts:47-50` com seletores de gráfico). Nenhum cenário funcional (CRUD, filtros, config) do plano. | Cenários funcionais. |
| E2E RecognitionAnalyticsPage, StreamSettingsPage | P1:250,256 | ❌ ×2 | `/recognition-analytics` e `/stream-settings`: 0 refs em `tests/e2e` e `cypress/e2e`. | Criar. |
| `useMLModels` (único hook testado) | P2:126 | — | ✅ `src/hooks/__tests__/useMLModels.error.test.ts` (lista ✅). | — |

### Alertas / Câmeras / IA (componentes de domínio, V12 §1)

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| CameraThumbnail (com status overlay) | V12:76 | 🟨 | `src/components/camera/` não existe. Equivalente `src/components/thumbnail/Thumbnail.tsx` está em `unreachable.txt`. | Ligar à UI ou apagar. |
| CameraSettings (modal de config) | V12:77 | 🟨 | Sem arquivo. O equivalente `CameraModal.tsx` (alcançável) só salva coordenadas (`:36`) e mostra **hardcode** "Modelo YOLOv8" (`CameraModal.tsx:223`), mas o modelo real carregado é COCO-SSD (`src/hooks/useMLModels.ts:27-29`). | Corrigir o texto e expor a config real. |
| MotionDetector | V12:97 | ❌ | Grep `detectMotion\|motionDetect\|frame.?diff` em arquivos alcançáveis = 0. `onvif-event-puller/index.ts` tem 0 ocorrências de "motion". Só existe o editor de máscaras (`MotionMaskEditor`). | Não há detecção de movimento no produto. |
| PeopleCounter | V12:98 | 🟨 | `src/components/widgets/PeopleCountWidget.tsx` em `unreachable.txt` (todo `components/widgets/*` é inalcançável). | Integrar ao dashboard. |
| DashboardWidget drag-and-drop | V12:106 | 🟨 | `src/components/dashboard/WidgetLayoutConfig.tsx:1-4` (alcançável, `DashboardV2.tsx:63,283`) só liga e desliga widgets com `Switch`. Sem DnD (grep `drag\|dnd\|sortable` = 0). | DnD ausente. |
| DashboardFooter (status do sistema) | V12:110 | ❌ | Grep `SystemStatus\|StatusBar\|Footer` → só `sidebar/components/SidebarFooter.tsx`, sem status do sistema. | — |

### Auth/RBAC/Multi-tenant/Segurança

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Edge `check-ip` (contexto do teste) | P1:18,60-66 | 🟨 | `supabase/functions/check-ip/index.ts` existe com 0 chamadores (`edge_callers.txt`; grep `check-ip` em src/agent/workers/migrations dá 1 hit). O hit é `src/middleware/ipWhitelist.ts:155` `fetch('/api/check-ip')`: rota que não existe no app, em arquivo inalcançável. | A whitelist de IP não funciona ponta a ponta. |
| `src/lib/security.ts` | V10:173 | ❌ | Ausente. `ls src/lib` não tem `security*`. | — |
| `src/lib/csrf.ts` | V10:174 | ❌ | Ausente. Grep `csrf` em `src` só acha READMEs. | — |
| `src/lib/xss.ts` / `inputSanitization.ts` | V10:175; V12:121 | 🟨 ×2 | Equivalente `src/lib/sanitization.ts` em `unreachable.txt`. Pacote `xss` em deps com 0 imports. | Usar `sanitization` na entrada de dados ou apagar. |
| `src/lib/encryption.ts` (AES/RSA no front) | V12:120 | ⚪ | Ausente. Credencial de câmera vai pelo vault (`camera-credentials-vault`, regra do `AGENTS.md`). Cripto no browser não cabe nessa arquitetura. | — |
| `src/middleware/auth.ts` | V10:283 | ❌ | Ausente. | — |
| `src/middleware/{rateLimit,logging,errorHandler,validation,index}.ts` | V10:284-288 | 🟨 ×5 | Existem, todos em `unreachable.txt`. Só `src/test/middleware/rateLimit.test.ts` os importa. "Middleware" num SPA não intercepta nada. | Apagar. |
| `src/middleware/contentSecurityPolicy.ts` | V12:178 | ⚪ | CSP entregue por `<meta>` em `index.html:5-8` e checada por `check:csp` no CI (`ci.yml:71`). | — |
| `src/config/sentry.ts` / `@sentry/tracing` | V10:112,256 | ❌ ×2 | Ausentes. Nenhum `@sentry/*` no `package.json`. | — |

### Observabilidade / Analytics

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| `src/lib/analytics.ts` | V10:180 | 🟨 | Alcançável, mas **stub no-op**: `trackEvent` não faz nada (`analytics.ts:11-14` "tracked silently"), e `setUser` também não. | Sem analytics de produto. |
| `src/lib/cache.ts` | V10:177 | 🟨 | Equivalente `src/lib/cacheUtils.ts` em `unreachable.txt`. | — |
| `useAnalytics` / `useOffline` / `useMount` | V10:190,194,200 | 🟨 ×3 | Existem em `src/hooks/`, em `unreachable.txt`. | — |
| useServiceWorker, useSessionStorage, useIndexedDB, usePageTracking, useErrorBoundary, useRetry, usePolling, useWebSocket, useUnmount, useIsFirstRender | V10:191-202 | ❌ ×10 | `ls src/hooks/<nome>.ts` → ausentes. Sem `export` equivalente em `src`. | — |
| web-vitals | V10:113 | — | ✅ (`perfMetrics.ts:121` import dinâmico; `main.tsx:71-75`). | — |
| `react-error-boundary`, `@tanstack/react-query-devtools`, `jest-axe`, `source-map-explorer` | V10:111,116,118,119 | 🟨 ×4 | Declarados no `package.json`, 0 refs em src/tests/scripts/cypress/vite (grep). | Dependência morta: remover ou usar. |
| `bundlesize` | V10:117 | 🟨 | Ausente. "Substituto" `size-limit` (`package.json:76,481`) sem configuração. | — |
| `workbox-precaching` / `workbox-routing` | V10:114-115 | ⚪ ×2 | Em deps, 0 imports. SW sem cache por decisão (`public/sw.js:1-3`). | Remover as deps. |
| Script `analyze` (bundle analyzer) | V12:142 | 🟨 | `package.json:11` `"analyze": "vite-bundle-analyzer"`, pacote ausente do `package.json` e do lock. | Script quebrado. |
| Webworker / SharedWorker | V12:144-145 | ❌ ×2 | Grep `new Worker(\|new SharedWorker(` em `src` = 0. | — |
| Virtualização de listas longas | P2:321 | 🟨 | `@tanstack/react-virtual` e `react-virtuoso` declarados (`package.json:379,420`), 0 imports em `src`. | — |
| LazyLoad (componente) | V12:133 | 🟨 | `src/components/LazyLoad.tsx` tem teste (`__tests__/LazyLoad.test.tsx`), mas está em `unreachable.txt`. | — |
| SuspenseWrapper | V12:134 | ⚪ | Sem arquivo. `App.tsx:201` usa `<Suspense>` direto. | — |
| Open Graph completo | P2:342 | 🟨 | `PageMeta.tsx:59-63` emite `og:*`, mas a imagem padrão `/og-image.png` não existe (ver Infra). | — |

### UX/Componentes / Estrutura de código

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| `src/constants/{routes,api,keys,colors,breakpoints,validation,messages,errors,features}.ts` | V10:236-244 | 🟨 ×9 | Os 9 existem. De `src/constants/*`, só `app.ts` e `chartColors.ts` estão em `reachable.txt`. | Código morto. |
| `src/config/{index,env,api,routes,theme,features,supabase}.ts` | V10:250-257 | 🟨 ×7 | Existem, todos inalcançáveis (de `src/config/*`, só `models_config.ts` é alcançável). | Código morto. O app usa `src/integrations/supabase/client.ts`. |
| `src/providers/{AppProviders,QueryProvider,ToastProvider,ModalProvider,AnalyticsProvider,index}` | V10:294-299 | 🟨 ×6 | Existem, todos inalcançáveis. O único provider alcançável é `FilterPersistenceProvider.tsx`. | Código morto. |
| `src/layouts/{AuthLayout,DashboardLayout,MinimalLayout,ErrorLayout,index}` | V10:371-375 | 🟨 ×5 | Existem, inalcançáveis. | Código morto. |
| SEO/OpenGraph/TwitterCard/JsonLd/StructuredData (componentes) | V10:212-218 | ⚪ ×5 | Substituídos por `src/components/PageMeta.tsx:17` ("title, meta description, canonical URL, Open Graph and JSON-LD"; `:65-69` twitter e ld+json). Usado em 66 de 75 páginas alcançáveis. | — |
| `Head.tsx` / `Meta.tsx` | V10:213-214 | 🟨 ×2 | Existem, inalcançáveis: duplicatas mortas de PageMeta. | Apagar. |
| LiveRegion | V10:224 | 🟨 | `src/components/LiveRegion.tsx` e `contexts/a11y/components.tsx:178`, ambos inalcançáveis (0 de `src/contexts/a11y` em `reachable.txt`). | — |
| ScreenReaderOnly / A11yAnnouncer | V10:225-226 | ⚪ ×2 | Sem arquivo. `sr-only` aparece em 47 `.tsx` e `aria-live` em 47 `.tsx`. | — |
| i18n (Fase 10, tabela vazia, "6 itens") | V10:359-363 | 🟨 | `src/i18n/` com `locales/{pt-BR,en-US}.json`, 0 arquivos em `reachable.txt`. | i18n não ligado ao app. |
| Tipos user/person/vehicle/settings/notification | V10:265-272 | ⚪ ×5 | Sem arquivo. Cobertos pelos tipos gerados `src/integrations/supabase/types.ts`. | — |
| `docs/INTERNATIONALIZATION.md` | V10:311 | ❌ | Ausente. | — |
| Zero `any` | P2:14,26-49,484,499 | 🟨 | Caiu de 329 para 10 ocorrências em 9 arquivos (grep). 6 são `(supabase.rpc as any)` redundantes: as 6 RPCs estão nos types gerados (ex. `LegalHoldManagerCard.tsx:40,59`, `usePreviewTelemetrySummary.ts:52`). | Remover os casts. |
| Arquivos-alvo de `any`: utils/deep, throttle, memoize, error; hooks useVoice, useBattery, useAmbientLight; types/database, validation, state; services pdf, validation, ml; stores/reportStore; integrations/discord | P2:34-49,353-368 | ⚪ ×15 | Arquivos não existem. `src/utils/index.ts:1-5`: "All utility functions have been consolidated into domain-specific modules". | — |
| `src/utils/time.ts` | V12:190 | ⚪ | Consolidado (idem). Equivalente `src/lib/dateUtils.ts` é alcançável. | — |

### Afirmações "já implementado" do V12 (§ V11)

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| "Services 26 ✅ Completo" | V12:35 | ❌ | 0 arquivos `.ts` em `src/services/` (`02-LOGICA.md:69`). | Afirmação falsa. |
| "Integrations 14 ✅" | V12:40 | ❌ | Só `supabase` e `lovable` em `src/integrations/`. | Falsa. |
| "Workflows 23 ✅" | V12:32 | 🟨 | 45 arquivos em `.github/workflows`, vários stubs `echo ✅` (ver CI/CD). | — |
| "Hooks 100 ✅" | V12:34 | 🟨 | 180 arquivos, 122 alcançáveis (58 mortos). | — |
| "Stores 13 ✅" | V12:36 | 🟨 | 18 arquivos, **0** alcançáveis. | — |
| "Constants 22 ✅" | V12:37 | 🟨 | 22 arquivos, 2 alcançáveis. | — |
| "Types 46 ✅" | V12:38 | 🟨 | 20 arquivos `.ts` (excluindo `.d.ts`), 13 alcançáveis. | — |
| "Componentes UI 51 ✅" | V12:41 | 🟨 | `src/components/ui`: 80 arquivos, 45 alcançáveis. | — |
| "Utils 29/30" | V12:39 | ⚪ | Consolidado (`src/utils/index.ts:3`). | — |
| "Dependências 14/14" / "Segurança (lib) 5/7" | V12:33,42 | ⚪ ×2 | O doc não diz quais. Não identificável. | — |
| PRs de deps #1/#2 (batch prod/dev) | V12:273-274 | ⚪ ×2 | PRs do repo antigo `vis-o`; não se aplicam. | — |

### Dados/Banco e Edge/Backend (MIGRATION_PLAN + MIGRATION)

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Remover `[functions.migrate-helper]` do `config.toml` (doc diz ✅ "Concluída") | MP:3,16,57,119,224,295,332 | ❌ | **Continua lá**: `supabase/config.toml:91-92` `[functions.migrate-helper] verify_jwt = false`. O código `supabase/functions/migrate-helper/index.ts:1-3` diz "Edge function temporária… Após a migração, remova". A correção de `32f7e7a` foi revertida pelo dump `e9bc5c4` (`docs/estado/04-DADOS.md:327-331`). | Remover o bloco e a pasta. Um `supabase functions deploy` sem filtro publica a função pública (protegida só por `MIGRATE_HELPER_ACCESS_KEY`, `index.ts:5`). |
| `migrate-helper` ausente da lista deployada | MP:3,18,229 | 🟨 | NÃO VERIFICADO: sem MCP do banco/edge do VISÃO. `08-RUNTIME.md:282`: lista de funções deployadas `NAO_VERIFICADO`. | Conferir no painel. |
| Regenerar token `sbp_*` + atualizar MCP/CLI | MP:17,41-51,117-118,331 | 🟨 ×2 | Ação humana. NÃO VERIFICADO (o doc marca [x] sem evidência). | Confirmação do dono. |
| `npm run check:env-contract` validado | MP:121 | 🟨 | Script existe (`scripts/check-env-contract.mjs`). Resultado NÃO VERIFICADO (sem `node_modules`/execução). | Rodar. |
| "25/25 edge functions ACTIVE" | MP:3,18,228,333 | 🟨 | As 25 existem no repo (lista ✅). Estado em produção NÃO VERIFICADO (`08-RUNTIME.md:282`). | Confirmar no painel. |
| 19 secrets setados (`supabase secrets set`) | MP:5,181-204,334 | 🟨 | NÃO VERIFICADO (`03-BACKEND-EDGE.md:291`: "segredos não verificados"; `:209` `TELEGRAM_BOT_TOKEN` NAO_VERIFICADO). Os nomes batem com o código (ex. `metrics-prometheus` lê `PROMETHEUS_METRICS_BEARER_TOKEN`; `resolve-media-url` lê `AWS_*`). | Dono confirmar no painel. |
| Curl público → 200 / JWT → 200 | MP:230-231 | 🟨 ×2 | NÃO VERIFICADO (sem request real nesta sessão). | — |
| Smoke do frontend PTZ/NVR/upload/wizard | MP:232,335 | 🟨 | Código ligado (ex. `usePtzControl.ts:99` invoca `camera-ptz-control`). Em produção, `camera_ptz_config`, `camera_presets`, `nvr_recording_downloads`, `nvrs` e `media_assets` têm **0 linhas** (`_FATOS_RUNTIME.md:64-75`): o fluxo nunca foi exercido. | Smoke real. |
| "Logs sem erros 500" | MP:233 | 🟨 | `edge_function_error_audit` = 90.462 linhas, a maior tabela de dados (`_FATOS_RUNTIME.md:27`). | Investigar o volume de erros. |
| Onda 1 "9 funções públicas operacionais" | MP:20,150-166 | 🟨 | Watchdogs (`vault-coverage-watchdog`, `csp-anomaly-notify`, `watchdog-ack-sla-alert`, `glacier-stuck-monitor`, …) só são chamados por cron em migration (`edge_callers.txt`). Os 14 jobs de `pg_cron` que chamam edge por HTTP vão todos para `https://fsisdfdwlbfeadwfqpir.supabase.co` (`docs/estado/06-INTEGRACOES.md:31`; `03-BACKEND-EDGE.md:56`: "entrega DNS-falha"). | Corrigir a URL dos crons (PR `fix(db:)`). |
| Extensões pg_trgm + fuzzystrmatch ("V2 melhor") | MP:3,35 | 🟨 | Ativas em produção (`_FATOS_RUNTIME.md:8`), mas não versionadas: grep `pg_trgm\|fuzzystrmatch` em `supabase/migrations` = 0. | Migration de `CREATE EXTENSION`. |
| Partição `plate_detections_m2027_02` | MP:253-267 | 🟨 | Partições "futuras" existem como tabelas soltas `relkind='r'`, não anexadas (`08-RUNTIME.md:173-189`). | Depende da reconstrução (4.7). |
| Fase 3 — checks 3.1 build, 3.2 lint:types, 3.4 env-contract, 3.5 csp, 3.6 vault-audit, 3.7 fortress, 3.9 loadtest dry | MP:275-283 | 🟨 ×7 | Todos os comandos existem no `package.json` (verificado com `node -e`). Execução e resultado NÃO VERIFICADOS (sem `node_modules`). | Rodar. |
| 3.3 `lint:ci` | MP:277 | 🟨 | Existe (`package.json:67`). ESLint desligado no CI (`ci.yml:73-77`). | — |
| 3.8 Smoke E2E `test:e2e` | MP:282 | 🟨 | `test:e2e` = `cypress run` (`package.json:80`), e Cypress não roda em nenhum workflow. | — |
| 4.1 Dashboard antigo read-only | MP:291 | 🟨 | NÃO VERIFICADO. | — |
| 4.2 Apagar repo Lovable | MP:292 | 🟨 | O app ainda depende do Lovable: `src/components/OAuthButtons.tsx:9,45` → `src/integrations/lovable/index.ts:1-3` (`@lovable.dev/cloud-auth-js`) para OAuth Google/Apple. | Apagar o Lovable quebra o login OAuth. |
| 4.3 Apagar secrets do projeto antigo | MP:293 | 🟨 | NÃO VERIFICADO. | — |
| 4.4 CHANGELOG "v2.2.1 — migrated…" | MP:294,338 | ❌ | Grep `2.2.1` em `CHANGELOG.md` = 0. `package.json` version = 2.2.0. | — |
| 4.5 Commit final "align config.toml + remove migrate-helper" | MP:295 | ❌ | `config.toml:91-92` ainda tem `migrate-helper`. | — |
| 4.6 Tag `v2.2.1` | MP:296,338 | ❌ | `git tag` local vazio. Remoto NÃO VERIFICADO. | — |
| 4.7 / 4.8 Reconstruir particionamento `plate_detections` / `recognition_logs` | MP:5,79-107,297-298,337 | ❌ ×2 | Produção: `relkind='r'` nas duas (`08-RUNTIME.md:183-186`). Nenhuma migration de rebuild (`PARTITION BY` só em 5 migrations antigas, de 2026-05 a 2026-07). | Migration de rebuild em janela de manutenção (com o dono). |
| 4.9 `ensure_future_partitions()` gerando partições reais | MP:91,299 | ❌ | Inoperante sem parent `relkind='p'` (`MP:91`; `08-RUNTIME.md:189-207`). | Depende de 4.7/4.8. |
| `supabase db push --linked` como caminho de produção | MG:36-42,148 | 🟨 | O schema vivo não foi construído pelo pipeline: `schema_migrations` tem 3 linhas para 361 arquivos (`_FATOS_RUNTIME.md:13-20`). | Reconciliar o histórico de migrations. |
| `seed.sql` (dados iniciais) | MG:117-126 | 🟨 | `supabase/seed.sql:1-5`: só 2 câmeras demo com `rtsp://demo/...` (RTSP sem TLS). Os 5 seeds temáticos estão mortos (`04-DADOS.md:240-242`). | — |
| `import { Database } from '@/types/supabase'` | MG:108 | ❌ | `src/types/supabase*` não existe. O real é `src/integrations/supabase/types.ts` (`MG:102`). | Corrigir o doc. |
| Down migrations (`migrations/down/`) / "Sempre crie down migration" | MG:161-172,181 | ❌ | `ls supabase/migrations/down` → não existe. | — |
| Exemplo `notification_preferences` | MG:60-90 | ⚪ | Exemplo ilustrativo. A tabela não existe (grep nas migrations = 0). | — |
| `migration new` / `migration list` / `db reset` / roteiro v10→v11 | MG:30-54,132-155 | ⚪ ×4 | Uso genérico do CLI ou roteiro histórico; nada a implementar. | — |

---

## 3. Itens ✅ (uma linha cada)

**Headers e segurança**

- CSP: `<meta>` em `index.html:5-8` + `check:csp` no CI (`ci.yml:71`).
- Referrer-Policy: `index.html:14`.
- CORS: `supabase/functions/_shared/cors.ts`, usado por 32 funções.

**Testes e comandos**

- Testes existentes:
  - hook `useMLModels`: `src/hooks/__tests__/useMLModels.error.test.ts`;
  - `OfflineIndicator`: componente alcançável + `__tests__/OfflineIndicator.test.tsx`;
  - `ui/` button, badge e sheet: `ui/__tests__/variant-props.test.tsx`.
- Comandos de P1 (5): `test`, `coverage`, `cypress:run`, `typecheck`, `build` (`package.json`).
- Testes rodam em CI: `test.yml:42` `npm run test -- --run`.

**Qualidade de código, performance e SEO**

- TODO/FIXME: 0 em `src` de produção (grep).
- `React.memo` em 41 arquivos alcançáveis.
- `loading="lazy"` em 8 alcançáveis.
- `useMemo`/`useCallback` em 82 hooks alcançáveis.
- Skip link: `components/layout/MainLayout.tsx:46,62`.
- Focus management: Radix, `ui/dialog.tsx` alcançável.
- Meta tags por página: `PageMeta` em 66 de 75 páginas.
- JSON-LD: `PageMeta.tsx:69`.
- Canonical: `PageMeta.tsx:51`.

**Configuração**

- `src/types/rules.ts` sem `any`.
- tsconfig `strict`, `noImplicitReturns`, `noFallthroughCasesInSwitch` e `forceConsistentCasingInFileNames` (`tsconfig.json:22,13,12,5`).
- ESLint `explicit-function-return-type` off, como o plano pedia (`eslint.config.js:67`).
- Arquivos de config: `.env.production` (só nomes `VITE_*` públicos), `.env.test`, `tsconfig.test.json`, `.browserslistrc`.

**Dependências**

- prettier, husky (`.husky/{pre-commit,commit-msg,pre-push}`), lint-staged, `@commitlint/cli` (cobre `commitlint`), `@commitlint/config-conventional`, `@playwright/test`, web-vitals (`perfMetrics.ts:121`).

**Scripts npm (10)**

- `test:watch`, `format:check`, `type-check`, `cypress`, `cypress:open`, `cypress:run`, `e2e`, `clean`, `precommit`, `validate`.

**GitHub**

- Configs: `labeler.yml`, `release.yml`, `semantic.yml`, `ISSUE_TEMPLATE/config.yml`.
- Workflows reais: Coverage (`coverage.yml`, roda `npm run coverage`) e Labeler (`labeler.yml`, `actions/labeler@v5`).

**Libs (equivalentes alcançáveis)**

- auth → `contexts/AuthContext.tsx`.
- offline e indexedDB → `lib/offlineStorage.ts`.
- metrics e performanceMonitoring → `lib/perfMetrics.ts`.
- telemetry → `lib/previewTelemetry.ts`.
- errorTracking → `lib/errorReporter.ts:102`, que insere em `query_telemetry` (24 linhas em produção).

**Tipos**

- `env.d`, `global.d`, `vite-env.d`: ambientes, incluídos por `tsconfig include src`.
- zone → `types/zones.ts`; theme → `types/themes.ts`; supabase → `integrations/supabase/types.ts`.
- camera, alert e analytics → `types/surveillance.ts` (Camera, Alert, AnalyticsData); recording → `types/streaming.ts` (StreamRecording).

**Docs e assets**

- Docs existentes: `docs/{README,GETTING_STARTED,FAQ,MIGRATION,EDGE-FUNCTIONS,CI-CD,DOCKER,STORYBOOK,REAL-TIME,LAYOUTS}.md` (conteúdo não auditado).
- `public/favicon.svg`.
- Ícones 72, 96, 128, 144, 152, 192, 384 e 512 em `public/icons/`, referenciados por `manifest.json`.
- `public/browserconfig.xml` e `public/humans.txt`.
- MainLayout: `components/layout/MainLayout.tsx` (`App.tsx:17,168`).

**Componentes de domínio V12 (equivalentes alcançáveis)**

- CameraList → `CamerasPage` (49 refs de busca/filtro).
- CameraPlayer → `VideoStreamPlayer`/`LivePreviewPlayer`.
- CameraControls → `video-player/`.
- CameraZoom → `DigitalZoomOverlay`.
- CameraPTZ → `ptz/PtzControlPanel` + `usePtzControl.ts:99` (dormente: `camera_ptz_config` 0 linhas).
- AlertBadge → `NotificationBell` (unreadCount).
- AlertSound → `lib/alertSounds.ts` (usado por `useRealtimeAlerts`).
- FaceDetector → `useFaceDetection`.
- FaceEncoder → edge `generate-face-encoding` (1 chamador alcançável; `face_embeddings` 0 linhas).
- FaceComparator → edge `compare-faces` (3 chamadores).
- LicensePlateReader → `LicensePlateRecognition` + `analyze-license-plate`.
- ObjectDetector → COCO-SSD em `useMLModels.ts:27-29`.
- HeatmapOverlay → `HeatmapVisualization` (`heatmap_snapshots` 0 linhas).
- DashboardChart → `AlertTrendsChart`.
- DashboardGrid e DashboardHeader → grid e barra inline de `DashboardV2` (`CameraStreamCard`, `SearchInput`, `ExportMenu`).
- DashboardSidebar → `Sidebar`.

**Performance e SEO (V12)**

- `imageOptimization` (alcançável, usado por `useStorage`).
- Code splitting: `vite.config.ts:119` `manualChunks` + `lazy()` em `App.tsx`.
- Service worker: `main.tsx:13-18`, push-only.
- Canonical → `PageMeta`; Sitemap → `public/sitemap.xml` estático; Robots → `PageMeta.tsx:52` + `public/robots.txt`.

**Bumps de dependência V12 (8, na versão-alvo ou acima)**

- date-fns 4.1, `@radix-ui/react-avatar` 1.3.1, eslint-plugin-react-hooks 7, radio-group 1.5.1, `@vitest/coverage-v8` 5.0.3, navigation-menu 1.4.1, tailwind-merge 3.7, select 2.4.1.

**Migração e banco**

- `project_id = "pmzxbffnbenkmzpnbehb"` (`config.toml:1`).
- As 25 edge functions das Ondas 1 a 4 existem em `supabase/functions/*/index.ts`.
- Triggers `user_roles`: só `trg_audit_role_changes` (`migrations/20260405195719…`); nenhum `trg_audit_role_delete/insert` (grep 0).
- Estrutura de migrations citada existe (`00001_consolidated_all_gaps.sql`, `20251219_facial_recognition.sql`, `20251219_zones.sql`, `20251220_ppe_heatmap_tables.sql`).
- `db:generate` com arquivo temporário seguro (`scripts/generate-types.sh:10-22`).
- Lint de migrations (`check:migrations`, `package.json:106`).
