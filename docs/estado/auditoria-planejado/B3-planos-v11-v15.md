# Lote B3 — Planos de melhorias V11–V15 + PROMPT_CONTINUIDADE × código atual

Repo `/home/user/Visao_V2` HEAD `36b1dba`. Somente leitura. Data da verificação: 2026-11-28.

## Docs lidos (inteiros)

- `docs/PLANO_MELHORIAS_V11_COMPLETO.md` — 573 linhas
- `docs/PLANO_MELHORIAS_V12.md` — 418 linhas
- `docs/PLANO_MELHORIAS_V13_COMPLETO.md` — 546 linhas
- `docs/PLANO_MELHORIAS_V14_PENDENTES.md` — 816 linhas
- `docs/PLANO_MELHORIAS_V15.md` — 580 linhas
- `docs/PROMPT_CONTINUIDADE.md` — 78 linhas

Total: 3.011 linhas.

## Totais

- Itens extraídos (após deduplicação): **922**
- ✅ 60 · 🟨 116 · ❌ 229 · ⚪ 517

## Leitura do lote (o que muda decisão)

1. **Estes 6 docs são histórico de geração automática (dez/2025–jan/2026, repo antigo `vis-o`)**, quase todos "crie arquivo X". O histórico git mostra que a maioria foi criada (commits `feat(...): add X [NNN/339]`) e depois **apagada em limpezas conscientes** (`c171dbb33` "Pruned unused component dirs" 2026-03-23; `9be293d3a`, `928de7ac5`, `ab7401526`, `00f7f4900`/`fdd99def4` "Massive cleanup", `8331ab268` "Hardened all edge functions" 2026-04-05; `8c30c06d2`, `61ed4d47f` 2026-04-13). Por isso ⚪ domina: não é dívida, é scaffolding genérico removido.
2. **O que sobrou desses planos e está vivo de verdade é pouco**; o resto que ainda existe está **morto** (fora de `reachable.txt`): todos os 17 stores zustand (zustand importado por 17 arquivos, 0 alcançáveis), 10 constants, hooks `useLongPress/useOnScreen/useNetworkState/useFullscreen/useSpeech*`, `Timeline/Gauge/Dock/FloatingAction/Spotlight/Tour/LazyLoad`, `src/i18n/`, `src/config/locale.ts`, `combobox.tsx`.
3. **Gaps de negócio reais encontrados** (detalhe nas tabelas): `VideoPlayer` alcançável e falso (sem `<video>`, eventos `mockEvents`); export XLSX/PDF do Analytics mostra toast e não gera arquivo; push/SMS/Slack/WebRTC inexistentes; WhatsApp/e-mail só com código, sem credencial; `og-image.png` referenciado e ausente; 15 workflows "teatro" (deploy/rollback/terraform/k8s/canary/blue-green/security que só fazem `echo ✅`); Storybook não roda; cobertura real 7,92%.
4. **Testes**: os planos V13–V15 pedem ~480 testes/stories; o repo inteiro tem **221 arquivos de teste** e **16 stories**. Nenhum teste foi executado nesta sessão (`node_modules` ausente) — todo ✅ de teste é "arquivo existe".
5. **Segurança**: V14:814 e V15:578 trazem prefixo de PAT `github_pat_<prefixo-omitido>...` versionado.

Critério de agrupamento: linhas com a mesma evidência foram fundidas (cada item é citado com sua linha de origem). "Removido em `<hash>`" = `git log --diff-filter=D` sobre o caminho/nome; "nunca existiu" = sem registro de deleção nem arquivo atual.

## Itens não-✅ por módulo

### Câmeras

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| src/components/camera/CameraThumbnail.tsx | V11:385 | ❌ | `CameraThumbnail` nunca existiu (git log --all -- path → vazio; grep `CameraThumbnail` em src → 0) | componente de thumbnail/preview |
| src/components/camera/CameraList.tsx | V11:382 | ⚪ | `camera/CameraList.tsx` nunca existiu; listagem real em `src/components/cameras/` (ex.: CameraCard alcançável) | — |
| src/components/camera/CameraPTZ.tsx | V11:388 | ⚪ | nunca existiu; PTZ real em `src/components/ptz/*` (PtzControlPanel, PtzJoystick alcançáveis) | — |
| src/components/camera/CameraControls.tsx | V11:384 | ⚪ | nunca existiu; controles em `src/components/ptz/PtzControlPanel.tsx` (alcançável) | — |
| src/components/camera/CameraZoom.tsx | V11:387 | ⚪ | nunca existiu; zoom digital em `src/components/DigitalZoomOverlay.tsx` (alcançável) | — |
| src/components/camera/CameraSettings.tsx | V11:386 | ⚪ | removido em 70251ad0f (`camerasettings/CameraSettings.tsx`); config de câmera hoje em `src/components/cameras/` | — |

### Streaming/MediaMTX

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| src/integrations/webrtc.ts | V11:431 | ❌ | `src/integrations/webrtc.ts` removido em 8c30c06d2; grep `RTCPeerConnection\|whep\|WHEP` em src → 0 arquivos; `src/hooks/useMediaMTX.ts:122` só gera URL WebRTC | player WebRTC/WHEP real |
| src/components/camera/CameraPlayer.tsx | V11:383 | ⚪ | nunca existiu; player real `src/components/StreamPlayer.tsx` (alcançável) | — |

### Alertas

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| src/components/alert/AlertSound.tsx | V11:395 | ⚪ | `alertsound/AlertSound.tsx` removido em 70251ad0f; som real em `src/lib/alertSounds.ts` (alcançável, usado por useRealtimeAlerts) | — |
| src/components/alert/AlertBadge.tsx | V11:394 | ⚪ | nunca existiu; badge real `src/components/SeverityBadge.tsx` (alcançável) | — |

### Notificações

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| src/integrations/whatsapp.ts | V11:439 | 🟨 | `src/integrations/whatsapp.ts` removido em 8c30c06d2; substituto server-side: `supabase/functions/send-alert-notification/index.ts:216-238`, mas `WHATSAPP_API_*` ausentes e `notification_dispatches` = 0 (docs/estado/06-INTEGRACOES.md:101) | configurar credenciais + prova de envio |
| src/integrations/email.ts | V11:441 | 🟨 | removido em 8c30c06d2; substituto: Resend em `send-alert-notification/index.ts:93-149`, mas `RESEND_API_KEY` ausente — `maintenance_dispatch_runs` 100% `no_channels_configured` (06-INTEGRACOES.md:100) | configurar secret Resend |
| src/integrations/firebase.ts | V11:443 | ❌ | `firebase.ts` removido em 8c30c06d2; sem FCM/Web Push: grep `pushManager\|VAPID` em src → 0 (06-INTEGRACOES.md:105); `public/sw.js` tem handler `push` órfão | assinatura push + VAPID |
| src/integrations/slack.ts | V11:440 | ❌ | `src/integrations/slack.ts` removido em 70251ad0f; `send-alert-notification` só trata email/telegram/whatsapp/webhook (index.ts:93,154,216,251); Slack só em `observability/alertmanager/visao-routing.yml` sem container (06-INTEGRACOES.md:125) | canal Slack (ou webhook genérico documentado) |
| src/integrations/sms.ts | V11:442 | ❌ | `src/integrations/sms.ts` removido em 8c30c06d2; grep `twilio\|sms` em supabase/functions/send-alert-notification → 0 | canal SMS |
| lib/pushManager.ts | V12:305 | ❌ | `src/lib/pushManager.ts` removido em 8331ab268; nenhum `pushManager.subscribe` em src (06-INTEGRACOES.md:105) | idem |

### Facial/Biometria

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| src/components/recognition/FaceComparator.tsx | V11:403 | ⚪ | nunca existiu como componente; comparação em `src/lib/faces/referenceMatch.ts` | — |
| src/components/recognition/FaceDetector.tsx | V11:401 | ⚪ | nunca existiu como componente; detecção facial em `src/lib/faces/*`, `src/lib/insightface/*`, hook `useStreamFaceDetection` | — |
| src/components/recognition/FaceEncoder.tsx | V11:402 | ⚪ | nunca existiu como componente; encoding em `src/lib/insightface/` | — |

### ALPR

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| src/components/recognition/LicensePlateReader.tsx | V11:404 | ⚪ | nunca existiu; ALPR em `src/components/ALPRDashboard.tsx` + `src/components/alpr/*` (alcançáveis) | — |

### Gravações/Evidências

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| VideoPlayer.tsx | V12:64 | 🟨 | `src/components/VideoPlayer.tsx` alcançável (via `CameraModal.tsx:110`) mas é falso: sem `<video>`/src (grep → 0), eventos `mockEvents` hardcoded (linhas 32-37) usados por padrão (CameraModal não passa `events`) | tocar stream/gravação real e eventos do banco |

### Analytics/Relatórios

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| excelService.ts | V12:112 | ❌ | `excelService.ts` removido em ab7401526; sem lib xlsx; `AnalyticsPage.tsx:319` oferece XLSX sem implementação | — |
| xlsx | V11:140 | ❌ | `xlsx` ausente de package.json; e `src/pages/AnalyticsPage.tsx:245-256` (rota alcançável) mostra toast "Exportando relatório em XLSX/PDF" mas só implementa CSV — XLSX e PDF não geram arquivo | implementar export XLSX/PDF ou esconder as opções |
| src/components/recognition/HeatmapOverlay.tsx | V11:408 | ⚪ | `heatmapoverlay/HeatmapOverlay.tsx` removido em 87600b3dc; heatmap real `src/components/HeatmapVisualization.tsx` + `src/pages/HeatmapPage.tsx` (alcançáveis) | — |
| pdfService.ts | V12:111 | ⚪ | `pdfService.ts` removido em ab7401526; PDF via `src/lib/pdfGenerator.ts`; export PDF de AnalyticsPage.tsx:323 não implementado | — |
| src/components/recognition/PeopleCounter.tsx | V11:407 | ⚪ | `peoplecounter/PeopleCounter.tsx` removido em 9152bd227; contagem via `PeopleCountWidget` (widgets) | — |
| src/components/dashboard/DashboardFooter.tsx | V11:419 | ⚪ | nunca existiu | — |
| src/components/dashboard/DashboardChart.tsx | V11:414 | ⚪ | nunca existiu nesse caminho; dashboard real em `src/components/dashboard/*` (CameraStreamCard, WidgetLayoutConfig alcançáveis) | — |
| src/components/dashboard/DashboardGrid.tsx | V11:416 | ⚪ | nunca existiu; grid em `src/components/dashboard/DashboardCameraGrid.tsx` | — |
| src/components/dashboard/DashboardSidebar.tsx | V11:418 | ⚪ | nunca existiu; navegação lateral em `src/components/layout/` | — |
| src/components/dashboard/DashboardHeader.tsx | V11:417 | ⚪ | removido em 87600b3dc | — |
| src/components/dashboard/DashboardWidget.tsx | V11:415 | ⚪ | removido em 87600b3dc; widgets em `src/components/widgets/*` | — |

### IA/ML

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| aiService.ts | V12:105 | ⚪ | criado e removido em limpeza `928de7ac5` | — |
| (2) mlService.ts, ocrService.ts | V12:106, V12:107 | ⚪ | criado e removido em limpeza `ab7401526` | — |
| src/components/recognition/ObjectDetector.tsx | V11:405 | ⚪ | nunca existiu; detecção de objetos via coco-ssd em `src/hooks/usePPEDetection.ts`/`useMLModels.ts` (alcançáveis) | — |
| src/components/recognition/MotionDetector.tsx | V11:406 | ⚪ | nunca existiu; motion em regras (`src/components/automation/constants.ts`) e `useMotionMasks` | — |

### Auth/RBAC/Multi-tenant/Segurança

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| src/lib/inputSanitization.ts | V11:311 | 🟨 | `src/lib/inputSanitization.ts` nunca existiu; equivalente `src/lib/sanitization.ts` existe mas está fora de reachable.txt (grep → 0 no grafo) | usar sanitização nos formulários ou apagar |
| src/lib/sessionManager.ts | V11:313 | 🟨 | `src/lib/sessionManager.ts` removido em 8331ab268; grep `SessionTimeout\|sessionTimeout\|IdleTimeout\|inactivity` → 2 arquivos, 0 alcançáveis; `.env.development` declara `VITE_SESSION_TIMEOUT` sem uso alcançável | timeout de sessão por inatividade |
| Credencial no rodapé: "github_pat_<prefixo-omitido>..." em doc versionado | V14:814, V15:578 | 🟨 | prefixo de PAT fine-grained (truncado) commitado em `docs/PLANO_MELHORIAS_V14_PENDENTES.md:814` e `docs/PLANO_MELHORIAS_V15.md:578`; NÃO VERIFICADO se o token ainda é válido | rotacionar o PAT de origem (regra AGENTS.md) e remover a linha |
| src/middleware/contentSecurityPolicy.ts | V11:308 | ⚪ | `contentSecurityPolicy.ts` removido em 8331ab268; CSP checada por `npm run check:csp` (`scripts/check-csp-allowlist.mjs`) | — |
| src/middleware/helmet.ts | V11:310 | ⚪ | `helmet.ts` nunca existiu; headers via `vercel.json`/`public/_headers` | — |
| lib/auditTrail.ts | V12:273 | ⚪ | `src/lib/auditTrail.ts` removido em 8331ab268; substituto `src/hooks/useAuditLogs.ts` (alcançável) lê `audit_logs` | — |
| src/lib/passwordPolicy.ts | V11:312 | ⚪ | `src/lib/passwordPolicy.ts` removido em 8331ab268; substituto `src/components/ui/PasswordStrength.tsx` usado em `src/pages/auth/AuthForms.tsx` (alcançáveis) | — |
| src/lib/twoFactorAuth.ts | V11:315 | ⚪ | `src/lib/twoFactorAuth.ts` removido em 8331ab268; substituto MFA Supabase em `src/components/security/SecurityMFAPanel.tsx` (alcançável, `auth.mfa`) | — |
| src/middleware/cors.ts | V11:309 | ⚪ | `src/middleware/cors.ts` nunca existiu; CORS é das edges (`supabase/functions/_shared`) — middleware no browser não se aplica | — |
| src/lib/encryption.ts | V11:307 | ⚪ | criado e removido em limpeza `3ab008ced` | — |
| (9) src/lib/tokenBlacklist.ts, lib/biometricAuth.ts, lib/intrusionDetection.ts, lib/anomalyDetection.ts, lib/encryptedStorage.ts, lib/secureSession.ts, lib/keyRotation.ts, lib/complianceChecker.ts, lib/threatMonitor.ts | V11:314, V12:266, V12:268, V12:269, V12:270, V12:271, V12:272, V12:274, V12:275 | ⚪ | criado e removido em limpeza `8331ab268` | — |
| lib/deviceFingerprint.ts | V12:267 | ⚪ | criado e removido em limpeza `fc7a044ab` | — |

### API/SDK/Webhooks

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| docs/API_REFERENCE.md | V12:237, V14:298 | 🟨 | `docs/API_REFERENCE.md:6` base `https://api.visao.app/v1` (domínio fictício); API real é a edge `public-api` | alinhar com edge `public-api` |
| docs/SDK.md | V12:238 | 🟨 | `docs/SDK.md:11` manda `npm install @visao/sdk` — pacote não publicado; SDK real é `src/sdk/visao-api-client.ts` (86 linhas) interno | corrigir doc ou publicar pacote |
| docs/WEBHOOKS.md | V12:236 | 🟨 | `docs/WEBHOOKS.md` lista 8 eventos; só `alert.created` é emitido (`send-alert-notification/index.ts:251`); `recognition.match` → 0 ocorrências em src/ e supabase/functions | emitir eventos ou corrigir doc |

### Integrações externas

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| docs/INTEGRATIONS.md | V12:235 | 🟨 | `docs/INTEGRATIONS.md` existe mas descreve bot Telegram com comandos, templates Resend e Web Push que não existem (docs/estado/06-INTEGRACOES.md:186-188) | reescrever com o estado real |
| src/integrations/gstreamer.ts | V11:433 | ⚪ | criado e removido em limpeza `70251ad0f` | — |
| (15) src/integrations/ffmpeg.ts, src/integrations/aws.ts, src/integrations/azure.ts, src/integrations/gcp.ts, src/integrations/s3.ts, openai.ts, anthropic.ts, twitch.ts, youtube.ts, google-calendar.ts, microsoft-graph.ts, stripe.ts, mercadopago.ts, zoom.ts, discord.ts | V11:432, V11:449, V11:450, V11:451, V11:452, V12:119, V12:120, V12:121, V12:122, V12:123, V12:124, V12:125, V12:126, V12:127, V12:128 | ⚪ | criado e removido em limpeza `8c30c06d2` | — |
| (3) geocodingService.ts, weatherService.ts, paymentService.ts | V12:108, V12:109, V12:110 | ⚪ | criado e removido em limpeza `928de7ac5` | — |
| calendarService.ts | V12:113 | ⚪ | criado e removido em limpeza `ab7401526` | — |

### Mobile/PWA/Offline

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| components/InstallBanner.tsx | V12:302 | ⚪ | `InstallBanner.tsx` removido em c171dbb33; PWA instalável abandonado (sw.js push-only, `PWAMigrationBanner`); grep `beforeinstallprompt` → 0 | — |
| components/UpdateBanner.tsx | V12:303 | ⚪ | `UpdateBanner.tsx` removido em c171dbb33; substituído por buildVersion watcher | — |
| lib/backgroundSync.ts | V12:304 | ⚪ | `backgroundSync.ts` removido em 8331ab268; há `src/hooks/useOfflineSync.ts` | — |
| lib/cacheStrategy.ts | V12:306 | ⚪ | `cacheStrategy.ts` removido em 306af750c; SW deliberadamente não cacheia (`public/sw.js:1`) | — |
| public/offline.html | V11:362 | ⚪ | `public/offline.html` ausente; decisão: `public/sw.js:1-3` é "Push-only service worker. NEVER caches app shell" + `PWAMigrationBanner.tsx` limpa PWA antigo | — |
| hooks/useInstallPrompt.ts | V12:300 | ⚪ | `useInstallPrompt.ts` removido em 9be293d3a; idem (grep `beforeinstallprompt` → 0) | — |
| hooks/useUpdatePrompt.ts | V12:301 | ⚪ | `useUpdatePrompt.ts` removido em 9be293d3a; atualização detectada por `src/lib/buildVersion.ts` + `src/main.tsx:26` | — |

### i18n

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| src/config/locale.ts | V13:434 | 🟨 | `src/config/locale.ts` existe (94 l.) mas está em unreachable.txt (grep `config/locale` em src → 0 importadores) | usar ou apagar |
| "Sem i18n: estrutura de internacionalização removida" | V13:521-522, V13:534 | 🟨 | `src/i18n/index.ts` + `src/i18n/locales/` ainda existem; grep `src/i18n` em reachable.txt → 0 (código morto); `src/config/locale.ts` também inalcançável | apagar resíduo i18n |
| Fase 16 Internacionalização (8 itens; tabela vazia no doc) | V11:456-460 | ⚪ | tabela sem linhas (V11:460); i18n descartado em V13:521-540 ("Sistema apenas PT-BR") | — |

### Acessibilidade

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| src/components/AriaLive.tsx | V11:325 | ⚪ | criado e removido em limpeza `c171dbb33` | — |

### UX/Componentes

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| Dock.tsx | V12:319 | 🟨 | `src/components/Dock.tsx` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| FloatingAction.tsx | V12:320 | 🟨 | `src/components/FloatingAction.tsx` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| Gauge.tsx | V12:39 | 🟨 | `src/components/Gauge.tsx` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| Spotlight.tsx | V12:315 | 🟨 | `src/components/Spotlight.tsx` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| Timeline.tsx | V12:37 | 🟨 | `src/components/Timeline.tsx` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| Tour.tsx | V12:316 | 🟨 | `src/components/Tour.tsx` em unreachable.txt; onboarding real é `src/components/OnboardingTour.tsx` (alcançável) — duplicado morto | apagar Tour.tsx ou ligá-lo |
| src/components/ui/combobox.tsx | V11:153 | 🟨 | `src/components/ui/combobox.tsx` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| CommandPalette.tsx | V12:318 | ❌ | `CommandPalette.tsx` removido em c171dbb33; grep `CommandDialog\|cmdk` → 2 arquivos, 0 alcançáveis (`src/components/GlobalSearch.tsx` em unreachable.txt) | ligar paleta Cmd+K a uma entrada da UI |
| FeedbackWidget.tsx | V12:323 | ❌ | `FeedbackWidget.tsx` removido em c171dbb33; grep `FeedbackWidget\|feedback` em src → 0; sem tabela de feedback | widget + tabela com RLS |
| public/og-image.png | V11:369 | ❌ | `public/og-image.png` ausente, mas `index.html:32` e `:55` referenciam `/og-image.png` (og:image e twitter:image) → link quebrado | adicionar a imagem |
| public/twitter-image.png | V11:370 | ❌ | `public/twitter-image.png` ausente (index.html:55 aponta para og-image.png, também ausente) | idem |
| src/components/Canonical.tsx | V11:354 | ⚪ | `Canonical.tsx` nunca existiu (git log → sem registro); SEO feito por `src/components/PageMeta.tsx` (alcançável) | — |
| src/components/Robots.tsx | V11:356 | ⚪ | `Robots.tsx` nunca existiu; há `public/robots.txt` estático | — |
| src/components/Sitemap.tsx | V11:355 | ⚪ | `Sitemap.tsx` nunca existiu; há `public/sitemap.xml` estático | — |
| MediaRecorder.tsx | V12:67 | ⚪ | criado e removido em limpeza `38b3454e0` | — |
| src/components/ui/date-picker.tsx | V11:155 | ⚪ | criado e removido em limpeza `61ed4d47f` | — |
| src/components/ui/data-table.tsx | V11:154 | ⚪ | criado e removido em limpeza `af9c5dd4f` | — |
| (25) TreeView.tsx, Gantt.tsx, Kanban.tsx, Sankey.tsx, Treemap.tsx, Sunburst.tsx, NetworkGraph.tsx, WordCloud.tsx, RichTextEditor.tsx, CodeEditor.tsx, ImageCropper.tsx, ColorPickerAdvanced.tsx, SignaturePad.tsx, FileUploadZone.tsx, TagsInput.tsx, MaskedInput.tsx, PhoneInput.tsx, AddressAutocomplete.tsx, AudioPlayer.tsx, ImageGallery.tsx, ScreenCapture.tsx, Confetti.tsx, Hotkeys.tsx, ContextualHelp.tsx, Changelog.tsx | V12:34, V12:35, V12:36, V12:38, V12:40, V12:41, V12:42, V12:43, V12:49, V12:50, V12:51, V12:52, V12:53, V12:54, V12:55, V12:56, V12:57, V12:58, V12:65, V12:66, V12:68, V12:314, V12:317, V12:321, V12:322 | ⚪ | criado e removido em limpeza `c171dbb33` | — |

### Performance

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| src/components/LazyLoad.tsx | V11:335 | 🟨 | `src/components/LazyLoad.tsx` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| Métricas V12: coverage 85%, Lighthouse 95/100, bundle <400KB, TTI <2s, FCP <1s | V12:391-398 | 🟨 | coverage 7.92% (❌); `lighthouse.yml` e `lighthouse-budgets.json` existem; bundle/TTI/FCP NÃO VERIFICADO (sem node_modules, sem build) | medir em build real |
| (6) src/components/SuspenseWrapper.tsx, src/lib/codeSplitting.ts, src/lib/bundleAnalyzer.ts, src/lib/serviceWorker.ts, src/lib/webWorker.ts, src/lib/sharedWorker.ts | V11:336, V11:338, V11:339, V11:340, V11:341, V11:342 | ❌ | arquivo ausente; nunca existiu (git log --diff-filter=D → sem registro) | — |
| (9) lib/resourceHints.ts, lib/imageOptimizer.ts, lib/lazyModules.ts, lib/memoryManager.ts, lib/connectionPool.ts, lib/requestDedup.ts, lib/renderOptimizer.ts, lib/bundleOptimizer.ts, lib/criticalCSS.ts | V12:332, V12:333, V12:334, V12:335, V12:336, V12:337, V12:338, V12:339, V12:340 | ⚪ | criado e removido em limpeza `8331ab268` | — |

### Dados/Banco

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| db:seed | V11:71 | 🟨 | `"db:seed": "supabase db seed"` — CLI `supabase` não está em package.json; subcomando `db seed` não existe na CLI Supabase (NÃO VERIFICADO: CLI não instalada aqui) | usar `supabase db reset`/seed.sql pelo fluxo de banco.md |
| db:studio | V11:72 | 🟨 | `"db:studio": "supabase studio"` — não é subcomando da CLI Supabase (Studio sobe via `supabase start`) — NÃO VERIFICADO: CLI ausente | corrigir comando |

### Infra/Deploy

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| .github/workflows/blue-green.yml | V12:259 | 🟨 | `blue-green.yml`: build `\|\| true` + echo de summary; sem troca de ambiente | deploy real ou apagar |
| .github/workflows/canary-deploy.yml | V12:258 | 🟨 | `canary-deploy.yml`: `npm run build \|\| true` + echo "Canary build ready" | deploy canário real |
| docker:push | V11:75 | 🟨 | `docker:push` = `docker push visao` sem registry/namespace → tentaria docker.io/library/visao | definir registry |
| docker:run | V11:74 | 🟨 | `docker:run` mapeia `-p 3000:3000` mas Dockerfile:47 `EXPOSE 80` (nginx) → porta errada | `-p 3000:80` |
| .github/workflows/k8s-deploy.yml | V12:255 | 🟨 | `k8s-deploy.yml`: build `\|\| true` + echo "Build ready for K8s"; nenhum kubectl/helm | deploy real (ou apagar) |
| nx.json | V11:57 | 🟨 | `nx.json` existe, `nx` não está em package.json (`$schema ./node_modules/nx/...`) | config morta |
| pnpm-workspace.yaml | V11:58 | 🟨 | `pnpm-workspace.yaml` lista `packages/* apps/* libs/* tools/*` (nenhum existe) e catálogo `react ^18.2.0` vs React 19; repo usa npm (AGENTS.md) | config morta e contraditória |
| .github/workflows/rollback.yml | V12:257 | 🟨 | `rollback.yml`: checkout do ref + echo "Rolling back to"; não faz rollback | rollback via Vercel API |
| .github/workflows/terraform.yml | V12:256 | 🟨 | `terraform.yml` (11 linhas): só `echo "✅ Infrastructure as Code ready"`; não existe `*.tf` no repo | IaC real ou apagar |
| turbo.json | V11:56 | 🟨 | `turbo.json` existe, mas `turbo` não está em package.json e repo não é monorepo (outputs `.next/**`) | config morta: remover ou adotar Turborepo |

### Observabilidade

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| lib/healthCheck.ts | V12:287 | ⚪ | `src/lib/healthCheck.ts` removido em 8331ab268; substituto edge `supabase/functions/health/` (+index.test.ts); edge_callers.txt: health src_callers=0 (consumo externo/monitor) | — |
| lib/opentelemetry.ts | V12:283 | ⚪ | `src/lib/opentelemetry.ts` removido em 8331ab268; grep `opentelemetry` em src → 0; observabilidade real em `observability/` (Prometheus/Grafana/Alertmanager) | — |
| (8) lib/prometheus.ts, lib/grafana.ts, lib/jaeger.ts, lib/statusPage.ts, lib/alertManager.ts, lib/incidentManager.ts, lib/sla.ts, lib/costMonitor.ts | V12:284, V12:285, V12:286, V12:288, V12:289, V12:290, V12:291, V12:292 | ⚪ | criado e removido em limpeza `8331ab268` | — |

### CI/CD

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| bundle-size | V11:64 | 🟨 | `"bundle-size": "size-limit"` (package.json:34) mas não há chave `size-limit` em package.json nem `.size-limit*`; `@size-limit/preset-app` ausente → size-limit não tem o que medir | config de limites + preset |
| lint:css | V11:79 | 🟨 | `"lint:css": "stylelint \"**/*.css\""` com stylelint ^18 instalado, mas sem `.stylelintrc*`/`stylelint.config.*` nem chave em package.json → stylelint aborta "No configuration provided" | criar config do stylelint |
| release | V11:81 | 🟨 | `"release": "semantic-release"` mas `semantic-release` AUSENTE de package.json | instalar/configurar ou remover script |
| size-limit | V11:83 | 🟨 | `"size-limit": "size-limit"` (package.json:76) — mesmo problema: sem configuração de limites | config de limites |
| accessibility.yml | V11:94 | 🟨 | `.github/workflows/accessibility.yml` (25 linhas): workflow só faz `npm install … \|\| true` + `npm run build \|\| true` + `echo ✅` no summary (continue-on-error); nunca falha nem executa o que o nome promete | implementar o job real ou apagar o workflow |
| cd.yml | V11:91 | 🟨 | `.github/workflows/cd.yml` (25 linhas): workflow só faz `npm install … \|\| true` + `npm run build \|\| true` + `echo ✅` no summary (continue-on-error); nunca falha nem executa o que o nome promete | implementar o job real ou apagar o workflow |
| .github/workflows/feature-flags.yml | V12:260 | 🟨 | `.github/workflows/feature-flags.yml` (25 linhas): workflow só faz `npm install … \|\| true` + `npm run build \|\| true` + `echo ✅` no summary (continue-on-error); nunca falha nem executa o que o nome promete | implementar ou apagar |
| performance.yml | V11:93 | 🟨 | `.github/workflows/performance.yml` (25 linhas): workflow só faz `npm install … \|\| true` + `npm run build \|\| true` + `echo ✅` no summary (continue-on-error); nunca falha nem executa o que o nome promete | implementar o job real ou apagar o workflow |
| size.yml | V11:92 | 🟨 | `.github/workflows/size.yml` (25 linhas): workflow só faz `npm install … \|\| true` + `npm run build \|\| true` + `echo ✅` no summary (continue-on-error); nunca falha nem executa o que o nome promete | implementar o job real ou apagar o workflow |
| visual-regression.yml | V11:95 | 🟨 | `.github/workflows/visual-regression.yml` (25 linhas): workflow só faz `npm install … \|\| true` + `npm run build \|\| true` + `echo ✅` no summary (continue-on-error); nunca falha nem executa o que o nome promete | implementar o job real ou apagar o workflow |
| .github/workflows/dependency-audit.yml | V12:253 | 🟨 | `dependency-audit.yml`: `npm audit --audit-level=none \|\| true` + echo ✅ | idem |
| .github/workflows/docker-security.yml | V12:254 | 🟨 | `docker-security.yml`: só `grep -q USER Dockerfile` e escreve aviso no summary; sem scanner (Trivy/Hadolint) | scanner real |
| prettier.config.js | V11:55 | 🟨 | `prettier.config.js` existe mas `.prettierrc` também existe; Prettier resolve `.prettierrc` antes de `prettier.config.js` → config morta/duplicada (printWidth 100 vs .prettierrc) | remover um dos dois configs |
| .github/workflows/security-scan.yml | V12:252 | 🟨 | `security-scan.yml`: `npm audit --audit-level=none \|\| true` + continue-on-error; nunca falha | audit com nível e sem `\|\| true` |
| .github/workflows/stress-test.yml | V12:251 | 🟨 | `stress-test.yml`: `npm run build \|\| true` + echo "ready for stress testing"; não roda `tests/load/k6-*.js` | executar k6 |
| "Workflows configurados" (34) | PROMPT:14, PROMPT:36 | 🟨 | hoje 45 em `.github/workflows`; 15 dos planejados neste lote são teatro (`\|\| true` + echo ✅) | — |
| Pendência "GitHub Actions billing — workflows não executam" | PROMPT:42 | ⚪ | obsoleto: CI roda hoje (AGENTS.md:71-72: main vermelha em lockfile/QA Console/Security — logo executa) | — |

### Testes

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| Pendência "Testes locais — verificar build/test" | PROMPT:44 | 🟨 | NÃO VERIFICADO nesta sessão: `node_modules` ausente; main vermelha (AGENTS.md:71-72) | rodar `npm ci` + suite |
| Checklist de qualidade por item (TS strict, JSDoc, ≥80% coverage, Storybook story, WCAG AA) | V12:376-385 | 🟨 | TS strict ok (`type-check:strict`, package.json:95); coverage real 7.92% (`coverage-baseline.json`); 16 stories no repo inteiro; WCAG: só `a11y-axe.yml` em rotas críticas | cobertura e stories |
| Storybook funcional (premissa das 88 stories V14 e 51 UI V15; `chromatic.yml`) | V14 Fase 2 / V15:32 / V14:297 | 🟨 | `.storybook/main.ts:4-8` usa `@storybook/addon-links` e `addon-interactions` (ausentes de package.json); pacote `storybook` (CLI do script `storybook dev`) ausente; `@storybook/addon-essentials ^8.0.0` com `@storybook/react-vite ^10.6.6` (majors incompatíveis); `chromatic.yml` só faz `npm run build \|\| true` | alinhar deps Storybook 10 ou remover Storybook |
| STORYBOOK.md | V14:297 | 🟨 | `docs/STORYBOOK.md` existe (162 l.), mas Storybook não roda (ver item Storybook) | consertar Storybook |
| TESTING.md | V14:295 | 🟨 | `docs/TESTING.md:57-60` diz thresholds 80/75/80/80%; `coverage-baseline.json` real = 7.92% statements / 8.71% lines | atualizar com cobertura real |
| e2e:ci | V11:77 | 🟨 | `e2e:ci` = `cypress run --headless`: mesmo baseUrl errado (5173≠8080) e nenhum workflow o chama | idem |
| e2e:headed | V11:76 | 🟨 | `e2e:headed` = `cypress open`; `cypress.config.ts:5` baseUrl `http://localhost:5173` mas Vite serve em 8080 (`vite.config.ts:23`); nenhum workflow roda Cypress (grep `cypress run` em .github/workflows → 0) | alinhar baseUrl e/ou remover Cypress (Playwright é o E2E do CI) |
| lib/__tests__/security.test.ts | V12:182 | 🟨 | `src/lib/security.ts` não existe; único teste de segurança é `cypress/e2e/security.cy.ts`, que nenhum workflow executa (grep `cypress run` em .github/workflows → 0) | — |
| Playwright E2E para "todas as 23 páginas" (itens 212-234) | V11:479-481 | 🟨 | `tests/e2e/` tem 28 specs; `smoke-pages.spec.ts` cobre 3 páginas (dashboard/heatmap/analytics); `qa-console-sweep.spec.ts:23` varre ROUTES, mas o workflow "QA Console Full Sweep" está vermelho na main (AGENTS.md:72); routes.txt = 89 paths | smoke por rota com sessão real |
| e2e/api-integration.spec.ts | V12:211 | 🟨 | `tests/e2e/api-integration.spec.ts` removido em 642a944c1; resta `cypress/e2e/api-integration.cy.ts`, que nenhum workflow roda e cujo baseUrl (5173) não bate com Vite (8080) | portar para Playwright (tests/e2e) |
| e2e/full-workflow.spec.ts | V12:202 | 🟨 | `tests/e2e/full-workflow.spec.ts` removido em 642a944c1; resta `cypress/e2e/full-workflow.cy.ts`, que nenhum workflow roda e cujo baseUrl (5173) não bate com Vite (8080) | portar para Playwright (tests/e2e) |
| e2e/multi-camera.spec.ts | V12:203 | 🟨 | `tests/e2e/multi-camera.spec.ts` removido em 642a944c1; resta `cypress/e2e/multi-camera.cy.ts`, que nenhum workflow roda e cujo baseUrl (5173) não bate com Vite (8080) | portar para Playwright (tests/e2e) |
| e2e/offline-mode.spec.ts | V12:205 | 🟨 | `tests/e2e/offline-mode.spec.ts` removido em 642a944c1; resta `cypress/e2e/offline-mode.cy.ts`, que nenhum workflow roda e cujo baseUrl (5173) não bate com Vite (8080) | portar para Playwright (tests/e2e) |
| e2e/real-time-alerts.spec.ts | V12:204 | 🟨 | `tests/e2e/real-time-alerts.spec.ts` removido em 642a944c1; resta `cypress/e2e/real-time-alerts.cy.ts`, que nenhum workflow roda e cujo baseUrl (5173) não bate com Vite (8080) | portar para Playwright (tests/e2e) |
| integration/face-recognition.test.ts | V12:195 | 🟨 | `tests/integration/face-recognition.test.ts` removido em 16a854de2; só `cypress/e2e/face-recognition.cy.ts` (39 linhas, fora do CI) | — |
| vitest.setup.ts | V13:431 | 🟨 | `vitest.setup.ts` existe na raiz, mas `vitest.config.ts:13` usa `setupFiles: ['./src/test/setup.ts']` → arquivo morto | apagar ou apontar setupFiles |
| performance/load-test.ts | V12:217 | 🟨 | existe `tests/load/k6-load-test.js` (k6), mas `stress-test.yml` não o executa e não há script npm que o chame | ligar k6 a workflow/script |
| e2e/security.spec.ts | V12:210 | 🟨 | não há `tests/e2e/security.spec.ts`; só `cypress/e2e/security.cy.ts` (fora do CI; baseUrl 5173 ≠ Vite 8080) | portar para Playwright |
| Stories UI | V15:207 | ❌ | 0 stories em `src/components/ui/` (`git ls-files "*.stories.*"` → 16, todas em widgets/cameras/settings) | 51 stories |
| Testes de componente (11): AccessDenied, Dock, FloatingAction, Gauge, Head, LazyComponent, LiveRegion, Meta, Spotlight, Timeline, Tour | V13:55, V13:71, V13:74, V13:76, V13:77, V13:89, V13:90, V13:93, V13:108, V13:112, V13:113 | ❌ | nenhum `*.test.*`/`*.spec.*` com o nome (git ls-files: 221 testes no repo); fontes existem em `src/components/` (em unreachable.txt — testar código morto não agrega) | escrever teste |
| Testes de config (8): api, env, features, ipWhitelist, locale, routes, supabase, theme | V15:173, V15:174, V15:175, V15:176, V15:177, V15:179, V15:181, V15:182 | ❌ | nenhum `*.test.*`/`*.spec.*` com o nome (git ls-files: 221 testes no repo); fontes existem em `src/config/` (em unreachable.txt — testar código morto não agrega) | escrever teste |
| Testes de constant (1): app | V15:147 | ❌ | nenhum `*.test.*`/`*.spec.*` com o nome (git ls-files: 221 testes no repo); fontes existem em `src/constants/` (alcançáveis) | escrever teste |
| Testes de constant (19): animations, api, breakpoints, colors, endpoints, errors, events, features, keybindings, keys, messages, permissions, regex, roles, routes, status, transitions, validation, zIndex | V15:145, V15:146, V15:148, V15:149, V15:150, V15:151, V15:152, V15:153, V15:154, V15:155, V15:156, V15:157, V15:158, V15:159, V15:160, V15:161, V15:162, V15:163, V15:164 | ❌ | nenhum `*.test.*`/`*.spec.*` com o nome (git ls-files: 221 testes no repo); fontes existem em `src/constants/` (em unreachable.txt — testar código morto não agrega) | escrever teste |
| Testes de hook (22): useCameras, useNotifications, useStorage, useAlerts, useRealtimeAlerts, useFaceRecognitionAlerts, usePlateDetections, useZoneDetection, useRules, useContinuousAnalysis, useVideoStream, useMediaMTX, useStreamFaceDetection, useFaceAPI, useFaceDetection, useRealtimeRecognition, useImageAnalysis, usePPEDetection, use-toast, useMapboxToken, useOnlineStatus, useOnboardingTour | V13:133, V13:191, V13:213, V14:49, V14:50, V14:52, V14:53, V14:54, V14:55, V14:66, V14:68, V14:69, V14:71, V14:79, V14:80, V14:81, V14:82, V14:84, V14:97, V14:107, V14:110, V14:118 | ❌ | nenhum `*.test.*`/`*.spec.*` com o nome (git ls-files: 221 testes no repo); fontes existem em `src/hooks/` (alcançáveis) | escrever teste |
| Testes de hook (26): useAsync, useClipboard, useDebounce, useEventListener, useFaceRecognition, useForm, useHover, useInterval, useLatest, useLocalStorage, useLockBodyScroll, useMap, useMediaQuery, useMounted, usePagination, useScrollPosition, useSet, useThrottle, useTimeout, useToggle, useWindowSize, useSettings, usePerformance, useKeyboardShortcuts, useInfiniteScroll, useCopyToClipboard | V13:129, V13:135, V13:143, V13:151, V13:157, V13:160, V13:162, V13:166, V13:173, V13:177, V13:178, V13:179, V13:188, V13:189, V13:195, V13:210, V13:211, V13:214, V13:215, V13:216, V13:218, V14:103, V14:108, V14:119, V14:120, V14:121 | ❌ | nenhum `*.test.*`/`*.spec.*` com o nome (git ls-files: 221 testes no repo); fontes existem em `src/hooks/` (em unreachable.txt — testar código morto não agrega) | escrever teste |
| Testes de layout (4): AuthLayout, DashboardLayout, ErrorLayout, MinimalLayout | V13:418, V13:419, V13:420, V13:422 | ❌ | nenhum `*.test.*`/`*.spec.*` com o nome (git ls-files: 221 testes no repo); fontes existem em `src/layouts/` (em unreachable.txt — testar código morto não agrega) | escrever teste |
| Testes de middleware (4): errorHandler, ipWhitelist, logging, validation | V13:391, V13:393, V13:394, V13:396 | ❌ | nenhum `*.test.*`/`*.spec.*` com o nome (git ls-files: 221 testes no repo); fontes existem em `src/middleware/` (em unreachable.txt — testar código morto não agrega) | escrever teste |
| Testes de provider (5): AnalyticsProvider, AppProviders, ModalProvider, QueryProvider, ToastProvider | V13:404, V13:405, V13:406, V13:407, V13:409 | ❌ | nenhum `*.test.*`/`*.spec.*` com o nome (git ls-files: 221 testes no repo); fontes existem em `src/providers/` (em unreachable.txt — testar código morto não agrega) | escrever teste |
| Stories de componente (16): ExportMenu, HeatmapVisualization, HighlightText, MultiCameraRecognition, OnboardingTour, PageSkeletons, PaginationControls, ProtectedRoute, RecognitionAnalytics, RuleCard, SeverityBadge, StreamConfigPanel, TelegramConfigPanel, TimeAgo, UserAvatar, VideoStreamPlayer | V14:150, V14:163, V14:175, V14:198, V14:206, V14:208, V14:210, V14:219, V14:220, V14:222, V14:234, V14:239, V14:249, V14:250, V14:256, V14:257 | ❌ | `git ls-files '*.stories.*'` → 16 arquivos, nenhum destes; componentes existem (alcançáveis); Storybook quebrado (ver linha Storybook) | story (e Storybook funcional) |
| Stories de componente (18): AccessDenied, Dock, ErrorFallback, FloatingAction, Gauge, Head, KeyboardShortcuts, LazyComponent, LiveRegion, LoadingOverlay, Meta, NavLink, RuleEditor, Spotlight, StatCard, TableSkeleton, Tour, TourHighlight | V14:132, V14:148, V14:149, V14:154, V14:162, V14:174, V14:190, V14:192, V14:193, V14:194, V14:197, V14:204, V14:223, V14:237, V14:238, V14:242, V14:251, V14:252 | ❌ | `git ls-files '*.stories.*'` → 16 arquivos, nenhum destes; componentes existem (em unreachable.txt); Storybook quebrado (ver linha Storybook) | story (e Storybook funcional) |
| Testes de componente UI (shadcn) (34): button, input, label, checkbox, radio-group, select, textarea, switch, slider, toggle, alert, alert-dialog, toast, toaster, sonner, badge, progress, skeleton, card, dialog, sheet, popover, tooltip, accordion, collapsible, tabs, separator, dropdown-menu, scroll-area, table, calendar, avatar, carousel, toggle-group | V15:54, V15:55, V15:56, V15:57, V15:58, V15:59, V15:60, V15:61, V15:62, V15:63, V15:69, V15:70, V15:71, V15:72, V15:73, V15:74, V15:75, V15:76, V15:82, V15:83, V15:85, V15:86, V15:87, V15:89, V15:90, V15:91, V15:92, V15:101, V15:107, V15:113, V15:115, V15:118, V15:119, V15:129 | ❌ | nenhum `*.test.*`/`*.spec.*` com o nome (git ls-files: 221 testes no repo); fontes existem em `src/components/ui/` (alcançáveis) | escrever teste |
| Testes de componente UI (shadcn) (14): drawer, hover-card, aspect-ratio, breadcrumb, context-menu, menubar, navigation-menu, sidebar, pagination, chart, form, input-otp, command, combobox | V15:84, V15:88, V15:93, V15:100, V15:102, V15:103, V15:104, V15:105, V15:106, V15:117, V15:125, V15:126, V15:127, V15:128 | ❌ | nenhum `*.test.*`/`*.spec.*` com o nome (git ls-files: 221 testes no repo); fontes existem em `src/components/ui/` (em unreachable.txt — testar código morto não agrega) | escrever teste |
| KPIs V13: cobertura total >90%, 100% testes passando, build <5min | V13:493-499 | ❌ | `coverage-baseline.json` 7.92%; "100% passando" NÃO VERIFICADO (node_modules ausente) | — |
| Cobertura de componentes 57.7%→80% (criar testes p/ ~148 componentes) | V11:472-475 | ❌ | `coverage-baseline.json`: statements 7.92%, lines 8.71%, functions 5.15% (gate de CI); só 10 arquivos em `src/components/__tests__` | ~70 p.p. de cobertura |
| test:integration | V11:84 | ❌ | `test:integration` ausente de package.json (python json.load → chave inexistente); pasta `tests/integration/` removida em 16a854de2 | criar suíte de integração |
| integration/alert-notification.test.ts | V12:194 | ❌ | `tests/integration/alert-notification.test.ts` removido em 16a854de2; sem substituto (não há `tests/integration/`, script `test:integration` ausente) | suíte de integração contra Postgres descartável |
| integration/camera-stream.test.ts | V12:193 | ❌ | `tests/integration/camera-stream.test.ts` removido em 16a854de2; sem substituto (não há `tests/integration/`, script `test:integration` ausente) | suíte de integração contra Postgres descartável |
| integration/offline-sync.test.ts | V12:196 | ❌ | `tests/integration/offline-sync.test.ts` removido em 16a854de2; sem substituto (não há `tests/integration/`, script `test:integration` ausente) | suíte de integração contra Postgres descartável |
| performance/stress-test.ts | V12:218 | ❌ | `tests/performance/stress-test.ts` removido em 16a854de2; sem substituto | — |
| KPIs V15: cobertura 100%, 0 PRs pendentes, zero vulnerabilidades | V15:422-428 | ❌ | coverage 7.92%; AGENTS.md:63-64 lista fila de PRs Dependabot + #162/#163; vulnerabilidades NÃO VERIFICADO (`security-scan.yml` usa `--audit-level=none \|\| true`) | — |
| KPIs V14: cobertura >95%, stories 100% | V14:588-594 | ❌ | coverage 7.92%; `git ls-files "*.stories.*"` → 16 arquivos (nenhum dos 88 planejados) | — |
| performance/render-benchmark.ts | V12:220 | ❌ | nenhum benchmark de render (`render-benchmark` → 0 arquivos) | — |
| performance/memory-leak.ts | V12:219 | ❌ | nenhum teste de memory leak (`performance/memory-leak.ts` nunca existiu; grep `memory-leak` em tests/ → 0) | — |
| Estado declarado "pós-V14": hooks 119/119 testados, 276 stories, edges 9/9 testadas | V15:13-32 | ❌ | real: 5 arquivos de teste de hook (`src/hooks/**/__tests__` 5 + `src/test/hooks` 2, sendo `src/test/hooks/hooks.test.ts` lógica inline sem importar hook); 16 stories; 74 edges com 8 arquivos de teste (`git ls-files supabase/functions | grep test` → 8) | —(afirmação falsa) |
| src/pages/AcessoNegado.tsx | V14:281 | ❌ | sem `AcessoNegado.test.tsx`; `src/pages/AcessoNegado.tsx` existe | — |
| components/__tests__/AlertCard.test.tsx | V12:174 | ❌ | sem `AlertCard.test.tsx` (removido em 8d859ff62); `src/components/AlertCard.tsx` alcançável | escrever teste |
| components/__tests__/CameraCard.test.tsx | V12:175 | ❌ | sem `CameraCard.test.tsx` (removido em 8d859ff62); `src/components/CameraCard.tsx` alcançável | escrever teste |
| components/__tests__/CameraGrid.test.tsx | V12:173 | ❌ | sem `CameraGrid.test.tsx` (removido em 8d859ff62); `src/components/CameraGrid.tsx` está em unreachable.txt | — |
| index | V15:165 | ❌ | sem `index.test.*` em src/ (`git ls-files \| grep index.test` → só 3 em supabase/functions); `src/constants/index.ts` existe (inalcançável) | teste de barrel |
| src/contexts/index.test.ts | V14:269, V14:285 | ❌ | sem `index.test.*` em src/ (`git ls-files \| grep index.test` → só 3 em supabase/functions); `src/contexts/index.tsx` existe (inalcançável) | teste de barrel |
| src/integrations/index.test.ts | V14:271, V14:286 | ❌ | sem `index.test.*` em src/ (`git ls-files \| grep index.test` → só 3 em supabase/functions); `src/integrations/index.ts` existe (inalcançável) | teste de barrel |
| index | V13:392 | ❌ | sem `index.test.*` em src/ (`git ls-files \| grep index.test` → só 3 em supabase/functions); `src/middleware/index.ts` existe (inalcançável) | teste de barrel |
| index | V13:410 | ❌ | sem `index.test.*` em src/ (`git ls-files \| grep index.test` → só 3 em supabase/functions); `src/providers/index.tsx` existe (inalcançável) | teste de barrel |
| src/stores/index.test.ts | V14:268, V14:284 | ❌ | sem `index.test.*` em src/ (`git ls-files \| grep index.test` → só 3 em supabase/functions); `src/stores/index.ts` existe (inalcançável) | teste de barrel |
| (2) index, src/utils/index.test.ts | V13:335, V14:267, V14:283 | ❌ | sem `index.test.*` em src/ (`git ls-files \| grep index.test` → só 3 em supabase/functions); `src/utils/index.ts` existe (inalcançável) | teste de barrel |
| src/integrations/supabase/ | V14:280 | ❌ | sem teste para `src/integrations/supabase/` (client.ts, previewAuthStorage.ts); `git ls-files src/integrations` → nenhum *.test.* | — |
| components/__tests__/Dashboard.test.tsx | V12:172 | ❌ | sem teste; `src/components/Dashboard.tsx` existe mas está em unreachable.txt; teste antigo removido em 8d859ff62 | apagar componente morto ou testar o dashboard real (`src/components/dashboard/*`) |
| Testes de componente admin (1): AdminComponent | V15:137 | ⚪ | fonte não existe mais em `src/components/admin/` (removida nas limpezas de 2026-01/04; ex.: `c171dbb33`, `9be293d3a`, `8331ab268`, `00f7f4900`, `8c30c06d2`) | — |
| Testes de componente (38): A11yAnnouncer, AddressAutocomplete, AriaLive, AudioPlayer, Changelog, CodeEditor, CodeSplitBoundary, ColorPickerAdvanced, CommandPalette, Confetti, ContextualHelp, FeedbackWidget, FileUploadZone, Gantt, Hotkeys, ImageCropper, ImageGallery, InstallBanner, JsonLd, Kanban, MaskedInput, MediaRecorder, NetworkGraph, OpenGraph, PhoneInput, RichTextEditor, SEO, Sankey, ScreenCapture, ScreenReaderOnly, SignaturePad, StructuredData, Sunburst, TagsInput, TreeView, Treemap, TwitterCard, UpdateBanner | V13:54, V13:56, V13:57, V13:58, V13:59, V13:60, V13:61, V13:62, V13:63, V13:69, V13:70, V13:72, V13:73, V13:75, V13:78, V13:84, V13:85, V13:86, V13:87, V13:88, V13:91, V13:92, V13:99, V13:100, V13:101, V13:102, V13:103, V13:104, V13:105, V13:106, V13:107, V13:109, V13:110, V13:111, V13:114, V13:115, V13:116, V13:117 | ⚪ | fonte não existe mais em `src/components/` (removida nas limpezas de 2026-01/04; ex.: `c171dbb33`, `9be293d3a`, `8331ab268`, `00f7f4900`, `8c30c06d2`) | — |
| Testes de config (1): sentry | V15:180 | ⚪ | fonte não existe mais em `src/config/` (removida nas limpezas de 2026-01/04; ex.: `c171dbb33`, `9be293d3a`, `8331ab268`, `00f7f4900`, `8c30c06d2`) | — |
| Testes de hook (67): useAbortController, useApi, useAsyncCallback, useAsyncEffect, useAsyncMemo, useCameraStream, useClickOutside, useConfirmDialog, useDebounceCallback, useDeepCompare, useDeepMemo, useDocumentTitle, useDragDrop, useElementSize, useEventCallback, useFeatureFlag, useFetch, useFormValidation, useIdle, useImageLoad, useIntersection, useKeyPress, useLicensePlate, useList, useLoadingState, useMatchMedia, useMeasure, useMediaDevices, useMutationObserver, useOnClickOutside, useOnMount, useOnUnmount, usePortal, usePreferredColorScheme, usePreferredLanguage, usePrevious, useQueryParams, useRafState, useResize, useResizeObserver, useScrollLock, useStateHistory, useUpdateEffect, useWordCloud, useBlacklistAlerts, useRuleActions, useRuleViolations, useRecordings, useCameraSnapshots, useClipRecorder, useStreamRecordings, useGlobalStreamingx, useRecordingConfigs, useRecordingSessions, usePPEConfigs, useAnalysisConfigs, useHeatmapSnapshots, useHeatmapx, useNotificationFlow, useNotificationHistory, useNotificationTemplates, useFeatureFlags, usePermissions, useIPRestrictionx, useNetworkStatus, usePWA, use-mobilex | V13:127, V13:128, V13:130, V13:131, V13:132, V13:134, V13:136, V13:142, V13:144, V13:145, V13:146, V13:147, V13:148, V13:149, V13:150, V13:158, V13:159, V13:161, V13:163, V13:164, V13:165, V13:172, V13:174, V13:175, V13:176, V13:180, V13:181, V13:187, V13:190, V13:192, V13:193, V13:194, V13:196, V13:202, V13:203, V13:204, V13:205, V13:206, V13:207, V13:208, V13:209, V13:212, V13:217, V13:219, V14:51, V14:56, V14:57, V14:58, V14:64, V14:65, V14:67, V14:70, V14:72, V14:73, V14:85, V14:86, V14:87, V14:88, V14:94, V14:95, V14:96, V14:104, V14:105, V14:106, V14:109, V14:111, V14:112 | ⚪ | fonte não existe mais em `src/hooks/` (removida nas limpezas de 2026-01/04; ex.: `c171dbb33`, `9be293d3a`, `8331ab268`, `00f7f4900`, `8c30c06d2`) | — |
| Testes de integration (23): anthropic, aws, azure, bitrix24Integration, discord, email, ffmpeg, firebase, gcp, google-calendar, gstreamer, mercadopago, microsoft-graph, openai, s3, slack, sms, stripe, twitch, webrtc, whatsapp, youtube, zoom | V13:360, V13:361, V13:362, V13:363, V13:364, V13:365, V13:366, V13:367, V13:368, V13:369, V13:370, V13:371, V13:372, V13:373, V13:374, V13:375, V13:376, V13:377, V13:378, V13:379, V13:380, V13:381, V13:382 | ⚪ | fonte não existe mais em `src/integrations/` (removida nas limpezas de 2026-01/04; ex.: `c171dbb33`, `9be293d3a`, `8331ab268`, `00f7f4900`, `8c30c06d2`) | — |
| Testes de lib (55): alertManager, anomalyDetection, auditLogger, auditTrail, auth, biometricAuth, complianceChecker, contentSecurityPolicy, csrf, deviceFingerprint, bundleOptimizer, cacheStrategy, connectionPool, criticalCSS, imageOptimizer, lazyModules, memoryManager, renderOptimizer, requestDedup, resourceHints, costMonitor, grafana, healthCheck, incidentManager, jaeger, metrics, opentelemetry, performanceMonitoring, prometheus, backgroundSync, batch, circuit-breaker, compression, diff, encryptedStorage, encryption, indexedDB, intrusionDetection, keyRotation, memoize, passwordPolicy, pool, pushManager, scheduler, secureSession, sessionManager, sla, statusPage, telemetry, threatMonitor, throttle, tokenBlacklist, twoFactorAuth, webVitals, xss | V13:229, V13:230, V13:231, V13:232, V13:233, V13:234, V13:235, V13:236, V13:237, V13:238, V13:244, V13:245, V13:246, V13:247, V13:248, V13:249, V13:250, V13:251, V13:252, V13:253, V13:259, V13:261, V13:262, V13:263, V13:264, V13:265, V13:266, V13:267, V13:268, V13:274, V13:275, V13:276, V13:277, V13:278, V13:279, V13:280, V13:281, V13:282, V13:289, V13:290, V13:291, V13:292, V13:293, V13:294, V13:295, V13:296, V13:297, V13:298, V13:304, V13:305, V13:306, V13:307, V13:308, V13:309, V13:310 | ⚪ | fonte não existe mais em `src/lib/` (removida nas limpezas de 2026-01/04; ex.: `c171dbb33`, `9be293d3a`, `8331ab268`, `00f7f4900`, `8c30c06d2`) | — |
| Testes de middleware (1): auth | V13:390 | ⚪ | fonte não existe mais em `src/middleware/` (removida nas limpezas de 2026-01/04; ex.: `c171dbb33`, `9be293d3a`, `8331ab268`, `00f7f4900`, `8c30c06d2`) | — |
| Testes de provider (1): SecurityProvider | V13:408 | ⚪ | fonte não existe mais em `src/providers/` (removida nas limpezas de 2026-01/04; ex.: `c171dbb33`, `9be293d3a`, `8331ab268`, `00f7f4900`, `8c30c06d2`) | — |
| Stories de componente (54): A11yAnnouncer, AddressAutocomplete, AriaLive, AudioPlayer, Changelog, CodeEditor, CodeSplitBoundary, ColorPickerAdvanced, CommandPalette, Confetti, ContextualHelp, FeedbackWidget, FileUploadZone, FilterDropdown, FloorPlanMap, Gantt, NetworkGraph, Sankey, Sunburst, Treemap, WordCloud, Hotkeys, ImageCropper, ImageGallery, InfiniteScroll, InfoTooltip, InstallBanner, JsonLd, Kanban, KeyValue, KeyboardShortcutsHelp, MaskedInput, MediaRecorder, NotificationsPanel, OpenGraph, PageWrapper, PhoneInput, PreferencesPanel, ProgressRing, RichTextEditor, RulesPanel, SEO, ScreenCapture, ScreenReaderOnly, SearchDropdown, SignaturePad, SoundSettingsPanel, StreamingCameraGrid, StructuredData, TagsInput, TreeView, TwitterCard, UpdateBanner, VirtualList | V14:131, V14:133, V14:134, V14:135, V14:136, V14:137, V14:138, V14:139, V14:140, V14:146, V14:147, V14:151, V14:152, V14:153, V14:155, V14:161, V14:164, V14:165, V14:166, V14:167, V14:168, V14:176, V14:177, V14:178, V14:179, V14:180, V14:181, V14:182, V14:183, V14:189, V14:191, V14:195, V14:196, V14:205, V14:207, V14:209, V14:211, V14:212, V14:213, V14:221, V14:224, V14:225, V14:226, V14:227, V14:228, V14:235, V14:236, V14:240, V14:241, V14:243, V14:253, V14:254, V14:255, V14:258 | ⚪ | fonte não existe mais em `src/components/` (removida nas limpezas de 2026-01/04; ex.: `c171dbb33`, `9be293d3a`, `8331ab268`, `00f7f4900`, `8c30c06d2`) | — |
| Testes de componente UI (shadcn) (3): resizable, data-table, date-picker | V15:94, V15:114, V15:116 | ⚪ | fonte não existe mais em `src/components/ui/` (removida nas limpezas de 2026-01/04; ex.: `c171dbb33`, `9be293d3a`, `8331ab268`, `00f7f4900`, `8c30c06d2`) | — |
| Testes de util (33): array, batch, circuit-breaker, color, compression, crypto, currency, deep, diff, dom, encryption, error, file, hash, http, image, math, memoize, number, object, pool, promise, query, random, regex, retry, scheduler, scroll, string, throttle, tree, url, uuid | V13:319, V13:320, V13:321, V13:322, V13:323, V13:324, V13:325, V13:326, V13:327, V13:328, V13:329, V13:330, V13:331, V13:332, V13:333, V13:334, V13:336, V13:337, V13:338, V13:339, V13:340, V13:341, V13:342, V13:343, V13:344, V13:345, V13:346, V13:347, V13:348, V13:349, V13:350, V13:351, V13:352 | ⚪ | fonte não existe mais em `src/utils/` (removida nas limpezas de 2026-01/04; ex.: `c171dbb33`, `9be293d3a`, `8331ab268`, `00f7f4900`, `8c30c06d2`) | — |
| lib/__tests__/cache.test.ts | V12:183 | ⚪ | `src/lib/cache.ts` removido em 8331ab268; teste `src/test/lib/cache.test.ts` removido em 3f811abca | — |
| (2) index, src/lib/index.test.ts | V13:311, V14:266, V14:282 | ⚪ | `src/lib/index.ts` não existe (alvo removido) | — |
| lib/__tests__/offline.test.ts | V12:184 | ⚪ | `src/lib/offline.ts` removido em 306af750c | — |
| lib/__tests__/performance.test.ts | V12:185 | ⚪ | `src/lib/performance.ts` removido em 306af750c | — |
| src/services/translationService.ts | V14:279 | ⚪ | `src/services/` só tem README.md; `translationService.ts` não existe (i18n removido, V13:534) | — |
| services/__tests__/alertsService.test.ts | V12:177 | ⚪ | `src/services/alertsService.ts` removido em ab7401526 (`src/services/` só tem README.md); teste removido em 8d859ff62 | — |
| services/__tests__/camerasService.test.ts | V12:176 | ⚪ | `src/services/camerasService.ts` removido em ab7401526 (`src/services/` só tem README.md); teste removido em 8d859ff62 | — |
| src/services/index.test.ts | V14:270 | ⚪ | `src/services/index.ts` não existe (alvo removido) | — |
| services/__tests__/notificationService.test.ts | V12:181 | ⚪ | `src/services/notificationService.ts` removido em 928de7ac5 (`src/services/` só tem README.md); teste removido em 8d859ff62 | — |
| services/__tests__/recognitionService.test.ts | V12:178 | ⚪ | `src/services/recognitionService.ts` removido em ab7401526 (`src/services/` só tem README.md); teste removido em 8d859ff62 | — |
| services/__tests__/streamingService.test.ts | V12:179 | ⚪ | `src/services/streamingService.ts` removido em 928de7ac5 (`src/services/` só tem README.md); teste removido em 8d859ff62 | — |
| services/__tests__/websocketService.test.ts | V12:180 | ⚪ | `src/services/websocketService.ts` removido em 928de7ac5 (`src/services/` só tem README.md); teste removido em 8d859ff62 | — |
| e2e/localization.spec.ts | V12:209 | ⚪ | i18n removido do escopo (V13:534-540, "Sistema apenas PT-BR") | — |
| Stories Admin | V15:208 | ⚪ | não existe `AdminComponent` em `src/components/admin/` | — |

### Outros

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| "0 any types em produção" | PROMPT:12 | 🟨 | 10 ocorrências `as any`/`: any` (ex.: `src/components/admin/LegalHoldManagerCard.tsx:40,59`, `src/components/admin/PreviewAlertStatusCard.tsx:44` — `supabase.rpc as any` p/ RPCs fora dos types gerados) | regenerar types do Supabase |
| HOOKS.md | V14:296 | 🟨 | `docs/HOOKS.md` (52 linhas) cita 18 hooks; `ls src/hooks` → 171 entradas | documentar ou remover promessa |
| docs/PLUGINS.md | V12:239 | 🟨 | `docs/PLUGINS.md` descreve `plugins/core\|community\|custom` e `VisaoPlugin`; `ls plugins` → inexistente; grep `registerPlugin\|PluginManager` em src → 0 | doc de sistema inexistente |
| "Documentação completa" | PROMPT:13 | 🟨 | docs existem, mas descrevem recursos inexistentes (PLUGINS.md, SDK.md `@visao/sdk`, WEBHOOKS.md, INTEGRATIONS.md — ver linhas acima); AGENTS.md: "README.md e docs/*.md antigos têm números otimistas" | — |
| "0 console.log / console.error / console.warn em produção" | PROMPT:9-11 | 🟨 | grep em src (sem testes): console.log 2 (`src/main.tsx:21`, `:61` em DEV), console.error 3 (`src/components/SectionErrorBoundary.tsx:33` …), console.warn 2 (`src/main.tsx:48`, `src/lib/clsMonitor.ts:96`); vite.config.ts sem `drop` | afirmação imprecisa (baixo impacto) |
| Estatísticas: 226 stories, 203 docs, 34 workflows | PROMPT:31-36 | ❌ | `git ls-files "*.stories.*"` → 16; workflows 45 | afirmação desatualizada |
| `docs/AUDITORIA_2026_01_16.md` | PROMPT:66 | ❌ | arquivo ausente (`ls docs/AUDITORIA_2026_01_16.md` → não existe) | — |
| Item 49 e cabeçalhos das Fases 9-10 (itens 146-153) ausentes no V12 | V12:105-113 (nº 49) | ⚪ | V12:262-264: tabela 154-163 sem título de fase; nº 49 pulado (V12:107-108); itens 146-153 não existem no doc | — |
| Documentação | V15:209 | ⚪ | grep `V15` em README.md → 0; plano obsoleto (numeração de PRs é do repo antigo `vis-o`) | — |
| Regra "verificar via API" com script Python e `TOKEN = "SEU_TOKEN"` | PROMPT:50-60 | ⚪ | placeholder, sem segredo; substituído pelas regras de AGENTS.md (MCP GitHub) | — |
| Repositório `adm01-debug/vis-o` | PROMPT:21, V14:6, V15:6 | ⚪ | repo atual é `adm01-debug/Visao_V2` (AGENTS.md); PRs #3-#12 citadas no V15 são outras PRs aqui (GraphQL: #3 "Bump @radix-ui/react-menubar…" CLOSED; #11 "fix: repair broken build/lint…" MERGED) | — |

### Outros (dependências)

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| zustand | V11:124 | 🟨 | 17 arquivos (src/stores/*) importam, 0 alcançáveis | remover dependência sem uso |
| react-pdf | V11:139 | 🟨 | instalado (^11.0.0), grep import → 0 | remover dependência sem uso |
| immer | V11:123 | 🟨 | instalado (^11.2.9), grep import em src → 0 | remover dependência sem uso |
| file-saver | V11:141 | 🟨 | instalado (^2.0.5), grep import → 0 | remover dependência sem uso |
| ably | V11:133 | 🟨 | instalado (^2.30.0), grep import → 0 | remover dependência sem uso |
| jotai | V11:125 | 🟨 | instalado (^3.0.2), grep import → 0 | remover dependência sem uso |
| @tanstack/react-virtual | V11:116 | 🟨 | instalado (^3.14.13), grep import em src → 0 | remover dependência sem uso |
| react-virtuoso | V11:115 | 🟨 | instalado (^4.18.22), grep import em src → 0 | remover dependência sem uso |
| socket.io-client | V11:131 | 🟨 | instalado (^4.8.4), grep import → 0 | remover dependência sem uso |
| @dnd-kit/core | V11:113 | 🟨 | instalado (^6.1.0), grep import em src → 0 (há shim `src/lib/dnd-utilities.ts`) | remover dependência sem uso |
| pusher-js | V11:132 | 🟨 | instalado (^8.6.0), grep import → 0 | remover dependência sem uso |
| @dnd-kit/sortable | V11:114 | 🟨 | usado só em `src/components/widgets/WidgetWrapper.tsx`/`EnhancedWidgetWrapper.tsx`, ambos fora de reachable.txt | remover dependência sem uso |

### Outros (hooks genéricos)

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| src/hooks/useFullscreen.ts | V11:175 | 🟨 | `src/hooks/useFullscreen.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/hooks/useLongPress.ts | V11:166 | 🟨 | `src/hooks/useLongPress.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/hooks/useNetworkState.ts | V11:168 | 🟨 | `src/hooks/useNetworkState.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/hooks/useOnScreen.ts | V11:167 | 🟨 | `src/hooks/useOnScreen.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| useSpeechRecognition | V12:83 | 🟨 | `src/hooks/useSpeechRecognition.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| useSpeechSynthesis | V12:84 | 🟨 | `src/hooks/useSpeechSynthesis.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| (3) src/hooks/useSpeech.ts, src/hooks/useVoice.ts, useNotificationPermission | V11:172, V11:173, V12:95 | ⚪ | criado e removido em limpeza `306af750c` | — |
| useWebGL | V12:79 | ⚪ | criado e removido em limpeza `70251ad0f` | — |
| (24) src/hooks/useCounter.ts, src/hooks/useBattery.ts, src/hooks/useGeolocation.ts, src/hooks/usePermission.ts, src/hooks/usePrint.ts, src/hooks/useDarkMode.ts, src/hooks/useReducerWithMiddleware.ts, src/hooks/useAsyncReducer.ts, useWebWorker, useServiceWorker, useIndexedDBSync, useWebRTCPeer, useMediaRecorder, useScreenShare, useGamepad, useVibration, useWakeLock, useShare, usePictureInPicture, useIdleDetection, useFileSystemAccess, useBroadcastChannel, useDeviceMotion, useAmbientLight | V11:165, V11:169, V11:170, V11:171, V11:174, V11:176, V11:177, V11:178, V12:76, V12:77, V12:78, V12:80, V12:81, V12:82, V12:85, V12:86, V12:87, V12:88, V12:89, V12:90, V12:91, V12:92, V12:93, V12:94 | ⚪ | criado e removido em limpeza `9be293d3a` | — |

### Outros (services genéricos)

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| (12) src/services/cacheService.ts, src/services/encryptionService.ts, src/services/loggerService.ts, src/services/notificationService.ts, src/services/permissionService.ts, src/services/queueService.ts, src/services/rateLimitService.ts, src/services/searchService.ts, src/services/storageService.ts, src/services/syncService.ts, src/services/validationService.ts, src/services/websocketService.ts | V11:188, V11:189, V11:192, V11:193, V11:194, V11:195, V11:196, V11:197, V11:198, V11:199, V11:200, V11:201 | ⚪ | criado e removido em limpeza `928de7ac5` | — |
| (2) src/services/exportService.ts, src/services/importService.ts | V11:190, V11:191 | ⚪ | criado e removido em limpeza `ab7401526` | — |

### Outros (stores/estado)

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| aiStore.ts | V12:137 | 🟨 | `src/stores/aiStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/stores/alertStore.ts | V11:211 | 🟨 | `src/stores/alertStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| analyticsStore.ts | V12:140 | 🟨 | `src/stores/analyticsStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/stores/authStore.ts | V11:217 | 🟨 | `src/stores/authStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/stores/cameraStore.ts | V11:212 | 🟨 | `src/stores/cameraStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/stores/filterStore.ts | V11:219 | 🟨 | `src/stores/filterStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| integrationStore.ts | V12:142 | 🟨 | `src/stores/integrationStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| mediaStore.ts | V12:136 | 🟨 | `src/stores/mediaStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/stores/notificationStore.ts | V11:215 | 🟨 | `src/stores/notificationStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| playbackStore.ts | V12:139 | 🟨 | `src/stores/playbackStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| recordingStore.ts | V12:138 | 🟨 | `src/stores/recordingStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/stores/settingsStore.ts | V11:214 | 🟨 | `src/stores/settingsStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| syncStore.ts | V12:144 | 🟨 | `src/stores/syncStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/stores/themeStore.ts | V11:216 | 🟨 | `src/stores/themeStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/stores/uiStore.ts | V11:218 | 🟨 | `src/stores/uiStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/stores/userStore.ts | V11:213 | 🟨 | `src/stores/userStore.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| (4) src/stores/searchStore.ts, reportStore.ts, queueStore.ts, offlineStore.ts | V11:220, V12:141, V12:143, V12:145 | ⚪ | criado e removido em limpeza `61ed4d47f` | — |

### Outros (constants)

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| src/constants/animations.ts | V11:230 | 🟨 | `src/constants/animations.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/constants/endpoints.ts | V11:231 | 🟨 | `src/constants/endpoints.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/constants/events.ts | V11:232 | 🟨 | `src/constants/events.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/constants/keybindings.ts | V11:233 | 🟨 | `src/constants/keybindings.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/constants/permissions.ts | V11:234 | 🟨 | `src/constants/permissions.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/constants/regex.ts | V11:235 | 🟨 | `src/constants/regex.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/constants/roles.ts | V11:236 | 🟨 | `src/constants/roles.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/constants/status.ts | V11:237 | 🟨 | `src/constants/status.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/constants/transitions.ts | V11:238 | 🟨 | `src/constants/transitions.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |
| src/constants/zIndex.ts | V11:239 | 🟨 | `src/constants/zIndex.ts` existe mas está em unreachable.txt | nenhum import a partir de src/main.tsx (código morto) |

### Outros (types)

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| (18) src/types/common.ts, src/types/database.ts, src/types/dto.ts, src/types/enums.ts, src/types/events.ts, src/types/forms.ts, src/types/guards.ts, src/types/http.ts, src/types/navigation.ts, src/types/permissions.ts, src/types/props.ts, src/types/responses.ts, src/types/routes.ts, src/types/schemas.ts, src/types/socket.ts, src/types/state.ts, src/types/store.ts, src/types/validation.ts | V11:249, V11:250, V11:251, V11:252, V11:253, V11:254, V11:255, V11:256, V11:257, V11:258, V11:259, V11:260, V11:261, V11:262, V11:263, V11:264, V11:265, V11:266 | ⚪ | criado e removido em limpeza `fdd99def4` | — |

### Outros (utils)

| Item planejado | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando → resultado) | O que falta |
| --- | --- | --- | --- | --- |
| (32) src/utils/array.ts, src/utils/color.ts, src/utils/crypto.ts, src/utils/currency.ts, src/utils/deep.ts, src/utils/dom.ts, src/utils/error.ts, src/utils/file.ts, src/utils/hash.ts, src/utils/http.ts, src/utils/image.ts, src/utils/math.ts, src/utils/number.ts, src/utils/object.ts, src/utils/promise.ts, src/utils/query.ts, src/utils/random.ts, src/utils/regex.ts, src/utils/scroll.ts, src/utils/string.ts, src/utils/tree.ts, src/utils/url.ts, src/utils/uuid.ts, compression.ts, encryption.ts, diff.ts, scheduler.ts, throttle.ts, memoize.ts, circuit-breaker.ts, pool.ts, batch.ts | V11:274, V11:275, V11:276, V11:277, V11:278, V11:279, V11:280, V11:281, V11:282, V11:283, V11:284, V11:285, V11:286, V11:287, V11:288, V11:289, V11:290, V11:291, V11:292, V11:293, V11:295, V11:296, V11:297, V12:153, V12:154, V12:155, V12:156, V12:157, V12:158, V12:160, V12:161, V12:162 | ⚪ | criado e removido em limpeza `00f7f4900` | — |
| src/utils/time.ts | V11:294 | ⚪ | criado e removido em limpeza `3ab008ced` | — |
| retry.ts | V12:159 | ⚪ | criado e removido em limpeza `8331ab268` | — |

## Itens ✅ (lista compacta)

- .env.development (V11:53) — `.env.development` existe (26 linhas, só chaves VITE_*; valores não impressos)
- .npmrc (V11:54) — `.npmrc` existe (registry, legacy-peer-deps)
- coverage (V11:65) — package.json `coverage`: `vitest run --coverage && node scripts/build-coverage-report.mjs`
- coverage:html (V11:66) — package.json `coverage:html`: `vitest run --coverage --reporter=html`
- coverage:ci (V11:67) — package.json `coverage:ci`: `vitest run --coverage --passWithNoTests`
- db:generate (V11:68) — package.json `db:generate`: `bash scripts/generate-types.sh`
- db:migrate (V11:69) — package.json `db:migrate`: `supabase db push`
- db:push (V11:70) — package.json `db:push`: `supabase db push`
- docker:build (V11:73) — package.json `docker:build`: `docker build -t visao .`
- format:fix (V11:78) — package.json `format:fix`: `prettier --write .`
- lint:types (V11:80) — package.json `lint:types`: `tsc --noEmit`
- security-audit (V11:82) — package.json `security-audit`: `npm audit --audit-level=high`
- test:unit (V11:85) — package.json `test:unit`: `vitest run`
- docs/RELEASE.md (V11:101) — `docs/RELEASE.md` existe (conteúdo não auditado; AGENTS.md: docs antigos otimistas)
- framer-motion (V11:117) — 48 arquivos importam, 24 alcançáveis
- src/lib/imageOptimization.ts (V11:337) — `src/lib/imageOptimization.ts` alcançável
- public/apple-touch-icon.png (V11:363) — existe em caminho diferente: `public/icons/apple-touch-icon.png`
- supabase/config/config.toml (V11:487) — existe em `supabase/config.toml` (caminho diferente)
- supabase/seed/seed.sql (V11:488) — existe em `supabase/seed.sql` (caminho diferente)
- lib/__tests__/analytics.test.ts (V12:186) — `src/test/lib/analytics.test.ts` (não executado: node_modules ausente)
- integration/auth-flow.test.ts (V12:192) — fluxo de auth coberto por `tests/e2e/critical-paths.spec.ts` ("Auth Flow — Complete Happy Paths") — Playwright (não executado aqui)
- e2e/performance.spec.ts (V12:206) — `tests/e2e/performance.spec.ts` (Playwright; não executado aqui)
- e2e/mobile.spec.ts (V12:207) — substituído por 11 specs Playwright mobile (`tests/e2e/mobile-nav-*.spec.ts`, `smoke-a11y-mobile.spec.ts`)
- e2e/accessibility-full.spec.ts (V12:208) — `tests/e2e/accessibility.spec.ts` + `a11y-axe-critical-routes.spec.ts` (rodado por `.github/workflows/a11y-axe.yml:28`)
- performance/bundle-analysis.ts (V12:221) — substituído por `scripts/check-bundle-size.mjs` rodado em `.github/workflows/ci.yml:90` (`npm run check:bundle-size`)
- docs/TESTING.md (V12:229) — `docs/TESTING.md` existe (conteúdo não auditado; AGENTS.md: docs antigos otimistas)
- docs/PERFORMANCE.md (V12:230) — `docs/PERFORMANCE.md` existe (conteúdo não auditado; AGENTS.md: docs antigos otimistas)
- docs/MONITORING.md (V12:231) — `docs/MONITORING.md` existe (conteúdo não auditado; AGENTS.md: docs antigos otimistas)
- docs/TROUBLESHOOTING.md (V12:232) — `docs/TROUBLESHOOTING.md` existe (conteúdo não auditado; AGENTS.md: docs antigos otimistas)
- docs/MIGRATION.md (V12:233) — `docs/MIGRATION.md` existe (conteúdo não auditado; AGENTS.md: docs antigos otimistas)
- docs/SCALING.md (V12:234) — `docs/SCALING.md` existe (conteúdo não auditado; AGENTS.md: docs antigos otimistas)
- docs/THEMING.md (V12:240) — `docs/THEMING.md` existe (conteúdo não auditado; AGENTS.md: docs antigos otimistas)
- docs/ANALYTICS_GUIDE.md (V12:241) — `docs/ANALYTICS_GUIDE.md` existe (conteúdo não auditado; AGENTS.md: docs antigos otimistas)
- docs/VIDEO_STREAMING.md (V12:242) — `docs/VIDEO_STREAMING.md` existe (conteúdo não auditado; AGENTS.md: docs antigos otimistas)
- docs/AI_MODELS.md (V12:243) — `docs/AI_MODELS.md` existe (conteúdo não auditado; AGENTS.md: docs antigos otimistas)
- lib/webVitals.ts (V12:331) — `src/lib/webVitals.ts` removido (306af750c), mas Web Vitals real em `src/lib/perfMetrics.ts` e `src/hooks/useRouteCLS.ts` (alcançáveis; grep `onLCP|onCLS|onINP`)
- teste errorTracking (V13:260) — `src/test/lib/errorTracking.test.ts` (não executado: node_modules ausente)
- teste ipUtils (V13:283) — `src/test/lib/ipUtils.test.ts` (não executado: node_modules ausente)
- teste rateLimit (V13:395) — `src/test/middleware/rateLimit.test.ts` (não executado: node_modules ausente)
- teste MainLayout (V13:421) — `src/layouts/__tests__/MainLayout.test.tsx` (não executado: node_modules ausente)
- tsconfig.strict.json (V13:430) — `tsconfig.strict.json` usado por `npm run type-check:strict` (package.json:95)
- CODEOWNERS (V13:432) — `.github/CODEOWNERS` existe (`* @adm01-debug`)
- .github/FUNDING.yml (V13:433) — `.github/FUNDING.yml` existe (`github: [adm01-debug]`)
- teste useMLModels (V14:83) — `src/hooks/__tests__/useMLModels.error.test.ts` (não executado: node_modules ausente)
- README.md (V14:294) — `README.md` existe (345 l.); "novas features" não auditado
- DEPLOYMENT.md (V14:299) — `DEPLOYMENT.md` (49 l.) e `docs/DEPLOYMENT.md` (227 l.) existem
- teste models_config (V15:178) — `src/config/models_config.test.ts` (não executado: node_modules ausente)
- PR #12 (V15:190) — deps de produção atuais (ex.: date-fns ^4.1.0, tailwind-merge ^3.7.0) em package.json (nº de PR é do repo antigo `vis-o`; em Visao_V2 o #12 é outra PR)
- PR #11 (V15:191) — deps de dev atuais (vitest ^5.1.0, @vitest/coverage-v8 ^5.0.3) em package.json (nº de PR é do repo antigo `vis-o`; em Visao_V2 o #11 é outra PR)
- PR #10 (V15:192) — `@radix-ui/react-select` ^2.4.1 (≥2.2.6) em package.json (nº de PR é do repo antigo `vis-o`; em Visao_V2 o #10 é outra PR)
- PR #9 (V15:193) — `tailwind-merge` ^3.7.0 (≥3.4.0) em package.json (nº de PR é do repo antigo `vis-o`; em Visao_V2 o #9 é outra PR)
- PR #8 (V15:194) — `@radix-ui/react-navigation-menu` ^1.4.1 em package.json (nº de PR é do repo antigo `vis-o`; em Visao_V2 o #8 é outra PR)
- PR #7 (V15:195) — `@vitest/coverage-v8` ^5.0.3 (≥4.0) em package.json (nº de PR é do repo antigo `vis-o`; em Visao_V2 o #7 é outra PR)
- PR #6 (V15:196) — `@radix-ui/react-radio-group` ^1.5.1 em package.json (nº de PR é do repo antigo `vis-o`; em Visao_V2 o #6 é outra PR)
- PR #5 (V15:197) — `eslint-plugin-react-hooks` ^7.0.1 em package.json (nº de PR é do repo antigo `vis-o`; em Visao_V2 o #5 é outra PR)
- PR #4 (V15:198) — `@radix-ui/react-avatar` ^1.3.1 em package.json (nº de PR é do repo antigo `vis-o`; em Visao_V2 o #4 é outra PR)
- PR #3 (V15:199) — `date-fns` ^4.1.0 em package.json (nº de PR é do repo antigo `vis-o`; em Visao_V2 o #3 é outra PR)
- Changelog (V15:210) — `CHANGELOG.md` (668 l.) atualizado em 2026-11-28 (git log -1)
- 340 TODOs (PROMPT:43) — hoje 0 TODO/FIXME reais em src de produção (3 matches são a palavra "TODOS": `src/lib/viewportPrefetch.ts:2` etc.)
- 8 docs listados (TESTING_GUIDE, HOOKS_REFERENCE, COMPONENTS_CATALOG, ENVIRONMENT_SETUP, SUPABASE_GUIDE, DEPLOY_ADVANCED, AI_ML_GUIDE, CHANGELOG) (PROMPT:67-74) — todos existem (84–668 linhas; conteúdo não auditado)

## Observações de método

- Alcançabilidade: `audit/reachable.txt` / `unreachable.txt` (grafo de imports a partir de `src/main.tsx`).
- Deleções: `git log --diff-filter=D --name-only` sobre todo o histórico (13.293 commits), casando caminho exato ou nome-base.
- Testes/Stories: nada executado (`node_modules` ausente). ✅ de teste = arquivo existe e casa pelo nome. Cypress (21 specs) não é executado por nenhum workflow e aponta `baseUrl` 5173 (Vite usa 8080).
- Estado de produção não acessível; evidência de runtime citada de `docs/estado/06-INTEGRACOES.md` e `_FATOS_RUNTIME.md`.
