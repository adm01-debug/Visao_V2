# Lote C — Relatórios que afirmam entrega × código no HEAD `36b1dba`

Auditoria somente leitura, 2026-11-28. Critério estrito do `BRIEF.md`: ✅ só quando o código existe, é alcançável a partir de `src/main.tsx` (`reachable.txt`) e chama backend real. **Nenhum teste, build ou Storybook foi executado** (`node_modules` ausente); banco de produção inacessível nesta sessão: runtime citado de `docs/estado/_FATOS_RUNTIME.md` (2026-08-16) e `docs/estado/0x-*.md`.

## 1. Cabeçalho

**Docs lidos por inteiro (33 arquivos, 5.016 linhas)** — sigla usada nas fontes `SIGLA:linha`:

| Doc | Sigla | Linhas |
|---|---|---|
| `docs/MELHORIAS_IMPLEMENTADAS.md` | MI | 101 |
| `docs/MELHORIAS_IMPLEMENTADAS_2026-01-15.md` | MI15 | 166 |
| `docs/MELHORIAS_IMPLEMENTADAS_FINAL.md` | MIF | 94 |
| `docs/MELHORIAS_IMPLEMENTADAS_V6.md` | V6 | 183 |
| `docs/MELHORIAS_CONCLUIDAS.md` | MCC | 72 |
| `docs/MELHORIAS_COMPLETAS.md` | MC | 127 |
| `docs/MELHORIAS_V3_COMPLETAS.md` | V3 | 158 |
| `docs/MELHORIAS_SESSAO_2026-01-09.md` | S09 | 107 |
| `docs/MELHORIAS_SESSAO_2026-01-10.md` | S10 | 106 |
| `docs/IMPLEMENTACAO_FINAL.md` | IF | 212 |
| `docs/RELATORIO_100_PORCENTO_2026-01-15.md` | R100 | 204 |
| `docs/RELATORIO_CONSOLIDADO_QA_PhD.md` | QP | 249 |
| `docs/RELATORIO_FINAL_V15.md` | V15 | 238 |
| `docs/RELATORIO_FINAL_V17_COMPLETO.md` | V17 | 145 |
| `docs/RELATORIO_FINAL_V18_101_MELHORIAS.md` | V18 | 181 |
| `docs/RELATORIO_FINAL_V2_2026-01-11.md` | V2 | 209 |
| `docs/RELATORIO_FINAL_V4.md` | V4 | 94 |
| `docs/RELATORIO_QA_EXAUSTIVO.md` | QE | 156 |
| `docs/RELATORIO_QA_TURBO_FINAL.md` | QT | 173 |
| `docs/V10_CONCLUSAO.md` | V10 | 61 |
| `docs/V19_IMPLEMENTATION_COMPLETE.md` | V19C | 87 |
| `docs/V19_PROGRESS.md` | V19P | 149 |
| `docs/V20_COMPLETE.md` | V20C | 74 |
| `docs/V20_IMPLEMENTATION.md` | V20I | 69 |
| `docs/V21_COMPLETE.md` | V21 | 40 |
| `docs/V24_COMPLETE.md` | V24 | 38 |
| `docs/CHANGELOG.md` | DCH | 66 |
| `docs/CHANGELOG_V11.md` | C11 | 170 |
| `docs/CHANGELOG_V15.md` | C15 | 60 |
| `docs/TESTE_EXAUSTIVO_FUNCIONALIDADES_2026-01-15.md` | TE | 264 |
| `docs/AUDITORIA_V9_FINAL.md` | A9 | 198 |
| `docs/AUDITORIA_ENTERPRISE_DETALHADA.md` | AE | 97 |
| `CHANGELOG.md (raiz)` | CHANGELOG.md | 668 |

**Totais (itens deduplicados no lote; linha agregada conta N itens, indicado por "×N"):** extraídos **1043** · ✅ **339** · 🟨 **171** · ❌ **477** · ⚪ **56**

Leitura do número: dos itens que os relatórios dão como "implementado/100%", só ~33% passam no critério estrito, e a maior parte desses ✅ é arquivo de config/doc existente — não funcionalidade de produto. Os ❌/⚪ concentram-se em testes, stories, services, integrações e utilitários que **foram criados e depois apagados** (muitos em commits genéricos "Changes" de 2026-01-13/14, dias depois do relatório que os declarava prontos).

Método: script de checagem por nome/caminho (`find` por basename/stem + `grep "export (function|const) Nome"`), cruzado com `reachable.txt`/`unreachable.txt`; `git log --diff-filter=D` para datar remoções; `grep -rlE "<Nome(\s|/|>|$)"` para provar renderização. Barrel não conta como uso.

**Regra de ⚪:** só quando o arquivo foi removido em commit de limpeza com motivo explícito (`c171dbb33` "Pruned unused component dirs", `49449938c` "Clean up unused components", `ab7401526` "Removida dependência de serviços mortos", `c584688f2` "remove i18n locale es-ES") **e** a função de negócio não se perdeu, ou quando a métrica do doc é obsoleta. Remoção em commit "Changes" sem motivo = ❌.

## 2. Itens não-✅ (por módulo)

### Câmeras

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Detecção de Movimento "Implementado" | AE:31 | ❌ | Evidência citada é só a constante `MOTION_DETECTION` em `src/constants/features.ts:5` e `src/config/features.ts:4`, ambos em `unreachable.txt`; `grep -rliE "motionDetect\|detectMotion\|frameDiff\|pixelDiff" src` → 0 | Detector de movimento (máscaras existem, detector não) |
| Mapa de dispositivos: `useMap.ts` | AE:29 | 🟨 | `src/components/CameraMap.tsx` alcançável; `src/hooks/useMap.ts` em `unreachable.txt` | Hook citado é morto |
| CRUD de câmeras "100%" sem mock | R100:148-154; TE:44-55 | 🟨 | `src/hooks/useCameras.ts:5,39-60,125` importa `mockCameras` e faz `fetchCameras().then(() => seedCameras())` a cada montagem: insere câmeras fictícias no Postgres de produção para usuário sem câmeras. Idem `src/hooks/useAlerts.ts:5,64,179` (alertas fictícios). Já apontado em `docs/estado/02-LOGICA.md:106-107` e ainda presente no HEAD | Remover seed de mock dos hooks de produção |
| PTZ: credencial só via vault | (regra AGENTS.md; achado incidental) | 🟨 | `src/components/cameras/AddCameraDialog.tsx:905` grava `password_encrypted: values.ptzConfig.password` (texto puro) em `camera_ptz_config`; edges usam como texto: `supabase/functions/camera-ptz-control/index.ts:114`, `camera-io-control/index.ts:171`, `ptz-presets-import/index.ts:173` | Senha PTZ via `camera-credentials-vault` |

### Streaming/MediaMTX

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| `HLSStreamGrid.tsx`, `CameraWithContinuousAnalysis.tsx` (console→logger, any→tipos) ×2 | V6:13,28; V3:26,39; A9:28,42 | ⚪ | `HLSStreamGrid` removido em `c171dbb33`; `CameraWithContinuousAnalysis` inexistente (0 hits) | — |
| `resolve-camera-url` fallback v1 corrigido | CHANGELOG.md:29-32 | 🟨 | Fix presente (`supabase/functions/resolve-camera-url/index.ts:120-122` usa `_camera_id`/`_key`), mas a edge tem 0 chamadores (`edge_callers.txt`; `src/hooks/useCameraStreamUrl.ts:3,8` proíbe o browser; `grep -rn resolve-camera-url agent workers` → 0) | Edge sem consumidor — o fix não muda comportamento observável |

### Notificações

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Telegram/WhatsApp/E-mail entregam alerta | AE:49; C11:49-52; TE:156 | 🟨 | Código real (`supabase/functions/send-alert-notification/index.ts:215-235`; `send-telegram`). Produção: `cron_watchdog_escalations` 7.184 linhas 100% `telegram_not_configured`; `maintenance_dispatch_runs` 100% `no_channels_configured` (`docs/estado/06-INTEGRACOES.md:99-100`) | Configurar `TELEGRAM_BOT_TOKEN/CHAT_ID`, `RESEND_API_KEY`, `WHATSAPP_*` como secrets da edge |
| `TelegramConfig.tsx` | AE:49 | 🟨 | Em `unreachable.txt`; a página `/telegram-settings` usa `src/components/telegram/useTelegramConfig.ts` | Evidência citada é morta |

### Facial/Biometria

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| `FaceBlacklistManager.tsx` + aba "Listas" em FaceRecognitionPage | MI15:52-58,94,109 | ⚪ | Arquivo inexistente (0 hits); página tem só abas `webcam`/`multicam` (`src/pages/FaceRecognitionPage.tsx:39`). Classificação whitelist/blacklist/VIP vive em `src/components/people/PersonFormDialog.tsx:41,60` (`/people`) e `src/components/security/SecurityListsPanel.tsx` (alcançáveis) | Nada, se `/people` for a UI oficial; a aba prometida não existe |
| `useFaceRecognition.ts` (hook de faces com realtime e alertas de blacklist) | MI15:70,96; AE:37 | 🟨 | Existe (284 linhas) mas está em `unreachable.txt`; `grep -rn "from '@/hooks/useFaceRecognition'" src` → 0 importadores. A auditoria enterprise cita-o como evidência de "Implementado" (AE:37) | Código morto; a evidência citada pela AE não roda |
| `FaceUploader.tsx` (upload rápido, drag&drop, captura por câmera, preview) | R100:52-57,70,178 | ⚪ | Removido em `c171dbb33` ("Pruned unused component dirs"). Upload de foto existe em `PersonFormDialog.tsx:112` (`storage.validateFile`) e captura por webcam em `src/components/WebcamCapture.tsx` (alcançável) | Drag&drop dedicado não existe |

### ALPR

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| `VehicleAlertBanner.tsx` (alerta visual+som de veículo, realtime) | MI15:77-82,98 | ⚪ | Removido em `c171dbb33` (2026-03-23 "Pruned unused component dirs") — nunca foi montado. Alerta de blacklist hoje é toast em `src/hooks/usePlateDetections.ts:162-164` + insert em `alerts` (`:178`) | Banner/som dedicado não existe; alerta ALPR é só toast |
| `useVehicles.ts` (hook ALPR com realtime e CRUD) | MI15:69-73,95 | ⚪ | Removido em `9be293d3a` (2026-04-05); substituído por `src/components/license-plate/useLicensePlateData.ts:62-155` (`registered_plates`/`plate_detections`). Tabela `vehicles` = 0 linhas (`docs/estado/_FATOS_RUNTIME.md:89`) | Tabela `vehicles` órfã |
| ALPR "Timeline visual" de detecções/gravações | R100:31-37,107,137,175 | ❌ | `RecordingsTimeline.tsx` nunca existiu no HEAD (`find src -name "RecordingsTimeline*"` → 0); `grep -il timeline src/pages/RecordingsPage.tsx src/pages/SyncPlaybackPage.tsx` → 0 | Timeline com zoom/playback/marcadores |

### Regras/Automação

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Regras de automação executam ações (Webhooks, Telegram) por gatilho | AE:48; TE:154 | 🟨 | UI `/automation-rules` alcançável, mas `process-automation-rules` só é invocada por `supabase/functions/replay-rule-execution/index.ts:142` (replay manual); 0 chamadores em `src/`, 0 em migrations/cron (`edge_callers.txt`). `rule_executions` = 0 linhas com `rules` = 8 (`docs/estado/03-BACKEND-EDGE.md:194`; `_FATOS_RUNTIME.md:83`) | Gatilho real (cron/trigger/evento) que chame o motor de regras |

### Analytics/Relatórios

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| `AnalyticsComparison.tsx` — comparação entre períodos integrada em AnalyticsPage | R100:45-50,68,128,176 | ❌ | Removido em `af9c5dd4f` (2026-04-05); `grep -in "compar" src/pages/AnalyticsPage.tsx` → 0 | Comparação de períodos |
| `RealTimeStats.tsx` — estatísticas ao vivo com subscriptions realtime | R100:48-49,69,129,177 | ❌ | Removido em `af9c5dd4f`; `grep -n "channel(" src/pages/AnalyticsPage.tsx` → 0 | Analytics em tempo real |
| `streamingService.ts`, `alertsService`…`zonesService`, `mlService`, `ocrService`, `pdfService`, `excelService`, `imageService`, `cacheService` (16 services) ×16 | IF:85-98,190; QT:38-51; V6:24; V20C:49-51; QP:122 | ⚪ | `ls src/services` → só `README.md`; removidos em `ab7401526 "Removida dependência de serviços mortos"` / `928de7ac5` | — |

### Auth/RBAC/Multi-tenant/Segurança

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| OAuth Google | R100:24-29,95,173; MI15:156 | 🟨 | `src/components/OAuthButtons.tsx:45` chama `lovable.auth.signInWithOAuth('google')` de `src/integrations/lovable/index.ts:3,14` (`@lovable.dev/cloud-auth-js`, arquivo auto-gerado do Lovable). Projeto saiu do Lovable em 2026-07-31 (AGENTS.md); `docs/estado/06-INTEGRACOES.md:136` = 🟨 "sem evidência de uso" | Provar que o broker Lovable ainda emite sessão para `pmzxbffnbenkmzpnbehb` ou migrar para `supabase.auth.signInWithOAuth`. NÃO VERIFICADO em runtime |
| OAuth GitHub | R100:26,96,173,191 | ❌ | `src/integrations/lovable/index.ts:14` aceita só `'google' \| 'apple'`; `grep -rn "github" src/components/OAuthButtons.tsx` → 0 | Provedor GitHub inteiro |
| `PasswordRecovery.tsx` (componente reutilizável) | MI15:60-65,97 | ⚪ | Removido em `c171dbb33`; fluxo vive inline em `src/pages/Auth.tsx:45,155-161,302-341` + rota `/reset-password` (`src/App.tsx:116,223`) | — |
| Multi-tenancy "isolamento total de dados entre empresas/unidades (Workspaces)" | AE:71 | 🟨 | Isolamento real é por `user_id`, não por workspace. Até 2026-11-27 policies `USING (true)` anulavam o isolamento (CHANGELOG.md:107-123); correção em `supabase/migrations/20261127103000_close_open_rls_policies.sql`. `event_alerts` segue sem policy de dono (CHANGELOG.md:125). `organizations` só serve à rede colaborativa (`docs/estado/01-FRONTEND.md:92`) | Aplicar/provar a migration em produção (NÃO VERIFICADO: `schema_migrations` tem 3 linhas — `_FATOS_RUNTIME.md:14-18`); policy de dono para `event_alerts`; conceito de workspace |
| Segurança V11: Session Manager, Token Blacklist, CSRF Protection, CSP Builder ×4 | C11:61-66 | ❌ | `grep -rliE "SessionManager\|TokenBlacklist\|csrf\|CSPBuilder\|buildCSP" src` → 0 |  — (Supabase Auth cobre sessão; demais inexistentes) |
| Password Policy Validator | C11:64 | 🟨 | Só em `src/components/SecuritySettings.tsx` e `src/constants/validation.ts`, ambos fora de `reachable.txt` | Não roda no cadastro |
| `ipWhitelist` (CIDR, logging, masking) e `rateLimit` client-side "EXCELENTE" | QP:103-104; QT:130 | 🟨 | `src/middleware/ipWhitelist.ts` e `src/middleware/rateLimit.ts` em `unreachable.txt` (0/6 de `src/middleware` alcançáveis); `ipWhitelist.ts:155` faz `fetch('/api/check-ip')`, rota que não existe (edge `check-ip` tem 0 chamadores — `edge_callers.txt`) | Código morto; edge `check-ip` sem chamador |
| `encryptionService` AES-GCM 256 | QP:102,165 | ❌ | `src/services/` só tem `README.md`; `git log --diff-filter=D -- src/services/alertsService.ts` → `ab7401526 "Removida dependência de serviços mortos"`; `grep -rli encryptionService src` → 0 | — |
| Dependências de segurança dompurify + sanitize-html em uso (XSS Sanitization) | V3:66-70; A9:65-69; C11:67 | 🟨 | Instaladas em `package.json` (^3.4.17 / ^2.18.2), mas `grep -rn "DOMPurify" src` → 0; `src/lib/sanitization.ts` (regex própria) está em `unreachable.txt` | Nenhum caminho de produção sanitiza com as libs |

### LGPD

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Exclusão de conta ponta a ponta (card em `/profile` → edge `delete-my-account` → RPC → purge de Storage) | CHANGELOG.md:232-262,311-334 | 🟨 | Front e edge no repo: `src/pages/ProfilePage.tsx:24,319`, `src/components/security/AccountDeletionCard.tsx:54`, `supabase/functions/delete-my-account/index.ts` (4 refs a `collectAllUserStorage`/`removeUserStoragePaths`), `_shared/storagePurge.ts`. O próprio CHANGELOG.md:254-262 exige migrations aplicadas ANTES da edge; deploy da edge e apply NÃO VERIFICADOS. O bucket `faces` de CHANGELOG.md:242-243 **não existe** (medido em `storage.buckets`, 2026-12-02): nada a purgar ali. A lista de purga foi de 5 para 10 buckets em 2026-12-02 | Confirmar ordem de publicação em produção |

### API/SDK/Webhooks

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| API REST pública v1 (13 endpoints) + `api_usage_logs` + SDK + `/admin/api-usage` | CHANGELOG.md:556-574 | 🟨 | `public-api` existe e grava `api_usage_logs` (`public-api/index.ts:140`); rota `/admin/api-usage` lê RPC `get_api_usage_stats` (`src/pages/ApiUsageDashboardPage.tsx:32`). Produção: `api_usage_logs` = 0 linhas um mês após o release (`_FATOS_RUNTIME.md:66`). `src/sdk/visao-api-client.ts` inalcançável (esperado: é para terceiros) | Nenhum consumidor real da API |
| Utilitário HMAC-SHA256 para webhooks v2 (`_shared/webhookHmac.ts`) | CHANGELOG.md:559 | 🟨 | Arquivo existe; `grep -rln webhookHmac supabase/functions` (fora dele) → 0 | Webhooks v2 não assinam com ele |
| SDK autogerado via `scripts/generate-api-sdk.mjs` | CHANGELOG.md:558 | 🟨 | Script existe; `grep -n generate-api-sdk package.json` → 0 | Entrada em `package.json`/`scripts/README.md` |

### Integrações externas

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| 13 integrações cloud: `s3`, `webrtc`, `firebase`, `whatsapp`, `slack`, `email`, `sms`, `azure`, `aws`, `gcp`, `gstreamer`, `ffmpeg`, `bitrix24Integration` (+ `stripe`, `google-calendar`, `microsoft-graph`, `openai`) ×17 | S10:25-37; C11:44-57; QP:171; V17:67; S09:28-30 | ⚪ | `ls src/integrations` → só `README.md index.ts lovable supabase`; ex.: `bitrix24Integration.ts` removido em `d9ab7def2`, `s3.ts` em `8c30c06d2`. Era código de console.log sem backend | Se o negócio quiser S3/Azure/SMS/Slack, é feature nova (AE:68 já marca S3/Azure "A Implementar") |
| Gravação em nuvem S3/Azure; integração com centrais de alarme MQTT/HTTP ×2 | AE:68,70 | ❌ | O próprio doc marca "A Implementar"; `grep -rli mqtt src supabase/functions agent workers` → 0 | Tudo |

### Mobile/PWA/Offline

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| PWA offline support / Service Worker com cache | V6:105-109; C11:85-90; QP:170; MCC:39; V10:26 | ❌ | `vite.config.ts` sem `VitePWA` (`grep -n VitePWA vite.config.ts` → 0); `public/sw.js:1` "Push-only service worker. NEVER caches app shell or API responses". `vite-plugin-pwa`/`workbox-window` instalados sem uso | Offline (o SW é deliberadamente só push) |

### i18n

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| i18n configurado (react-i18next) + pt-BR/en-US | V18:76-80; V19C:15; V19P:29; IF:139-146,194; V4:86; A9:157-161 | 🟨 | `src/i18n/index.ts` em `unreachable.txt`; `grep -rln "useTranslation\|i18next" src --include=*.tsx` → 0; JSONs existem em `src/i18n/locales/` (não em `src/locales/` como IF:142-145 diz) | Inicializar no `main.tsx` e usar `t()` em alguma tela — hoje toda a UI é string fixa |
| `es-ES.json`, "9 idiomas", "17 idiomas", `src/locales/index.ts`, `i18n.tsx` ×4 | V3:144; V4:44,86; A9:161; V10:27; C11:24-42; V6:22 | ⚪ | `es-ES.json` removido em `c584688f2 "chore: remove i18n locale es-ES"`; só 2 JSONs no repo; `src/i18n.tsx` nunca existiu | — |

### Acessibilidade

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| SkipLink / FocusTrap / VisuallyHidden / AriaLive / A11yAnnouncer ×5 | MI:57; V3:115; V4:87; A9:112-116; C11:72; R100:41 | 🟨 | `SkipLink` só é exportado por barrel (`src/components/common/index.ts:16`), 0 renderizações (`grep -rlE "<SkipLink(\s\|/\|>\|$)" src` → 0); `FocusTrap.tsx` e `VisuallyHidden.tsx` em `unreachable.txt`; `AriaLive`/`A11yAnnouncer` → 0 hits | Renderizar SkipLink no layout; o `id="main-content"` existe (`src/components/layout/MainLayout.tsx:62`) mas nada salta para ele |

### UX/Componentes

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Componentes MI/V24: `PageWrapper`, `SearchBar`, `MetricCard`, `CopyButton`, `TruncateText`, `Highlight`, `Countdown`, `ScrollToTop`, `InfoTip`, `MaskedInput` ×10 | MI:38-44; V24:9-19; R100:42 | ❌ | 0 arquivos/exports (script de busca por nome+export); `PageWrapper` removido em `c171dbb33` | — |
| Componentes existentes mas nunca renderizados: `LoadingOverlay`, `DataTable` (2), `ConfirmDialog` de `ui/`, `LazyImage`, `ErrorFallback`, `KeyboardShortcuts`, `Tooltip.tsx` raiz, `LazyLoad`, `GlobalSearch`, `ui/BottomSheet`, `ui/LoadingSpinner`, `common/PageHeader`, `common/DataCard`, `common/Heading`, `common/Text`, `ErrorState`, `Pagination`, `Divider`, `Timeline` ×19 | MI:40-41; V6:131-138; V19C:40-43; V19P:83-88; V21:9-10; V24:11-12; S09:43,49; S10:46 | 🟨 | Arquivos em `unreachable.txt` ou alcançáveis só por barrel com 0 JSX (`grep -rlE "<Nome(\s\|/\|>\|$)"` → 0) | Código morto: usar ou apagar |
| V20 charts/inputs/HOCs/overlays: `LineChart`, `BarChart`, `charts/index`, `DatePicker`, `FileUpload`, `inputs/index`, `withAuth`, `hoc/index`, `Modal`, `Drawer`, `overlays/index` ×11 | V20C:23-47; V20I:22-40 | ❌ | 0 hits; `LineChart.tsx`/`withAuth.tsx` removidos em `b1857e7c0` (2026-01-14, "Changes" — 2 dias após o relatório). `withErrorBoundary` existe como export em `src/components/ErrorBoundary.tsx` | — |
| V19 `feedback/Toast`, `feedback/Skeleton`, `feedback/index`, `layout/Container`, `layout/Stack` ×5 | V19P:90-94; V19C:41 | ❌ | 0 hits; `feedback/Toast.tsx` removido em `87600b3dc` (2026-01-14) | — |
| V21 `Dropdown`, `DropdownItem`, `RadioGroup`, `Radio` próprios ×4 | V21:15-17 | ❌ | 0 arquivos próprios (shadcn `ui/dropdown-menu`, `ui/radio-group` são pré-existentes) | — |
| CHANGELOG [3.0.0] — 130+ componentes: 56 nomes sem nenhum arquivo (UserCard, ProductCard, FeatureCard, PricingCard, TestimonialCard, FormField, TextInput, PasswordInput, TagsInput, Autocomplete, DateInput, PhoneInput, CPFInput, CurrencyInput, MaskedInput, EmptyList, Stepper, TabBar, BottomNav, Modal, Dropdown, CommandMenu, AvatarGroup, ImageGallery, FileSize, ProgressSteps, Rating, Countdown, Grid, SplitView, CenterBox, Footer, ActionBar, LabelValue, Chip, StatusDot, ColorIndicator, DotIndicator, MessageBubble, Comment, ActivityItem, NotificationItem, SearchBar, ScrollToTop, CopyButton, KeyboardShortcut, TruncateText, Highlight, CollapseText, PriceTag, AlertEvent, DetectionBox, RecordingBadge, LiveStatus, VideoControls, ZoneMap) ×56 | CHANGELOG.md:599-612 | ❌ | Busca por arquivo (case-insensitive, kebab) e por `export function\|const Nome` em `src/` → 0 para os 56 | — |
| Storybook: 7+7+17+85+189+304 stories e stories nomeadas (CopyButton, CountUp, Dashboard, DataTable, Divider, ErrorState, LazyImage, AlertCard, Button, CameraCard, ErrorBoundary, LoadingSpinner, MetricCard, StatusBadge + 17 de S09) ×31 | V6:119-127; IF:126-137; V3:150-152; V4:48,85; A9:163-165; S09:36-54; S10:98 | ❌ | `find . -name "*.stories.*" -not -path "*/node_modules/*"` → 16, nenhuma das nomeadas; `storybook` (CLI) ausente do `package.json`; `@storybook/addon-essentials ^8.0.0` com `@storybook/react-vite ^10.6.6` (majors incompatíveis) — `npm run storybook` NÃO VERIFICADO e improvável | Decidir se Storybook fica; se sim, alinhar versões |
| Hooks utilitários existentes porém inalcançáveis: `useAsync`, `useMounted`, `useEventListener`, `useLatest`, `useDebounce`, `useThrottle`, `useForm`, `useDisclosure`, `useToggle`, `useInterval`, `useTimeout`, `useCountdown`, `useHover`, `useFocus`, `useClickAway`, `useScript`, `useTitle`, `useCopyToClipboard`, `useKeyboardShortcut(s)`, `useInfiniteScroll`, `useClipboard`, `useLocalStorage`, `useMediaQuery`, `useWindowSize`, `useScrollPosition`, `useLockBodyScroll`, `useFullscreen`, `useNetworkState`, `useAnalytics`, `usePerformance` ×31 | MI:48-51; MI15:20; V6:18,142-143; IF:164-166; V17:63-64; V18:51; V19C:34-36; V19P:57; V20C:19-21; V21:23; CHANGELOG.md:616-621 | 🟨 | Todos em `unreachable.txt` (122 de 180 hooks de `src/hooks` alcançáveis) | Código morto |
| Hooks inexistentes: `useUpdateEffect`, `useKeyPress`, `useFetch`, `usePrevious`, `useVirtualList`, `useIntersectionObserver`, `useMediaDevices`, `useNetworkStatus`, `useBlacklistAlerts`, `useCounter`, `useDeviceMotion`, `useErrorBoundary`, `useBattery`, `useBroadcastChannel`, `useDarkMode`, `useDocumentTitle`, `useFeatureFlags`, `useFileSystemAccess`, `usePerformanceMetrics`, `useGeolocation`, `useWebRTCPeer`, `useIndexedDBSync`, `useReducerWithMiddleware` ×23 | MI:52; MI15:21-24,111; V6:38,144; V17:65-66; V18:34-59; V19P:55-56; V2:32; S10:39; TE:135-139; CHANGELOG.md:616-621 | ❌ | 0 arquivos e 0 `export function\|const` em `src/`; ex.: `useVirtualList.ts` removido em `9be293d3a` | — |
| Utilitários [3.0.0]/V21/V24/V19: 29 funções sem nenhum export (`formatPhone`, `formatDocument`, `maskCPF`, `maskCNPJ`, `maskPhone`, `maskCEP`, `maskDate`, `maskCreditCard`, `capitalize`, `truncate`, `slugify`, `pluralize`, `clamp`, `round`, `percentage`, `unique`, `groupBy`, `chunk`, `sortBy`, `pick`, `omit`, `deepClone`, `deepMerge`, `isMobile`, `isIOS`, `copyToClipboard`, `randomInt`, `randomColor`, `shuffle`) + módulos `localStorageUtils`, `sessionStorageUtils`, `queryString`, `random`, `numberUtils`, `stringUtils`, `featureFlags.ts`, `performanceMonitor`, `abTesting`, `securityUtils`, `urlUtils` ×40 | CHANGELOG.md:625-634; V21:25-28; V24:21-26; V19C:27-30; V20C:9-15 | ❌ | `grep -rlE "export (async )?(function\|const) <nome>" src` → 0; `ls src/utils` → só `README.md index.ts` | — |
| `formatCurrency`, `formatFileSize`, `formatNumber` ×3 | CHANGELOG.md:626-628; V21:28 | 🟨 | Exports existem só em arquivos de `unreachable.txt` (ex.: `src/config/locale.ts`) | Código morto |
| Libs V19/V17/V18: `errorReporting`, `crashReporting`, `apiClient`, `eventBus`, `debounce`, `deepClone`, `lib/validation`, `memoryManager`, `backgroundSync`, `renderOptimizer`, `webVitals`, `lazyLoad`, `performanceUtils`, `lib/sentry`, `lib/index.ts` (barrel "85 exports") ×15 | V19P:41-51; V17:60-68; V18:67-68; V6:154; MIF:69; QP:59 | ❌ | 0 hits; `src/lib/index.ts` e `src/lib/sentry.ts` removidos em `8331ab268` (2026-04-05); `errorReporting.ts` em `306af750c` (2026-01-14) | — |
| `src/lib/sanitization.ts`, `src/lib/accessibility.ts` ×2 | V19P:41-42 | 🟨 | Existem, ambos em `unreachable.txt` | Código morto |

### Dados/Banco

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Migrations de correção de 2026-11 "medidas/aplicadas em produção": `20261128133000` (maintenance alerts), `20261128113000` (restart backoff + SECURITY DEFINER), `20261127113000` (mcp_exec), `20261127103000` (fecha policies abertas), `20261126150000` (execute_camera_schedules), `20261126221000` (14 cron jobs), `20261126233000` + `20261127140000` (delete_user_data LGPD, anonimização de auditoria, FK SET NULL) ×8 | CHANGELOG.md:24-28,81-83,92-101,107-123,159-177,364-389,227-250,289-309 | 🟨 | Os 8 arquivos existem em `supabase/migrations/`. Aplicação em produção NÃO VERIFICADA (sem MCP do banco VISÃO nesta sessão; `schema_migrations` tinha 3 linhas — `_FATOS_RUNTIME.md:14-18`, logo merge ≠ apply). `20261126221000` é no-op sem `app.settings.supabase_url` (CHANGELOG.md:376-377) e AGENTS.md ainda lista os 14 cron jobs como débito aberto | Aplicar e medir cada uma em produção |
| `event_alerts` sem policy de dono | CHANGELOG.md:125-126 | ❌ | Declarado pendente no próprio CHANGELOG | Definir quem vê cada alerta de evento |

### Edge/Backend

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Edge `check-ip` "operacional" | TE:149,212 | 🟨 | 0 chamadores (`edge_callers.txt`); único `fetch` é `/api/check-ip` em `src/middleware/ipWhitelist.ts:155` (inalcançável, rota inexistente) | Consumidor |
| `_shared/rate-limiter.ts` | V3:110; A9:108 | ⚪ | Removido em `00f7f4900`; equivalente `supabase/functions/_shared/rateLimiter.ts` usado por `public-api/index.ts:7` | — |
| `settings-backup` (export/import de config, RPC `import_settings_backup`) | CHANGELOG.md:562 | 🟨 | Edge existe; 0 chamadores em `src/` e migrations (`edge_callers.txt`) | UI que chame export/import |

### Infra/Deploy

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| "Deploy configs (9 plataformas)" / `deploy.yml` / k8s / blue-green | V10:26; MCC:33; V19P:60-69; S09:89-92 | 🟨 | Arquivos existem (`vercel.json netlify.toml app.yaml Procfile render.yaml fly.toml railway.json Dockerfile k8s/*`), mas AGENTS.md: `deploy.yml`/`cd.yml` só buildam, nenhum workflow publica; deploy Vercel falhando até na main (`docs/agentes/deploy-infra.md` §1) | Pipeline que publique de fato |
| `k8s/secrets.yaml` versionado | V19P:68; V19C:49 | 🟨 | Arquivo existe no repo; AGENTS.md proíbe commitá-lo/imprimi-lo (conteúdo NÃO LIDO por regra) | Confirmar que é só template sem valor real |

### Observabilidade

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Sentry real (`@sentry/react`, `src/lib/sentry.ts`, `SENTRY_DSN`, ErrorBoundary) | V6:55,84,152-155; V3:98,116; A9:97; QP:110,181 | ❌ | `@sentry/react` AUSENTE do `package.json`; `src/lib/sentry.ts` removido em `8331ab268`; `grep -n SENTRY .env.example` → 0 | Monitoramento de erro de front inexistente |

### CI/CD

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Guardrails `db:check:*` (drift, cron-jobs, camera-schedules, delete-account… 74 gates) protegem o merge | CHANGELOG.md:7-13,74-77,145-155,180-184,217-219,271-279 | 🟨 | Scripts e SQL existem (`package.json` `db:check:all`; `tests/rls/*.sql`), mas o secret `SUPABASE_DB_URL` não existe e o job só escreve aviso (`.github/workflows/pr-test-suite.yml:302-316`). O próprio CHANGELOG.md:7-9 admite que nenhum gate jamais rodou | Criar o secret `SUPABASE_DB_URL` (decisão do dono: credencial de banco no CI) |
| `npm run report:mobile-nav-diff` | CHANGELOG.md:47-49 | 🟨 | Removido do CI, mas `package.json` mantém `node scripts/build-mobile-nav-diff-report.mjs` e o script não existe | Script quebrado no package.json |
| "15 workflows corrigidos" / "todos com continue-on-error para resiliência" / "10/10 workflows" | S09:17-22,77-93; S10:16-21; A9:122-133; V4:84 | 🟨 | 45 workflows; 27 com `continue-on-error: true`; 26 com `\|\| true` (`grep -c "\|\| true"`); `.github/workflows/e2e.yml` removido (CHANGELOG.md:38); lint e audit não reprovam (`lint.yml:35`, `test.yml:29,59`). `docs/estado/05-INFRA-CI.md` + AGENTS.md: "a maioria não protege nada" | Workflows verdes que não medem |

### Testes

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| V15: 51 testes `src/components/ui/__tests__/*.test.tsx` (button…toggle-group) ×51 | V15:24-91; C15:7-20 | ❌ | `ls src/components/ui/__tests__` → só `variant-props.test.tsx`; `button.test.tsx` removido em `16a854de2` (2026-01-14) | — |
| V15: 21 testes `src/constants/__tests__/*` + 9 de `src/config/__tests__/*` + 2 admin (`admin.test.tsx`, `IPWhitelistManager.test.tsx`) ×32 | V15:94-138; C15:22-37 | ❌ | `src/constants` e `src/config/__tests__` sem testes (só `src/config/models_config.test.ts`, contado em ✅); removidos em `642a944c1` (2026-01-14) | — |
| IF: 22 testes de páginas `src/pages/__tests__/*.test.tsx` + V2 `AutomationRulesPage.test.tsx` ×23 | IF:32-58,187; V2:167 | ❌ | `src/pages/__tests__` tem só `RecordingsPage.clips.test.tsx`; `AlertsPage.test.tsx` removido em `642a944c1` | — |
| IF: 14 de 19 testes de libs (`apiError`, `arrayUtils`, `browserNotifications`, `colorUtils`, `constants`, `eventEmitter`, `formatters`, `objectUtils`, `pdfGenerator`, `rateLimiter`, `retry`, `storage`, `stringUtils`, `validators`) ×14 | IF:60-83 | ❌ | Ausentes (os outros 5 estão em `src/test/lib/`, contados em ✅); `arrayUtils.test.ts` removido em `6e350731b` | — |
| Testes de edge functions (analyze-image, analyze-license-plate, compare-faces, detect-faces, generate-face-encoding, get-mapbox-token, send-alert-notification, send-telegram, process-automation-rules) — "11/11" ×9 | V6:64-73; IF:15,188; V18:84-87,127,174; MC:58 | ❌ | `find supabase/functions -name "*test*"` → nenhum desses 9; CI só roda `deno test supabase/functions/_shared/__tests__/` (`pr-test-suite.yml:77`) | — |
| Testes de contextos (AuthContext, ThemeProvider, accessibility, i18n, ThemeContext) e de lib/service (sentry, api, performance, validation) ×9 | V6:75-87; IF:18-19; V2:165 | ❌ | `src/contexts` tem 0 testes; nenhum dos 4 de lib/service existe | — |
| 11 type-tests (`*.type-test.ts`) e testes utils `cn`/`date`/`format`, hooks `useClipboard`/`useInfiniteScroll` ×16 | V3:51-60,76-88; V4:26-28,58; A9:54-87 | ❌ | 0 arquivos; `api.type-test.ts` removido em `1b7c95bec` (2026-01-08) | — |
| V2: 18 testes UI (`BottomSheet`…`EmptyState`), 9 de hooks (`useGlobalShortcuts`…`useWidgetDashboard`), 39 de libs (array…geolocation), `sidebar-config.test.ts` ×67 | V2:111-167 | ❌ | `src/components/ui/__tests__`, `src/hooks/__tests__` (3 arquivos atuais), `src/lib/__tests__` (34 arquivos, nenhum com esses nomes) → 0 dos 67 | — |
| V17: 7 de 17 testes de componentes (`CustomizableDashboard`, `GlobalShortcutsHelp`, `GlobalShortcutsProvider`, `MobileBottomNav`, `PerformancePanel`, `ResponsiveDialog`, `ResponsiveLayout`, `ThemeSelector`) ×8 | V17:21-41 | ❌ | Ausentes (os componentes também não existem) | — |
| V17: testes que existem mas cobrem código morto: `LazyLoad.test`, `GlobalSearch.test` ×2 | V17:28,31 | 🟨 | `src/components/LazyLoad.tsx` e `GlobalSearch.tsx` em `unreachable.txt` | Testa código fora do app |
| V19: 13 de 15 testes (`sanitization`, `accessibility`, `useVirtualList`, `useIntersectionObserver`, `errorReporting`, `crashReporting`, `validation`, `eventBus`, `apiClient`, `debounce`, `deepClone`, `useKeyboardShortcut`, `PageHeader`) e V20: 7 de 8 (`performanceMonitor`, `securityUtils`, `useScript`, `useTitle`, `LineChart`, `DatePicker`, `FileUpload`) ×20 | V19P:106-122; V20I:46-55 | ❌ | 0 hits (existem só `cacheUtils.test.ts`, `appStore.test.ts`, `featureFlags.test.ts` — em ✅) | — |
| `services.integration.test.ts`, `stores.integration.test.ts` ×2 | S10:66-69 | ❌ | 0 hits | — |
| Cypress E2E (`face-recognition.cy.ts`, `license-plate.cy.ts`, `reports.cy.ts` + 18 specs) ×3 | V3:90-94; A9:89-93; MC:54 | 🟨 | 21 arquivos em `cypress/e2e/`; `grep -ln cypress .github/workflows/*.yml` → 0; `npm run test:e2e` = `cypress run` nunca executado no CI | Rodar ou remover Cypress (E2E oficial é Playwright) |
| Métricas de teste/cobertura ("806/1.209/1.444/1.500 arquivos de teste", "cobertura 80%/99%/100%", "100% dos hooks/utils/types com testes") | MC:111-112; V2:177-178; V4:80-82; V17:96,115,141; QP:148-150; S09:73; S10:97; MCC:56; V10:14 | ⚪ | HEAD: 250 arquivos de teste no repo (180 em `src/`); `vitest.config.ts` sem `thresholds`; `node_modules` não instalado → nenhuma suíte executada nesta auditoria (NÃO VERIFICADO) | Números do doc são falsos/obsoletos |

### Outros

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
|---|---|---|---|---|
| Barrels "100% dos módulos com barrel exports" (hooks 121, components 152, lib 85, services 36, stores 21, types 44, constants 21, config 11, integrations 26, pages 24, mocks 4…) ×17 | QP:51-72,231-234; QE:22-57; QT:26-28,98-119; MIF:67-72 | 🟨 | `src/lib/index.ts`, `src/services/index.ts`, `src/pages/index.ts` (removido em `08e58cfc7`), `src/mocks/` → não existem; `src/hooks/index.ts` exporta 33 hooks distintos (não 121); `src/components/index.ts` tem 6 blocos `export` (40 linhas); `hooks/index.ts`, `stores/index.ts`, `types/index.ts`, `constants/index.ts`, `config/index.ts`, `contexts/index.tsx`, `layouts/index.tsx`, `providers/index.tsx`, `integrations/index.ts`, `utils/index.ts` estão em `unreachable.txt` | Barrels não são usados pelo app; métrica falsa |
| Stores Zustand "21 funcionais" (aiStore, alertStore, appStore… ) e `appStore` "criado com Zustand" ×21 | TE:120-127; QP:83; QT:92; MIF:56 | 🟨 | `src/stores`: 18 arquivos, **0** em `reachable.txt`; `src/stores/appStore.tsx` (MIF:56) não existe — existe `appStore.ts` (inalcançável) | Nenhuma store participa do app |
| Contextos `AnalyticsContext`, `CameraContext`, `SettingsContext`, `UserContext`, `accessibility.tsx`; `AlertContext` ×6 | IF:100-110; V6:33-36 | 🟨 | Os 5 primeiros existem mas estão em `unreachable.txt`; `AlertContext.tsx` removido em `61ed4d47f`. Alcançáveis: `NotificationContext`, `ThemeContext`, `ThemeProvider` (6/15) | Código morto |
| Layouts (`AuthLayout`, `DashboardLayout`, `ErrorLayout`, `layouts/MainLayout`, `MinimalLayout`), providers (6 de 7), middleware (6), constants (20 de 22), config (10 de 11) ×5 | QP:40-44; V10:24; QE:79-81 | 🟨 | `src/layouts` 0/6, `src/middleware` 0/6, `src/providers` 1/7, `src/constants` 2/22, `src/config` 1/11 alcançáveis (contagem contra `reachable.txt`) | Módulos inteiros sem efeito em produção |
| `src/mocks/handlers.ts`, `browser.ts`, `server.ts` (MSW) ×3 | V6:111-116; QP:45,65 | ❌ | `src/mocks` não existe; `handlers.ts` removido em `8d859ff62`; `msw ^3.0.5` instalado sem uso | — |
| `src/utils/cn.ts`, `src/utils/date.ts`, `src/utils/format.ts`, `src/types/api.ts`, `src/types/auth.ts`, `src/types/notifications.ts`, `src/stores/appStore.tsx` ×7 | MIF:56,60; IF:159-163 | ❌ | Inexistentes; `src/utils/cn.ts` removido em `09102ea94` (2026-01-14). Existe `src/types/api.d.ts` | — |
| Tipagem: `navigation.ts`, `database.ts`, `google-calendar.ts`, `microsoft-graph.ts`, `openai.ts`, `intrusionDetection` ×6 | S09:26-32 | ❌ | 0 arquivos | — |
| `.d.ts` de APIs do browser (`browser-apis`, `image-capture`, `eye-dropper`, `file-system-access`, `performance-memory`, `network-information`) ×6 | V17:49-51; V18:28-30 | 🟨 | Existem em `src/types/`, mas os consumidores que justificavam (`ScreenCapture.tsx`, `ColorPickerAdvanced.tsx`, `useFileSystemAccess`, `usePerformanceMetrics`) não existem mais | Declarações sem consumidor |
| Refactors any/console em arquivos hoje inexistentes: `AIAnalysisPanel`, `ScreenCapture`, `ColorPickerAdvanced`, `NotificationSecretsConfig`, `SearchDropdown`, `ClipGallery`, `memoryManager`, `backgroundSync`, `integrations/stripe` ×9 | V6:10,31; V3:23,42; A9:25,45; V17:55-67; V18:37; MC:47; S10:40; MIF:31 | ⚪ | Arquivos removidos (`AIAnalysisPanel` em `af9c5dd4f`, `ScreenCapture` em `c171dbb33`); item sem objeto | — |
| `docs/I18N.md`, `docs/ANALISE_QA_PhD_FASE2.md`, `docs/ANALISE_QA_PhD_FASE3.md` ×3 | MI:75; QP:203-204 | 🟨 | `docs/I18N.md` não existe (há `docs/I18N_GUIDE.md`); FASE2/3 estão em `docs/archive/` | Links quebrados nos relatórios |
| package.json `description` | V17:75-78 | 🟨 | `node -e` → `"Sistema de VigilÃ¢ncia..."` (mojibake UTF-8 duplo) | Corrigir encoding |
| "0 console.log / 0 console desprotegido em produção" | MC:107; V2:31-33,182; CHANGELOG.md:587 | 🟨 | `src/main.tsx:21` `console.log('[SW] Registered:'...)` sem guarda DEV; 11 `console.*` em `src/` de produção | 1 log desprotegido |
| "0 any em produção" / "0 as any" | MC:108; V17:94,140; V18:125; V2:183; QT:137-138; CHANGELOG.md:588 | 🟨 | 6 `as any` (ex.: `src/components/admin/LegalHoldManagerCard.tsx:40,59`, `src/hooks/usePreviewTelemetrySummary.ts:52`) + `src/components/ptz/PtzControlPanel.tsx:345` `(p: any)`; `tsconfig.app.json:13` `"noImplicitAny": false`; ESLint `no-explicit-any: off` (`eslint.config.js:66,122`) | RPCs fora dos tipos gerados |
| TypeScript strict + ESLint `no-unused-vars` | V6:46-49; V10:12-13; QT:141 | 🟨 | `tsconfig.json:22` strict, mas `tsconfig.app.json:13` desliga `noImplicitAny`; `eslint.config.js:48,50` `no-unused-vars: off`; lint roda com `continue-on-error: true` (`.github/workflows/lint.yml:35`, `test.yml:29`) | Lint não barra nada no CI |
| React Query Devtools | V4:37,88 | 🟨 | `@tanstack/react-query-devtools ^5.103.1` no `package.json`; `grep -rn ReactQueryDevtools src` → 0 | Dependência sem uso |
| Métricas de inventário (526/893/1003/1218/1.646/2.085/2.646 arquivos, 26 páginas, 27 rotas, 54 scripts, 10/12 edges, "score 98%/100%") | MC:13; V4:13; A9:13; V10:5; QP:17; R100:162; S10:96; TE:14-21 | ⚪ | HEAD: 89 rotas (`routes.txt`), 336 scripts npm, 74 edges, 45 workflows, 16 stories. Score é autoavaliação sem método | — |
| Dependências instaladas sem nenhum uso: `vite-plugin-pwa`, `workbox-window`, `msw`, `@storybook/react-vite`, `@storybook/addon-essentials`, `@storybook/addon-a11y`, `i18next`, `react-i18next`, `i18next-browser-languagedetector`, `@tanstack/react-query-devtools` (dompurify/sanitize-html na linha de Segurança) ×10 | V6:53-62; V3:96-103,136-140; V19P:29; A9:95-102,151-155 | 🟨 | Presentes em `package.json` (verificado com `node -e`); `grep` em `src/` e `vite.config.ts` → 0 usos (ver linhas PWA, i18n, Storybook, MSW, Devtools) | Remover ou integrar — peso no `npm ci` |

## 3. Itens ✅ (compacto)

- ALPR: CRUD de veículos, blacklist/whitelist/visitante, histórico, busca, tabs, dashboard ×8 — `src/pages/LicensePlatePage.tsx:13-16` → `license-plate/useLicensePlateData.ts:62-155` (`registered_plates`, `plate_detections`); `VehiclesTab`/`DetectionsHistoryTab` alcançáveis
- ALPR: alerta de blacklist — `src/hooks/usePlateDetections.ts:89,162-178` (toast + insert em `alerts`)
- ALPR: leitura de placas → edge `analyze-license-plate` — `edge_callers.txt` 1 chamador alcançável
- Facial: cadastro de pessoas com foto e classificação whitelist/blacklist/VIP ×3 — `src/components/people/PersonFormDialog.tsx:41,60,112`; enum `person_list_type` em `supabase/migrations/00001_consolidated_all_gaps.sql:221,239`
- Facial: detecção/comparação/encoding (`detect-faces`, `compare-faces`, `generate-face-encoding`) ×3 — `edge_callers.txt` 2/3/1 chamadores alcançáveis
- Facial: modelos via CDN correta (`getModelUrl`) — `src/hooks/useFaceAPI.ts:13,62`; `src/config/models_config.ts:21`; CSP `index.html:7` libera `cdn.jsdelivr.net`
- Auth: recuperação de senha (estado, handler, modal, Supabase) ×4 — `src/pages/Auth.tsx:45,155-161,302-341`; rota `/reset-password` `src/App.tsx:116,223`
- Auth: rota `/auth/callback` + `AuthCallback` — `src/App.tsx:115,219-220`; `src/pages/AuthCallback.tsx` alcançável
- Auth: MFA TOTP com desafio AAL2 — `src/pages/Auth.tsx:47-55`; `src/components/security/SecurityMFAPanel.tsx:20,40` (`mfa.enroll`/`challengeAndVerify`)
- Alertas: export CSV/PDF (gap de TE corrigido) — `src/pages/AlertsPage.tsx:37,254-255` → `src/lib/exportUtils.ts:221`
- HelpPage com estados — `src/pages/HelpPage.tsx` alcançável (279 linhas)
- Páginas citadas na AE existem e estão roteadas (Cameras, PPE, Behavior, Heatmap, AlertsTimeline, AutomationRules, TelegramSettings, PanicEvents, ProductivityDashboard, StreamPlayer, CameraMap, ArmDisarmControl, EventTimeline, AnalysisHistoryPanel, useAuditLogs, pdfGenerator/exportUtils) ×16 — todos `[R]` no script de checagem contra `reachable.txt`
- Bitrate adaptativo via `autoLevelCapping` — `src/hooks/video-stream/useStreamStats.ts:38,98` (alcançável)
- `useFrameBuffer` snapshot estável — `src/hooks/useFrameBuffer.ts` + `src/hooks/__tests__/useFrameBuffer.test.ts`
- Clips no bucket privado + URLs re-assinadas na página ×3 — `src/hooks/clip-recorder/useClipStorage.ts` (alcançável); `src/pages/RecordingsPage.tsx` 4× `createSignedUrl`; testes `src/lib/__tests__/clipStorageUrls.test.ts`, `src/pages/__tests__/RecordingsPage.clips.test.tsx`
- Máscaras de movimento redigem o quadro enviado à IA; replay guarda original ×3 — `src/lib/motionMaskRedaction.ts`, `src/lib/frameCapture.ts`, `src/components/VideoStreamPlayer.tsx:49,136,163`
- Máscaras: escrita local imediata, releitura 15 s, canal realtime com contador, edição na UI ×4 — `src/hooks/useMotionMasks.ts:17,147`; `src/pages/MotionMasksPage.tsx:70`
- Agendamentos: formulário exige ≥1 dia; arme manual com `onConflict: camera_id` ×2 — `src/components/schedules/ScheduleForm.tsx:101,275`; `src/hooks/useArmDisarm.ts:46`
- 13 telas expostas na sidebar e na gaveta mobile + teste menu↔rotas ×2 — `categories.ts`/`bottomNavData.ts` contêm as 13 rotas (grep 1/1 cada); `src/components/navigation/__tests__/navRoutes.test.ts`
- `isItemActive` por fronteira de segmento — `src/components/sidebar/hooks/useSidebarState.ts:128-129` (`isNavPathActive`)
- `SwipeableView` aceita `tabIndex` (WCAG 2.1.1) — `src/components/SwipeableView.tsx` herda `HTMLAttributes<HTMLDivElement>`
- FAB de pânico em `bottom-32` — `src/components/PanicButton.tsx:34`
- Exclusão de conta: card em `/profile` com confirmação `EXCLUIR`, invoke, teste ×3 — `src/pages/ProfilePage.tsx:24,319`; `src/components/security/AccountDeletionCard.tsx:54`; `src/components/__tests__/AccountDeletionCard.test.tsx`
- `_shared/storagePurge.ts` + 13 testes Deno rodando no CI ×2 — `supabase/functions/_shared/__tests__/storagePurge_test.ts`; `.github/workflows/pr-test-suite.yml:77`
- Arquivos de guardrail SQL/scripts: `tests/rls/{delete-account-lgpd,cron-jobs-commands,camera-schedules-executor}.sql`, `scripts/check-*.mjs`, `scripts/definer-esperados.json`, scripts `db:check:{drift,cron-jobs(:ci),camera-schedules(:ci),delete-account}`, `mascararUrl`, registro em `automation.config.json` ×10 — existência + `package.json` (ver nota da linha CI/CD: não rodam por falta de secret)
- Job de guardrail declara no summary que os gates foram pulados — `.github/workflows/pr-test-suite.yml:302-316`
- E2E único (`e2e.yml` removido), PR+push, 2 shards, dispatch só na `main`, opt-in `E2E_ALLOW_ADMIN_ROLE` ×5 — `ls .github/workflows/e2e.yml` → ausente; `e2e-playwright.yml:4,9,30,34`; `tests/e2e/global-setup.ts`
- Specs Playwright citados (`a11y-axe-critical-routes`, `auth-routes-mobile-nav`) ×2 — existem em `tests/e2e/` (resultado NÃO VERIFICADO)
- Tooling migrado para `pmzxbffnbenkmzpnbehb` (SDK, openapi, k6 exige vars, agent BACKEND_URL) ×4 — `grep fsisdfdwlbfeadwfqpir` só em `tests/load/reports/*` históricos; `agent/.env.example:1`; `tests/load/k6-load-test.js` exige `SUPABASE_URL`
- `/admin/api-usage`, `/precos`, `public-api` com rate-limit e TTL 7 d ×3 — `routes.txt`; `public-api/index.ts:7,24`
- `docs/contexto/regras/manual/{README,TEMPLATE}` de volta ×2 — existem
- `POSTING_RULES.md`, `docs/api/RELEASE_NOTES_v1.0.0.md`, `public/models/README.md` ×3 — existem
- Edges com chamador alcançável: `analyze-image`, `get-mapbox-token`, `send-alert-notification`, `send-telegram` (código; entrega bloqueada por secret — ver Notificações) ×4 — `edge_callers.txt` 3/1/3/2
- Edge `_shared`: `cors.ts`, `auth.ts`, `error-handling.ts`, `logger.ts`; `rateLimiter.ts` (renomeado) ×4 — `ls supabase/functions/_shared`
- Lazy loading de páginas em `App.tsx` — `grep -c "lazy(" src/App.tsx` → 79
- React StrictMode — `src/main.tsx:3,78-80`
- SEO/A11y no HTML: `lang="pt-BR"`, canonical, robots, CSP meta, manifest ×5 — `index.html:2,6-7,36,41,43`
- `id="main-content"` no layout — `src/components/layout/MainLayout.tsx:62`
- aria-labels em uso — `grep -rn aria-label src --include=*.tsx` → 407
- `React.memo`/`memo(` em uso — `grep -rnE "\bmemo\(" src` → 65 (nomes citados nos docs não conferidos 1 a 1)
- 0 `@ts-ignore`, 0 `@ts-expect-error`, 0 `@ts-nocheck`, 0 TODO/FIXME em `src/` de produção ×3 — grep → 0
- package.json `name: vis-o`, `version: 2.2.0`, autor, licença, repositório ×2 — `node -e` em `package.json`
- `@testing-library/user-event`, `cypress`, `dompurify`/`sanitize-html` instalados (uso: ver tabela) — `package.json`
- Configs DevOps: `.nvmrc`, `.node-version`, `commitlint.config.js`, `cypress.config.ts`, `playwright.config.ts`, `.husky/{pre-commit,commit-msg,pre-push}`, `lint-staged.config.js`, `.prettierrc`, `.prettierignore`, `.editorconfig`, `eslint.config.js` ×13 — existem (`.nvmrc` 20.10.0 × Node 22 no CI — divergência conhecida em AGENTS.md)
- GitHub: `CODEOWNERS`, `PULL_REQUEST_TEMPLATE.md`, `ISSUE_TEMPLATE(.md)`, `SECURITY.md`, `FUNDING.yml`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` (raiz e .github), `renovate.json` ×9 — existem
- Infra: `Dockerfile`, `docker-compose.{dev,prod}.yml`, `.dockerignore`, `docker/nginx.conf`, `nginx.conf`, `Makefile`, `k8s/{deployment,service,ingress,configmap,hpa,README}`, `.env.example`, `.env.local.example`, `.env.production.example`, `public/{icon.svg,sitemap.xml}`, `LICENSE` ×20 — existem (efeito de deploy: ver linha Infra/Deploy)
- Scripts: `generate-icons.js`, `install-deps.sh`, `analyze-bundle.sh`, `health-check.sh`, `generate-types.sh`, `clean.sh`, `setup.sh`, `deploy.sh`, `db-migrate.sh`, `seed.sh`, `scripts/README.md` ×11 — existem em `scripts/` (execução NÃO VERIFICADA)
- Storybook config: `.storybook/{main,preview,manager}.ts`, `preview-head.html` ×4 — existem
- Workflows nomeados existem: ci, lint, test, codeql, dependency-review, deploy, release, security, stale, auto-merge, coverage, accessibility, bundle-size, chromatic, lighthouse, security-scan, docker-security, blue-green, k8s-deploy, stress-test ×20 — `ls .github/workflows` (efeito: ver linha CI/CD)
- Docs citados existem (TESTING, SECURITY, CONTRIBUTING, TROUBLESHOOTING, PERFORMANCE, ACCESSIBILITY, EDGE_FUNCTIONS, TYPES, ENV_VARIABLES, AUTHENTICATION, MONITORING, BACKUP, DATABASE, DEVELOPMENT, GITHUB_ACTIONS_BILLING, REFATORACAO_ARQUIVOS_GRANDES, JSDOC_GUIDE, CODE_MARKERS_TRACKING, SECURITY_BEST_PRACTICES, PERFORMANCE_OPTIMIZATION, I18N_GUIDE, STATE_MANAGEMENT, ROUTING_GUIDE, FOLDER_STRUCTURE, API_REFERENCE, CUSTOM_HOOKS_GUIDE, TESTING_GUIDE, HOOKS_REFERENCE, COMPONENTS_CATALOG, ENVIRONMENT_SETUP, SUPABASE_GUIDE, DEPLOY_ADVANCED, AI_ML_GUIDE, CODE_EXAMPLES + 24 de docs/CHANGELOG.md; READMEs de src/*, supabase/functions; DEPLOYMENT.md/ARCHITECTURE.md na raiz) ×66 — `[ -f ]` em cada um; conteúdo/exatidão NÃO auditados (AGENTS.md: docs antigos têm números otimistas)
- Testes que existem: 9 de V17 (`AutomationRulesManager`, `BottomNavigation`, `OfflineIndicator`, `RuleExecutionHistory`, `RuleTemplateSelector`, `SwipeableView`, `MainLayout` + `LazyLoad`/`GlobalSearch` na tabela), 5 libs de IF em `src/test/lib/`, `cacheUtils.test`, `appStore.test`, `featureFlags.test`, `models_config.test` ×16 — `src/components/__tests__/`, `src/layouts/__tests__/`, `src/test/lib/`, `src/lib/__tests__/`, `src/stores/__tests__/`, `src/config/` (execução NÃO VERIFICADA — `node_modules` ausente)
- Componentes do [3.0.0]/V19/V21 existentes e renderizados (Card, Alert, Toast, Skeleton, EmptyState, Tabs, Accordion, Tooltip, Avatar, Slider, Header, Sidebar, Badge, StatsCard, NavLink, ConfirmDialog raiz, CameraCard, StatusIndicator, OfflineIndicator, BottomNavigation, RuleTemplateSelector, AutomationRulesManager, RuleExecutionHistory, SwipeableView, MainLayout de components/layout) ×25 — `grep -rlE "<Nome(\s|/|>|$)"` ≥1 (maioria é shadcn pré-existente)
- Hooks utilitários alcançáveis: `useOnlineStatus`, `use-toast`, `useMediaMTX`, `useRealtimeAlerts`, `useCameras`, `useArmDisarm`, `useRules`, `usePPEDetection`, `useZoneDetection`, `useHeatmap`, `useVideoStream`, `useRealtimeAnalysisHistory` ×12 — `reachable.txt`
- Libs alcançáveis citadas: `alertSounds`, `browserNotifications`, `logger`, `pdfGenerator`, `exportUtils` ×5 — `reachable.txt` (`cacheUtils.ts` está em `unreachable.txt`; só o teste conta)
- Componentes alvo de refactor que existem e estão alcançáveis: `LicensePlateRecognition`, `LiveFaceRecognition`, `ReportsPanel`, `WebcamCapture`, `FaceRecognitionOverlay`, `ALPRDashboard`, `AlertsByCameraChart`, `ClipRecorderControls`, `NotFound`, `AlertsPage`, `RecognitionLogsPage`, `RecordingsPage`, `ZonesPage`, `ThemeProvider`, `ThemeContext`, `NotificationContext`, `AcessoNegado` (rota `/acesso-negado`) ×17 — `reachable.txt`; `routes.txt`
- CSP headers configurados — `index.html:6-7`; `public/_headers:11` (as duas divergem — `_headers` não libera jsdelivr)
- ErrorBoundary implementado (+ `withErrorBoundary`) — `src/components/ErrorBoundary.tsx` em `reachable.txt` (MCC:23; V20C:40)

## 4. Os 5 gaps mais graves para o negócio

1. **Motor de regras não dispara sozinho** — `process-automation-rules` só é chamado pelo replay manual (`supabase/functions/replay-rule-execution/index.ts:142`); `rule_executions` = 0 com 8 regras cadastradas. A promessa "regra → ação (webhook/Telegram)" (AE:48) não acontece em produção.
2. **Alertas não saem do sistema** — Telegram/Resend/WhatsApp sem secret em produção (7.184 escalonamentos 100% `telegram_not_configured`, `docs/estado/06-INTEGRACOES.md:99-100`). Somado ao item 1, nenhum aviso externo chega a ninguém.
3. **Isolamento entre clientes e LGPD dependem de migrations não comprovadas em produção** — `20261127103000` (policies abertas permitiam editar/apagar dado de outro cliente), `20261126233000`/`20261127140000` (exclusão de conta) e `20261126221000` (14 cron jobs) estão no repo, mas o pipeline não aplica migrations (`schema_migrations` com 3 linhas) e os 74 gates `db:check:*` nunca rodaram no CI (sem `SUPABASE_DB_URL`). `event_alerts` continua sem policy de dono.
4. **Dados falsos e credencial em texto puro no caminho de produção** — `useCameras`/`useAlerts` inserem câmeras e alertas fictícios no banco para todo usuário novo (`src/hooks/useCameras.ts:125`, `src/hooks/useAlerts.ts:179`); senha PTZ gravada sem vault em `camera_ptz_config.password_encrypted` (`src/components/cameras/AddCameraDialog.tsx:905`).
5. **Funcionalidades vendidas como "100%" que não existem** — OAuth GitHub (❌) e Google dependente do broker Lovable abandonado (🟨), comparação de períodos e analytics em tempo real (❌, removidos em `af9c5dd4f`), timeline de gravações (❌), modo offline/PWA (❌, SW é só push), i18n (🟨, 0 telas traduzidas), Sentry (❌, sem monitoramento de erro de front), detecção de movimento (❌).

## 5. Observações

- Os relatórios de dez/2024–jan/2026 descrevem o repositório `adm01-debug/vis-o` (nome antigo). Contagens de arquivos/testes/stories/score (ex.: "1.500 testes", "304 stories", "100% cobertura") não têm lastro no HEAD (250 arquivos de teste, 16 stories, `vitest.config.ts` sem `thresholds`) — tratadas como ⚪ métrica.
- `reachable.txt` conta como alcançável arquivo importado só por barrel; por isso componentes como `SkipLink`, `PageHeader`, `DataCard`, `Heading`, `Text` aparecem como 🟨 apesar de `[R]`: 0 renderizações.
- `TESTE_EXAUSTIVO_FUNCIONALIDADES_2026-01-15.md` é "simulação" (TE:6) — nenhum teste foi rodado; os gaps que ele listou (export CSV/PDF, recuperação de senha, ALPR básico) **foram de fato resolvidos** (ver ✅), mas OAuth e blacklist facial seguiram caminhos diferentes dos prometidos.
- O `CHANGELOG.md` da raiz (2026-07 em diante) é o único doc do lote com afirmações majoritariamente verdadeiras no código; o que falta nele é **prova de aplicação em produção**, não código.
