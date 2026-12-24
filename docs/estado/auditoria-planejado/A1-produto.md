# A1 — Especificação central do produto + READMEs de módulo

Lote A1 · HEAD `36b1dba` · somente leitura · nada foi executado (sem build/teste; `node_modules` ausente).
Legenda R/U = arquivo em `reachable.txt` / `unreachable.txt`.

## 1. Cabeçalho

### Docs lidos (todos por inteiro — 3283 linhas)

| Doc | Linhas | Doc | Linhas |
| --- | --- | --- | --- |
| FUNCIONALIDADES_COMPLETAS.md | 475 | src/middleware/README.md | 64 |
| README.md | 345 | src/pages/README.md | 71 |
| ARCHITECTURE.md | 40 | src/providers/README.md | 69 |
| docs/README.md | 35 | src/services/README.md | 86 |
| docs/ARCHITECTURE.md | 62 | src/stores/README.md | 64 |
| docs/GLOSSARY.md | 85 | src/types/README.md | 61 |
| docs/FAQ.md | 260 | src/utils/README.md | 86 |
| docs/GETTING_STARTED.md | 118 | src/components/widgets/README.md | 52 |
| docs/api/RELEASE_NOTES_v1.0.0.md | 169 | supabase/README.md | 69 |
| src/components/README.md | 58 | supabase/functions/README.md | 7 |
| src/config/README.md | 83 | agent/README.md | 88 |
| src/constants/README.md | 7 | observability/README.md | 47 |
| src/contexts/README.md | 58 | workers/media-uploader/README.md | 44 |
| src/data/README.md | 58 | k8s/README.md | 84 |
| src/hooks/README.md | 59 | public/models/README.md | 74 |
| src/integrations/README.md | 73 | public/sounds/README.md | 45 |
| src/layouts/README.md | 62 | public/icons/README.md | 76 |
| src/lib/README.md | 71 | .github/README.md | 78 |

### Totais (após deduplicação; listas de arquivos de README de módulo contadas como 1 item por README/grupo)

| Itens extraídos | ✅ | 🟨 | ❌ | ⚪ |
| --- | --- | --- | --- | --- |
| **243** | **139** | **64** | **25** | **15** |

Observação de método: os READMEs de `src/*` (services, utils, lib, stores, hooks, types, middleware, providers,
integrations, widgets, components, contexts, config, layouts) listam ~290 arquivos/módulos; foram verificados um a
um por script (`ls` + `grep -x` contra reachable/unreachable) e agregados numa linha por README com os nomes
faltantes/inalcançáveis explícitos.

## 2. Itens NÃO ✅

Fontes abreviadas: **FC** = FUNCIONALIDADES_COMPLETAS.md · **RM** = README.md · **FAQ** = docs/FAQ.md ·
**GS** = docs/GETTING_STARTED.md · **RN** = docs/api/RELEASE_NOTES_v1.0.0.md.

### Dados/Banco

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Dados mock "só para desenvolvimento" (`mockData.ts`) | src/data/README.md:5-11,49-50 | 🟨 **GRAVE** | `src/hooks/useCameras.ts:39-67,125` e `src/hooks/useAlerts.ts:40-75,179` inserem `mockCameras`/`mockAlerts` (`src/data/mockData.ts:3,70`) nas tabelas reais `cameras`/`alerts` sempre que o usuário logado não tem linhas. Ambos R; importados por 20 páginas alcançáveis (CamerasPage, DashboardV2, AlertsPage, ZonesPage, PPEPage, RecordingsPage…). | Remover o seed automático em produção; todo usuário novo recebe "Entrada Principal", "Linha de Produção 1"… falsos no banco. |
| "Pessoas detectadas em tempo real" | FC:50 | 🟨 | `cameras.detected_people` só é escrito pelo seed mock (`useCameras.ts:53`); `grep detected_people` em `supabase/functions` e em `UPDATE/SET` de migrations → 0. Lido em `DashboardV2.tsx:73`, `widgets/StatsWidget.tsx:15`. | Nenhum pipeline atualiza a contagem; o número exibido é o do mock. |
| Tabela `profiles` | FC:33,463 | 🟨 | Usada (`ProfilePage.tsx:43,64`, `useAvatarUpload.ts:42,60`), mas `grep -iE "table .*profiles"` em `supabase/migrations/*.sql` → 0 `CREATE TABLE` (só índice em `20260404155413_…sql:137`). | DDL da tabela não versionada; schema não reproduzível a partir do repo (coerente com `_FATOS_RUNTIME.md:15-21`: schema vivo não veio do pipeline). |
| "Executar migrations com `supabase db push`" | GS:46-51; supabase/README.md:63-64; RM:225 | 🟨 | Contradiz o fluxo oficial (`docs/agentes/banco.md`); `_FATOS_RUNTIME.md:15-21`: 3 linhas em `schema_migrations` vs 361+ arquivos. | Doc instrui caminho que não reflete como o schema foi construído. |
| "Supabase: 10 edge functions / 19 migrations" | supabase/README.md:7-8,12,37; supabase/functions/README.md:3 ("8") | ⚪ | Real: 74 funções (`ls -d supabase/functions/*/` = 75 com `_shared`), 372 arquivos em `supabase/migrations`. | Doc histórico; números obsoletos. |

### Câmeras / Streaming

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| WebRTC (baixa latência / formato suportado) | FAQ:66,78; ARCHITECTURE.md:33; GLOSSARY.md:75 | ❌ | `grep -rln "RTCPeerConnection\|/whep" src` → 0. Só existe o tipo `VITE_MEDIAMTX_WEBRTC_URL` (`src/types/env.d.ts:24`) e a constante em `useMediaMTX.ts:76` sem consumidor WebRTC. | Player WebRTC/WHEP inexistente; só HLS. |
| Câmeras USB locais | FAQ:80 | ❌ | `grep -i "'usb'\|webcam"` em `AddCameraDialog.tsx`/`types/streaming.ts` → 0; `getUserMedia` só em `LiveFaceRecognition.tsx`, `ForgetUserMediaCard.tsx`, `OperationsPage.tsx`. | Não há USB/webcam como fonte de câmera. |
| MJPEG | FAQ:79 | 🟨 | Aparece em `types/streaming.ts` e painéis de config (`StreamConfigPanel.tsx`, `stream/StreamConfigTab.tsx`, todos R). NÃO VERIFICADO: player MJPEG dedicado. | Confirmar reprodução real. |
| Variável `VITE_MEDIAMTX_URL` | RM:218-219 | 🟨 | Código lê `VITE_MEDIAMTX_HLS_URL/WEBRTC_URL/RTSP_URL` (`src/hooks/useMediaMTX.ts:75-77`; `.env.example:22-24`). Servidor MediaMTX em produção: NÃO VERIFICADO (`docs/estado/06-INTEGRACOES.md:62` 🟨). | Doc com nome de env errado; sem evidência de MediaMTX vivo. |
| FloorPlanMap (mapa de localização) | FC:79; src/components/README.md:46 | ⚪ | `grep FloorPlanMap src` → 0; substituído por `CameraMap.tsx` (R) e `/planta-baixa` (`SitePlanPage`). | — |
| Dashboard legado `/` com abas (Dashboard, Regras, FloorPlan, Relatórios, AI Vision) | FC:57; FC:413 | ⚪ | `src/pages/Index.tsx:14-22` só redireciona para `/dashboard` ou `/auth`. | Substituído por DashboardV2. |

### Alertas / Notificações

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Envio de notificação por email/SMS/webhook/WhatsApp ao surgir alerta | FC:116; RM:69-72; FAQ:125-133; src/integrations/README.md:21-23 | 🟨 **GRAVE** | `send-alert-notification` tem email Resend (`index.ts:92-137`), Telegram (`:153-213`), WhatsApp (`:215-247`), webhook c/ anti-SSRF (`:250-306`). Chamadores: só teste (`useNotificationConfig.ts:132`, `useNotifications.ts:225`) e placa em blacklist (`usePlateDetections.ts:110`). Nenhum disparo automático para alertas gerais (grep em migrations/cron → 0). SMS: `grep -rniw sms supabase/functions` → só comentário (`promote-test-executions/index.ts:243`). Produção: `RESEND_API_KEY` ausente, `maintenance_dispatch_runs` 100% `no_channels_configured`; WhatsApp env ausente, `notification_dispatches`=0 (`06-INTEGRACOES.md:100-101`). | Gatilho servidor (trigger/cron) que chame o dispatch; implementar SMS; configurar secrets. Hoje nenhum alerta real sai do sistema. |
| Cooldown entre notificações e agendamento (dias/horário) | FC:120-121; FAQ:132 | 🟨 | Só persistidos (`notification-settings/ScheduleTab.tsx`, `useNotificationConfig.ts`); `grep "cooldown\|schedule"` em `send-alert-notification/index.ts` → 0. | Backend não aplica cooldown/janela. |
| Push do navegador | FC:108; RM:69; FAQ:129 | 🟨 | `new window.Notification` só com aba aberta (`useNotifications.ts:251-257`; `useRealtimeAlerts.ts:90`). `public/sw.js:46` tem handler `push`, mas `grep -rli "vapid\|web-push\|pushManager.subscribe" src supabase/functions` → 0. | Web Push real (assinatura + envio servidor). |
| Telegram (página + bot) | FC:320-321; RM:71; FAQ:136-144 | 🟨 | Token e chat_id ficam em `localStorage` (`components/telegram/useTelegramConfig.ts:28,39`) — servidor não conhece a config do usuário. Produção: 7.184 escalations com `telegram_not_configured` (`_FATOS_RUNTIME.md` / `06-INTEGRACOES.md:99`). | Persistir config no servidor; configurar `TELEGRAM_BOT_TOKEN`. |
| Presets de som "Discreto, Padrão, Urgente" | FC:109 | ❌ | `grep -rn "Discreto\|'Urgente'" src` → 0; `src/lib/alertSounds.ts:20-53` tem só configuração por severidade (tons Web Audio). | Presets nomeados. |
| Som `critical.mp3` | public/sounds/README.md (implícito) | 🟨 | Referenciado em `src/hooks/notifications/notificationTypes.ts:68`; `public/sounds/` só tem alert/notification/warning/success.mp3. | Arquivo ausente (hoje sem consumidor de `ALERT_SOUNDS.critical`). |
| Painel de notificações com histórico e filtros | FC:349-350; src/components/README.md:27 | ❌ | `NotificationsPanel` não existe (`find`→0); `NotificationBell.tsx:11` é `<Button>` sem `onClick`, só exibe contador. | Painel inteiro. |
| Busca global no header (debounce 300ms, setas, Ctrl+K) | FC:336,342-345; src/components/README.md:44 | 🟨 | Header não tem busca (`Header.tsx` importa só NotificationBell). `SearchInput` só em `DashboardControlsBar.tsx:8`/`DashboardV2.tsx:29`, filtra localmente; `grep "debounce\|300"` em `SearchInput.tsx` → 0; teclas só Escape/Enter (`:80,92`). `GlobalSearch.tsx` (Ctrl+K, `:74`) U; `CommandPalette` inexistente. | Busca global de fato, debounce, navegação por setas. |
| "Escalonamento automático" de regras | FAQ:154 | 🟨 | NÃO VERIFICADO para regras; existe escalonamento só no domínio manutenção/cron (`cron-watchdog-escalate`, `maintenance_alert_escalations` com dados). | Escalonamento de alerta de regra. |

### Facial / Biometria

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| `compare-faces` — comparação em tempo real contra o cadastro | FC:143; RM:280; supabase/README.md:18; supabase/functions/README.md:6 | 🟨 **GRAVE** | Contrato quebrado: schema exige `sourceImage`+`targetImage` (`supabase/functions/_shared/validation.ts:75-79`; `compare-faces/index.ts:117-119`), mas os 3 chamadores enviam outro corpo: `{imageBase64,cameraId,threshold}` (`useRealtimeRecognition.ts:138-143`), `{encoding,threshold}` (`useStreamFaceDetection.ts:68-69`), `{image,matchThreshold}` (`useMultiCameraRecognition.ts:101-102`) → validação 400. Além disso a função só compara 2 imagens via LLM; não consulta `registered_persons` (`grep "from("` no arquivo → 0). NÃO executado. | Reconhecimento contra o cadastro não funciona no servidor. |
| `generate-face-encoding` — encoding 128D | FC:142; RM:281; supabase/README.md:19 | 🟨 **GRAVE** | O "vetor 128D" é pedido a um LLM por prompt (`generate-face-encoding/index.ts:40-48`: "Generate a 128-dimensional feature vector…") via `ai.gateway.lovable.dev` modelo `google/gemini-1.5-flash` (`:71,78`). | Não é embedding biométrico; matching sobre esses vetores não tem validade. |
| Análise de imagem "OpenAI GPT-4V" / `OPENAI_API_KEY` | RM:129,208-209,278; src/integrations/README.md:27 | 🟨 | Todas as funções de visão usam Lovable AI Gateway + Gemini (`analyze-image/index.ts:30,121,128`; `detect-faces/index.ts:46,50,58`; `analyze-license-plate/index.ts:29,41,48`). `LOVABLE_API_KEY` ausente de todos os `.env*` (`06-INTEGRACOES.md:83`). | Doc errado; chave do gateway não comprovada no projeto oficial. |
| Face encodings criptografados | FAQ:190 | ❌ | `face_encoding REAL[]` / `jsonb` em claro nas migrations (`grep -hiE "face_encoding[s]? +(jsonb\|real…)"`); migrations com `pgp_sym_encrypt`/vault são do cofre de câmeras. | Criptografia do dado biométrico. |
| Configuração de reconhecimento (threshold, desconhecidos, máx faces, cooldown…) | FC:151-160 | 🟨 | Persistência real (`hooks/useSettings.ts:83,176`; `settings/useSettingsData.ts:109,191`), mas `face_recognition_configs` = 0 linhas em prod (`_FATOS_RUNTIME.md:73`) e, com `compare-faces` quebrado, a config não tem efeito. | Efeito ponta a ponta. |
| Precisão 99%/95%/FP<1% | FAQ:88-92 | ⚪ | Sem benchmark no repo; motor é LLM genérico. NÃO VERIFICADO. | Afirmação de marketing. |
| `useFaceRecognition` | src/hooks/README.md:24 | 🟨 | `src/hooks/useFaceRecognition.ts` U. | Código órfão. |
| Bucket `person-photos` | FC:146 | 🟨 | Bucket existe e é privado (migrations `UPDATE storage.buckets SET public=false WHERE id IN ('person-photos',…)`); 10/10 buckets com 0 objetos (`06-INTEGRACOES.md:114`; `ESTADO_ATUAL.md:115`). | Nunca recebeu foto em produção. |

### ALPR

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| OCR de placas (`analyze-license-plate`) | FC:181-200; RM:284; supabase/README.md:20 | 🟨 | Código real, 1 chamador R (edge_callers); depende de `LOVABLE_API_KEY` ausente; `plate_detections` = 100 linhas de 1 única câmera, padrão de seed (`06-INTEGRACOES.md:83`). | Tráfego real/credencial. |

### EPI

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Detecção de capacete, colete, óculos, máscara | FC:256; RM:63 | 🟨 **GRAVE** | ML local é heurística sem validade: capacete = objeto COCO `sports ball/bowl/frisbee/hat` na cabeça (`src/hooks/ppe/usePPELocalML.ts:44-55`), colete = `backpack/handbag` (`:57-66`), óculos/máscara = `cell phone/remote` (`:68-77`), luvas/botas sempre `unknown` (`:79-85`). Caminho "Vision AI" usa `analyze-image` (`usePPEVisionAI.ts:12`) com a chave ausente. `ppe_violations` = 12 (seed). | Modelo de EPI real. |

### Zonas

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Alertas por permanência / contagem de pessoas por zona | RM:58-59; GS:94 | 🟨 | Detecção roda só no navegador com a página aberta (`hooks/useZoneDetection.ts` R → `zone-detection/useZoneEventCreator.ts:65`). Caminho servidor `process-frame` (`index.ts:287` grava `zone_events`) tem 0 chamadores (edge_callers). | Detecção contínua sem depender de aba aberta. |

### Regras / Automação

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Motor de regras executando sobre eventos | FC:227-249; supabase/README.md:31; FAQ:148-154 | 🟨 **GRAVE** | `process-automation-rules` sem gatilho primário: único chamador é `replay-rule-execution/index.ts:142` (reexecução); 0 refs em `src`, migrations/cron (edge_callers + `grep -rn process-automation-rules`). `rule_executions` = 0 linhas em prod (`_FATOS_RUNTIME.md:72`). | Trigger/cron/webhook que avalie regras a cada alerta/evento. CRUD existe, execução nunca ocorre. |
| Ações `record`, `lockdown`, `dispatch` | FC:234 | 🟨 | `dispatch` = stub que retorna `success:true` fixo (`process-automation-rules/index.ts:278-284`); `record` só insere `video_clips` com `status:'recording'` sem gravar nada (`:252-264`); `lockdown` só põe `status='alert'` em todas as câmeras do usuário (`:266-276`). | Implementação real das ações. |
| `RulesPanel`, `RuleBuilder`, `RuleEngine` | FC:240; src/components/README.md:45 | ❌ | `grep -rln "RulesPanel\|RuleBuilder\|RuleEngine" src` → 0. `RuleEditor.tsx` existe mas U e lista câmeras de `mockCameras` (`:6,224`). | — (UI atual é `AutomationRulesManager.tsx` R). |

### Gravações / Evidências

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Gravações / clipes de vídeo | FC:264-268; RM:44 | 🟨 | Código real (`RecordingsPage.tsx:99,270`, `clip-recorder/useClipStorage.ts:57`, `ClipRecorderControls.tsx` R com MediaRecorder), mas `video_clips` = 0 linhas e 10/10 buckets vazios (`_FATOS_RUNTIME.md:83`; `ESTADO_ATUAL.md:115`). | Nenhuma gravação jamais persistida. |
| Gravações locais offline | FAQ:38 | ❌ | `public/sw.js:1-3` "Push-only… NEVER caches"; sem armazenamento local de vídeo. | — |

### Analytics / Relatórios / Widgets

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| `AnalyticsDashboard`, `AIAnalysisPanel`, `BlacklistAlertBanner` | FC:59-61,397; src/components/README.md:31,38 | ❌ | `grep -rln` nos 3 nomes em `src` → 0. | — |
| `CustomizableDashboard`, `NetworkGraph`, `Treemap`, `Sunburst` | src/components/README.md:39-40 | ❌ | `find src -name "<nome>.tsx"` → 0 para os 4. | — |
| 14 widgets de dashboard + "100% stories" | src/components/widgets/README.md:3-39 | ❌ | 12 de 14 inexistentes (CameraPreview, CameraStatus, AlertCount, RecentAlerts, AlertTrend, Analytics, Occupancy, AIStatus, Detection, Storage, Network, Clock); `PeopleCountWidget`/`SystemHealthWidget` existem mas U. Os 18 `.tsx` de `src/components/widgets/` são todos U. | Widgets não chegam à UI. |

### Auth / RBAC / Multi-tenant / Segurança

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| CORS restrito a origins Lovable + localhost | RN:124 | 🟨 **GRAVE** | `supabase/functions/_shared/cors.ts:1-21` aceita só `*.lovable.app`, `*.lovableproject.com` e localhost; qualquer outra origem recebe o preview Lovable (`:21`). Usado por 32 edges (detect-faces, compare-faces, analyze-image, send-alert-notification, mediamtx-proxy, public-api, camera-credentials-vault…). O front oficial é o projeto Vercel `visao-v2` (`docs/agentes/deploy-infra.md` §1). NÃO testado com request real. | Incluir o domínio de produção; do contrário o navegador bloqueia essas chamadas fora do Lovable. |
| Validação de força de senha na redefinição | FC:26 | 🟨 | Só `password.length < 6` (`src/pages/ResetPasswordPage.tsx:45`). | Política de força. |
| Upload de avatar | FC:32 | 🟨 | Bucket `avatars` tornado privado (`supabase/migrations/20260404170447_deb31a3b-…sql`: `UPDATE storage.buckets SET public=false WHERE id='avatars'`), mas o código usa `getPublicUrl` (`src/hooks/useAvatarUpload.ts:37`) → URL não abre. | Usar signed URL. |
| Auto-confirm de email | FC:14 | 🟨 | NÃO VERIFICADO: config de plataforma; `supabase/config.toml` não tem seção `[auth]`. | Confirmar no painel. |
| Limitações "GitHub OAuth / 2FA indisponíveis" | FC:446-449 | ⚪ | Doc desatualizado: MFA existe (`components/security/SecurityMFAPanel.tsx:20,40`; `pages/Auth.tsx:118`); OAuth Google/Apple via Lovable (`components/OAuthButtons.tsx:45`; `integrations/lovable/index.ts:14`). Funcionamento do OAuth Lovable fora do Lovable: NÃO VERIFICADO. | — |
| SecurityProvider (CSRF/XSS/CSP) e libs de segurança | src/providers/README.md:20-26; src/lib/README.md:14-25 | ❌ | `src/providers/SecurityProvider.tsx` inexistente; `src/lib/{encryption,csrf,xss,passwordPolicy,tokenBlacklist,twoFactorAuth,biometricAuth,sessionManager,secureSession,contentSecurityPolicy}.ts` → todos inexistentes. | — |
| Middleware auth / rate limit / IP whitelist / logging / validation | src/middleware/README.md:3-60 | 🟨 | `auth.ts` inexistente; os 6 restantes existem e são todos U. `middleware/ipWhitelist.ts:155` chama `/api/check-ip`, rota que não existe num SPA estático; a edge `check-ip` tem 0 chamadores. Padrão `app.use()` (Express) não se aplica. | Código morto. |
| `check-ip` (verificação de IP) | supabase/README.md:29 | 🟨 | Edge existe; `grep -rn check-ip src agent workers` → só a chamada morta acima. | Sem chamador. |

### LGPD

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Consentimento para coleta | FAQ:211 | ❌ | `grep -rli "consentimento\|consent"` em `src` alcançável → só `lib/maintenance/acknowledgementDecay.ts` e `escalationAckGate.ts` (sem relação). | Fluxo de consentimento. |
| Exportação de dados do titular | FAQ:213 | 🟨 | Só export CSV de logs de segurança (`SecurityPage.tsx:95,135`). | Portabilidade dos dados pessoais. |
| Retenção configurável / cron `visao-daily-retention` 03:30 | FAQ:215; RN:21,136 | 🟨 | `run_retention_cleanup()` existe (`20260716180004_…sql:1-2`); o job `visao-daily-retention` só é consultado (`20260716180919_…sql:55`), nenhum `cron.schedule` o cria em migration; edge `run-retention` 0 chamadores. Existência em prod: NÃO VERIFICADO. | Agendamento versionado. |
| Backup criptografado opcional | FAQ:191 | ❌ | `settings-backup` exporta JSON sem criptografia e não tem chamador; nenhum backup cifrado no repo. | — |

### API / SDK / Webhooks

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| `GET /v1/cameras` (filtro `type`) | RN:38,66 | 🟨 | Seleciona `id,name,location,status,type,…` e aceita filtro `type` (`public-api/index.ts:22,251`); `cameras` não tem coluna `type` (CREATE TABLE em `20251219013704_…sql`; nenhum `ADD COLUMN type`; `types.ts` sem `type`). NÃO executado — erro provável em toda chamada. | Corrigir select/whitelist. |
| `GET /v1/clips/:id/url` (URL assinada) | RN:58,126 | 🟨 | Seleciona `video_clips.storage_path` (`public-api/index.ts:381-384`); coluna não existe (tabela tem `file_url`; só `converted_storage_path` em `20260723213051_…sql:3`). | Endpoint sempre falha/404. |
| `GET /v1/alerts` filtro `acknowledged` | RN:68 | 🟨 | Whitelist `acknowledged` (`public-api/index.ts:23`); tabela `alerts` não tem essa coluna (`types.ts`: só `is_read`). | Filtro quebrado. |
| Idempotência do acknowledge | RN:51,127 | 🟨 | `idempotent: !!data.acknowledged_at` após o próprio update é sempre `true` e o timestamp é sobrescrito a cada chamada (`public-api/index.ts:333-345`). | Idempotência real. |
| Telemetria em `api_usage_logs` | RN:21,135 | 🟨 | Insert existe (`public-api/index.ts:140-148`), mas `api_usage_logs` = 0 linhas (`_FATOS_RUNTIME.md:69`); `public-api` não tem chamador alcançável (só `src/sdk/visao-api-client.ts:7`, U). | API nunca usada. |
| SDK TypeScript gerado | RN:76-95 | 🟨 | `src/sdk/visao-api-client.ts` e `.d.ts` existem, U; `scripts/generate-api-sdk.mjs` existe sem entrada em `package.json` (`grep generate-api-sdk package.json` → 0). | — |
| Webhooks v2 HMAC (`X-VISAO-Signature`) | RN:99-106 | 🟨 | `supabase/functions/_shared/webhookHmac.ts` existe; `grep -rn webhookHmac supabase/functions src` → nenhum import; webhooks de `send-alert-notification` saem sem assinatura. | Usar o utilitário. |
| Import/Export de configuração (`settings-backup` + `import_settings_backup`) | RN:141-154 | 🟨 | Edge e RPC (`20260717115007_…sql`) existem; 0 chamadores em `src` (só `integrations/supabase/types.ts:10345`). | UI e executor real (RN:168 diz que hoje é preview). |
| "39 cenários validados" | RN:158-162 | ⚪ | `scripts/simulate-waves-44-52-scenarios.mjs` é lista estática (`grep -c "fetch("` → 0); sem entrada em `package.json`. | Não é validação. |
| `POST /v1/trigger-alert` (v1.1) | RN:168 | ❌ | Só citado na regra de rate-limit (`public-api/index.ts:211`); sem handler. | Planejado. |
| Header `Sunset` | RN:113 | ⚪ | `grep -rn Sunset supabase/functions` → 0; nenhum endpoint depreciado ainda. | Política, não feature. |

### Integrações externas

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| 24 integrações (AWS/Rekognition, Azure, GCP, Firebase, Stripe, MercadoPago, Slack, Discord, WhatsApp, SMS, Email, OpenAI, Anthropic, Twitch, YouTube, Zoom, WebRTC, Bitrix24, Google Calendar, MS Graph, S3, FFmpeg, GStreamer) + `import { slack, discord, whatsapp } from '@/integrations'` | src/integrations/README.md:3-69 | ❌ | `ls src/integrations` → só `supabase/`, `lovable/`, `index.ts`. `grep -rli` em src+edges: mercadopago/twilio/twitch/bitrix/gstreamer/anthropic/"microsoft graph"/"google calendar" → 0; aws/azure/firebase só em `src/types/optional-deps.d.ts`. Únicas reais: email Resend e WhatsApp (via edge, ver Notificações). | — |
| 35 serviços (`authService`…`recognitionService`) | src/services/README.md:3-82 | ❌ | `ls src/services` → só `README.md`. | — |

### Mobile / PWA / Offline

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Modo offline PWA (cache de interface, sync ao reconectar, alertas offline) | FAQ:33-40; FC:371 | 🟨 | `public/sw.js:1-3`: "Push-only service worker. NEVER caches app shell or API responses"; `useOfflineSync.ts` R (fila local) existe. Doc cita `registerSW.js`/`manifest.webmanifest`, que não existem (real: `public/sw.js`, `public/manifest.json`, registro em `src/main.tsx:14-16`). | Cache offline; doc a corrigir. |
| Ícones/atalhos/screenshots do manifest | public/icons/README.md:59-75 | 🟨 | Os 10 ícones do README existem; `public/manifest.json` referencia 5 arquivos inexistentes: `/icons/shortcut-{alerts,cameras,dashboard}.png`, `/screenshots/{cameras,dashboard}.png`. | Gerar arquivos. |
| Modelos face-api locais (modo offline) | public/models/README.md:31-62 | ⚪ | `public/models/` só tem README; `models_config.ts:17` usa CDN. Trocar para `local` quebraria. | Opcional por design. |

### i18n

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Português, English, Español | RM:83-85; src/config/README.md:36-42 | ❌ | `src/i18n/index.ts` U; só `locales/en-US.json` e `pt-BR.json` (sem es); `grep -rln "useTranslation\|i18n.t("` → 1 arquivo. | i18n não está ligado ao app. |

### Acessibilidade

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Contexto de acessibilidade (`accessibility.tsx`, 15KB) | src/contexts/README.md:40; RM:251 | 🟨 | `src/contexts/accessibility.tsx` e `src/contexts/a11y/*` U. | Código órfão. |

### UX / Componentes (READMEs de módulo)

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Componentes principais listados | src/components/README.md:18-46 | 🟨 | Inexistentes (find → 0): CommandPalette, NotificationsPanel, HLSStreamGrid, RecordingPlayer, AlertList, PPEDetectionPanel, CustomizableDashboard, NetworkGraph, Treemap, Sunburst, RuleBuilder, RuleEngine, AIAnalysisPanel. U: GlobalSearch, AlertNotification, CameraGrid, ImageAnalysis, DetectionOverlay, `components/CameraCard.tsx` (a R é `cameras/CameraCard.tsx`). | — |
| "69 componentes UI, 100% com stories" | src/components/README.md:7,50 | ❌ | `src/components/ui` tem 78 arquivos e 0 `*.stories.tsx`; total no repo: 16 stories. | — |
| Contextos (11) e `import { useAlerts } from '@/contexts'` | src/contexts/README.md:12-50 | 🟨 | `AlertContext.tsx` inexistente; U: `index.tsx`, `UserContext`, `SettingsContext`, `CameraContext`, `AnalyticsContext`, `accessibility`. R: Auth, Theme, ThemeProvider, Notification. | Exemplo de uso não compila contra o real. |
| Hooks listados | src/hooks/README.md:14-51 | 🟨 | Inexistentes: useCameraSnapshots, useMediaRecorder, useSessionStorage, useIndexedDB, useWebSocket, usePolling, useNetworkStatus. U: `hooks/index.ts`, useFaceRecognition, useLocalStorage, useDebounce, useThrottle, useMounted. | — |
| 5 layouts (Auth, Dashboard, Main, Error, Minimal) | src/layouts/README.md:3-58 | 🟨 | Os 5 + `index.tsx` existem e são todos U; o app usa `components/layout/MainLayout.tsx` (`App.tsx:17`). | Código morto. |
| Providers (AppProviders, Analytics GA/Mixpanel, Query, Toast, Modal) | src/providers/README.md:3-65 | 🟨 | Todos U (só `FilterPersistenceProvider` é R); GA/Mixpanel: nenhuma dependência em `package.json`. | Código morto. |
| 22 stores Zustand | src/stores/README.md:3-60 | 🟨 | 17 arquivos existem, todos U; inexistentes: searchStore, reportStore, offlineStore, queueStore. | Zustand não é usado pelo app. |
| 48 arquivos de tipos | src/types/README.md:9-51 | 🟨 | Inexistentes: camera, recording, alert, events, notification, auth, user, permissions, props, state, store, api, http, database, supabase (.ts). U: clips, faceRecognition, widgets, index. | — |
| 41 utilitários em `utils/` | src/utils/README.md:3-78 | ❌ | `ls src/utils` → só `README.md` e `index.ts` (barrel vazio, U). Os 37 listados não existem. | — |
| 87 utilitários em `lib/` | src/lib/README.md:5-63 | 🟨 | Dos 34 citados, 29 inexistentes (memoize, throttle, batch, compression, pool, sentry, prometheus, grafana, jaeger, opentelemetry, webVitals, indexedDB, cache, encryptedStorage, healthCheck, scheduler, retry, circuit-breaker + 10 de segurança + index). U: errorTracking. R: exportUtils, logger, offlineStorage, pdfGenerator. | — |
| 10 arquivos de config (api, env, features/flags/A-B, ipWhitelist, locale, models, routes, sidebar, supabase, theme) | src/config/README.md:3-79 | 🟨 | Só `models_config.ts` R; `api, env, features, ipWhitelist, locale, routes, supabase, theme` U; `sidebar-config.ts` inexistente. Feature flags não alcançam o app. | — |
| `sampleData.ts`, `testData.ts` | src/data/README.md:29-42,53 | ❌ | Inexistentes; `mockRules.ts` e `data/index.ts` U. | — |
| QueryClient `retry 1` | FC:370 | 🟨 | `src/App.tsx:139` `retry: 3`. | Doc divergente. |

### Infra / Deploy

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Variável `VITE_SUPABASE_ANON_KEY` | GS:39-42 | ✅ | Cliente lê `VITE_SUPABASE_PUBLISHABLE_KEY` (`src/integrations/supabase/client.ts:7`; `.env.example`). **Corrigido em 2026-12-02**: o guia e os outros 9 arquivos passaram ao nome real. | — |
| URL do repositório `adm01-debug/vis-o` | RM:176-177; GS:21-22; FAQ:243 | 🟨 | `git remote -v` → `github.com/adm01-debug/Visao_V2`. | Doc errado. |
| `npm run storybook` | GS:114 | 🟨 | Script existe (`package.json:77`), mas o pacote CLI `storybook` não está nas dependências (só `@storybook/addon-a11y`, `addon-essentials@^8` + `react-vite@^10` — majors misturados, `package.json:444-446`). NÃO executado. | — |
| Kubernetes (deployment/service/ingress/hpa/configmap/secrets) | k8s/README.md:3-84 | 🟨 | 6 arquivos existem; imagem `vis-o:latest` local, sem registry (`k8s/deployment.yaml:30`); `k8s-deploy.yml:36-40` só escreve no step summary; nenhum `kubectl apply` automatizado. | Alvo de deploy inativo. |
| Agente local via `ghcr.io/visao/agent:latest` e `npm ci` | agent/README.md:20-43 | 🟨 | Código real (`agent/src/{index,discover,sender,relay}.ts`; heartbeat/discovery/env `index.ts:11-31`; pareamento SHA-256 `agent-pair/index.ts:18-20,60`; revogação `LocalAgentsPage.tsx:127-131`). Mas nenhum workflow publica a imagem (`grep agent/ .github/workflows` → 0) e `agent/package-lock.json` não existe → `npm ci` do README falha. `local_agents` = 0 em prod (`_FATOS_RUNTIME.md:77`). | Publicar imagem/lockfile; nenhum agente nunca pareado. |
| Media uploader worker | workers/media-uploader/README.md:3-44 | 🟨 | Código real (`index.mjs`: lock `.uploading` `:12,50`; circuit breaker `:40-43`; stats `:36`). O `docker run node:20-alpine node /workers/…` do README não monta o código → não roda; sem manifest k8s/HPA (`grep media-uploader k8s` → 0); `recordDeleteAfter` real é `1h` (`docker/mediamtx-recording.yml:38`), não 24h. Buckets vazios ⇒ nunca entregou (`06-INTEGRACOES.md:117`). | Empacotamento/deploy. |

### Observabilidade

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Bundle Prometheus/Alertmanager/Grafana (tiering, Glacier, blackbox) | observability/README.md:1-47 | 🟨 | Arquivos existem (e mais do que o doc lista: 5 em `prometheus/`, 3 em `grafana/`, `alertmanager/`, `blackbox/`). Duas configs de Alertmanager divergentes e rótulos incompatíveis — inibições nunca disparam, receivers mortos (`docs/estado/05-INFRA-CI.md:423-442`). Nenhum compose/manifest sobe Prometheus/Grafana no repo. Instância viva: NÃO VERIFICADO. | Implantação real e correção dos rótulos. |
| Libs de monitoramento (sentry, prometheus, grafana, jaeger, opentelemetry, webVitals) | src/lib/README.md:35-42 | ❌ | Todos inexistentes em `src/lib`. | — |

### CI/CD

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| `lint.yml` — Linting | .github/README.md:21 | 🟨 | `continue-on-error: true` no step `lint:ci` (`.github/workflows/lint.yml:34-36`). | Gate não bloqueia. |
| Qualidade/perf/segurança: coverage, security-scan, dependency-audit, accessibility, chromatic, visual-regression, bundle-size, lighthouse, performance | .github/README.md:22,34-49 | 🟨 | Cada um tem `|| true` e `continue-on-error: true` (2+2 na maioria; ex. `chromatic.yml:20-23` + summary fixo "✅ Chromatic completed"). | Nunca falham. |
| Deploy avançado: cd, preview, blue-green, canary, k8s-deploy, rollback | .github/README.md:26-28,53-56 | ⚪ | Só `npm run build || true` + `echo` no step summary (`blue-green.yml:36-42`; `canary-deploy.yml:14-17`; `rollback.yml:15-17`; `preview.yml:16-19`); `deploy-infra.md` §1: nenhum workflow publica. | Teatro de deploy. |
| Template de issue "Documentation" | .github/README.md:64 | ❌ | `.github/ISSUE_TEMPLATE/` → só `bug_report.md`, `feature_request.md`, `config.yml`. | — |
| "34 workflows" | .github/README.md:7,15 | ⚪ | Real: 45 (`ls .github/workflows | wc -l`). | Número obsoleto. |

### Testes

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Badges "269 testes passando", "coverage 85%", "304 componentes", "quality A+" | RM:1-6 | ⚪ | NÃO VERIFICADO: nada executado; `_FATOS_RUNTIME.md:93-94` proíbe afirmar que testes passam. | Marketing. |
| Cypress E2E (login, dashboard, câmeras, alertas, logout) | FC:403-405 | 🟨 | Specs existem (`cypress/e2e/{auth,dashboard,cameras,alerts,…}.cy.ts`), mas nenhum workflow roda Cypress (`grep -rln cypress .github/workflows` → 0). Playwright roda (`tests/e2e`, `playwright.config.ts:37`). | Cypress fora do CI. |
| Contagens de teste por módulo (components 181, hooks 125, lib 84, services 39, pages 40, contexts 10, stores 21, utils 39) | READMEs de src/* | ❌ | `find … -name "*.test.ts*"`: components 30, hooks 5, lib 103, services 0, pages 2, contexts 0, stores 1, utils 0. | Afirmações "100% testado" falsas. |

### Outros

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Stack "React 18 / TS 5 / Tailwind 3.4" | RM:13-16,102; ARCHITECTURE.md:29; docs/ARCHITECTURE.md:32 | ⚪ | `package.json:409,485-486`: react 19.3.1, tailwindcss 4.3.5, typescript 6.0.3. | Doc obsoleto. |
| "Open-source MIT, uso comercial livre" | FAQ:221-234; RM:335-337 | ⚪ | `LICENSE` existe, mas o repo é privado (AGENTS.md) e há página de preços (`/precos`, `PricingPage`). | Decisão de negócio a alinhar. |
| Requisitos de hardware / nº de câmeras / nº de faces | FAQ:9-17,46-52,102-108 | ⚪ | Sem benchmark no repo. NÃO VERIFICADO. | — |

## 3. Itens ✅ (compacto)

**Auth / perfil**
1. Signup (`AuthContext.tsx:42-45`) · 2. Signin (`:59-60`) · 3. Logout (`:68-69`) · 4. AuthContext signUp/signIn/signOut (`:9-11`) · 5. Persistência sessão (`client.ts:15-16`) · 6. Redirect não-auth→/auth, auth→/dashboard (`App.tsx` ProtectedLayoutRoute; `Index.tsx:18-22`) · 7. "Esqueci senha" + `resetPasswordForEmail` (`Auth.tsx:161`) · 8. `/reset-password` (`ResetPasswordPage.tsx:56` updateUser) · 9. `/auth/callback` (`App.tsx:219`) · 10. Feedback loading/sucesso/erro (`ResetPasswordPage.tsx`) · 11. `/profile` edição (`ProfilePage.tsx:43,64`) · 12. RLS em todas as tabelas (169/169, `_FATOS_RUNTIME.md:9`) · 13. Isolamento por usuário via RLS · 14. Roles admin/manager/operator/viewer (enum `app_role` em migrations).

**Dashboard**
15. `/dashboard` cards (`DashboardV2.tsx`) · 16. Contagem câmeras por status · 17. Alertas por severidade · 18. Histórico de alertas (`AlertTrendsChart.tsx` R) · 19. Distribuição por tipo/severidade · 20. Grid de status (`dashboard/DashboardCameraGrid.tsx`).

**Câmeras / streaming**
21. `/cameras` listagem grid/lista · 22. Criar/editar/excluir (`useCameras.ts` createCamera…) · 23. Status visual (enum `camera_status`) · 24. Thumbnail (`cameras.thumbnail`) · 25. lat/long (`types.ts` cameras) · 26. Mapa de câmeras (`CameraMap.tsx` R + `get-mapbox-token` 1 chamador) · 27. `VideoStreamPlayer` R · 28. HLS via hls.js (`StreamPlayer.tsx`, `useHLSConnection`) · 29. `/stream-settings` · 30. `StreamConfigPanel` R · 31. Guia de troubleshooting (`stream/StreamHelpTab.tsx`) · 32. Preview integrado (`rtsp-preview` 1 chamador) · 33. Grid 1x1…4x4 (`cameras/EnhancedCameraGrid.tsx:232-246`) · 34. Teste de conexão RTSP ao adicionar (`AddCameraDialog.tsx:96`) · 35. Credenciais via cofre (`AddCameraDialog.tsx:8`) · 36. Clip sob demanda (`ClipRecorderControls.tsx` R) · 37. Plano de controle via `mediamtx-proxy` (`useMediaMTX.ts:80,95`) · 38. `docker/docker-compose.mediamtx.yml` existe.

**Alertas / notificações**
39. `/alerts` · 40. Filtro tipo · 41. Filtro severidade · 42. Lido/não-lido (`useAlerts.ts:107,126`; `AlertsPage.tsx:100-101`) · 43. Exclusão (`useAlerts.ts:141`) · 44. Thumbnail (`AlertDetailsDialog.tsx:68-72`) · 45. Realtime em `alerts` (`useNotifications.ts:270`; onAlertUpdated/Deleted em `useAlerts.ts:172-175`) · 46. Toasts por severidade (`useNotifications.ts:248`) · 47. `requireInteraction` p/ crítico (`useRealtimeAlerts.ts:90`) · 48. Som por severidade (`alertSounds.ts:20-53`) · 49. Mute persistido (`alertSounds.ts:156-161`) · 50. `/notification-settings` · 51. Destinatários email/telefone · 52. URLs de webhook (+ anti-SSRF `send-alert-notification:256-265`) · 53. Filtro de severidade (config) · 54. Tabela `notification_configs` (2 migrations, RLS) · 55. Toasts Sonner (`App.tsx:4,175`) · 56. Sons em `public/sounds` (4 arquivos do README).

**Facial**
57. `/people` CRUD (`components/people/*`) · 58. Campos nome/depto/cargo/notas · 59. list_type whitelist/blacklist/visitante (`PersonFormDialog.tsx:41,60`) · 60. Validação 5MB (`PersonFormDialog.tsx`) · 61. Webcam frontal/traseira (`WebcamCapture.tsx` R; `facingMode`) · 62. Status ativo/inativo · 63. `registered_persons` (3 migrations, RLS, 18 usos) · 64. `/face-recognition` · 65. `detect-faces` contrato OK (`useFaceDetection.ts:94-96` ↔ `validation.ts:64-69`) · 66. `FaceRecognitionOverlay` R · 67. `useFaceAPI` + modelos via CDN (`models_config.ts:17-21`; CSP permite jsdelivr em `index.html`) · 68. `/recognition-logs` + `recognition_logs` · 69. `/recognition-analytics` (gráficos/filtros).

**ALPR**
70. `/license-plate` · 71. CRUD `registered_plates` · 72. Campos/lista/status · 73. `plate_detections` · 74. Busca/filtros · 75. Export CSV (`license-plate/DetectionsHistoryTab.tsx`) · 76. Dashboard ALPR (`ALPRDashboard.tsx` R) · 77. Notificação de blacklist (`usePlateDetections.ts:110`).

**Zonas**
78. `/zones` CRUD · 79. Polígonos · 80. Tipos incl. restrita/contagem/tripwire (`types/zones/types.ts:15`; `helpers.ts:93`) · 81. Cor por zona · 82. Vínculo a câmera · 83. Ativo/inativo · 84. `zones` (RLS) · 85. `zone_events` (RLS, 384 linhas em prod) · 86. `ZoneOverlay` R · 87. Editor visual (`ZoneEditor.tsx` R).

**Regras**
88. `/automation-rules` (`AutomationRulesManager.tsx` R) · 89. CRUD `rules` (RLS) · 90. Tipos de condição (`process-automation-rules/index.ts:78-109`) · 91. Operadores/categorias/severidade (enums) · 92. Seleção de câmeras/agendamento (colunas em `rules`) · 93. `rule_executions` + campos (RLS; `useRuleExecutions.ts:42`).

**EPI / Gravações / Analytics / Heatmap / Segurança / Config**
94. `/ppe` página · 95. Persistência `ppe_zones`/`ppe_violations` (`usePPEDetection.ts:236-371`) · 96. Integração condição `no_ppe` (`process-automation-rules:98`) · 97. `/recordings` + `video_clips` (RLS) · 98. `/analytics` · 99. `/reports` · 100. `exportUtils` R · 101. PDF (`pdfGenerator.ts` R) · 102. `analysis_history` (RLS, 40 linhas) · 103. `/heatmap` (`HeatmapVisualization.tsx:89` lê `zone_events`) · 104. `/security` + `audit_logs` (`useAuditLogs.ts:34`) + acessos (`useAccessEvents.ts:13`) · 105. `/settings` · 106. `ThemeProvider` dark/light + persistência + tema contraste (`ThemeProvider.tsx:126`).

**UX / infra de front**
107. MainLayout Sidebar+Header+BottomNavigation (`components/layout/MainLayout.tsx`; `BottomNavigation.tsx` R) · 108. Sidebar colapsável (`useSidebarState.ts:13`) · 109. `SwipeableView` R · 110. Skip link (`MainLayout.tsx:49`) · 111. Lazy loading de todas as páginas (`App.tsx:44-130`) · 112. staleTime 5 min (`App.tsx:138`) · 113. ErrorBoundary global (`App.tsx:167`) · 114. LoadingSpinner/PageSkeletons R · 115. `/acesso-negado` e 404 · 116. PWA instalável (`public/sw.js`, `manifest.json`, `main.tsx:14-16`) · 117. Ícones PWA (10/10 em `public/icons`) · 118. Todas as 28 rotas da tabela FC:411-440 existem em `routes.txt` · 119. 24 páginas do `src/pages/README.md` existem.

**API pública**
120. `/v1/health`, `/v1/status` (`public-api/index.ts:194,225`) · 121. `/v1/cameras/:id`, arm/disarm c/ `reason` (`:277-324`; tabela `arm_disarm_states`) · 122. `/v1/events`, `/count`, `/summary` (`:394-476`) · 123. `/v1/panic` (`:349`) · 124. Rate-limit (`:214`) · 125. `X-API-Version: 1` (`:34`) · 126. Whitelist de filtros/ordenação (`:21-23`) · 127. `/docs/api` (`ApiDocsPage` R + `public/openapi.yaml`) · 128. `/admin/api-usage` + RPC `get_api_usage_stats` (`ApiUsageDashboardPage.tsx:32`; migration 20260717115007).

**LGPD / backend / agente / observabilidade / CI / docs**
129. Direito ao esquecimento (`delete-my-account`, `forget-user-media` — 1 chamador R cada) · 130. Enums tipados no banco (`types.ts`) · 131. face-api.js + TF.js COCO-SSD + MoveNet (`useMLModels.ts:142,255`) · 132. Agente: WS-Discovery/probe/heartbeat/envs/logs de troubleshooting (`agent/src/*.ts`) · 133. Pareamento SHA-256 + revogação de agente · 134. `metrics-prometheus` com bearer (`index.ts:50,104`) · 135. Workflows listados no `.github/README.md` existem (25/25), CODEOWNERS, SECURITY.md, dependabot, PULL_REQUEST_TEMPLATE, stale, labeler · 136. Docs listados em `docs/README.md` (16/16) e links do README (DEPLOY_GUIDE, MEDIAMTX_SETUP, INVENTARIO, MELHORIAS, audit_report md/pdf, LICENSE, CONTRIBUTING) existem · 137. `npm run gen:audit-pdf` (`package.json:29`) · 138. `npm run dev/build/test` (`package.json:28,54,78`) · 139. `src/constants/app.ts` R.

(Contagem ✅ = 139 itens únicos após deduplicação; alguns subitens de UI que o doc lista separadamente foram agrupados — p.ex. os 5 gráficos de recognition-analytics contam como 1. Contagem 🟨/❌/⚪ = nº de linhas das tabelas da seção 2.)

## 4. Os 5 gaps mais graves para o negócio

1. **Notificações não saem**: nenhum gatilho servidor dispara email/webhook/WhatsApp para alertas; SMS não existe; Telegram fica no navegador; secrets ausentes (send-alert-notification só é chamado por teste e placa blacklist).
2. **Reconhecimento facial não funciona**: `compare-faces` rejeita o corpo enviado pelos 3 chamadores e não consulta o cadastro; o "encoding 128D" é inventado por um LLM.
3. **Motor de regras nunca roda**: `process-automation-rules` sem gatilho (só replay); `rule_executions` = 0; ações dispatch/record são stubs.
4. **Dados falsos no banco real**: `useCameras`/`useAlerts` gravam câmeras e alertas mock para todo usuário novo.
5. **CORS de 32 edges só aceita domínios Lovable** — o front oficial no Vercel tende a ser bloqueado (não testado); somado a EPI heurístico sem validade (capacete = "bola/tigela").
