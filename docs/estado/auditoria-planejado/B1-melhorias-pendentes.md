# B1 — Backlogs "MELHORIAS_PENDENTES*" × código atual

Repo `/home/user/Visao_V2` @ `36b1dba` (somente leitura). Auditoria em 2026-11-28. Evidência = grep/find/script no código atual + reachable.txt/unreachable.txt; runtime citado de `docs/estado/_FATOS_RUNTIME.md`.

## Docs lidos (integralmente)

- `docs/MELHORIAS_PENDENTES.md` — 120 linhas
- `docs/MELHORIAS_PENDENTES_2024-12-23.md` — 375 linhas
- `docs/MELHORIAS_PENDENTES_COMPLETAS.md` — 502 linhas
- `docs/MELHORIAS_PENDENTES_EXAUSTIVAS.md` — 350 linhas
- `docs/MELHORIAS_PENDENTES_REAIS.md` — 297 linhas
- `docs/MELHORIAS_PENDENTES_V2.md` — 365 linhas
- `docs/MELHORIAS_PENDENTES_V3.md` — 340 linhas
- `docs/MELHORIAS_PENDENTES_V5.md` — 287 linhas
- `docs/MELHORIAS_PENDENTES_V8.md` — 354 linhas

Total: 2.990 linhas.

**Natureza dos docs:** 9 backlogs gerados por "análise via GitHub API" em dez/2024 (repo antigo `adm01-debug/vis-o`), quase todos de **higiene de código** (console.log, any, testes, memo, stories, scaffold de pastas/arquivos). Pouquíssimas funcionalidades de negócio. Vários se contradizem (`MELHORIAS_PENDENTES.md` diz "100% completo"; V3/V5 listam "✅ 92/92 componentes com testes", "134 stories", "3 idiomas" — **falso no código atual**).

## Totais (itens deduplicados entre os 9 docs; listas de nomes contam 1 item por nome)

| Extraídos | ✅ | 🟨 | ❌ | ⚪ |
|---|---|---|---|---|
| **930** | **380** | **123** | **288** | **139** |

Leitura: ✅ concentra-se em limpeza (console/any/TODO zerados nos arquivos citados), docs/configs criados, lazy-loading, ErrorBoundary, validação de edge. Os 🟨/❌ dominantes: **testes inexistentes** (o "100%" prometido não existe), **i18n morto**, **código morto** (stores, contexts, constants, config, layouts, middleware, hooks utilitários) e **workflows de CI que só imprimem ✅**.

## Itens NÃO ✅ (🟨 / ❌ / ⚪), por módulo


### Streaming/MediaMTX

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| WebRTC implementado ("✅ FEITO") | MELHORIAS_PENDENTES_REAIS.md:24 | 🟨 | `grep -rn RTCPeerConnection src` → 0; useMediaMTX.ts:197-200 só monta a URL WebRTC; useVideoStream.ts:6 cita WebRTC só em comentário; reprodução real é HLS (video-stream/useHLSConnection.ts) | Player WHEP/WebRTC |

### Auth/RBAC/Multi-tenant/Segurança

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Headers X-Frame-Options e X-Content-Type-Options ("Security Headers ✅") _(×2)_ | MELHORIAS_PENDENTES_2024-12-23.md:321-325,357; MELHORIAS_PENDENTES_V5.md:248 | 🟨 | `vercel.json` não tem bloco `headers` (só rewrites); X-Frame-Options só existe em public/_headers:2 (Netlify/Cloudflare) e nginx.conf:24; X-Content-Type-Options via <meta> em index.html:9 (browsers ignoram em meta). Produção = Vercel | Adicionar `headers` no vercel.json (X-Frame-Options/frame-ancestors, nosniff, HSTS) |
| Rotacionar keys Supabase após .env exposto | MELHORIAS_PENDENTES_REAIS.md:45-49,251 | 🟨 | NÃO VERIFICADO: rotação não é observável no código. `.env` não está versionado (git ls-files), mas `.env.production`/`.env.test` versionados contêm VITE_SUPABASE_PUBLISHABLE_KEY (chave pública; 0 padrões JWT/service_role) | Confirmar no painel Supabase |
| Sanitização de inputs (SearchInput) + deps dompurify / sanitize-html _(×3)_ | MELHORIAS_PENDENTES_2024-12-23.md:329-334,360; MELHORIAS_PENDENTES_EXAUSTIVAS.md:201-202; MELHORIAS_PENDENTES_COMPLETAS.md:247-248,417-418; MELHORIAS_PENDENTES_V2.md:197-198; MELHORIAS_PENDENTES_V3.md:117-118 | 🟨 | `dompurify` ^3.4.17 e `sanitize-html` ^2.18.2 no package.json, 0 imports em src/supabase; `src/lib/sanitization.ts` inalcançável (0 importadores). Risco baixo: único dangerouslySetInnerHTML é ui/chart.tsx:73 (CSS de config) | Remover deps mortas ou usar onde houver HTML de usuário |
| helmet | MELHORIAS_PENDENTES_EXAUSTIVAS.md:207; MELHORIAS_PENDENTES_V2.md:199; MELHORIAS_PENDENTES_V3.md:119 | ⚪ | Middleware Express; app é SPA sem servidor Node. Está no package.json (^8.3.0) mas 0 imports — dep morta | Remover do package.json |
| csurf / src/lib/csrf.ts _(×2)_ | MELHORIAS_PENDENTES_EXAUSTIVAS.md:208; MELHORIAS_PENDENTES_V2.md:200; MELHORIAS_PENDENTES_V8.md:205 | ⚪ | SPA autentica por JWT Bearer (Supabase), sem cookie de sessão — CSRF não se aplica. Ausentes | — |
| src/lib/security.ts, src/lib/xss.ts, src/middleware/auth.ts _(×3)_ | MELHORIAS_PENDENTES_V8.md:204,206,208 | ❌ | arquivos inexistentes (find → NOFILE) | — |
| src/lib/auth.ts | MELHORIAS_PENDENTES_V8.md:207 | ⚪ | Substituído por src/contexts/AuthContext.tsx (alcançável) | — |
| src/middleware/rateLimit.ts | MELHORIAS_PENDENTES_V8.md:209 | 🟨 | Existe e tem teste (src/test/middleware/rateLimit.test.ts), mas src/middleware/* inteiro (6 arquivos) está em unreachable.txt | "Middleware" client-side é código morto |
| Rate limiting em Edge Functions | MELHORIAS_PENDENTES_EXAUSTIVAS.md:308 | 🟨 | 33/74 functions usam `_shared/rateLimiter.ts`, que guarda contadores em `new Map` (rateLimiter.ts:11) — memória por isolate, não distribuído; 41 functions sem | Store compartilhado (tabela/KV) e cobrir as demais |

### Mobile/PWA/Offline

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| og-image.png e twitter-image.png _(×2)_ | MELHORIAS_PENDENTES_V8.md:189-190 | ❌ | index.html:32 e :55 apontam para /og-image.png, que não existe em public/ → 404 em compartilhamento | Criar imagem |
| apple-touch-icon (meta + arquivo) | MELHORIAS_PENDENTES_COMPLETAS.md:297; MELHORIAS_PENDENTES_V8.md:187 | 🟨 | Arquivo existe (public/icons/apple-touch-icon.png), mas `grep apple-touch index.html` → 0: não linkado | Adicionar <link rel="apple-touch-icon"> |
| public/_headers | MELHORIAS_PENDENTES_V8.md:194 | 🟨 | Existe, mas só vale em Netlify/Cloudflare; Vercel ignora (vercel.json sem headers). CSP dele nem libera cdn.jsdelivr.net (modelos face-api) | Portar p/ vercel.json |
| vite-plugin-pwa / workbox-window _(×2)_ | MELHORIAS_PENDENTES_V3.md:166-171; MELHORIAS_PENDENTES_V5.md:115-116 | 🟨 | Declarados no package.json; 0 imports (vite.config.ts não usa); SW é manual push-only (main.tsx:11-16) | Remover deps ou adotar |
| src/lib/cache.ts | MELHORIAS_PENDENTES_V8.md:224 | 🟨 | Não existe cache.ts; src/lib/cacheUtils.ts existe mas inalcançável | — |
| src/hooks/useOffline.ts | MELHORIAS_PENDENTES_V8.md:227 | 🟨 | Existe, inalcançável (só importado por src/hooks/index.ts, também morto) | — |
| useServiceWorker, useSessionStorage, useIndexedDB _(×3)_ | MELHORIAS_PENDENTES_V8.md:228-230 | ❌ | NOFILE | — |
| src/lib/indexedDB.ts | MELHORIAS_PENDENTES_V8.md:226 | ⚪ | Coberto por src/lib/offlineStorage.ts (IndexedDB, linha 29; alcançável) | — |

### i18n

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Motor i18n + seções licensePlate/sidebar/header/footer ("i18n 100%"); pasta src/i18n/ | MELHORIAS_PENDENTES.md:30,107; MELHORIAS_PENDENTES_V3.md:305; MELHORIAS_PENDENTES_V8.md:250 | 🟨 | `src/i18n/index.ts` está em unreachable.txt:255 (nenhum import em src); chaves de `src/i18n/locales/pt-BR.json` = common,auth,dashboard,cameras,alerts,settings,errors,messages (sem licensePlate/sidebar/header/footer) | Importar `@/i18n` no bootstrap e criar as 4 seções; hoje o motor nunca é carregado |
| Páginas usando useI18n/tradução: RecognitionLogsPage, NotificationSettingsPage, StreamSettingsPage, LicensePlatePage, RecognitionAnalyticsPage, TelegramSettingsPage, ReportsPage, DashboardV2, CamerasPage, AlertsPage _(×10)_ | MELHORIAS_PENDENTES.md:37-43; MELHORIAS_PENDENTES_2024-12-23.md:311-318,358; MELHORIAS_PENDENTES_REAIS.md:191-201,266 | ❌ | `grep -rln "useI18n\|useTranslation" src --include=*.tsx` → 0 arquivos; `react-i18next` só importado em src/i18n/index.ts (inalcançável) | Toda a UI é string PT hardcoded; migrar textos para t() |
| Arquivos de tradução pt-BR / en-US _(×2)_ | MELHORIAS_PENDENTES_V2.md:309-315; MELHORIAS_PENDENTES_V3.md:305 | 🟨 | Existem em `src/i18n/locales/{pt-BR,en-US}.json` (não em src/locales), mas nunca são carregados (ver motor acima) | Ligar ao motor i18n |
| Idioma es-ES ("3 idiomas") | MELHORIAS_PENDENTES_V3.md:252-255; MELHORIAS_PENDENTES_V5.md:245 | ❌ | `ls src/i18n/locales` → só en-US.json, pt-BR.json; `src/constants/app.ts:9` declara es-ES em SUPPORTED_LANGUAGES sem arquivo | Criar es-ES.json (e ligar motor) |
| Idiomas fr-FR, de-DE, zh-CN, ja-JP _(×4)_ | MELHORIAS_PENDENTES_V8.md:317-322 | ❌ | Nenhum arquivo de locale além de pt-BR/en-US | — |
| docs/I18N.md e docs/INTERNATIONALIZATION.md _(×2)_ | MELHORIAS_PENDENTES_COMPLETAS.md:381; MELHORIAS_PENDENTES_V8.md:170 | ❌ | `ls docs/I18N.md docs/INTERNATIONALIZATION.md` → No such file | Doc (baixo valor enquanto i18n estiver morto) |

### Acessibilidade

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| aria-labels em SettingsPage, FaceRecognitionPage, PPEPage, NotificationSettingsPage, RecognitionLogsPage, Index _(×6)_ | MELHORIAS_PENDENTES_COMPLETAS.md:266-289 | 🟨 | `grep -c aria- src/pages/<P>.tsx` = 0 e `role=` = 0 nesses 6 (as outras 12 páginas da lista têm ≥1) | Pode estar delegado a subcomponentes — NÃO VERIFICADO por subárvore; nível de página zerado |
| VisuallyHidden | MELHORIAS_PENDENTES_EXAUSTIVAS.md:117; MELHORIAS_PENDENTES_COMPLETAS.md:167; MELHORIAS_PENDENTES_V3.md:304; MELHORIAS_PENDENTES_V5.md:246 | 🟨 | `src/components/VisuallyHidden.tsx` em unreachable.txt; 0 usos alcançáveis | Usar ou remover |
| FocusTrap para modais | MELHORIAS_PENDENTES_V3.md:187-190,327; MELHORIAS_PENDENTES_V5.md:246 | 🟨 | `src/components/FocusTrap.tsx` inalcançável (unreachable.txt); 1 uso, nenhum alcançável. Radix Dialog já faz focus-trap | Remover órfão ou usar |
| LiveRegion.tsx | MELHORIAS_PENDENTES_V8.md:198 | 🟨 | `src/components/LiveRegion.tsx` inalcançável | Montar em layout ou remover |
| ScreenReaderOnly.tsx | MELHORIAS_PENDENTES_V8.md:199 | ❌ | arquivo inexistente (find → NOFILE) | — |
| A11yAnnouncer.tsx | MELHORIAS_PENDENTES_V8.md:200 | ⚪ | Substituído por `src/components/ui/RouteAnnouncer.tsx` (alcançável, montado em components/layout/MainLayout.tsx:83) | — |
| Testes do contexto accessibility | MELHORIAS_PENDENTES_V5.md:149 | ❌ | `src/contexts/accessibility.tsx` inalcançável e sem teste | Contexto é código morto |

### UX/Componentes

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Componentes "não integrados" ainda órfãos/sem uso: ErrorState, SeverityBadge, PageHeader, StatCard, TableSkeleton, TimeAgo, Divider, DateRangePicker _(×8)_ | MELHORIAS_PENDENTES_EXAUSTIVAS.md:87-117,339; MELHORIAS_PENDENTES_COMPLETAS.md:140-167,481 | 🟨 | ErrorState/PageHeader/Divider/TimeAgo: 0 usos JSX alcançáveis (só exportados em barrel); SeverityBadge só usado em ui/EventTimeline.tsx (inalcançável); components/StatCard.tsx, TableSkeleton.tsx, DateRangePicker.tsx em unreachable.txt (páginas definem StatCard local) | Integrar ou remover |
| TourHighlight no OnboardingTour | MELHORIAS_PENDENTES.md:92; MELHORIAS_PENDENTES_EXAUSTIVAS.md:81 | 🟨 | src/components/TourHighlight.tsx inalcançável; OnboardingTour (alcançável, DashboardV2) não o importa | Remover órfão |
| Componentes não integrados removidos: PageWrapper, CardSkeleton, KeyValue, CopyButton, CountUp, ProgressRing, InfoTooltip, FilterDropdown _(×8)_ | MELHORIAS_PENDENTES_EXAUSTIVAS.md:95-117; MELHORIAS_PENDENTES_COMPLETAS.md:147-163 | ⚪ | Arquivos inexistentes (NOFILE). PageWrapper substituído por withRouteErrorBoundary | — |
| ClipGallery na RecordingsPage | MELHORIAS_PENDENTES.md:91 | ⚪ | ClipGallery não existe; RecordingsPage usa recordings/ClipCard + VideoPlayerDialog (RecordingsPage.tsx:61-62) | — |
| Hooks utilitários criados e não usados: useDebounce, useLocalStorage, useMediaQuery, useToggle, useInterval, useWindowSize, useCopyToClipboard, usePerformance, useScrollPosition, useTimeout _(×10)_ | MELHORIAS_PENDENTES_EXAUSTIVAS.md:121-144,341; MELHORIAS_PENDENTES_COMPLETAS.md:171-190,482 | 🟨 | Os 10 arquivos existem em src/hooks/ e estão em unreachable.txt; 0 chamadas em código alcançável | Remover (código morto) |
| Hooks não usados removidos: useOnClickOutside, usePrevious, useDocumentTitle (→ DynamicTitleManager), useFeatureFlags, usePermissions (→ lib/permissions) _(×5)_ | MELHORIAS_PENDENTES_EXAUSTIVAS.md:132-140; MELHORIAS_PENDENTES_COMPLETAS.md:177-186 | ⚪ | Arquivos inexistentes (NOFILE) | — |
| Hooks integrados: useSettings no SettingsPage | MELHORIAS_PENDENTES.md:70 | 🟨 | SettingsPage usa `useSettingsData` (SettingsPage.tsx:22); `src/hooks/useSettings.ts` continua no repo e inalcançável | Apagar useSettings.ts |
| Hooks integrados: useNotificationFlow (NotificationSettingsPage), useRuleActions (RulesPanel) _(×2)_ | MELHORIAS_PENDENTES.md:68-69 | ⚪ | Hooks e RulesPanel não existem; NotificationSettingsPage usa notification-settings/useNotificationConfig (linha 8); regras em AutomationRulesManager. Execução de ações de regra: NÃO VERIFICADO neste lote | — |
| Contextos: CameraContext, SettingsContext, AnalyticsContext, UserContext _(×4)_ | MELHORIAS_PENDENTES_V2.md:281-293,354 | 🟨 | Os 4 arquivos existem em src/contexts/ e estão em unreachable.txt (src/contexts/index.tsx também) | Remover ou montar |
| AlertContext | MELHORIAS_PENDENTES_V2.md:288; MELHORIAS_PENDENTES_V5.md:69 | ❌ | src/contexts/AlertContext.tsx inexistente | — |

### Performance

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| React.memo: RuleEditor, Header, PersonCard (people/), VideoPlayer, CameraCard, AlertCard, CameraGrid _(×7)_ | MELHORIAS_PENDENTES_COMPLETAS.md:301-326,489; MELHORIAS_PENDENTES_V5.md:171-177,273 | ❌ | Sem `memo(` nos arquivos (people/PersonCard.tsx, cameras/CameraCard.tsx e components/CameraCard.tsx incluídos); RuleEditor e CameraGrid são inalcançáveis | — |
| React.memo em Dashboard | MELHORIAS_PENDENTES_2024-12-23.md:229; MELHORIAS_PENDENTES_COMPLETAS.md:308; MELHORIAS_PENDENTES_V5.md:175 | 🟨 | components/Dashboard.tsx tem memo, mas está em unreachable.txt (rota usa pages/DashboardV2) | Remover órfão |
| React.memo em componentes removidos: SearchDropdown, ClipGallery, AnalysisHistoryTable, NotificationSecretsConfig, CameraWithContinuousAnalysis, ContinuousAnalysisPanel, FloorPlanMap, NotificationsPanel, AnalyticsDashboard _(×9)_ | MELHORIAS_PENDENTES_2024-12-23.md:224-237; MELHORIAS_PENDENTES_COMPLETAS.md:301-326; MELHORIAS_PENDENTES_V5.md:176 | ⚪ | NOFILE | — |
| Memoization em useCameras | MELHORIAS_PENDENTES_V5.md:181-186,274 | ❌ | src/hooks/useCameras.ts:1 importa só useState/useEffect; 0 useMemo/useCallback/useQuery | Migrar p/ React Query |
| Memoization em useRecordings | MELHORIAS_PENDENTES_V5.md:186 | ⚪ | Hook inexistente | — |
| ReactQueryDevtools | MELHORIAS_PENDENTES_V3.md:266-269 | 🟨 | @tanstack/react-query-devtools ^5.103.1 declarado, 0 imports | Montar em DEV ou remover dep |
| Compression gzip/brotli no build | MELHORIAS_PENDENTES_V8.md:51 | ⚪ | Sem plugin de compressão; Vercel comprime na borda e nginx.conf:12 tem gzip — desnecessário | — |

### Dados/Banco

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Hooks + UI para tabelas: notification_history, notification_templates, recording_configs, recording_sessions, continuous_analysis_configs, rule_violations, stream_recordings, camera_snapshots, ppe_configs ("10/10 ✅") _(×9)_ | MELHORIAS_PENDENTES.md:72-85 | ❌ | Hooks inexistentes (NOFILE); `grep -rl "'<tabela>'" src supabase/functions` (excl. types.ts) → 0 para as 9. Tabelas têm CREATE+RLS em migrations, mas 6 delas (notification_history, notification_templates, recording_sessions, continuous_analysis_configs, rule_violations, camera_snapshots) nem aparecem nas 169 tabelas de produção (_FATOS_RUNTIME.md:29-88) | Tabelas órfãs: decidir usar ou dropar; schema de prod diverge das migrations |

### Edge/Backend

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| _shared/auth.ts | MELHORIAS_PENDENTES_V3.md:180 | 🟨 | Existe, mas só 1/74 functions importa (`grep -rl "_shared/auth.ts"` → mediamtx-proxy/index.ts) | Padronizar auth nas demais |
| _shared/error-handling.ts | MELHORIAS_PENDENTES_V3.md:181 | 🟨 | Existe, 0/74 functions importam | Usar ou remover |
| deno.json por function (8) e README.md por function (8) _(×16)_ | MELHORIAS_PENDENTES_V8.md:117-120 | ❌ | `ls supabase/functions/*/deno.json` → 0; `*/README.md` → 0 (existe só supabase/functions/README.md global) | — |

### Infra/Deploy

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Arquivos de deploy fly.toml, render.yaml, railway.json, heroku.yml, Procfile, netlify.toml _(×6)_ | MELHORIAS_PENDENTES_V8.md:263,286-292 | 🟨 | Existem, mas nenhum workflow publica neles; produção é só Vercel (AGENTS.md "9 alvos declarados… nenhum workflow que publique") | Apagar alvos mortos |
| Dockerfile.dev, Dockerfile.prod, docker-compose.test.yml, docker/entrypoint.sh _(×4)_ | MELHORIAS_PENDENTES_V8.md:279-284 | ❌ | `ls` → ausentes (há só Dockerfile único e docker-compose{,.dev,.prod}.yml) | — |

### Observabilidade

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| @sentry/react / src/config/sentry.ts _(×2)_ | MELHORIAS_PENDENTES_EXAUSTIVAS.md:206; MELHORIAS_PENDENTES_COMPLETAS.md:252,422; MELHORIAS_PENDENTES_V2.md:210; MELHORIAS_PENDENTES_V3.md:159,194-197,328; MELHORIAS_PENDENTES_V5.md:114; MELHORIAS_PENDENTES_V8.md:314 | ❌ | Ausente do package.json; src/lib/sentry.ts não existe; VITE_SENTRY_DSN em .env.development sem consumidor (`grep -rn SENTRY src` → 0). Erros vão p/ errorReporter próprio (ver ✅) | Decidir se Sentry é necessário |
| src/lib/analytics.ts | MELHORIAS_PENDENTES_V8.md:213 | 🟨 | Alcançável, mas trackEvent é no-op: analytics.ts:11-13 (`// Analytics event tracked silently`) | Enviar para algum destino |
| src/lib/errorTracking.ts, hooks/useAnalytics.ts, providers/AnalyticsProvider _(×2)_ | MELHORIAS_PENDENTES_V8.md:216,218 | 🟨 | Existem, todos em unreachable.txt | — |
| performanceMonitoring | MELHORIAS_PENDENTES_V8.md:217 | 🟨 | Não existe; equivalente src/lib/perfMetrics.ts (iniciado em main.tsx) só envia se VITE_PERF_METRICS_ENDPOINT definido (perfMetrics.ts:50,67) — não consta em .env.example; senão só localStorage | Definir endpoint |
| src/lib/metrics.ts, usePageTracking, useErrorBoundary _(×3)_ | MELHORIAS_PENDENTES_V8.md:214,219-220 | ❌ | NOFILE | — |
| src/lib/telemetry.ts | MELHORIAS_PENDENTES_V8.md:215 | ⚪ | Substituído por src/lib/previewTelemetry.ts (insere em preview_telemetry_events, linha 72) — tabela vazia em prod (_FATOS_RUNTIME.md:84) | — |

### CI/CD

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Workflows que não protegem nada (só `build \|\| true` + echo ✅): cd.yml, semantic-release.yml, chromatic.yml, lighthouse.yml, bundle-size.yml, auto-merge.yml _(×6)_ | MELHORIAS_PENDENTES_EXAUSTIVAS.md:317; MELHORIAS_PENDENTES_V3.md:208; MELHORIAS_PENDENTES_V8.md:147-156 | 🟨 | cd.yml:20-25, semantic-release.yml:20-23, chromatic.yml:20-25, lighthouse.yml:20-25, bundle-size.yml:20-23 = install\|\|true, build\|\|true, continue-on-error, echo; auto-merge.yml:12-14 só echo. (Gate real de bundle existe em ci.yml:90) | Reescrever ou apagar; hoje dão ✅ falso |
| lint.yml, codeql.yml, dependency-review.yml, release.yml, preview.yml _(×5)_ | MELHORIAS_PENDENTES_V2.md:226,240-244; MELHORIAS_PENDENTES_V8.md:153 | 🟨 | lint.yml:35 continue-on-error (ESLint também comentado em ci.yml:77); codeql.yml:27,31,35 continue-on-error nos 3 passos; dependency-review.yml:12 continue-on-error; release.yml:17 `build \|\| true`; preview.yml:16 `build \|\| true` e não publica preview | Tornar bloqueantes |
| coverage.yml | MELHORIAS_PENDENTES_V8.md:155 | 🟨 | Roda cobertura, mas COVERAGE_FAIL_ON_DROP default "0" (coverage.yml:49) — nunca falha | Ativar var |
| pr-title.yml | MELHORIAS_PENDENTES_V8.md:149 | ❌ | `ls .github/workflows/pr-title.yml` → ausente (commitlint só local) | — |
| CD automatizado (GitHub Actions para deploy) | MELHORIAS_PENDENTES_EXAUSTIVAS.md:317 | 🟨 | deploy.yml/cd.yml só buildam (AGENTS.md; cd.yml:22 `build \|\| true`); deploy real é integração Vercel, que está falhando (docs/agentes/deploy-infra.md §1) | — |
| Scripts: test:e2e (cypress run) | MELHORIAS_PENDENTES_EXAUSTIVAS.md:189; MELHORIAS_PENDENTES_COMPLETAS.md:408 | 🟨 | Existe (package.json:80) mas nenhum workflow executa Cypress | — |
| Script analyze = vite-bundle-analyzer | MELHORIAS_PENDENTES_EXAUSTIVAS.md:190; MELHORIAS_PENDENTES_COMPLETAS.md:409 | 🟨 | package.json:11 chama binário de pacote ausente do package.json → quebrado. Funcional: build:analyze (package.json:13) | Apontar analyze → build:analyze |
| Scripts storybook / build-storybook _(×2)_ | MELHORIAS_PENDENTES_V8.md:92 | 🟨 | Existem, mas pacote `storybook` (CLI) ausente → falham | — |
| Script db:migrate = supabase db push | MELHORIAS_PENDENTES_V8.md:98 | 🟨 | Existe; supabase CLI não está em deps e o fluxo oficial (banco.md) é PR→merge→apply; prod registra 3 de 361 migrations (_FATOS_RUNTIME.md:13-18) | — |
| Scripts docker:up, docker:down, generate:icons, db:reset, docs _(×5)_ | MELHORIAS_PENDENTES_V8.md:95-99 | ❌ | Ausentes do package.json (verificado via json.load) | — |
| ESLint @typescript-eslint/no-unused-vars habilitado | MELHORIAS_PENDENTES_V5.md:98-104,264 | ❌ | eslint.config.js:50 `'@typescript-eslint/no-unused-vars': 'off'` | — |
| tsconfig noUnusedLocals / exactOptionalPropertyTypes _(×2)_ | MELHORIAS_PENDENTES_V8.md:33,35 | ❌ | tsconfig.json:4 exactOptionalPropertyTypes false; tsconfig.json:15 e tsconfig.strict.json:12 noUnusedLocals false | — |
| Git hooks prepare-commit-msg, post-merge, post-checkout _(×3)_ | MELHORIAS_PENDENTES_V8.md:266-270 | ❌ | `ls .husky` → commit-msg, pre-commit, pre-push | — |

### Testes

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Testes de hooks (prometidos "11/11 ✅" e "60/62"): useFaceDetection, useFaceRecognition, useZoneDetection, useAlerts, useCameras, useRules, useSettings, useNotifications, usePlateDetections _(×9)_ | MELHORIAS_PENDENTES.md:45-59; MELHORIAS_PENDENTES_V3.md:289 | ❌ | Busca por `<nome>(.*).test\|spec.ts*` em src/, tests/, cypress/ → 0 para todos; src/hooks/__tests__ só tem useFrameBuffer, useMLModels.error, useMotionMasks | Criar testes; o "100%" do doc é falso |
| Testes dos hooks utilitários: useAsync, useCopyToClipboard, useDebounce, useEventListener, useInterval, useLatest, useLocalStorage, useMediaQuery, useMounted, useOnlineStatus, usePerformance, useScrollPosition, useTimeout, useToggle, useWindowSize, useClipboard, useInfiniteScroll _(×17)_ | MELHORIAS_PENDENTES_2024-12-23.md:196-220,349; MELHORIAS_PENDENTES_V3.md:82-87 | ❌ | 0 arquivos de teste; `src/test/hooks/hooks.test.ts:1-4` só importa vitest e reimplementa a lógica ("Test pure logic equivalents") — não testa os hooks. 16 dos 17 estão em unreachable.txt (só useOnlineStatus alcançável) | Remover os 16 órfãos ou testar de verdade |
| Testes "com mocks vazios" a reimplementar: useFaceRecognitionAlerts, useImageAnalysis, useKeyboardShortcuts, useMapboxToken, useMediaMTX, useOnboardingTour, useRealtimeAlerts, useRealtimeRecognition, useStorage, useStreamFaceDetection, use-toast _(×11)_ | MELHORIAS_PENDENTES_COMPLETAS.md:217-245,484 | ❌ | Os arquivos .test foram apagados: 0 testes para esses hooks (todos existem; 10 alcançáveis). Só resta 1 `expect(true).toBe(true)` no repo (components/ui/__tests__/variant-props.test.tsx) | Criar testes reais |
| Testes de hooks removidos: useClipRecorder, useBlacklistAlerts, useDocumentTitle, useFeatureFlags, useOnClickOutside, usePermissions, usePrevious, useUpdateEffect, useAnalysisConfigs, useCameraSnapshots, useHeatmapSnapshots, useNotificationFlow, useNotificationHistory, useNotificationTemplates, usePPEConfigs, useRecordingConfigs, useRecordingSessions, useRuleActions, useRuleViolations, useStreamRecordings, useKeyPress, useRecordings _(×22)_ | MELHORIAS_PENDENTES.md:52,58; MELHORIAS_PENDENTES_2024-12-23.md:201-219; MELHORIAS_PENDENTES_COMPLETAS.md:223-248; MELHORIAS_PENDENTES_V8.md:67-68 | ⚪ | Hooks não existem mais em src/hooks (find → NOFILE) | — |
| Testes de componentes alcançáveis (prometidos "92/92 ✅"): ALPRDashboard, AlertFilters, AlertTrendsChart, AlertsByCameraChart, Breadcrumbs, CameraMap, CameraModal, ClipRecorderControls, ConfirmDialog, Divider, EmptyState, ErrorBoundary, ErrorState, EventTimeline, ExportMenu, FaceRecognitionOverlay, HighlightText, LicensePlateRecognition, LiveFaceRecognition, LoadingSpinner, NotificationBell, OnboardingTour, PageHeader, PageSkeletons, PaginationControls, ProtectedRoute, RecognitionAnalytics, ReportsPanel, RuleCard, SearchInput, SeverityBadge, SkipLink, StatsCard, StatusBadge, StatusIndicator, StreamConfigPanel, TelegramConfigPanel, TimeAgo, UserAvatar, WebcamCapture, ZoneOverlay, VideoStreamPlayer, CameraCard, AlertCard, HeatmapVisualization, MultiCameraRecognition, PersonCard, Tooltip _(×48)_ | MELHORIAS_PENDENTES_2024-12-23.md:116-192,354; MELHORIAS_PENDENTES_EXAUSTIVAS.md:28-83,338; MELHORIAS_PENDENTES_COMPLETAS.md:330-346,490; MELHORIAS_PENDENTES_V3.md:288; MELHORIAS_PENDENTES_V8.md:59-66 | ❌ | Script de busca por basename de teste → 0 para os 48 (src/components/__tests__ tem só 10 arquivos de outros componentes) | Priorizar ProtectedRoute, ErrorBoundary, VideoStreamPlayer, CameraMap |
| Testes de componentes que existem mas são código morto: CameraLayoutControls, DataTable, DateRangePicker, LoadingOverlay, NavLink, Pagination, StatCard, TableSkeleton, TourHighlight, VisuallyHidden, Dashboard, RuleEditor, CameraGrid, ErrorFallback, KeyboardShortcuts, LazyImage _(×16)_ | MELHORIAS_PENDENTES_2024-12-23.md:116-192; MELHORIAS_PENDENTES_EXAUSTIVAS.md:28-83; MELHORIAS_PENDENTES_COMPLETAS.md:330-346; MELHORIAS_PENDENTES_V5.md:175-177; MELHORIAS_PENDENTES_V8.md:59-66 | ❌ | 0 testes e os 16 arquivos estão em unreachable.txt | Remover em vez de testar |
| Testes de componentes removidos: AIAnalysisPanel, BlacklistAlertBanner, CardSkeleton, ContinuousAnalysisPanel, CopyButton, CountUp, FilterDropdown, HLSStreamGrid, InfoTooltip, KeyValue, KeyboardShortcutsHelp, LanguageSelector, MetricCard, NotificationSecretsConfig, PageWrapper, PreferencesPanel, ProgressRing, SearchBar, SoundSettingsPanel, StreamingCameraGrid, ThemeToggle, AnalysisHistoryTable, SearchDropdown, ClipGallery, CameraWithContinuousAnalysis, FloorPlanMap, AnalyticsDashboard, DevTools, InfiniteScroll, VirtualList _(×30)_ | MELHORIAS_PENDENTES_2024-12-23.md:116-192; MELHORIAS_PENDENTES_EXAUSTIVAS.md:28-83; MELHORIAS_PENDENTES_COMPLETAS.md:330-346; MELHORIAS_PENDENTES_V8.md:59-66 | ⚪ | Componentes não existem mais (find → NOFILE) | — |
| Testes de páginas (prometidos "22/22 ✅"): AlertsPage, Auth, CamerasPage, DashboardV2, FaceRecognitionPage, HeatmapPage, Index, LicensePlatePage, NotFound, NotificationSettingsPage, PPEPage, PeoplePage, RecognitionAnalyticsPage, RecognitionLogsPage, ReportsPage, SecurityPage, SettingsPage, StreamSettingsPage, TelegramSettingsPage, ZonesPage _(×20)_ | MELHORIAS_PENDENTES_V2.md:82-111,337; MELHORIAS_PENDENTES_V3.md:290 | ❌ | Só existem src/pages/AnalyticsPage.test.ts e src/pages/__tests__/RecordingsPage.clips.test.tsx; 0 para as outras 20 (Playwright smoke cobre navegação, não lógica) | — |
| Testes de libs: browserNotifications, pdfGenerator _(×2)_ | MELHORIAS_PENDENTES_V2.md:126,135; MELHORIAS_PENDENTES_V3.md:291 | ❌ | 0 testes; ambas alcançáveis (src/lib/*.ts) | — |
| Testes de libs removidas: apiError, arrayUtils, colorUtils, constants, eventEmitter, formatters, objectUtils, rateLimiter, retry, storage, stringUtils, validators, sentry.ts, lib/index.ts, utils/format _(×15)_ | MELHORIAS_PENDENTES_V2.md:121-141; MELHORIAS_PENDENTES_V5.md:153-158; MELHORIAS_PENDENTES_V3.md:91-99; MELHORIAS_PENDENTES_V8.md:69 | ⚪ | Libs não existem mais em src/lib (find → NOFILE) | — |
| Testes das 8 Edge Functions (analyze-image, analyze-license-plate, compare-faces, detect-faces, generate-face-encoding, get-mapbox-token, send-alert-notification, send-telegram) — prometido "8/8 ✅" _(×8)_ | MELHORIAS_PENDENTES_V2.md:145-158,344; MELHORIAS_PENDENTES_V5.md:125-138; MELHORIAS_PENDENTES_V3.md:293 | ❌ | Cada diretório contém só `index.ts` (`ls supabase/functions/<fn>`); _shared/__tests__ tem 6 testes de outros módulos | — |
| Testes de contextos AuthContext, ThemeProvider; diretório src/contexts/__tests__ ("6/6 ✅") _(×3)_ | MELHORIAS_PENDENTES_V5.md:142-149; MELHORIAS_PENDENTES_V2.md:297-303; MELHORIAS_PENDENTES_V3.md:294 | ❌ | `src/contexts/__tests__` inexistente; 0 testes para AuthContext/ThemeProvider (ambos alcançáveis) | Testar AuthContext (rota protegida depende dele) |
| Teste do contexto i18n | MELHORIAS_PENDENTES_V5.md:149 | ⚪ | Contexto i18n não existe mais (NOFILE) | — |
| Testes de stores (src/stores/__tests__) | MELHORIAS_PENDENTES_V2.md:304; MELHORIAS_PENDENTES_EXAUSTIVAS.md:299 | 🟨 | Existe src/stores/__tests__/appStore.test.ts, mas as 18 stores de src/stores/ estão TODAS em unreachable.txt | Teste de código morto |
| Testes de services (src/services/__tests__; api.ts, index.ts; "9/9 ✅") _(×3)_ | MELHORIAS_PENDENTES_V2.md:305; MELHORIAS_PENDENTES_V5.md:162-167; MELHORIAS_PENDENTES_V3.md:292 | ⚪ | src/services contém só README.md — não há services a testar | — |
| Type-tests de src/types: clips, continuousAnalysis, faceRecognition, rules, streaming, surveillance, zones _(×7)_ | MELHORIAS_PENDENTES_V3.md:125-141,323 | ❌ | `src/types/__tests__` inexistente | Baixo valor |
| Type-tests de types removidos: api, auth, extended, notifications _(×4)_ | MELHORIAS_PENDENTES_V3.md:131-137 | ⚪ | src/types/{api,auth,extended,notifications}.ts não existem | — |
| E2E Cypress: auth.cy, analytics.cy, face-recognition.cy, license-plate.cy, reports.cy _(×5)_ | MELHORIAS_PENDENTES_V2.md:180-187; MELHORIAS_PENDENTES_V3.md:145-151 | 🟨 | Arquivos existem em cypress/e2e/ (21 specs), mas `grep -l cypress .github/workflows/*.yml` → vazio: nenhum workflow roda Cypress (CI usa Playwright) | Rodar no CI ou apagar suíte duplicada |
| Cypress fixtures/support: support/component.ts, fixtures/example.json, users.json, alerts.json _(×4)_ | MELHORIAS_PENDENTES_V8.md:272-277 | ❌ | `ls cypress/fixtures` → só cameras.json; support/ só commands.ts, e2e.ts | — |
| Thresholds de cobertura no vitest.config.ts; metas 80% componentes / 90% hooks _(×3)_ | MELHORIAS_PENDENTES_V8.md:29; MELHORIAS_PENDENTES_2024-12-23.md:368-369 | 🟨 | vitest.config.ts sem `thresholds`; gate por baseline `coverage-baseline.json` = 8,71% linhas / 6,36% branches; coverage.yml:49 `COVERAGE_FAIL_ON_DROP` default "0" (não falha) | Cobertura real ~9% vs meta 80-90% |
| Stories Storybook de componentes existentes: Dashboard, DataTable, Divider, ErrorState, ErrorFallback, ExportMenu, HeatmapVisualization, HighlightText, KeyboardShortcuts, LoadingOverlay, MultiCameraRecognition, NavLink, OnboardingTour, PageSkeletons, PaginationControls, ProtectedRoute, RecognitionAnalytics, RuleCard, RuleEditor, SeverityBadge, StatCard, StreamConfigPanel, TableSkeleton, TelegramConfigPanel, TimeAgo, TourHighlight, UserAvatar, VideoStreamPlayer, ALPRDashboard, AlertFilters, AlertTrendsChart ("134 stories ✅") _(×31)_ | MELHORIAS_PENDENTES_V3.md:238-248,332; MELHORIAS_PENDENTES_V5.md:225-236,241; MELHORIAS_PENDENTES_V8.md:71-85 | ❌ | `find src -name "*.stories.*"` → 16 arquivos, todos de widgets/settings/cameras; 0 para os 31 nomes | — |
| Stories de componentes removidos (CopyButton, CountUp, FilterDropdown, FloorPlanMap, InfiniteScroll, InfoTooltip, KeyValue, KeyboardShortcutsHelp, NotificationsPanel, PageWrapper, PreferencesPanel, ProgressRing, RulesPanel, SearchDropdown, SoundSettingsPanel, StreamingCameraGrid, VirtualList, AIAnalysisPanel) _(×18)_ | MELHORIAS_PENDENTES_V5.md:229-234; MELHORIAS_PENDENTES_V8.md:73-85; MELHORIAS_PENDENTES_V3.md:244 | ⚪ | Componentes inexistentes | — |
| Storybook funcional (deps storybook CLI, addon-links, addon-interactions, addon-essentials) _(×4)_ | MELHORIAS_PENDENTES_V2.md:248-254; MELHORIAS_PENDENTES_V3.md:228-234; MELHORIAS_PENDENTES_V5.md:119-121; MELHORIAS_PENDENTES_V8.md:110-111 | 🟨 | package.json não tem `storybook` (CLI usado em `"storybook": "storybook dev"`), nem @storybook/addon-links / addon-interactions — mas .storybook/main.ts:5-7 os referencia; addon-essentials ^8.0.0 com react-vite ^10.6.6 (majors incompatíveis); chromatic.yml só faz `build \|\| true` | Corrigir deps ou remover Storybook |
| msw (Mock Service Worker) | MELHORIAS_PENDENTES_EXAUSTIVAS.md:203; MELHORIAS_PENDENTES_COMPLETAS.md:249,419; MELHORIAS_PENDENTES_V2.md:211; MELHORIAS_PENDENTES_V3.md:160; MELHORIAS_PENDENTES_V5.md:117 | 🟨 | msw ^3.0.5 declarado; 0 imports em src/tests (.env.test tem VITE_ENABLE_MSW sem consumidor) | Usar ou remover dep |
| @cypress/code-coverage | MELHORIAS_PENDENTES_V8.md:109 | ❌ | ausente do package.json | — |

### Outros

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| src/services/ + 9 services (alerts, cameras, auth, notifications, reports, analytics, zones, streaming, recognition) _(×10)_ | MELHORIAS_PENDENTES_EXAUSTIVAS.md:298; MELHORIAS_PENDENTES_V2.md:162-176,351 | ❌ | `ls src/services` → só README.md (V5 cita streamingService.ts:5 — já removido) | Acesso a dados segue espalhado em hooks |
| src/stores/ (state management) | MELHORIAS_PENDENTES_EXAUSTIVAS.md:299 | 🟨 | 18 stores existem e TODAS estão em unreachable.txt | Remover ou adotar |
| src/constants/ (routes, api, keys, colors, breakpoints, validation, messages, errors, features) _(×10)_ | MELHORIAS_PENDENTES_EXAUSTIVAS.md:300; MELHORIAS_PENDENTES_V8.md:294-304 | 🟨 | Os 9 arquivos existem e estão em unreachable.txt (só constants/app.ts e chartColors.ts são alcançáveis) | — |
| src/utils/ | MELHORIAS_PENDENTES_EXAUSTIVAS.md:301 | 🟨 | Só src/utils/index.ts, inalcançável | — |
| src/config/ index, env, api, routes, theme, features, supabase _(×7)_ | MELHORIAS_PENDENTES_V8.md:308-315 | 🟨 | Os 7 existem e estão em unreachable.txt (só config/models_config.ts alcançável) | — |
| Feature Flags ("✅ Feature Flags") | MELHORIAS_PENDENTES_V3.md:306; MELHORIAS_PENDENTES_V5.md:250 | 🟨 | config/features.ts e constants/features.ts inalcançáveis; useFeatureFlags inexistente; src/test/lib/featureFlags.test.ts:6 declara a própria classe dentro do teste; feature-flags.yml:20-25 só `build \|\| true` | Nenhuma flag em runtime |
| Pastas src/styles, src/assets, src/routes, src/api, src/features _(×5)_ | MELHORIAS_PENDENTES_V8.md:248-254 | ❌ | `[ -d ]` → ausentes | — |
| src/layouts/ | MELHORIAS_PENDENTES_V8.md:255 | 🟨 | 6 arquivos, todos inalcançáveis; layout real é src/components/layout/MainLayout.tsx | — |
| Tipos src/types: camera, alert, user, recording, person, vehicle, analytics, settings, notification, i18n, theme _(×11)_ | MELHORIAS_PENDENTES_V8.md:124-136 | ❌ | NOFILE (tipos vêm de integrations/supabase/types.ts) | — |
| Componentes SEO: Head.tsx, Meta.tsx _(×2)_ | MELHORIAS_PENDENTES_V8.md:235-236 | 🟨 | Existem, inalcançáveis; SEO real via PageMeta.tsx (alcançável, 70 usos) | — |
| Componentes SEO: JsonLd.tsx, StructuredData.tsx _(×2)_ | MELHORIAS_PENDENTES_V8.md:239-240 | ❌ | NOFILE | — |
| Componentes SEO: SEO.tsx, OpenGraph.tsx, TwitterCard.tsx _(×3)_ | MELHORIAS_PENDENTES_V8.md:234,237-238 | ⚪ | Cobertos por PageMeta.tsx e tags og/twitter estáticas em index.html:32-55 | — |
| src/types/supabase.ts, src/types/zone.ts _(×2)_ | MELHORIAS_PENDENTES_V8.md:128,134 | ⚪ | Equivalentes: src/integrations/supabase/types.ts e src/types/zones.ts (alcançável) | — |
| @vitejs/plugin-react, sass, webpack-bundle-analyzer, script husky, script bundle-analyze _(×5)_ | MELHORIAS_PENDENTES_V8.md:103,114-115; MELHORIAS_PENDENTES_EXAUSTIVAS.md:185; MELHORIAS_PENDENTES_V8.md:96 | ⚪ | Substituídos: plugin-react-swc, Tailwind (sem SCSS), rollup-plugin-visualizer/build:analyze; Husky v9 dispensa script | — |
| @tailwindcss/forms | MELHORIAS_PENDENTES_V8.md:113 | ❌ | ausente do package.json | — |
| Hook duplicado removido / Types extended _(×2)_ | MELHORIAS_PENDENTES_REAIS.md:21,27 | ⚪ | NÃO VERIFICADO: o doc não diz qual hook; src/types/extended.ts não existe mais | — |
| console.* residual em src/main.tsx (doc: 11) | MELHORIAS_PENDENTES_V8.md:26 | 🟨 | Restam 3 (main.tsx:21,48 incondicionais; :61 só DEV), com eslint-disable na linha 1. Global: 11 console.* em 8 arquivos de produção | — |
| Metas globais "console.log = 0" e "any = 0" _(×2)_ | MELHORIAS_PENDENTES_2024-12-23.md:366-367 | 🟨 | 11 console.* em src prod; 23 `any` explícitos em 17 arquivos (10 alcançáveis, ex.: cameras/AddCameraDialog.tsx = 3) — todos fora das listas dos docs | — |

Módulos sem itens neste lote (os docs não planejam nada de negócio para eles): Câmeras, Alertas, Notificações, Facial/Biometria, ALPR, EPI, Zonas, Regras/Automação, Gravações/Evidências, Analytics/Relatórios, IA/ML, LGPD, API/SDK/Webhooks, Integrações externas, Agente/Workers.

## Itens ✅ (compacto)

- ✅ ProtectedRoute nas rotas — App.tsx:18,302 [MELHORIAS_PENDENTES.md:29]
- ✅ Modelos ML via CDN — config/models_config.ts + useFaceAPI.ts:62-77; CSP index.html:7 libera cdn.jsdelivr.net [MELHORIAS_PENDENTES.md:31; MELHORIAS_PENDENTES_REAIS.md:89-100,256]
- ✅ Hooks integrados useFaceAPI→FaceRecognitionPage, useFaceRecognitionAlerts→AlertsPage, useMediaMTX→StreamSettingsPage (×3) — uso JSX/chamada em páginas alcançáveis [MELHORIAS_PENDENTES.md:65-67]
- ✅ Hook p/ heatmap_snapshots — useHeatmap.tsx:218 (tabela vazia em prod, _FATOS_RUNTIME.md:76) [MELHORIAS_PENDENTES.md:85]
- ✅ CONTRIBUTING.md, SECURITY.md (raiz) (×2) — ls [MELHORIAS_PENDENTES.md:98-99]
- ✅ console.log removido nos arquivos listados (57 arquivos únicos, incl. removidos) (×57) — contagem regex console.(log|warn|error|info|debug)( = 0 em cada [MELHORIAS_PENDENTES_2024-12-23.md:27-63; MELHORIAS_PENDENTES_COMPLETAS.md:32-87; MELHORIAS_PENDENTES_EXAUSTIVAS.md:282-288; MELHORIAS_PENDENTES_V2.md:36-56; MELHORIAS_PENDENTES_V3.md:40-58; MELHORIAS_PENDENTES_V5.md:35-56]
- ✅ Tipos any corrigidos nos arquivos listados (47 arquivos únicos) (×47) — contagem `: any|as any|any[]` = 0 [MELHORIAS_PENDENTES_2024-12-23.md:67-92; MELHORIAS_PENDENTES_COMPLETAS.md:91-136; MELHORIAS_PENDENTES_EXAUSTIVAS.md:269-278; MELHORIAS_PENDENTES_V2.md:60-78; MELHORIAS_PENDENTES_V3.md:62-78; MELHORIAS_PENDENTES_V5.md:60-82]
- ✅ TODO/FIXME resolvidos nos arquivos listados (14) e no total (×14) — `grep -rnE "\b(TODO|FIXME)\b" src` (prod) → 0 [MELHORIAS_PENDENTES_2024-12-23.md:253-258; MELHORIAS_PENDENTES_COMPLETAS.md:350-366]
- ✅ React.memo em MultiCameraRecognition, VideoStreamPlayer, StreamConfigPanel, HeatmapVisualization, ZoneEditor, Sidebar (×6) — `memo(` presente, arquivos alcançáveis [MELHORIAS_PENDENTES_2024-12-23.md:224-237; MELHORIAS_PENDENTES_COMPLETAS.md:301-326]
- ✅ Meta "componentes com memo 10+" — MELHORIAS_PENDENTES_2024-12-23.md:371 — 65 arquivos em src/components com memo( (`grep -rlE "\bmemo\(" src/components | wc -l`)
- ✅ JSDoc em useFaceRecognition, useSettings, useNotifications, useZoneDetection, usePPEDetection, useMLModels (×6) — bloco /** de módulo presente [MELHORIAS_PENDENTES_2024-12-23.md:262-273]
- ✅ Estrutura E2E (cypress/ + tests/e2e Playwright) e meta 20+ E2E (×2) — cypress/e2e 21 specs; tests/e2e 30 specs; ci.yml:129 e e2e-playwright.yml:140 rodam Playwright [MELHORIAS_PENDENTES_2024-12-23.md:96-110,344,370; MELHORIAS_PENDENTES_REAIS.md:185; MELHORIAS_PENDENTES_V3.md:295; MELHORIAS_PENDENTES_V5.md:242]
- ✅ Vitest instalado + scripts test/test:coverage (×2) — package.json vitest ^5.1.0; test.yml:42 [MELHORIAS_PENDENTES_REAIS.md:175-186,207-214]
- ✅ Libs usadas: logger (47 importadores), dateUtils, alertSounds, browserNotifications, exportUtils, pdfGenerator, utils (×7) — arquivos alcançáveis com importadores [MELHORIAS_PENDENTES_2024-12-23.md:296-297; MELHORIAS_PENDENTES_EXAUSTIVAS.md:152-174; MELHORIAS_PENDENTES_COMPLETAS.md:196-213]
- ✅ Libs não usadas removidas: apiError, arrayUtils, colorUtils, constants, eventEmitter, formatters, index, objectUtils, rateLimiter, retry, storage, stringUtils, validators (×13) — NOFILE — resolvido pela ação "integrar ou remover" [MELHORIAS_PENDENTES_2024-12-23.md:294-307; MELHORIAS_PENDENTES_EXAUSTIVAS.md:156-174; MELHORIAS_PENDENTES_COMPLETAS.md:200-213]
- ✅ Componentes integrados: EmptyState, LoadingSpinner (SplashScreen), StatusBadge, Breadcrumbs, ConfirmDialog, NotificationBell, UserAvatar (×7) — usos em arquivos alcançáveis (Header.tsx, App.tsx:16, ZonesPage…) [MELHORIAS_PENDENTES_EXAUSTIVAS.md:95-116; MELHORIAS_PENDENTES_COMPLETAS.md:144-166]
- ✅ Hooks usados: useOnlineStatus (Header), usePlateDetections (3), useMapboxToken (CameraMap) (×3) — [MELHORIAS_PENDENTES_EXAUSTIVAS.md:138; MELHORIAS_PENDENTES_COMPLETAS.md:184,191-192]
- ✅ Testes reais de libs: alertSounds, dateUtils, exportUtils, logger, utils(cn), date (×6) — src/test/lib/*.test.ts importam @/lib/* [MELHORIAS_PENDENTES_V2.md:123-140; MELHORIAS_PENDENTES_V3.md:95-96]
- ✅ Testes de páginas AnalyticsPage, RecordingsPage (×2) — src/pages/AnalyticsPage.test.ts; pages/__tests__/RecordingsPage.clips.test.tsx [MELHORIAS_PENDENTES_V2.md:91,106]
- ✅ Validação nas 8 Edge Functions (×8) — validateInput em analyze-image:25, analyze-license-plate:24, compare-faces:117, detect-faces:113, generate-face-encoding:24, send-alert-notification:28, send-telegram:28; get-mapbox-token é GET sem corpo + rate-limit:24 [MELHORIAS_PENDENTES_COMPLETAS.md:249-262,477]
- ✅ CORS em Edge Functions (_shared/cors.ts) — 32/74 functions [MELHORIAS_PENDENTES_EXAUSTIVAS.md:309; MELHORIAS_PENDENTES_V3.md:179]
- ✅ _shared/rateLimiter.ts e _shared/logger.ts (×2) — 33/74 e 22/74 functions [MELHORIAS_PENDENTES_V3.md:182-183]
- ✅ a11y: id="main-content", lang="pt-BR", skip link (×3) — components/layout/MainLayout.tsx:45-62; index.html:2 [MELHORIAS_PENDENTES_COMPLETAS.md:295-296; MELHORIAS_PENDENTES_V3.md:304]
- ✅ aria-labels em DashboardV2, AlertsPage, CamerasPage, ZonesPage, HeatmapPage, AnalyticsPage, PeoplePage, SecurityPage, RecordingsPage, StreamSettingsPage, Auth, LicensePlatePage (×12) — grep -c aria- ≥1 [MELHORIAS_PENDENTES_COMPLETAS.md:272-289]
- ✅ ErrorBoundary por página (12) (×12) — withRouteErrorBoundary em App.tsx:242,250,325,410,418,463,472,482,492,524,540,549 [MELHORIAS_PENDENTES_COMPLETAS.md:426-441]
- ✅ ErrorBoundary global + StrictMode (×2) — App.tsx:177; main.tsx:72-74 [MELHORIAS_PENDENTES_V8.md:27-28; MELHORIAS_PENDENTES_V5.md:251]
- ✅ React.lazy/Suspense — App.tsx:1, 79× lazy(), Suspense App.tsx:201 [MELHORIAS_PENDENTES_EXAUSTIVAS.md:243-265; MELHORIAS_PENDENTES_V2.md:258-265; MELHORIAS_PENDENTES_V3.md:103-109; MELHORIAS_PENDENTES_V5.md:240]
- ✅ CSP — <meta> CSP index.html:5-8 [MELHORIAS_PENDENTES_2024-12-23.md:323]
- ✅ TypeScript strict / noImplicitAny / strictNullChecks / noUnusedParameters / noFallthroughCasesInSwitch / forceConsistentCasing (×6) — tsconfig.json:5,12,24-26; tsconfig.strict.json:13 (gate do CI) [MELHORIAS_PENDENTES_V5.md:86-94; MELHORIAS_PENDENTES_V8.md:31-38]
- ✅ ESLint no-console, no-debugger, prefer-const, eqeqeq (×4) — eslint.config.js:44-47 (ESLint não bloqueia no CI; bloqueia no pre-commit) [MELHORIAS_PENDENTES_V8.md:40-45]
- ✅ vite minify (default) + manualChunks (×2) — vite.config.ts:102,118 [MELHORIAS_PENDENTES_V8.md:49-50]
- ✅ Dependências TF.js (tfjs, coco-ssd, pose-detection) e face-api.js usadas de fato (×4) — package.json + useMLModels.ts / useFaceAPI.ts alcançáveis [MELHORIAS_PENDENTES_REAIS.md:53-83,252]
- ✅ Deps qualidade: husky, lint-staged, @testing-library/user-event (6 arquivos), cypress, jsdom, prettier, @commitlint/cli+config, @playwright/test, source-map-explorer, @storybook/react-vite, @storybook/addon-a11y (×12) — package.json [MELHORIAS_PENDENTES_EXAUSTIVAS.md:204-205; MELHORIAS_PENDENTES_V2.md:212-213; MELHORIAS_PENDENTES_V8.md:104-116]
- ✅ .env fora do repo + .gitignore (×2) — git ls-files não lista .env; .gitignore:18-20 [MELHORIAS_PENDENTES_REAIS.md:13,25,35-49]
- ✅ Providers no App.tsx, Service Worker registrado, Migration PPE+Heatmap (×3) — App.tsx:177-200; main.tsx:14-16 (push-only); supabase/migrations/20251220_ppe_heatmap_tables.sql [MELHORIAS_PENDENTES_REAIS.md:14-16; MELHORIAS_PENDENTES_V3.md:299]
- ✅ useMLModels/useFaceAPI/usePPEDetection com código real; useFaceDetection consolidado (×4) — imports tfjs/face-api; usePPEDetection.ts:236,328 (ppe_zones/ppe_violations) [MELHORIAS_PENDENTES_REAIS.md:17-19,26]
- ✅ useHeatmap integrado (HeatmapVisualization, HeatmapPage) e useMLModels integrado (VideoStreamPlayer) (×2) — HeatmapVisualization.tsx:44; VideoStreamPlayer.tsx:212 [MELHORIAS_PENDENTES_REAIS.md:136-159,259-260]
- ✅ Página PPE + rota + menu — App.tsx:72,537; sidebar/config/categories.ts e bottomNavData.ts:89 [MELHORIAS_PENDENTES_REAIS.md:161-169,264]
- ✅ Assets: /public/sounds (4 mp3 reais), /public/icons (8 PNG 72–512 + maskable), favicon.svg, browserconfig.xml, humans.txt, _redirects, manifest.json (×16) — `file` → PNG/MPEG válidos; manifest.json lista os 8 [MELHORIAS_PENDENTES_REAIS.md:104-130,257-258; MELHORIAS_PENDENTES_V5.md:209-213; MELHORIAS_PENDENTES_V8.md:178-193; MELHORIAS_PENDENTES_V3.md:298]
- ✅ README, Dockerfile+nginx, GitHub Actions CI, docker-compose.yml (app+mediamtx+redis), docker-compose.dev/prod, .dockerignore, Makefile, .env.local.example, .env.production.example, .env.example (×11) — ls [MELHORIAS_PENDENTES_REAIS.md:13,20-23,218-221; MELHORIAS_PENDENTES_EXAUSTIVAS.md:236-239; MELHORIAS_PENDENTES_V2.md:223; MELHORIAS_PENDENTES_V3.md:212-215; MELHORIAS_PENDENTES_V5.md:249]
- ✅ Configs DevOps: .husky/pre-commit, commit-msg, pre-push, cypress.config.ts, playwright.config.ts, .nvmrc (22), .node-version (22), commitlint.config.js, Husky+lint-staged+commitlint (×9) — ls; .nvmrc=22 (AGENTS.md ainda diz 20.10.0 — doc desatualizado) [MELHORIAS_PENDENTES_COMPLETAS.md:391-397; MELHORIAS_PENDENTES_V5.md:201-205; MELHORIAS_PENDENTES_V3.md:301]
- ✅ Configs raiz: tailwind.config.ts, .gitattributes, .npmrc, turbo.json, vercel.json, renovate.json (×6) — ls [MELHORIAS_PENDENTES_V8.md:259-264; MELHORIAS_PENDENTES_V2.md:224]
- ✅ GitHub: .github/SECURITY.md, CONTRIBUTING.md, CODE_OF_CONDUCT.md (x2), FUNDING.yml, labeler.yml, release.yml, semantic.yml, ISSUE_TEMPLATE/config.yml, templates issue/PR, dependabot (×11) — ls .github [MELHORIAS_PENDENTES_EXAUSTIVAS.md:307,318; MELHORIAS_PENDENTES_V2.md:227-228; MELHORIAS_PENDENTES_V5.md:196-221; MELHORIAS_PENDENTES_V8.md:160-163; MELHORIAS_PENDENTES_V3.md:302]
- ✅ Workflows reais: test.yml (vitest bloqueante), security.yml (npm audit high), stale.yml, labeler.yml, e2e (e2e-playwright.yml), "8/10 workflows" (×6) — test.yml:42; security.yml:30; e2e-playwright.yml:140 [MELHORIAS_PENDENTES_V2.md:239,241; MELHORIAS_PENDENTES_V3.md:207,296; MELHORIAS_PENDENTES_V5.md:243; MELHORIAS_PENDENTES_V8.md:148,153; MELHORIAS_PENDENTES_EXAUSTIVAS.md:316]
- ✅ Documentação (27 docs): ENV_VARIABLES, AUTHENTICATION, MONITORING, BACKUP, READMEs de components/hooks/pages/lib/functions, TESTING, SECURITY, CONTRIBUTING, CHANGELOG, TROUBLESHOOTING, PERFORMANCE, ACCESSIBILITY, EDGE_FUNCTIONS, TYPES, DEVELOPMENT, docs/README, FAQ, MIGRATION, EDGE-FUNCTIONS, CI-CD, DOCKER, STORYBOOK, API.md… (×27) — ls [MELHORIAS_PENDENTES_EXAUSTIVAS.md:212-226; MELHORIAS_PENDENTES_COMPLETAS.md:370-383; MELHORIAS_PENDENTES_V3.md:259-262; MELHORIAS_PENDENTES_V8.md:165-174; MELHORIAS_PENDENTES_REAIS.md:225-227,268; MELHORIAS_PENDENTES_V3.md:303; MELHORIAS_PENDENTES_V5.md:244]
- ✅ Scripts package.json: prepare, lint:fix, format, typecheck, precommit, test:watch, format:check, type-check, cypress, cypress:open, cypress:run, e2e, docker:build, db:seed, clean, validate (×16) — json.load(package.json) [MELHORIAS_PENDENTES_EXAUSTIVAS.md:182-191; MELHORIAS_PENDENTES_COMPLETAS.md:403-409; MELHORIAS_PENDENTES_V8.md:87-99]
- ✅ SEO: title/description corretos, sitemap.xml, robots.txt, PageMeta (×4) — index.html:20-23; public/sitemap.xml, robots.txt [MELHORIAS_PENDENTES_V2.md:269-277; MELHORIAS_PENDENTES_V3.md:297; MELHORIAS_PENDENTES_V5.md:247]
- ✅ Contextos NotificationContext e ThemeContext (×2) — alcançáveis [MELHORIAS_PENDENTES_V2.md:287,292]
- ✅ Monitoramento de erros (in-house) — ErrorBoundary.tsx:43 → lib/errorReporter.ts:102 insere em query_telemetry (24 linhas em prod, _FATOS_RUNTIME.md:44) [MELHORIAS_PENDENTES_V3.md:194-197]
- ✅ Offline detection, Loading/Empty states, Docker completo (×3) — OfflineIndicator.tsx alcançável; useOnlineStatus em Header; skeletons [MELHORIAS_PENDENTES_V5.md:249,252-253]
- ✅ src/lib/offlineStorage.ts — IndexedDB (linha 29), usado por useOfflineSync (alcançável) [MELHORIAS_PENDENTES_V8.md:225]
- ✅ Tipos ambientes env.d.ts, global.d.ts, vite-env.d.ts (×3) — src/types/*.d.ts [MELHORIAS_PENDENTES_V8.md:137-139]
- ✅ docker-compose.dev.yml — ls [MELHORIAS_PENDENTES_V3.md:212-215]

## Achado lateral (fora dos backlogs, relevante)

- `src/hooks/useCameras.ts:49,125` e `src/hooks/useAlerts.ts:64,179`: ao logar, se o usuário não enxerga nenhuma câmera/alerta, o front **insere `mockCameras`/`mockAlerts` (src/data/mockData.ts) no banco de produção** ("Câmeras inicializadas com sucesso"). Dado falso entrando em prod — afeta qualquer item de teste/memo/JSDoc desses hooks citado acima.
- `.nvmrc` = 22 (AGENTS.md ainda afirma 20.10.0 — doc de regras desatualizado).
