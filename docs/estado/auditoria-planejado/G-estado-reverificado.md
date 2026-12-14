# Lote G — re-verificação da auditoria de 2026-08-16 contra o código atual (HEAD 36b1dba)

**Docs lidos por inteiro (12 / 4.180 linhas):** `ESTADO_ATUAL.md` (315), `docs/estado/01-FRONTEND.md` (213),
`02-LOGICA.md` (283), `03-BACKEND-EDGE.md` (295), `04-DADOS.md` (375), `05-INFRA-CI.md` (901),
`06-INTEGRACOES.md` (318), `07-TESTES.md` (691), `08-RUNTIME.md` (287), `09-VALIDACAO.md` (342),
`_FATOS_RUNTIME.md` (94), `docs/prod-readiness.md` (66).

**Escopo:** só os itens que esses docs marcam 🟨 Parcial / 🟦 Só iniciado / ⬛ Morto (mais BLOQUEADO/PARCIAL do
prod-readiness e os R1–R6 do runtime). Itens ✅ dos docs não foram re-auditados.

**Limites desta sessão**
- Clone raso: `git rev-parse --is-shallow-repository` → `true`; o histórico começa em `9fa9a7a` (2026-11-13).
  Correções anteriores a isso aparecem como "commit fora do clone raso", com o estado do código como evidência.
- Banco de produção não é acessível. Itens que só se medem no banco mantêm o status do doc e levam
  **"runtime NÃO VERIFICADO nesta sessão — fonte: <doc:linha>"**.
- Usei também `gh run list` (leitura) para o estado do CI no HEAD `36b1dba`.

## Totais

| | Qtd |
|---|---:|
| Itens não-✅ dos docs re-verificados (linhas da tabela §1; R1/R2 aparecem 2× por referência cruzada) | **237** (239 linhas) |
| → hoje ✅ (status atual da linha) | **16** (lista §2 tem 24 correções: 8 delas melhoraram linhas que seguem 🟨) |
| → seguem 🟨 parciais | **118** (dos quais **63** só se decidem no banco: "runtime NÃO VERIFICADO") |
| → seguem 🟦 só iniciados | **31** |
| → seguem ⬛ mortos | **72** (2 **pioraram**/divergem: `migrate-helper`, `fleet-health`) |
| ❌ / ⚪ | 0 / 0 (esses docs não usam essas classes) |

Contagem feita por script sobre a primeira marca de status de cada linha da §1.

Observação: o veredito de "pronto" do `ESTADO_ATUAL.md` (10%–20,5%) **não muda de forma material**. Quase tudo o
que foi corrigido é a fiação (CI instala, ref do projeto, alerta de manutenção, fallback de URL, código que
fabricava dado). As features dormentes seguem dormentes, e nenhum dado novo do banco foi medido.

---

## 1. Itens não-✅ (estado atual)

### Câmeras / Streaming / MediaMTX

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| Fallback de URL de câmera `get_camera_stream_url` (`p_*` × `_*`) | 08:62-104; ESTADO:288 | ✅ código (fe1d82c / #244) | `supabase/functions/resolve-camera-url/index.ts:118-123` agora usa `_camera_id`/`_key` | Deploy da edge NÃO VERIFICADO |
| Saúde dos streams `/stream-health` (`stream_health_checks` vazia) | 01:117; 03:212 | 🟨 runtime NÃO VERIFICADO (fonte 03:83) | Rota `App.tsx` presente e no menu (2e6ff99); depende do cron (ver Edge) | Produtor (cron `stream-health-probe`) vivo em produção |
| Consumo de banda `/bandwidth-monitor` | 01:118 | 🟨 runtime NÃO VERIFICADO (01:118) | rota OK, no menu (2e6ff99) | `camera_bandwidth_samples` com dado |
| Parâmetros de alerta de stream | 01:119 | 🟨 runtime NÃO VERIFICADO (01:119) | rota OK, no menu | uso real |
| Config. de stream `/stream-settings` | 01:123 | 🟨 runtime NÃO VERIFICADO (01:123) | rota OK | tabela de persistência própria |
| MediaMTX playback (URLs de produção) | 06:62 | 🟨 | `.env.production:10-12` = `stream.seudominio.com.br` (placeholder) | URL real do MediaMTX |
| MediaMTX Control API (`mediamtx-proxy`) | 06:63; 03:185 | 🟦 | caller vivo `src/hooks/useMediaMTX.ts:80,93` (reachable) | servidor MediaMTX + secrets NÃO VERIFICADO |
| Webhook de ingest (`ingest-auth`) | 06:64; 03:178 | 🟦 | 0 chamadores no repo (grep) — chamador é o MediaMTX por desenho | `INGEST_WEBHOOK_SECRET`, MediaMTX configurado |
| RTSP handshake / `stream_restart_events` 0 sucesso | 06:71 | 🟨 runtime NÃO VERIFICADO (06:71) | backoff corrigido em `20261128113000_fix_stream_restart_backoff_overflow.sql` (9e5387c) | confirmar reinícios bem-sucedidos em produção |
| RTSP preview efêmero (`rtsp-preview`) | 06:72; 03:205 | 🟦 runtime NÃO VERIFICADO (03:205) | caller `LivePreviewPlayer.tsx` (reachable) | `MEDIAMTX_HLS_BASE` |
| Firmware fingerprint | 06:73; 03:171 | 🟦 runtime NÃO VERIFICADO | caller `src/hooks/useFirmwareDetection.ts` reachable | uso real |
| PTZ (presets/locks/discover/import/test) | 02:121; 03:157,198-200; 06:67 | 🟨 runtime NÃO VERIFICADO (06:67) | callers reachable (`usePtzControl.ts`, `PtzSetupWizard.tsx`) | presets reais |
| ONVIF I/O (`camera-io-control`) | 03:155; 06:68 | 🟦 runtime NÃO VERIFICADO | caller `useCameraIo.ts` | hardware |
| ONVIF autodiscover | 03:191; 06:65 | 🟦 runtime NÃO VERIFICADO | callers `AddCameraDialog.tsx`, `RelayCameraTestCard.tsx` | agente local ativo |
| ONVIF PullPoint (`onvif-event-puller`) | 03:192; 06:66 | 🟨 código corrigido, runtime NÃO VERIFICADO (03:75) | job passa a usar `edge_function_url()` (`20261126221000_…sql:48-58`) | aplicação + `internal_cron_secrets.supabase_url` |
| NVRs `/nvrs` + downloads + convert | 01:108,110; 03:189-190; 06:69-70 | 🟨/🟦 runtime NÃO VERIFICADO (06:69) | rotas e callers `NvrDownloadsPage.tsx` OK | NVR real cadastrado |
| Visualizações favoritas `/visualizacoes` | 01:113; 02:125 | 🟨 runtime NÃO VERIFICADO | `useFavoriteViews.ts:84` → `monitor_groups` | uso real |
| `components/monitor-groups/` | 01:164 | ⬛ | 2 arquivos em `unreachable.txt` | remover ou montar |
| Agendamentos `/schedules` | 01:114; 02:122 | 🟨 runtime NÃO VERIFICADO | executor SQL corrigido em `20261126150000_fix_execute_camera_schedules_array_agg.sql` (0da1d64); no menu (2e6ff99) | agenda real executando |
| Timelapse | 01:115; 02:123 | 🟨 runtime NÃO VERIFICADO | rota + menu OK | produtor de snapshots |
| Máscaras de movimento | 01:116; 02:127 | 🟨 runtime NÃO VERIFICADO | máscara agora redige o quadro (`src/lib/motionMaskRedaction.ts`, e7192cd) e o editor reflete a escrita (62787d6) | máscaras reais em produção |
| Gravações `/recordings` + Playback | 01:109; 02:132 | 🟨 runtime NÃO VERIFICADO (01:109) | clips gravados no servidor (`useClipStorage.ts`, 18526f7/#211) | `video_clips` com linha real; bucket com objeto |
| Câmeras fictícias semeadas por `useCameras` | 02:106; ESTADO:184 | 🟨 | `src/hooks/useCameras.ts:5,39,125` (`fetchCameras().then(() => seedCameras())`) | remover o seed do caminho de produção |
| Dispositivos `/dispositivos` / device-connect / device-commands | 01:105; 02:126; 03:168-169; 06:75 | 🟨/🟦 runtime NÃO VERIFICADO | `device-commands` 0 chamadores (por desenho) | gravador real registrado |
| Cofre de credenciais | 06:76 | 🟨 runtime NÃO VERIFICADO (06:76) | código OK | `camera_credentials` com linha real |

### Alertas / Notificações

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| `evaluate_maintenance_alerts()` falha 100% (`severity` ambíguo) | 08:22-58; ESTADO:191 | ✅ código (fe1d82c / #244) | `supabase/migrations/20261128133000_fix_evaluate_maintenance_alerts_severity.sql` | aplicação em prod NÃO VERIFICADA |
| Alertas semeados por `useAlerts` | 02:107 | 🟨 | `src/hooks/useAlerts.ts:5,40,179` | remover o seed |
| Notificação nunca sai (`telegram_not_configured`, dispatch `muted`) | ESTADO:197; 06:99-100 | 🟨 runtime NÃO VERIFICADO (06:99-100) | código Telegram/Resend inalterado | secrets na edge |
| 99,97% dos alertas nunca lidos | 09:110-134 | 🟨 runtime NÃO VERIFICADO (09:119-124) | — | canal com leitor |
| Config. Telegram `/telegram-settings` | 01:124 | 🟨 (agora confirmado) | `src/components/telegram/useTelegramConfig.ts:28,39` → só `localStorage` | persistir no banco |
| Config. de notificações / `/notificacoes` | 01:101-102 | 🟨 runtime NÃO VERIFICADO | `IncidentNotificationsPage.tsx:94,98,156` → `notification_recipients/dispatches` | uso real |
| `send-alert-notification` (7 chamadores, 0 despachos) | 03:208 | 🟨 runtime NÃO VERIFICADO (03:208) | 3 callers em src reachable (`edge_callers.txt`) | despacho real |
| `send-telegram` | 03:209 | 🟨 runtime NÃO VERIFICADO | 2 callers reachable | `TELEGRAM_BOT_TOKEN` |
| WhatsApp (estilo Evolution) | 06:101 | 🟦 | código em `send-alert-notification` | `WHATSAPP_*` |
| Webhook de saída `alert.created` | 06:102 | 🟦 | só 1 evento | registro/CRUD de webhooks |
| HMAC de webhook (`_shared/webhookHmac.ts`) | 03:227; 06:103 | ⬛ | 0 consumidores (grep `_shared/webhookHmac` em `supabase/functions`) | usar nas 6 funções sem auth |
| Central de monitoramento (SIA/Contact ID) | 03:188; 06:104 | 🟨 runtime NÃO VERIFICADO | cron reescrito (698ac21) | conta cadastrada |
| Web Push | 06:105 | ⬛ | `grep pushManager\|VAPID src` → 0 | subscribe + VAPID |
| Slack / PagerDuty / Jira | 06:106-107 | ⬛ | só em `observability/alertmanager/visao-routing.yml` | Alertmanager implantado |
| Twilio / SendGrid | 06:108; ESTADO:224 | ⬛ | grep em `src supabase/functions agent workers` → só comentário em `_shared/timeout.ts:87` | — |
| Console de manutenção — aba de despachos | 01:88; 02:216 | 🟨 runtime NÃO VERIFICADO | — | `maintenance_alert_dispatches` com linha |
| Alertas de evento — tratamento | 01:93 | 🟨 runtime NÃO VERIFICADO | rota no menu (2e6ff99) | `event_alert_treatments` |

### Facial / Biometria

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| `/face-recognition`, `/busca-de-faces` (embeddings vazios) | 01:103-104; 02:129 | 🟨 runtime NÃO VERIFICADO (01:103) | rotas OK | `face_embeddings` povoada |
| `generate-face-encoding` | 03:174 | 🟨 runtime NÃO VERIFICADO | caller `useFaceDetection.ts` | idem |
| InsightFace ×5 (Replicate) | 03:179-183; 06:84 | 🟦 runtime NÃO VERIFICADO | client vivo `src/lib/insightface/client.ts:42-66` (reachable) | `REPLICATE_API_TOKEN` |
| face-api.js (modelos via CDN) | 06:85; 06:189 | 🟨 | 35df3ac respeita `models_config.ts:17` (`source: 'cdn'`); `public/models/` só tem `README.md`; carrega `tinyFaceDetector` (`useFaceAPI.ts:74`) | modelos locais ou aceitar CDN |
| `useFaceRecognition` (tabelas `known_faces`/`face_detections` inexistentes) | 01:161 | ⬛ | `src/hooks/useFaceRecognition.ts:65,88`; em `unreachable.txt` | remover |
| Settings — aba Face (`face_recognition_configs`) | 01:100 | 🟨 runtime NÃO VERIFICADO | `useSettingsData.ts:109,191` | uso real |
| Conferência de atestado / `timeline-attest` | 01:112; 03:213 | 🟨 runtime NÃO VERIFICADO | callers OK | atestado emitido |

### ALPR / Comportamento / EPI / Zonas

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| `analyze-license-plate` devolve `confidence: 0.8` fixo no fallback | 03:151,265 | 🟨 | `supabase/functions/analyze-license-plate/index.ts:131` | marcar ou remover confiança inventada |
| Análise comportamental grava mock no `catch` | 01:142,149; ESTADO:182 | 🟨 | `src/components/behavior/useBehaviorAnalysis.ts:131,208` (mock) → insert `:149,:221`; imagem Unsplash `:115`. O `summary` diz "Análise simulada" (`:381`), mas não há coluna de origem | não persistir mock |
| Fluxo de colaboradores | 01:140 | 🟨 | `CollaboratorFlowMapPage.tsx:97-99` (ocupação/dwell por hash), `:103` `DEMO_ZONES` | dado real |
| Relatórios de jornada | 01:141 | 🟨 | `src/components/journey/useJourneyData.ts:160-200` (8 jornadas inventadas a partir do nome) | dado real ou estado vazio |
| Regras de automação `/automation-rules` | 01:99; 03:194 | 🟨 runtime NÃO VERIFICADO | `process-automation-rules` sem caller em src (`edge_callers.txt`); só via `replay-rule-execution` | executor real de regras |
| Modo Teste / `promote-test-executions` / `replay-rule-execution` | 01:111; 03:197,202 | 🟨 runtime NÃO VERIFICADO | callers `TestModePage.tsx` | sessão real |
| Esquemas de alarme (7.171 linhas de lib) | 01:107; 02:128,215 | 🟨 runtime NÃO VERIFICADO | rota OK | uso real |
| Avaliação de detecções `/evaluation` | 01:120 | 🟨 runtime NÃO VERIFICADO | rota + menu | uso real |
| Thresholds de modelo | 06:87 | 🟦 | — | persistência |
| TFjs COCO-SSD/MoveNet | 06:86 | 🟦 | lazy load | operação comprovada |
| `process-frame` (pipeline de visão) | 03:195 | ⬛ | só citado em comentário `OutOfAreaEventsPage.tsx:4`, `NightSuspiciousEventsPage.tsx:4` | chamador |

### Analytics / Relatórios

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| Analytics `/analytics` (7 `Math.random`) | 01:136 | 🟨 menor (corrigido em boa parte por 0f04bf2 / #215) | `AnalyticsPage.tsx` lê `analysis_history`/`plate_detections`; resta `recordings: 0` fixo e `uptime: 0/100` por status | métrica de gravação real |
| Produtividade `/productivity` | 01:137 | 🟨 | `generateProductivityData()` devolve `[]` (0f04bf2); `hourlyActivity` ainda é curva determinística inventada (`ProductivityDashboardPage.tsx:166-173`) | fonte de dados real |
| Metas e Alertas `/goals-alerts` | 01:138 | 🟨 | `goalsTypes.ts` → `current = 0` fixo (0f04bf2) | persistência de metas e KPI real |
| Mapa de calor `/heatmap` | 01:139; 02:108 | 🟨 | fake removido (0f04bf2): `useHeatmap.tsx:218` lê `heatmap_snapshots`; **nenhum escritor** dessa tabela em `src/`, `supabase/functions`, `agent`, `workers` (grep) | produtor de snapshots |
| `lib/analytics.ts` no-op | 02:109 | ⬛ | `src/lib/analytics.ts:11-14` (`// Analytics event tracked silently`) | backend de analytics |
| Uso da API `/admin/api-usage` / `public-api` | 01:121; 03:201; 06:143 | 🟦 runtime NÃO VERIFICADO (06:143) | URL corrigida em `public/openapi.yaml:12`, `src/sdk/visao-api-client.ts:7` (1b85fe3) | consumidor externo |
| SDK `VisaoClient` | 02:201; 06:145 | 🟦 | `src/sdk/*` em `unreachable.txt`; 0 importadores | publicar/consumir |
| Relatórios CSP `/admin/csp-reports` / `csp-report` | 01:122; 03:164; 06:130 | 🟨 **com causa nova** | `public/_headers:12-13` (`Report-To`/`Reporting-Endpoints`) ainda apontam para `fsisdfdwlbfeadwfqpir.supabase.co` → os relatórios do navegador vão para o host morto | apontar para `pmzxbffnbenkmzpnbehb` |
| `/coverage` (JSON estático) | 01:126 | 🟦 | `CoveragePage.tsx:25` `fetch(COVERAGE_URL)` | não é feature de produto |
| Landing / Preços / Docs API | 01:128 | 🟦 | `PricingPage.tsx:38,55` `href: '/auth'` — sem checkout | gateway de pagamento |

### Auth / RBAC / Segurança

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| 6 edges `verify_jwt=false` sem portão (`glacier-stuck-monitor`, `maintenance-alerts-dispatch`, `preview-telemetry-alert`, `stream-health-probe`, `vault-coverage-watchdog`, `watchdog-ack-sla-alert`) | 03:97-118; ESTADO:209 | 🟨 inalterado | `config.toml:59-90` `verify_jwt = false`; grep `secret\|401\|403\|x-cron` em cada `index.ts` → 0 portão | HMAC/segredo interno |
| `migrate-helper` (stub, `verify_jwt=false`) | 03:187; 04:328; 05:781 | ⬛ **pior** | `supabase/config.toml:92`; `supabase/functions/migrate-helper/index.ts:31-36` tem ação `credentials` que devolve `service_role` e `db_url` com `Access-Control-Allow-Origin: *` (`:8`) | apagar a função e o bloco do config.toml (chame o dono: segredo) |
| `check-ip` | 03:158 | ⬛ | só `src/middleware/ipWhitelist.ts:155` (`fetch('/api/check-ip')`), arquivo em `unreachable.txt` | — |
| Capabilities / grants | 01:91; 02:131 | 🟨 runtime NÃO VERIFICADO | — | adoção |
| RLS aberta | prod-readiness:144 | 🟨 código (dceac48 / #240) | `20261127103000_close_open_rls_policies.sql` | aplicação NÃO VERIFICADA |
| `src/lib/sanitization.ts` morto | 02:167,174 | ⬛ | em `unreachable.txt` | sanitização centralizada |
| `src/lib/README.md` promete `encryption/csrf/xss/passwordPolicy/tokenBlacklist` | 02:71 | 🟨 | `ls src/lib/encryption.ts src/lib/index.ts` → não existem | corrigir README |
| `/cls-report` e `/dev/loading-states` em produção sem guarda | 01:174-175 | 🟦 inalterado | `src/App.tsx:959,967` só `ProtectedLayoutRoute`, sem `import.meta.env.DEV` nem `minRole` | guardar |
| Lovable OAuth | 06:136 | 🟨 runtime NÃO VERIFICADO | `src/integrations/lovable/index.ts` | uso comprovado |

### LGPD

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| `delete-my-account` ⚠️ | 03:165 | ✅ código (3226173 / #233) | `src/components/security/AccountDeletionCard.tsx` montado em `ProfilePage.tsx`; RPC + purge `_shared/storagePurge.ts` | execução em produção NÃO VERIFICADA |
| `forget-user-media` | 03:173 | 🟨 runtime NÃO VERIFICADO | caller `ForgetUserMediaCard.tsx` reachable | uso real |

### Integrações externas / Mapas / Storage / Pagamento

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| Mapbox (3 nomes de env divergentes) | 06:93 | 🟨 inalterado | `get-mapbox-token/index.ts:28` lê `MAPBOX_PUBLIC_TOKEN`; `.env.example:35` `MAPBOX_ACCESS_TOKEN`; `.env.production.example:4` `VITE_MAPBOX_TOKEN` | unificar |
| Lovable AI Gateway (Gemini) | 06:83 | 🟨 runtime NÃO VERIFICADO | — | `LOVABLE_API_KEY` |
| Supabase Storage (10 buckets com 0 objetos) / R2 / Glacier / tiering | 06:114-116; 09:227-238; 03:152,196,211 | 🟦 runtime NÃO VERIFICADO (09:233) | código inalterado | mídia real + `R2_*`/`AWS_*` |
| `resolve-media-url` | 03:204 | ⬛ | 0 chamadores (grep) | — |
| Redis | 06:77 | ⬛ | `docker-compose.yml:62-63`; 0 clientes em `src`/`supabase/functions` | remover |
| Pagamento | 06:137 | ⬛ | sem código | — |
| `src/integrations/README.md` promete 24 integrações | 06:153-176; ESTADO:218 | ⬛ | `src/integrations/README.md:3`; `index.ts` com 5 linhas | corrigir doc |
| Docs com fornecedores falsos (OpenAI, Twilio, SendGrid, Slack, bot Telegram, templates Resend, `webhookService`, `/models`) | 06:178-237; ESTADO:222-224 | ⬛ | `README.md:129,208`; `.env.example:30` (`OPENAI_API_KEY`), `:36` (`BITRIX24_WEBHOOK_URL`) | corrigir docs/.env.example |
| `VITE_MEDIAMTX_URL` inexistente no código | 06:209 | ⬛ | `docker-compose.yml:19`, `README.md:219` | renomear para `VITE_MEDIAMTX_HLS_URL` etc. |
| `FUNCIONALIDADES_COMPLETAS.md` "~95-100%" | ESTADO:219 | ⬛ | `FUNCIONALIDADES_COMPLETAS.md:475` | corrigir doc |

### Mobile/PWA, i18n, UX/Componentes

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| Menu aponta para redirecionamentos `/vehicles`, `/persons` | 01:185 | 🟨 | `src/components/sidebar/config/categories.ts:230,270` | usar `/license-plate`, `/people` |
| `src/layouts/` inteira | 01:155; 09:71-93 | ⬛ | 6 arquivos em `unreachable.txt`, 0 reachable; ainda recebeu edição em f5fc8ad (`src/layouts/MainLayout.tsx`) — churn em código morto | remover |
| `src/providers/` (5/6) | 01:156 | ⬛ | 6 unreachable, 1 reachable | remover |
| `src/contexts/` mortos | 01:157 | ⬛ | 9 unreachable | remover |
| `components/widgets/` | 01:158 | ⬛ | 19 unreachable | remover |
| `components/Dashboard.tsx` + subárvore (inclui `EventSimulator` com `Math.random`) | 01:160 | ⬛ | `Dashboard.tsx`, `EventSimulator.tsx:77,92` unreachable | remover |
| `components/scanner/`, `components/vision/` | 01:162-163 | ⬛ | 5 + 2 unreachable | remover |
| Componentes soltos na raiz (52) | 01:165 | ⬛ NÃO re-contado um a um | total geral `unreachable.txt` = 366 (era 373) | remover |
| `components/ui/` não alcançável | 01:166 | ⬛ | 35 unreachable (eram 30) | podar |
| `useModal` duplicado | 02:86 | ⬛ (era 🟦) | `src/providers/ModalProvider.tsx` e `src/components/ui/ModalProvider.tsx` ambos em `unreachable.txt` | remover |
| `useIsMobile` duplicado | 02:84 | 🟨 | `useMediaQuery.ts` unreachable | remover |
| `useNotifications` duplicado | 02:85 | 🟨 | `src/hooks/useNotifications.ts` reachable + `NotificationContext` | consolidar |
| `usePagination` duplicado | 02:83 | ⬛ | `src/hooks/usePagination.ts` unreachable | remover |
| Agentes locais — instrução Docker com URL fixa | 01:106 | 🟨 | URL trocada para o projeto vivo (1b85fe3), mas segue literal: `LocalAgentsPage.tsx:393,401` | ler de `VITE_SUPABASE_URL` |

### Dados / Banco

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| `config.toml` aponta para o projeto antigo | 04:244-252,327; ESTADO:24,277 | ✅ (1b85fe3 / #214) | `supabase/config.toml:1` = `pmzxbffnbenkmzpnbehb` | — |
| `.env.production` no projeto antigo | ESTADO:24 | ✅ (60623f4) | `.env.production:5` = `pmzxbffnbenkmzpnbehb` | — |
| `index.html` preconnect para o host morto | (novo, sobra do item acima) | 🟨 | `index.html:39` | trocar host |
| Ponte cron → edge 100% quebrada (14 jobs + puller ONVIF) | ESTADO:121-128; 03:42-93; 06:22-52; 09:45-67 | 🟨 código corrigido (698ac21 / #232), runtime NÃO VERIFICADO (03:56-75) | `20261126221000_cron_edge_function_url_helpers.sql:48-58` (`edge_function_url()` lê GUC ou `internal_cron_secrets.supabase_url`); o comentário `:41-44` diz que uma versão "já foi aplicada em produção em 2026-11-27" — sem prova nesta sessão. `AGENTS.md` ainda chama de débito aberto | confirmar `net._http_response` com status 200 |
| anon key em texto claro em `cron.job.command` | 03:77 | 🟨 código corrigido (698ac21), runtime NÃO VERIFICADO | headers via `internal_cron_secrets.cron_anon_key` | confirmar em `cron.job` |
| Ambiente não reconstruível: `profiles`, `query_telemetry`, `behavior_analyses` sem `CREATE TABLE` | 04:13-23,109-117; ESTADO:163 | ⬛ | grep `create table … <t>` em `supabase/migrations` → 0 para as 3 | migration de baseline |
| 361 versionadas × 3 registradas | 04:19; 08:108; _FATOS:12-19 | ⬛ runtime NÃO VERIFICADO (_FATOS:15) | hoje são 372 arquivos (`ls supabase/migrations \| wc -l`) | reconciliar `schema_migrations` |
| Gate de drift de schema | 04:70-74 | 🟨 novo, sem efeito | `scripts/check-schema-drift.mjs` (bf10963) + `db:check:drift` dentro de `db:check:all`; o secret `SUPABASE_DB_URL` não existe (05:767-773) → nunca roda contra o banco; `test:drift` roda só com fixture (`pr-test-suite.yml:338`) | dono cadastrar `SUPABASE_DB_URL` |
| Particionamento inexistente + migration destrutiva | 04:260-305; ESTADO:171 | ⬛ inalterado no repo; runtime NÃO VERIFICADO (04:270) | `20260513180019_…sql:2-3` `DROP TABLE … CASCADE` sem `BEGIN` | neutralizar a migration; decidir partição |
| 22 partições órfãs / 110 índices | ESTADO:278 | ⬛ runtime NÃO VERIFICADO (04:272-274) | — | DDL (chame o dono) |
| 4 cron + 4 gates de partição sobre estrutura ausente | 04:301-305 | ⬛ runtime NÃO VERIFICADO | `scripts/check-partition-*.mjs` (4) existem | — |
| 9 tabelas declaradas e ausentes no banco | 04:91-107 | ⬛ runtime NÃO VERIFICADO (04:93) | — | — |
| 18 cron jobs vivos sem declaração | 04:127-145; 09:138-156 | 🟨 runtime NÃO VERIFICADO (09:148) | 698ac21 passou a declarar os comandos dos jobs HTTP | recontar contra `cron.job` |
| 108 tabelas vazias / 764 objetos dormentes | 04:149-186; 08:136; _FATOS:63-89 | 🟨 runtime NÃO VERIFICADO (_FATOS:63) | — | — |
| Dados de negócio = seed | 08:211-254; 09:279-311 | 🟨 runtime NÃO VERIFICADO (09:284) | — | — |
| Idempotência (0 arquivos com `BEGIN`) | 04:212-223 | 🟨 | 10 arquivos com `BEGIN;` (todos novos, `grep -l "^\s*BEGIN;"`) sobre 372 | — |
| 5 seeds temáticos sem quem aplique | 04:227-242 | 🟦 inalterado | `package.json:52` só `supabase db seed` | — |
| Seed × migration de `rules` divergentes | 04:254-256 | 🟨 NÃO re-verificado (arquivos presentes) | `supabase/seed-automation-rules.sql` + `20260808150000_seed_automation_rules.sql` | escolher uma fonte |
| `types.ts` sem 4 tabelas com dados | 04:313-316 | ✅ (a0d6256cc) | `types.ts:949` `behavior_analyses`, `:6191/:6244/:6311` `ppe_*` | — |
| `types.ts` com 2 tipos fantasmas `m2027_02` | 04:316-319 | 🟨 | `types.ts:6056,7336` | regenerar |
| `db:generate` grava no caminho errado | 04:319 | ✅ parcial (77f8a4d) | `scripts/generate-types.sh` grava em `src/integrations/supabase/types.ts` | ainda `--local`, não produção |
| `MIGRATION_PLAN.md` diz "migrate-helper ausente / Fase 0 concluída" | 04:323-333 | ⬛ | `docs/MIGRATION_PLAN.md:3,16,18` × `supabase/config.toml:92` | corrigir doc ou remover a função |
| `supabase/README.md` (10 functions / 19 migrations) e `functions/README.md` ("8") | 04:337; 03:14 | ⬛ | `supabase/README.md:7-8`; `supabase/functions/README.md:3` | corrigir doc |
| `config.toml` declara 26 de 74 funções | 03:274-278; 04:335 | 🟨 | 26 blocos `[functions.*]` | declarar as públicas |

### Edge / Backend

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| 12 edges cron-driven (`connectivity-resolution-alert`, `csp-anomaly-notify`, `glacier-stuck-monitor`, `maintenance-alerts-dispatch`, `monitoring-center-dispatch`, `preview-telemetry-alert`, `rtsp-revalidate-scheduler`, `storage-tiering-orchestrator`, `vault-coverage-watchdog`, `watchdog-ack-sla-alert`, + `archive-warm-to-cold`, `promote-hot-to-warm` pelo orquestrador) | 03:160-216 | 🟨 código do cron corrigido (698ac21), runtime NÃO VERIFICADO (03:58-75) | ver linha "ponte cron → edge" | provar entrega |
| `fleet-health` | 03:172 (marcado ✅) | ⬛ **divergência** | único chamador `src/hooks/useFleetHealthEndpoint.ts:63` está em `unreachable.txt` (o próprio 01:167 já listava esse hook como morto) | montar o hook ou rebaixar a função |
| `run-retention` (camada HTTP redundante) | 03:207 | ⬛ | 0 chamadores (grep) | remover |
| `settings-backup` | 03:210 | ⬛ | 0 chamadores | remover |
| `health` (monitor externo) | 03:177 | 🟦 | 0 chamadores no repo | monitor externo |
| `agent-ingest`, `agent-pair` | 03:147-148 | 🟨 runtime NÃO VERIFICADO | `agent/src/relay.ts`, `LocalAgentsPage.tsx` | agente implantado |
| `alertmanager-silence` | 03:149; 06:124 | 🟨 runtime NÃO VERIFICADO | `AlertmanagerSilencesCard.tsx:46` (path dinâmico) | `ALERTMANAGER_URL` |
| `metrics-prometheus` com versão fixa | 03:186,266 | 🟨 | `metrics-prometheus/index.ts:170-171` `version: '20.0.0', wave: 'storage-20'` | versão do deploy |
| `upload-media` | 03:214 | 🟨 runtime NÃO VERIFICADO | callers `useFirstSnapshot.ts`, worker | mídia real |
| `_shared/error-handling.ts` | 03:226 | ⬛ | 0 consumidores | remover |
| `_shared/auth.ts` (1 consumidor), `circuitBreaker.ts`, `failureBlame.ts` | 03:228-231 | 🟨 | `auth` só em `mediamtx-proxy`; `circuitBreaker` só em `_shared/replicate.ts` | — |
| CORS sem política única | 03:238 | 🟨 NÃO re-contado | — | — |
| `workers/media-uploader` sem deploy | 03:244-249; 06:117 | ⬛ | grep `media-uploader` em compose/k8s → 0 | manifesto de deploy |
| `agent/` sem manifesto | 03:251-257 | 🟨 | grep `agent` em `docker-compose*.yml k8s/` → 0 | manifesto |

### Infra / Deploy

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| Nenhum workflow faz deploy (`deploy`, `cd`, `blue-green`, `canary`, `k8s-deploy`, `preview`, `rollback`) | 05:261-297 | ⬛ inalterado | `deploy.yml:32` só `echo`; grep `vercel deploy\|kubectl\|docker push\|supabase functions deploy` em `.github/workflows` → 0 | deploy real é o Vercel ligado ao repo (prod-readiness:145) |
| 9 alvos de deploy fantasma | 05:301-339 | 🟦/⬛ inalterado | os 9 arquivos existem (`vercel.json … railway.json`) | podar |
| `docker-compose.dev.yml` `target: development` inexistente | 05:407 | ⬛ | `docker-compose.dev.yml:8,24,36`; `Dockerfile` só tem `builder`/`production` | corrigir |
| `Dockerfile` sem `USER`, `bun.lockb*`, `--only=production=false` | 05:793-795 | 🟨 | `Dockerfile:13,16`; `grep ^USER` → 0 | corrigir |
| `nginx.conf` da raiz nunca usado; `docker/nginx.conf` sem CSP/HSTS | 05:797-798 | ⬛/🟨 | `Dockerfile:38` copia `docker/nginx.conf` | — |
| compose.prod, `docker/` MediaMTX, `agent/Dockerfile`, `k8s/` | 05:799-804 | 🟦 | nenhum workflow os usa | — |
| turbo/nx/lighthouse-budgets mortos; Makefile; renovate duplicado | 05:812-818 | ⬛/🟦 | arquivos presentes; 0 invocações (**lighthouse-budgets agora consumido por `lighthouse.yml`**); podar o resto |
| Bundle de observabilidade sem implantação | 05:876-878; 06:123-127 | 🟦 | grep `prometheus` em compose/k8s → 0; scrape já aponta para pmzxbffn (1b85fe3) | — |

### Observabilidade

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| 4 rótulos incompatíveis no Alertmanager | 05:421-443 | ⬛ inalterado | `visao-routing.yml` usa `burn_rate_window` (5×); regras usam `burn_window` (`visao-slo.rules.yml`, 8×); único `team:` = `sre` (`visao-deploy-freeze.recording.yml:58`) | alinhar rótulos |
| Duas configs de Alertmanager | 05:433-439 | 🟦 | ambas presentes | escolher uma |
| Sentry | 02:99; 06:128 | ⬛ | 0 `initSentry`/`@sentry` em `src` fora de `config/sentry.ts` | init + DSN |
| `errorTracking.ts` só faz console | 02:88,110 | 🟨 | `src/lib/errorTracking.ts` em `unreachable.txt` | — |
| `VITE_PERF_METRICS_ENDPOINT` ausente | 02:100 | 🟨 | grep nos `.env*` → 0 | definir |
| `VITE_ENABLE_ANALYTICS` nunca lido | 02:98 | 🟨 | grep `enableAnalytics` fora de `config/env.ts` → 0 | — |
| OpenTelemetry | 06:129 | ⬛ | 0 ocorrências | — |

### CI/CD

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| `npm ci` aborta (`@swc/core-win32-x64-msvc` em dependencies) | ESTADO:134-147; 05:65-132 | ✅ (commit fora do clone raso) | `grep core-win32 package.json` → 0; lock só tem a entrada aninhada (`package-lock.json:6771`); `gh run list` no `36b1dba`: `CI` success, `Deploy` success | — |
| `ci.yml` × `test.yml` se cancelam (mesmo grupo de concorrência) | 05:159-181,345-375 | ✅ (3631673 / #193) | `ci.yml:11` `ci-build-…`; `test.yml:11` `ci-tests-…` | — |
| `e2e.yml` duplicado | 05:620; 07:190 | ✅ (361fbfb / #243) | `.github/workflows/e2e.yml` removido | — |
| `test:unit` aponta para diretório inexistente / `test:integration` | 05:405; 07:263-275 | ✅ (commit fora do clone raso) | `package.json:92` `"test:unit": "vitest run"`; `test:integration` não existe mais; `pr-verify.yml:80-81` sem `continue-on-error` | — |
| Hook pre-commit não bloqueava o lint | 05:415; 07:445 | ✅ parcial | `.husky/pre-commit:20` `npm run --silent lint:ci` sem escape | `pre-push:21` segue `\|\| echo` |
| `deploy-freeze-check` (inútil em PR / vermelho em main) | 05:445-469 | ⬛ (mudou: agora sempre passa) | `scripts/ci/check-deploy-freeze.mjs:37-44` sai 0 sem `PROMETHEUS_URL`; run `46171701834` success na main | Prometheus real ou remover |
| Guardrails de banco falso-verde (`SUPABASE_DB_URL` ausente) | 05:759-785; 07:284-295 | 🟨 (36b1dba deixa explícito no summary, job segue `success`) | `pr-test-suite.yml:303-316` | dono cadastrar o secret |
| 13 workflows-template com tripla anulação | 05:500-539; 07:450-478; ESTADO:149-161 | ⬛ inalterado | 11 com 25 linhas; `security-scan.yml:29` e `dependency-audit.yml:27` `npm audit --audit-level=none \|\| true`; todos `success` no `36b1dba` (`gh run list`) | remover ou implementar |
| `lint.yml` sempre verde; ESLint comentado no `ci.yml` | 05:384,414; prod-readiness:146 | ⬛ | `lint.yml:35`; `ci.yml:73-76` | religar ESLint |
| `codeql` 3/3 steps escapados | 05:385 | 🟨 | `codeql.yml:27,31,35` | — |
| `dependency-review` escapado | 05:386 | ⬛ | `dependency-review.yml:12` | — |
| `pr-verify` lint escapado | 05:387 | 🟨 | `pr-verify.yml:78` | — |
| Mobile-nav overlap/visual não bloqueiam | 05:389; 07:439-440 | 🟨 | `ci.yml:110,116` | — |
| axe-core não bloqueia | 05:390; 07:444 | 🟨 | `a11y-axe.yml:29` | — |
| knip warning-only, labeler, release escapados | 05:391,394-395 | 🟨 | `knip.yml:49,73,115`; `labeler.yml:11`; `release.yml:20` | — |
| `test.yml` lint + audit escapados | 05:368; 07:441 | 🟨 | `test.yml:29,59` | — |
| PR em rascunho = suíte verde | 05:183-220 | 🟨 | `pr-test-suite.yml:406` | — |
| `auto-merge.yml` (`pull_request_target`, `contents: write`, só `echo`) | 05:222-257,559-586 | ⬛ inalterado | `auto-merge.yml:3,8-9,13-14` | remover |
| `terraform.yml`, `stress-test.yml` | 05:588-596,637 | ⬛ | `terraform.yml` só `echo`, 0 `.tf`; `stress-test.yml:33-37` só `echo` | remover |
| `docker-security.yml` sem código de saída | 05:541-557 | ⬛ | `docker-security.yml:29` | — |
| Sem filtro de caminho | 05:134-157 | 🟨 | 3 de 45 com `paths:`, 0 com `paths-ignore` | — |
| `coverage.yml` nunca reprova por queda | 05:619; 07:389-391 | 🟨 | `coverage.yml:49` default `'0'` | — |
| `report:mobile-nav-diff` aponta para arquivo inexistente | 05:406 | 🟨 (nenhum workflow chama desde 361fbfb) | `package.json:113`; `scripts/build-mobile-nav-diff-report.mjs` ausente | remover o script npm |
| `.github/README.md` "34 pipelines" | 05:413 | ⬛ | `.github/README.md:7,15` × 45 arquivos | corrigir |
| 122 scripts órfãos (`deploy.sh`, `db-migrate.sh`, `health-check.sh`, …) | 05:741-757 | ⬛ | só aparecem em `scripts/automation.config.json` como `"kind": "legacy"`, `"triggers": ["manual"]` (ex.: `:931-936`); hoje 379 arquivos em `scripts/` | podar |
| 204 `simulate-*`, 5 em CI | 05:712-739 | 🟨/⬛ NÃO re-contado um a um | `ls scripts/simulate-* \| wc -l` → 204 | — |
| `db:check:all` (74 → hoje 77 gates) nunca roda | 05:759-785 | 🟨 | contagem em `package.json` `db:check:all` = 77 | secret |
| `quality-gates.config.json` sem invocação | 05:816; 07:401-420 | ⬛ | grep `qa:gates\|quality-gates.mjs` em `.github` e `.husky` → 0 | ligar no CI |
| Alcançabilidade de scripts (104 só em package.json) | 05:681 | 🟦 NÃO re-contado | — | — |

### Testes

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| Cypress (21 specs, sem runner, seletores inexistentes) | 07:200-243 | ⬛ | `ls cypress/e2e \| wc -l` → 21; grep `cypress` em `.github/workflows` → 0 | remover ou portar |
| `vitest.setup.ts` da raiz não referenciado | 07:245-261 | ⬛ | `vitest.config.ts:13` usa `./src/test/setup.ts` | remover |
| Testes-espelho (`featureFlags`, `insightface cache/ttl`, `hooks.test.ts`) | 07:72-99 | ⬛ | os 4 arquivos existem; `src/lib/featureFlags.ts` não existe | apagar ou importar o alvo |
| 35 testes com alvo órfão | 07:103-150 | 🟨 | os 21 módulos `lib/` de ops seguem em `unreachable.txt` | — |
| `src/pages` sem teste | 07:595 | 🟨 (era ⬛) | 2 testes: `src/pages/AnalyticsPage.test.ts`, `src/pages/__tests__/RecordingsPage.clips.test.tsx` | — |
| `src/hooks` com 2 testes | 07:596 | 🟨 (era ⬛) | 5 arquivos `*.test.*` em `src/hooks` (ex.: `hooks/__tests__/useMotionMasks.test.ts`) | — |
| `src/config` sem teste | 07:597 | 🟨 | `src/config/models_config.test.ts` (35df3ac) | — |
| Playwright de negócio auto-skip sem segredos; bypass no CI | 07:154-194 | 🟨 | `ci.yml:106` `MOBILE_NAV_CLASS_AUTH_BYPASS: '1'`; `e2e-playwright.yml:125` só `::warning::`; `test:e2e:ci` (`package.json:125`, `E2E_AUTH_REQUIRED=1`) não chamado por workflow | — |
| E2E travado/parcial | prod-readiness:141,151 | 🟨 runtime NÃO VERIFICADO | `E2E Playwright` no `36b1dba` = `queued` (`gh run list`) | acompanhar o run |
| `qa-console-sweep`/`qa-visual-snapshots` sem asserção | 07:345-352 | 🟦 | — | — |
| Asserções sob guarda condicional | 07:322-343 | 🟨 NÃO re-verificado | — | — |
| `expect(true).toBe(true)` | 07:311-314 | 🟨 | `src/components/ui/__tests__/variant-props.test.tsx:121` | — |
| `coverage-baseline.json` sem `floors` | 07:377-399 | 🟨 | `grep floors coverage-baseline.json` → 0 | piso |
| `vitest-flaky-retry` tolera 5 flaky | 07:422-432 | 🟨 NÃO re-verificado | — | — |
| `test:ci`/`coverage:ci` `--passWithNoTests` | 07:447-448 | 🟨 | `package.json:44,151` | — |
| Storybook/Chromatic | 07:480-486 | ⬛ | `chromatic.yml` é o template de 25 linhas | — |
| `tests/rls/*.sql` (eram 4, hoje 7) | 07:284-295 | 🟨 | 7 arquivos; todos atrás de `SUPABASE_DB_URL` | secret |
| k6 | 07:277-282 | 🟦 | nenhum workflow | — |
| 10 testes de edge fora do path | 07:508-534 | ⬛ | `pr-test-suite.yml:77` só `_shared/__tests__/` | ampliar o path |
| Migrations / PL/pgSQL / triggers / cron sem teste executado | 07:536-546,616-617 | ⬛ efetivo | há SQL de teste novo (`tests/rls/cron-jobs-commands.sql`, `camera-schedules-executor.sql`, `delete-account-lgpd.sql`), mas só rodam com o secret ausente | secret + banco efêmero |

### Lógica (hooks / lib / stores / config) — Outros

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| `src/services/` (README fictício) | 02:69; ESTADO:221 | ⬛ | `find src/services -type f` → só `README.md` | corrigir doc |
| `src/utils/` (README fictício) | 02:70 | ⬛ | `src/utils/index.ts:1-5` só comentário | — |
| `src/hooks/README.md` | 02:72 | 🟨 NÃO re-verificado | — | — |
| `src/middleware/` | 02:73,200; 01:168 | ⬛ | 6 unreachable | remover |
| `src/stores/` (17 Zustand) | 02:74,80; 01:159 | ⬛ | 18 unreachable, 0 reachable | remover |
| `useSettings`, `useAnalytics` de `hooks/` | 02:81-82 | ⬛ | ambos unreachable | remover |
| `formatDate` duplicado (`lib/dateUtils`, `config/locale`) | 02:87 | 🟨 (melhorou) | `src/lib/dateUtils.ts` agora alcançável via `src/components/TimeAgo.tsx` (708531af0); `config/locale` segue morto | consolidar |
| `config/supabase.ts` `SUPABASE_CONFIG` | 02:89 | 🟨 | 0 consumidores fora de `config/` | remover |
| Feature flags `FEATURES`/`isFeatureEnabled`/`VITE_ENABLED_FEATURES` | 02:95-96 | ⬛ | grep `isFeatureEnabled\|getEnabledFeatures` fora dos 2 arquivos → 0; var ausente dos `.env*` | — |
| `FEATURE_CONFIG` | 02:97 | 🟦 | 0 consumidores | — |
| `mockData`/`mockRules` em produção | 02:111 | 🟨 | `useCameras.ts:5`, `useAlerts.ts:5`, `RuleEditorConstants.ts:11` | — |
| Hooks contra tabelas vazias (frota relay, capabilities, ingest, IO, collab reads/silences, produtividade, filtros, conectividade, preview telemetry…) | 02:113-133 | 🟨 runtime NÃO VERIFICADO (02:116) | código inalterado | uso real |
| `src/lib/vision/` + `useVisionPipeline`/`useVisionMetrics` + cards | 02:135-142 | 🟦/⬛ | `lib/vision` 9 unreachable; hooks unreachable | — |
| 21 módulos `lib/` só de ops | 02:144-155 | 🟨 | os 21 em `unreachable.txt` (conferido um a um) | — |
| 12 módulos `lib/` sem importador | 02:157-175 | ⬛ 11 / ✅ 1 | 11 em `unreachable.txt`; `lib/dateUtils.ts` agora reachable (708531af0) | — |
| Hooks sem importador | 02:177-185; 01:167 | ⬛ | 58 hooks em `unreachable.txt` (eram 53–55) | podar |
| 19 helpers exportados sem uso | 02:187-192 | 🟨 NÃO re-verificado | — | — |
| `constants/` (16/22 mortos) | 02:198 | ⬛ | 20 unreachable, 2 reachable | podar |
| `config/` (7/12 mortos) | 02:199 | ⬛ | 10 unreachable, 1 reachable | podar |
| `src/integrations/index.ts` (barrel) | 02:205 | ⬛ | 5 linhas, sem importador | — |
| `lib/alarms`, `lib/maintenance`+`retention`, `lib/devices` | 02:215-217 | 🟨 runtime NÃO VERIFICADO | — | uso real |

### Runtime (08) e prod-readiness

| Item | Fonte | Status atual | Evidência | O que falta |
|---|---|---|---|---|
| R1 `evaluate_maintenance_alerts` | 08:22 | ✅ código | ver Alertas | aplicação |
| R2 fallback de URL de câmera | 08:62 | ✅ código | ver Câmeras | deploy |
| R3 migrations não reconstruíveis | 08:108 | 🟦 runtime NÃO VERIFICADO | ver Dados | — |
| R4 108 tabelas vazias | 08:136 | 🟨 runtime NÃO VERIFICADO | — | — |
| R6 dado de seed | 08:211 | 🟨 runtime NÃO VERIFICADO | — | — |
| Dado fabricado gravado (ALPR) | 08:258-276; ESTADO:178-189 | ✅ (0f04bf2) | `LicensePlateRecognition.tsx` (`catch` → `toast.error`) | — |
| prod-readiness 4 — workflows main | prod-readiness:142 | ✅ medido agora | `gh run list` no `36b1dba`: 25 workflows concluídos em `success` (incl. `CI`, `Security`, `Deploy`), `E2E Playwright` `queued` | — (verde inclui os 13 templates que não verificam nada) |
| prod-readiness 5 — "sem pela metade" (TODO/FIXME) | prod-readiness:143,153 | ✅ medido agora | `grep -rnE "\bTODO\b\|FIXME" src` (sem testes/stories) → 0 | — (fakes sem TODO seguem: ver Analytics/ALPR) |
| prod-readiness 6 — RLS/advisors | prod-readiness:144 | 🟨 runtime NÃO VERIFICADO | migration dceac48 | aplicação |
| prod-readiness 7 — Vercel logs | prod-readiness:145 | 🟨 NÃO VERIFICADO (AGENTS.md diz que o deploy do Vercel falha até na `main`) | — | ler o Vercel |
| prod-readiness 8 — ESLint | prod-readiness:146 | ⬛ | `ci.yml:73-76` comentado | — |

---

## 2. ✅ Corrigidos desde 2026-08-16 (24)

1. `npm ci` volta a instalar: `@swc/core-win32-x64-msvc` saiu de `package.json` (commit fora do clone raso); `CI` success no `36b1dba`.
2. Colisão `ci.yml`/`test.yml`: 3631673.
3. `config.toml` no projeto certo: 1b85fe3.
4. `.env.production` no projeto certo: 60623f4.
5. OpenAPI, SDK, scrape do Prometheus, LocalAgentsPage, k6 no projeto certo: 1b85fe3.
6. ALPR não fabrica mais placa: 0f04bf2.
7. Analytics sem `Math.random`: 0f04bf2 (resta `recordings: 0`).
8. Heatmap sem pontos aleatórios: 0f04bf2 (resta o escritor).
9. BehaviorDetection não sorteia mais a câmera: 0f04bf2.
10. `evaluate_maintenance_alerts` (código): fe1d82c.
11. Fallback `get_camera_stream_url` (código): fe1d82c.
12. Ponte cron → edge e anon key fora do comando (código): 698ac21 (runtime NÃO VERIFICADO; listado também como 🟨).
13. Executor de agendamentos: 0da1d64.
14. Overflow do backoff de restart de stream: 9e5387c.
15. Exclusão de conta LGPD ponta a ponta (código): 3226173.
16. RLS abertas fechadas (código): dceac48.
17. 13 telas expostas no menu e na gaveta: 2e6ff99.
18. Clips gravados no servidor: 18526f7.
19. Máscaras de movimento aplicadas ao quadro: e7192cd, 62787d6.
20. `types.ts` com `behavior_analyses` e `ppe_*`: a0d6256cc.
21. `db:generate` no caminho certo: 77f8a4d (ainda `--local`).
22. `test:unit`/`test:integration` corrigidos e `pr-verify` sem escape no teste unitário (commit fora do clone raso).
23. `e2e.yml` duplicado removido: 361fbfb.
24. Botões de dev (skeleton/mobile checklist) se escondem em produção (verificado agora: `SkeletonToggleButton.tsx:15,22`, `MobileMenuChecklist.tsx:36,147`; só com `?debug=`).

## 3. Pioraram ou divergem do doc

- `migrate-helper`: além do `ping`, tem a ação `credentials`, que devolve `service_role` e `db_url` com CORS `*` (`supabase/functions/migrate-helper/index.ts:31-36`). O `config.toml:92` mantém `verify_jwt = false`. A única barreira é uma chave estática.
- `fleet-health` aparece como ✅ em 03:172, mas o único chamador está em código morto (`useFleetHealthEndpoint.ts`, em `unreachable.txt`).
- `deploy-freeze-check` deixou de falhar na `main` sem `PROMETHEUS_URL`. Agora sai 0 (`check-deploy-freeze.mjs:37-44`), ou seja, passa sempre e não protege nada.
- `public/_headers:12-13` e `index.html:39` ainda apontam para o host morto. Os relatórios CSP do navegador nunca chegam.
- `AGENTS.md` diz que os 14 jobs do `pg_cron` ainda chamam o host morto. A migration `20261126221000_…sql:41-44` diz que a correção já foi aplicada em produção em 2026-11-27. São afirmações contraditórias, e nenhuma das duas foi verificada no banco nesta sessão.
