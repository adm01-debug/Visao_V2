# Lote A2 — API, SDK, integrações, IA, streaming, segurança, banco

Repo `/home/user/Visao_V2` @ HEAD 36b1dba, somente leitura. Auditoria 2026-11-28.

## Docs lidos (todos, por inteiro)

| Doc | Linhas | Doc | Linhas |
| --- | --- | --- | --- |
| docs/API.md | 344 | docs/AUTHENTICATION.md | 239 |
| docs/API_REFERENCE.md | 302 | docs/SECURITY.md | 113 |
| docs/API_QUICK_START.md | 106 | docs/SECURITY_GUIDE.md | 63 |
| docs/API_CONVENTIONS.md | 45 | docs/SECURITY_BEST_PRACTICES.md | 151 |
| docs/SDK.md | 281 | docs/SECURITY-IP-WHITELIST.md | 199 |
| docs/WEBHOOKS.md | 185 | docs/AI_ML_GUIDE.md | 88 |
| docs/REAL-TIME.md | 202 | docs/AI_MODELS.md | 157 |
| docs/WEBSOCKET_GUIDE.md | 74 | docs/VIDEO_STREAMING.md | 194 |
| docs/INTEGRATIONS.md | 136 | docs/MEDIAMTX_SETUP.md | 226 |
| docs/PLUGINS.md | 244 | docs/ANALYTICS_GUIDE.md | 174 |
| docs/EDGE-FUNCTIONS.md | 101 | SECURITY.md (raiz) | 95 |
| docs/EDGE_FUNCTIONS.md | 41 | docs/agentes/mediamtx-streaming.md | 56 |
| docs/SUPABASE_GUIDE.md | 93 | | |
| docs/DATABASE.md | 87 | | |
| docs/DATA_DICTIONARY.md | 38 | **Total** | **4.034** |

## Totais (deduplicados dentro do lote)

| Itens extraídos | ✅ | 🟨 | ❌ | ⚪ |
| --- | --- | --- | --- | --- |
| **168** | **38** | **66** | **54** | **10** |

> Nota de método: a heurística de `edge_callers.txt` deu **falso negativo** em `mediamtx-proxy` (chamado por
> `src/hooks/useMediaMTX.ts:80,93` via constante) e nos `insightface-*` (chamados via wrapper
> `src/lib/insightface/client.ts:15-66`). Ambos foram confirmados com grep.
> Runtime de produção não é acessível: o que depende de segredo/deploy vem de `docs/estado/_FATOS_RUNTIME.md`
> (medido em 2026-08-16) ou fica marcado NÃO VERIFICADO.

### Os 5 gaps mais graves para o negócio

1. **CORS das edge functions só libera Lovable/localhost** — `supabase/functions/_shared/cors.ts:1-21` não inclui o domínio do Vercel, e qualquer outra origem recebe de volta a origem da prévia Lovable. Se as edges no ar rodam este código, o navegador do cliente em produção bloqueia as chamadas a IA, notificação, MediaMTX, cofre etc. (no runtime: NÃO VERIFICADO).
2. **O "encoding facial 128D" é fabricado** — `generate-face-encoding` pede o vetor a um LLM. Quando o retorno não traz 128 floats, ele gera um vetor de `Math.sin(imageBase64.length…)` (`supabase/functions/generate-face-encoding/index.ts:110-115`). `compare-faces` devolve uma "similaridade" opinada por LLM (`compare-faces/index.ts:15,54`). A biometria prometida (API.md, EDGE-FUNCTIONS) não é biométrica.
3. **IA presa ao Lovable AI Gateway, sem OpenAI** — todas as edges de visão chamam `ai.gateway.lovable.dev` com `google/gemini-1.5-flash` e `LOVABLE_API_KEY` (`analyze-image/index.ts:30,121,128`; idem detect-faces, compare-faces, generate-face-encoding, analyze-license-plate, detect-behavior, process-frame). Isso depende do provedor antigo após a migração de 2026-07-31. Não há `OPENAI_API_KEY` no código.
4. **API pública, SDK e webhooks de saída são quase todos ficção** — o REST documentado (`api.visao.app`, CRUD de câmeras/pessoas/zonas/gravações/reconhecimento/analytics) não existe. O `public-api` real tem 13 rotas e aceita só JWT, sem API key. O SDK `src/sdk/` não é publicado nem usado (unreachable.txt:325-326). Webhooks com eventos, HMAC e retry: zero. Plugins: zero.
5. **Cabeçalhos de segurança e IP whitelist não valem em produção** — `vercel.json` não tem `headers`, e HSTS/X-Frame/CSP estão só em `public/_headers`/`nginx.conf`, que o Vercel ignora. O `Report-To` do CSP aponta para o projeto Lovable morto (`public/_headers:12-13`). A IP whitelist está `enabled:false`, inalcançável e sem provider/hook/painel (`src/config/ipWhitelist.ts:22`).

---

## Tabela de itens não-✅

### API/SDK/Webhooks

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Base URL `https://api.visao.app/v1` / `localhost:3000/api/v1` | API_REFERENCE.md:5-8; SDK.md:25; WEBHOOKS.md:157 | ❌ | Base real `…supabase.co/functions/v1/public-api` (`src/sdk/visao-api-client.ts:7`). `vercel.json:5` reescreve tudo para `index.html`: não há `/api` | Domínio de API próprio (ou corrigir docs) |
| POST/PATCH/DELETE `/cameras` (CRUD via API) | API_REFERENCE.md:51-71; SDK.md:69-91 | ❌ | `public-api/index.ts` só tem GET `/v1/cameras` (:245), GET `/:id` (:277), arm/disarm (:290). O resto cai em 404 (:510) | Rotas de escrita de câmera |
| GET `/alerts/:id`, DELETE `/alerts/:id` | API_REFERENCE.md:91,99 | ❌ | Só existem GET `/v1/alerts` (:477) e POST `/v1/alerts/:id/acknowledge` (:327) | Rotas get-one e delete |
| GET `/alerts` com `start_date`/`end_date` | API_REFERENCE.md:81-89; SDK.md:100-104 | 🟨 | Filtros aceitos: `severity,type,camera_id,acknowledged` (`public-api/index.ts:23`). Intervalo de data não existe em `/v1/alerts` (só `from/to` em `/v1/events`, `visao-api-client.ts:76`) | Filtro por período em alertas |
| `/people` CRUD | API_REFERENCE.md:105-135 | ❌ | Nenhuma rota `people`/`persons` em `public-api/index.ts:194-510` | Rotas de pessoas |
| `/zones` GET/POST | API_REFERENCE.md:139-163; SDK.md:156-172 | ❌ | Idem: grep `zones` em public-api → 0 rotas | Rotas de zonas |
| `/recordings` list/download/delete | API_REFERENCE.md:167-187; SDK.md:176-192 | 🟨 | Só URL assinada de clipe: GET `/v1/clips/:id/url` (`public-api/index.ts:373-388`) | Listar e apagar gravações via API |
| `/recognition/identify`, `/recognition/compare` | API_REFERENCE.md:191-240; SDK.md:123-152 | ❌ | Ausentes no public-api. Existe só a edge separada `compare-faces` | Rotas de reconhecimento na API pública |
| `/analytics/dashboard,alerts,recognition` | API_REFERENCE.md:244-256 | 🟨 | Equivalente parcial: `/v1/events/summary` e `/v1/events/count` (`public-api/index.ts:430,443`) | Endpoints de analytics |
| Convenção REST `/api/resource` + PUT | API_CONVENTIONS.md:5-9 | ❌ | Não há `/api/*`; public-api usa `/v1/*` e não tem PUT | — (doc genérico) |
| Envelope de resposta `{data,meta,error}` e erro `{code,message,details}` | API_CONVENTIONS.md:13-35; API_REFERENCE.md:43 | 🟨 | Listas devolvem `data`+`meta` (`public-api/index.ts:260-264`), mas o erro é string solta `{error:'Unauthorized…'}` (:111, :510), sem `code/details` | Padronizar o objeto de erro |
| Auth por **API Key** para integrações | AUTHENTICATION.md:16; docs/SECURITY.md:13,42; SDK.md:35-40 | ❌ | `authenticate()` só aceita JWT via `getClaims` (`public-api/index.ts:105-121`). Nenhuma tabela `api_key*` em migrations (grep em a2_tables.txt → 0) | Emissão, hash e validação de API key |
| Pacote npm `@visao/sdk` | SDK.md:11-15; PLUGINS.md:122,226 | ❌ | Nenhum `package.json` com esse nome. O SDK está só em `src/sdk/` | Pacote publicável |
| SDK: `cameras.list/get`, `alerts.markAsRead` | SDK.md:57-67,107-111 | 🟨 | Existem como `listCameras/getCamera/acknowledgeAlert` (`visao-api-client.ts:54-68`), mas o arquivo é inalcançável (unreachable.txt:325) e tem 0 importadores | Publicar/consumir o SDK; nomes diferem do doc |
| SDK: `auth.signIn`, `cameras.create/update/delete`, `alerts.onNew`, `recognition.*`, `zones.create`, `recordings.*`, `realtime.connect`, `projectId` | SDK.md:21-51,69-210 | ❌ | `VisaoClient` só tem health, status, listCameras, getCamera, arm, disarm, acknowledgeAlert, panic, clipUrl, listEvents, eventsSummary (`visao-api-client.ts:48-82`) | Todos esses métodos |
| Webhooks de saída: eventos `alert.created`, `alert.acknowledged`, `recognition.match/unknown`, `zone.violation`, `camera.status`, `recording.started/stopped` | WEBHOOKS.md:9-20,100-148; INTEGRATIONS.md:57-63 | ❌ | grep `webhookService\|X-Visao-Signature\|webhook_endpoints\|webhook_subscriptions` em src/supabase/agent/workers → 0 | Cadastro de webhook, catálogo de eventos, disparo |
| Assinatura HMAC `X-Visao-Signature` | WEBHOOKS.md:56-77 | ❌ | `_shared/webhookHmac.ts:24,33` existe, mas só para webhooks **de entrada** (agent-ingest, ingest-auth, stream-health-probe…). O canal webhook de saída não assina (`send-alert-notification/index.ts:251-300`) | Assinar o payload de saída |
| Política de retry 5 tentativas (1m/5m/15m/1h) | WEBHOOKS.md:81-96 | ❌ | O loop de webhook em `send-alert-notification/index.ts:251-300` não tem retry (grep `retry\|attempt` → 0) | Fila de retry |
| `POST /webhooks/test` e `webhookService.getLogs` | WEBHOOKS.md:152-169 | ❌ | grep → 0 | Endpoint de teste e logs |
| Canal "webhook" genérico em alertas | WEBHOOKS.md:5; INTEGRATIONS.md:57 | 🟨 | Implementado (`send-alert-notification/index.ts:251-256` + `notification_configs.webhook_urls`, UI `ChannelsTab.tsx`). Sem HMAC/retry; `notification_dispatches` vazia (_FATOS_RUNTIME.md:73) | Assinatura, retry, prova de uso |
| Slack / Discord / IFTTT / Zapier / Make | WEBHOOKS.md:173-181; INTEGRATIONS.md:112-122 | ❌ | grep `slack\|discord\|zapier\|ifttt` (implementação) → 0. Só um comentário em `_shared/timeout.ts:88` | Payload/adaptador específico (hoje só via URL genérica) |

### Realtime / WebSocket

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| WebSocket nativo `wss://api.visao.app/ws` (auth msg, subscribe/unsubscribe, eventos `alert`/`camera_status`) | REAL-TIME.md:91-111; WEBSOCKET_GUIDE.md:10-50; SDK.md:196-210 | ❌ | grep `new WebSocket(` em src → 0. Nenhum servidor WS no repo | Servidor WS (ou remover do doc: o realtime é o do Supabase) |
| Canais nomeados `alerts`, `cameras:{id}`, `recognition`, `zones:{id}`, `system` | REAL-TIME.md:115-123; SDK.md:214-219 | 🟨 | Há `postgres_changes` em alerts/cameras/recognition_logs (ex. `.channel('alerts-realtime')`) e a publicação em migrations (`ALTER PUBLICATION supabase_realtime ADD TABLE public.alerts/cameras/recognition_logs…`). `zones:{id}` e `system`: 0 | Canais de zona e de sistema |
| Presence (online users) | REAL-TIME.md:67-87 | ❌ | grep `presenceState\|'presence'` em src → 0 (só a palavra "presence" como categoria de detecção) | Presence |
| `useRealtimeAlerts({severity,…})` retornando `{alerts,isConnected}` | REAL-TIME.md:129-139 | 🟨 | O hook existe e é alcançável, mas a assinatura é `{onNewAlert,enabled,…}` (`src/hooks/useRealtimeAlerts.ts:29-36`), sem filtro por severity | Filtro de severidade e estado de conexão |
| Heartbeat ping/pong, fila offline do WS | WEBSOCKET_GUIDE.md:68-70 | ❌ | Depende do WS nativo inexistente | — |

### Edge/Backend

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| "O VISÃO utiliza 10 Edge Functions" | EDGE-FUNCTIONS.md:5 | ⚪ | São 74 diretórios (`ls supabase/functions`, sem `_shared`) | Doc obsoleto |
| `analyze-image` com GPT-4 Vision / OpenAI Vision / Google Vision | API.md:17; EDGE-FUNCTIONS.md:13; SUPABASE_GUIDE.md:22; AI_ML_GUIDE.md:31 | 🟨 | Implementado, alcançável, 3 chamadores, mas via Lovable gateway Gemini 1.5 flash (`analyze-image/index.ts:30,121,128`). Gateway e chave pós-migração: NÃO VERIFICADO | Provedor sob controle do dono / confirmar a chave |
| `OPENAI_API_KEY` | API.md:296-297; INTEGRATIONS.md:130 | ❌ | grep `api.openai.com\|OPENAI_API_KEY` em supabase/functions → 0 | — |
| `compare-faces` (score 0-1 / 0-100, comparação 1:1) | API.md:98-122; EDGE-FUNCTIONS.md:25-30 | 🟨 | Similaridade pedida ao LLM no prompt (`compare-faces/index.ts:15,54,91`), não é métrica biométrica | Comparação por embedding real (InsightFace já existe) |
| `generate-face-encoding` 128D | API.md:126-150; EDGE-FUNCTIONS.md:32-37; EDGE_FUNCTIONS.md:14 | 🟨 | LLM gera o vetor e o fallback **fabrica** um vetor de `Math.sin(seed)` (`generate-face-encoding/index.ts:110-115`) | Embedding real (ArcFace/face-api) e remover o fallback sintético |
| `send-alert-notification` canais email/telegram/**push/SMS**/webhook | API.md:154-183; EDGE-FUNCTIONS.md:48-52; EDGE_FUNCTIONS.md:16 | 🟨 | Canais reais: email/Resend (:93-139), telegram (:155), whatsapp (:216), webhook (:251). Push e SMS: 0. O contrato do body também difere: `alertId,type,severity,message,cameraName,timestamp` (`_shared/validation.ts:130-136`), não `recipients/priority` | Push server-side, SMS; doc do contrato |
| `send-telegram` | API.md:187-211; EDGE_FUNCTIONS.md:17 | 🟨 | Código ok (`send-telegram/index.ts:81` sendPhoto) com 2 chamadores. Telegram não configurado em prod (BRIEF; `docs/estado/06-INTEGRACOES.md:246`) | Configurar bot/chat |
| Comandos do bot `/start /status /cameras /alerts` | INTEGRATIONS.md:19-26 | ❌ | grep `setWebhook\|getUpdates\|'/start'` em supabase/functions → 0 | Edge de webhook do bot |
| `check-ip` | API_REFERENCE.md:271; EDGE-FUNCTIONS.md:63-68; SUPABASE_GUIDE.md:36; SECURITY-IP-WHITELIST.md:71,112-127 | 🟨 | A edge existe (`check-ip/index.ts:13-18,52`), mas não tem `invoke`. O middleware chama `fetch('/api/check-ip')` (`src/middleware/ipWhitelist.ts:155`), rota que no Vercel cai no rewrite SPA (`vercel.json:5`), e o middleware é inalcançável | Ligar o cliente à edge e ativar |
| `get-mapbox-token` "token temporário" | EDGE-FUNCTIONS.md:70-74 | 🟨 | Devolve o `MAPBOX_PUBLIC_TOKEN` estático (`get-mapbox-token/index.ts:28`) | Token temporário/escopado (o doc exagera) |
| `process-automation-rules` executa regras | EDGE-FUNCTIONS.md:76-81 | 🟨 | Edge sem nenhum chamador (grep em src/migrations/agent/workers → só um comentário em `migrations/20260712212522…sql:1`). As regras rodam no cliente (`src/hooks/analysis/useRuleEvaluation.ts`) e `rule_executions` está vazia (_FATOS_RUNTIME.md:77) | Execução server-side (cron/trigger) |
| "Todas as Edge Functions requerem autenticação" | API.md:251 | 🟨 | `verify_jwt=false` em health, csp-anomaly-notify, glacier-stuck-monitor, metrics-prometheus, stream-health-probe, vault-coverage-watchdog, preview-telemetry-alert, watchdog-ack-sla-alert, maintenance-alerts-dispatch, migrate-helper (`supabase/config.toml:8-92`) | Doc impreciso (são crons/sondas) |
| Deploy `supabase functions deploy` | EDGE_FUNCTIONS.md:36; SECURITY-IP-WHITELIST.md:117 | 🟨 | Nenhum workflow publica edges (grep `functions deploy` em .github/workflows → 0). A versão deployada: NÃO VERIFICADO (docs/estado/08-RUNTIME.md:8) | Pipeline de deploy das edges |
| Rate limit por função (100-500/h) | API.md:279-289 | 🟨 | Limitador em memória por isolate (`_shared/rateLimiter.ts:11`), com valores diferentes: ai 10/min, standard 60/min, sensitive 20/min (:26-32). Presente em 33 de 74 edges | Limite persistente e coerente com o doc |

### Dados/Banco

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Tabelas `alert_rules`, `faces`, `face_encodings`, `analysis_results`, `clips`, `settings` | SUPABASE_GUIDE.md:5-16 | ❌ | 0 `CREATE TABLE` em supabase/migrations (extração de 175 tabelas). Equivalentes reais: `rules`, `registered_persons`, `face_embeddings`, `analysis_history`, `video_clips` | Doc obsoleto, nomes errados |
| Tabela `people` + índice `people(name)` | DATABASE.md:28-36,86 | ❌ | Não existe. A real é `registered_persons` (types.ts) | — |
| Tabela `known_faces` (exemplo de cadastro) | API_QUICK_START.md:51-61 | ❌ | 0 em migrations | O exemplo do doc falha |
| Colunas: `cameras.url`, `alerts.acknowledged`, `rules.enabled`, `plate_detections.plate_number`, `notification_configs.channel/config` | DATABASE.md:11,25,56,64,74-75; API_QUICK_START.md:27,45,72 | 🟨 | Nomes reais: `stream_url`, `is_read`, `is_active`, `plate`, `channels/email_recipients/webhook_urls` (`src/integrations/supabase/types.ts`). Quick-start usa `url`, `read`, `coordinates` (real: `points`) | Dados ok; os snippets quebram |
| Índice `alerts(camera_id, created_at)` | DATABASE.md:85 | 🟨 | Há `idx_alerts_camera_id(camera_id)` e `idx_alerts_user_created(user_id, created_at)` separados; composto camera+data: 0 | Índice composto (se necessário) |
| Buckets `camera-snapshots`, `face-images`, `exports` | SUPABASE_GUIDE.md:66-71 | ❌ | 0 `bucket_id` com esses nomes em migrations. Reais: avatars, person-photos, camera-thumbnails, recordings, clips, snapshots… E 0 de 10 buckets com objetos (BRIEF/_FATOS) | — |
| Bucket `clips` / "Buckets para gravações" | SUPABASE_GUIDE.md:70; INTEGRATIONS.md:77 | 🟨 | `bucket_id = 'clips'` (4 refs) e `'recordings'` (8) em migrations, mas nenhum bucket tem objetos (BRIEF) | Mídia de fato persistida |
| `npm run db:generate` → `src/types/database.ts` | SUPABASE_GUIDE.md:88-93 | 🟨 | O script existe (`package.json:49` → `scripts/generate-types.sh`), mas grava em `src/integrations/supabase/types.ts` (:10) com `--local` (:15). `src/types/database.ts` não existe | Doc/caminho divergente |
| Fluxo `supabase migration new` / `db push` | SUPABASE_GUIDE.md:73-84 | 🟨 | Drift crítico: `schema_migrations` tem 3 linhas contra 361 arquivos (_FATOS_RUNTIME.md:13-19) | Reconciliar migrations com o schema vivo |
| Exemplo de RLS "admins veem tudo" via `profiles.role` | AUTHENTICATION.md:187-199 | 🟨 | `profiles` não tem coluna `role` (types.ts: avatar_url, full_name, id, user_id…). O real usa `user_roles` + `has_role` (migration 20260403194027:19) | Doc errado |
| Face encodings cifrados AES-256 | docs/SECURITY.md:41 | ❌ | `registered_persons.face_encoding` fica em claro. `pgp_sym_encrypt` aparece só em 3 migrations de credencial de câmera | Cifrar dado biométrico (LGPD art. 11) |
| Tabela `dwell_sessions` (permanência) | AI_MODELS.md:105,111 | 🟨 | Existe só em types.ts (0 uso em src/edges) e está vazia (_FATOS_RUNTIME.md:71) | Persistir as sessões de permanência |
| `recording_configs` (RecordingConfig retention/quality/format/segment) | VIDEO_STREAMING.md:117-124 | 🟨 | Tabela existe (types.ts), 0 uso fora de types.ts, vazia (_FATOS_RUNTIME.md:76) | UI e uso |

### Auth/RBAC/Multi-tenant/Segurança

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Magic Link | AUTHENTICATION.md:14,38-47 | ❌ | grep `signInWithOtp` em src → 0 | — |
| OAuth Google / GitHub | AUTHENTICATION.md:15,49-58 | 🟨 | Só Google, via broker `@lovable.dev/cloud-auth-js` (`src/integrations/lovable/index.ts:3-15`; `OAuthButtons.tsx:3,45`). GitHub: 0. Broker Lovable funcionando com o projeto novo `pmzxbffnbenkmzpnbehb`: NÃO VERIFICADO | OAuth nativo Supabase; GitHub |
| `usePermissions().can('delete','cameras')` | AUTHENTICATION.md:169-179 | ❌ | `src/hooks/usePermissions*` não existe. O controle é por `ProtectedRoute minRole` (`ProtectedRoute.tsx:11`) + `src/lib/permissions/capabilities.ts` | Doc/API diferente |
| JWT 3600s vs 15 min, refresh 7d, rotação | AUTHENTICATION.md:229-235; SECURITY_GUIDE.md:7-9; SECURITY_BEST_PRACTICES.md:19-22 | 🟨 | `supabase/config.toml` sem seção `[auth]` (grep `jwt_expiry` → 0). Os docs se contradizem; o valor no Cloud: NÃO VERIFICADO | Fixar e documentar um valor |
| Senha mín. 8 + maiúscula/minúscula/número/especial; HIBP | AUTHENTICATION.md:235; SECURITY_BEST_PRACTICES.md:11-15; SECURITY.md(raiz):46 | ❌ | O front aceita 6 caracteres sem regex (`src/pages/Auth.tsx:35`). Política/HIBP no Cloud: NÃO VERIFICADO | Política forte no Auth + front |
| 2FA "SMS backup codes" | SECURITY_GUIDE.md:14 | ❌ | grep `backup code\|recovery code` em src → 0 (TOTP existe, ver ✅) | Códigos de recuperação |
| Cookies HttpOnly | SECURITY_GUIDE.md:27; SECURITY_BEST_PRACTICES.md:21 | ❌ | Sessão no storage do browser (`src/integrations/supabase/client.ts:14-15` `storage: brokeredPreviewStorage(), persistSession`) | — (arquitetura SPA) |
| CSRF tokens / double submit cookie | SECURITY_GUIDE.md:18-21 | ⚪ | SPA com Bearer no header e sem cookie de sessão: não se aplica | — |
| Headers X-Frame/nosniff/XSS/Referrer/CSP/HSTS em produção | docs/SECURITY.md:28-53; SECURITY_BEST_PRACTICES.md:57-65; SECURITY.md(raiz):67 | 🟨 | Definidos em `public/_headers:2-11` e `nginx.conf:24-32`, mas o alvo real é o Vercel e `vercel.json:1-6` não tem `headers`. Só a meta CSP em `index.html:6` (meta não aplica HSTS/frame-ancestors) | `headers` no vercel.json |
| Relatório de CSP | (implícito em SECURITY.md raiz:67) | 🟨 | `Report-To` aponta para o host Lovable **morto** `fsisdfdwlbfeadwfqpir…/csp-report` (`public/_headers:12-13`). `csp_violation_reports` vazia (_FATOS_RUNTIME.md:68) | Apontar para o projeto oficial |
| CORS com allowlist ("nunca `*`", allowlist dinâmica) | SECURITY_BEST_PRACTICES.md:52-55; SECURITY.md(raiz):59 | 🟨 | Allowlist existe, mas só `*.lovable.app`, `*.lovableproject.com` e localhost. Origem desconhecida recebe a prévia Lovable (`_shared/cors.ts:1-21`). **Domínio Vercel ausente** | Incluir o domínio de produção (env) |
| Rate limiting login 5/min, auth 5/15min, upload 10/h, API 100/min | SECURITY.md(docs):57-63; SECURITY_GUIDE.md:36-40; SECURITY_BEST_PRACTICES.md:45-50 | 🟨 | Só por edge e em memória (`_shared/rateLimiter.ts:11,26-32`). Sem limite de login na app (`SecuritySettings.tsx` com `loginAttempts` é inalcançável). Rate limit do Supabase Auth: NÃO VERIFICADO | Limite persistente; lockout |
| `src/lib/sanitization.ts` | SECURITY_BEST_PRACTICES.md:28 | 🟨 | Existe, mas tem 0 importadores e é inalcançável | Usar ou remover |
| `src/lib/validation.ts`, `xss.ts`, `rateLimiter.ts`, `encryption.ts`, `errorReporting.ts` | SECURITY_BEST_PRACTICES.md:29,39,47,73,86 | ❌ | `ls` → inexistentes (há `errorReporter.ts` alcançável, com outro nome) | Doc aponta para arquivos inexistentes |
| DOMPurify na sanitização do front | SECURITY.md(raiz):66 | 🟨 | Dependência em `package.json:390`, 0 imports em src | Usar onde há HTML dinâmico |
| Validação Zod "obrigatória em toda entrada" das edges | SECURITY.md(raiz):61; docs/SECURITY.md:67-77 | 🟨 | Só 17 de 74 `index.ts` usam `safeParse/.parse` | Cobrir as 57 restantes |
| Logs JSON com scrubbing de PII | SECURITY.md(raiz):62; SECURITY_BEST_PRACTICES.md:77 | 🟨 | `_shared/logger.ts` (87 linhas) sem mascaramento (grep `PII\|email\|password\|token` → 0). `maskSecrets` usado em 4 de 74 edges | Scrub no logger central |
| Sentry para erros de runtime | SECURITY.md(raiz):73 | ❌ | Nenhum `@sentry/*` no package.json; 0 `Sentry.init` | — |
| `npm audit` em CI bloqueando high+ | SECURITY.md(raiz):79; SECURITY_BEST_PRACTICES.md:93 | 🟨 | `security.yml:30` roda `--audit-level=high`, mas o workflow Security está vermelho na `main` (AGENTS.md), e `dependency-audit.yml:27` tem `\|\| true`. Bloqueio de merge: NÃO VERIFICADO | Tornar check obrigatório |
| Chave PGP pública | SECURITY.md(raiz):32-40 | 🟨 | `docs/security/pgp-public-key.asc:3-5` diz "This file is a PLACEHOLDER" | Chave real |
| Post-mortems em `docs/incidents/` | SECURITY.md(raiz):89 | ❌ | O diretório não existe | — |
| Alertas de mudança de role / falha de auth / login incomum | SECURITY.md(raiz):74; SECURITY_GUIDE.md:59; SECURITY_BEST_PRACTICES.md:118-129 | 🟨 | Há audit em migrations ligadas a `user_roles` (20260405195719, 20260405200047), mas alerta ativo em role change/falha de auth: NÃO VERIFICADO (grep não achou dispatcher) | Alerta efetivo |
| Criptografia AES-256-GCM em repouso, bcrypt cost 12, API keys SHA-256 | docs/SECURITY.md:36-42; SECURITY_GUIDE.md:51-53; SECURITY_BEST_PRACTICES.md:69-73 | 🟨 | Senhas: Supabase Auth (gerido). Credencial de câmera: `pgp_sym_encrypt`/envelope (3 migrations). Biometria em claro. API keys inexistentes. `src/lib/encryption.ts` inexistente | Cifrar biometria; ajustar doc |
| Kubernetes secrets em produção | SECURITY_BEST_PRACTICES.md:113 | ⚪ | k8s não é o alvo real de deploy (o real é o Vercel: `docs/agentes/deploy-infra.md:14-16`) | — |
| IP whitelist ativa ("apenas IPs autorizados") | SECURITY-IP-WHITELIST.md:5,14-37; SECURITY_GUIDE.md:44-47 | 🟨 | `src/config/ipWhitelist.ts:22` `enabled:false`, arquivo inalcançável (reachable=0) | Ativar e plugar |
| `useIPRestriction`/`withIPRestriction`, `SecurityProvider`, `IPWhitelistManager` | SECURITY-IP-WHITELIST.md:67-70,75-110 | ❌ | `src/hooks/useIPRestriction.ts`, `src/providers/SecurityProvider.tsx`, `src/components/admin/IPWhitelistManager.tsx` inexistentes | Tudo |
| `src/middleware/ipWhitelist.ts`, `src/components/AccessDenied.tsx` | SECURITY-IP-WHITELIST.md:66,69 | 🟨 | Existem, mas inalcançáveis (reachable=0). `/acesso-negado` usa outro componente, `AcessoNegado` (`src/App.tsx:996-997`) | Plugar |
| Painel `/admin/seguranca/ips` | SECURITY-IP-WHITELIST.md:131-136 | ❌ | Ausente em routes.txt | Rota + UI |
| Log de tentativas bloqueadas | SECURITY-IP-WHITELIST.md:158-169 | ❌ | `check-ip/index.ts` não persiste nada (0 `from(`) | Tabela de log |
| Níveis Admin/Trusted/Blocked via env `TRUSTED_IPS/BLOCKED_IPS/ADMIN_IPS` | SECURITY-IP-WHITELIST.md:40-58,120-127,138-148 | 🟨 | Implementados só na edge (`check-ip/index.ts:13-18,52`), que não tem chamador | Chamador |

### LGPD

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Consentimento explícito | docs/SECURITY.md:83 | ❌ | grep `consent` em src/migrations → só falsos positivos (acknowledgement). Nenhuma coluna `consent_*` | Registro de consentimento (biometria exige, LGPD art. 11) |
| Exportação de dados do titular | docs/SECURITY.md:85 | ❌ | Não há ferramenta de exportação do titular. `AccountDeletionCard.tsx:83` só diz "Exporte antes o que precisar guardar" | Portabilidade (art. 18, V) |

### IA/ML

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| face-api `ssdMobilenetv1` | AI_ML_GUIDE.md:55; AI_MODELS.md:19,119; INTEGRATIONS.md:106 | 🟨 | Usa `tinyFaceDetector` (`src/hooks/useFaceAPI.ts:74`). Landmarks68 e recognitionNet ok (:76-77) | Doc diverge (escolha técnica) |
| `faceExpressionNet`, `ageGenderNet` | AI_MODELS.md:22-23 | ❌ | Não carregados (`useFaceAPI.ts:74-77`) | — |
| Modelos servidos de `/models` local | AI_ML_GUIDE.md:55-57,88 | 🟨 | Padrão é CDN jsdelivr (`src/config/models_config.ts:22`; `public/models/README.md`). `/public/models` só tem o README | Self-host (dependência de CDN externo) |
| PPE por modelo TF.js custom `/models/ppe/model.json`, classes helmet/vest/glasses/mask/gloves | AI_ML_GUIDE.md:19-29,62-65; AI_MODELS.md:134-158 | 🟨 | coco-ssd detecta a pessoa e o LLM (`analyze-image`) decide o EPI (`usePPEDetection.ts:74,118-131`; `ppe/usePPEVisionAI.ts:12`). `loadLayersModel\|loadGraphModel` → 0 | Modelo dedicado (hoje é custo de LLM por frame) |
| ALPR com Tesseract.js + perspectiva/binarização | AI_MODELS.md:162-180 | ❌ | `tesseract` ausente do package.json. ALPR é via Gemini (`analyze-license-plate/index.ts:41-48`) | — |
| Web Workers / OffscreenCanvas para inferência | AI_ML_GUIDE.md:77-78 | ❌ | grep `new Worker(\|OffscreenCanvas` em src → 0 | — |
| Performance FPS/precisão/latência (15-30fps, 95%, 50-100ms) | AI_ML_GUIDE.md:67-73; AI_MODELS.md:124-130; ANALYTICS_GUIDE.md:161-170 | 🟨 | NÃO VERIFICADO: sem benchmark nem medição no repo | Medição real |
| Treinamento customizado (Keras → TF.js) | AI_ML_GUIDE.md:82-88 | ⚪ | Orientação, não feature | — |
| Requisitos de hardware | AI_MODELS.md:222-229 | ⚪ | Orientação | — |
| InsightFace (detect/encode/analyze/liveness/migrate) | (foco do lote) | 🟨 | Chamado por `src/lib/insightface/client.ts:41-66` (alcançável) → Replicate (`_shared/replicate.ts:14,108`). `face_embeddings` vazia (_FATOS_RUNTIME.md:69); `REPLICATE_API_TOKEN`: NÃO VERIFICADO | Migrar a base e confirmar a chave |

### Integrações externas

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Twilio (SMS) | INTEGRATIONS.md:131 | ❌ | grep `twilio` em src/supabase/agent/workers → 0 | — |
| SendGrid | INTEGRATIONS.md:132 | ❌ | grep `sendgrid` → 0 | — |
| Bitrix24 | (foco do lote) | ❌ | grep `bitrix` → 0 | — |
| Resend com templates `tmpl_alert_v1/tmpl_report_v1` | INTEGRATIONS.md:30-41 | 🟨 | Resend implementado com HTML inline (`send-alert-notification/index.ts:106-133`). Templates: 0. `RESEND_API_KEY` em prod: NÃO VERIFICADO | Templates; e-mail de relatório |
| Push Notifications (Web Push) | INTEGRATIONS.md:45-53; EDGE_FUNCTIONS.md:16 | 🟨 | SW registrado (`src/main.tsx:14`) com handler `push` (`public/sw.js:46`), mas 0 `pushManager.subscribe`/VAPID em src e nenhum emissor. Só `Notification` local (`useRealtimeAlerts.ts:84-90`) | Assinatura e envio de push |
| S3 Storage (plugin) | PLUGINS.md:87-98 | 🟨 | Não como plugin: `archive-warm-to-cold` usa AWS S3 via aws4fetch (`archive-warm-to-cold/index.ts:18-23`), mas `media_assets` está vazia (_FATOS_RUNTIME.md:72) | Fluxo de mídia ativo |
| MQTT / InfluxDB | PLUGINS.md:239-240 | ❌ | grep `mqtt\|influxdb` → 0 | — |

### Plugins (PLUGINS.md)

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Arquitetura `plugins/core,community,custom` | PLUGINS.md:9-16 | ❌ | `ls plugins` → inexistente | Tudo |
| Interface `VisaoPlugin` + hooks onInit/onAlert/onRecognition/onZoneViolation/onCameraStatus/onRecording* | PLUGINS.md:20-44,164-175 | ❌ | grep `VisaoPlugin` → 0 | — |
| Plugins oficiais `@visao/plugin-telegram/-email/-webhook/-s3` | PLUGINS.md:48-98 | ❌ | grep `@visao/` em src/supabase/agent/workers → 0 | — |
| Registro `new VisaoApp({plugins})` (`@visao/core`) | PLUGINS.md:148-160 | ❌ | grep → 0 | — |
| UI de settings de plugin, publicação npm, plugins da comunidade | PLUGINS.md:179-241 | ❌ | Depende do sistema inexistente | — |

### Streaming/MediaMTX

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| WebRTC <500ms no player | VIDEO_STREAMING.md:15,42; MEDIAMTX_SETUP.md:126,195; INTEGRATIONS.md:88 | 🟨 | O protocolo `'webrtc'` existe só como tipo (`src/types/streaming.ts:15`; `CameraStreamCard.tsx:68`). grep `RTCPeerConnection\|/whep` em src → 0: não há player WebRTC | Cliente WHEP |
| RTMP ingest | VIDEO_STREAMING.md:16; MEDIAMTX_SETUP.md:72-74,124 | 🟨 | `rtmp: yes` em `docker/mediamtx.yml:88` + UI `CameraIngestPushCard.tsx`. Servidor em prod: NÃO VERIFICADO | Servidor no ar |
| Servidor MediaMTX em produção + `VITE_MEDIAMTX_*` no Vercel | MEDIAMTX_SETUP.md:16-52,144-150; VIDEO_STREAMING.md:20-34; INTEGRATIONS.md:82-89 | 🟨 | Código e compose prontos (`docker/docker-compose.mediamtx.swarm.yml`), mas `stream_health_checks`, `rtsp_preview_sessions`, `stream_recordings` vazias (_FATOS_RUNTIME.md:66-79) e `MEDIAMTX_HLS_BASE` ausente dos .env (`docs/estado/06-INTEGRACOES.md:72`). Runtime: NÃO VERIFICADO | Subir o servidor e as variáveis; provar com um stream |
| Env `VITE_MEDIAMTX_URL` | MEDIAMTX_SETUP.md:146-158 | ⚪ | Substituída por `VITE_MEDIAMTX_HLS_URL/_WEBRTC_URL/_RTSP_URL` (`useMediaMTX.ts:75-77`; `docs/agentes/mediamtx-streaming.md:11-13`) | Doc obsoleto |
| `mediamtx.yml` de exemplo (`*` origins, paths com senha em claro) | MEDIAMTX_SETUP.md:56-115,204-215; VIDEO_STREAMING.md:24-34 | ⚪ | Substituído pelo `docker/mediamtx.yml` endurecido (`hlsAllowOrigins: []` :104, `webrtcAllowOrigins: []` :112) | — |
| Browser/curl direto na Control API 9997 | MEDIAMTX_SETUP.md:167-183; VIDEO_STREAMING.md:43 | ⚪ | Proibido por regra (`docs/agentes/mediamtx-streaming.md:8-9`); o caminho é o proxy (ver ✅) | — |
| Coluna `cameras.stream_type` | MEDIAMTX_SETUP.md:132-142 | 🟨 | `stream_url` existe; `stream_type` não (types.ts cameras: `substream_protocol`…) | Doc diverge |
| Qualidades Low/Medium/High/**Ultra 4K** | VIDEO_STREAMING.md:67-74 | 🟨 | Existem `'480p'`, `'720p'`, `'1080p'`; `'4k'/'ultra'` → 0 | 4K |
| Layouts 2x1 (Dual) e 3x2 (Six) | VIDEO_STREAMING.md:80-89 | 🟨 | `'2x1'`, `'3x2'` → 0. 1x1/2x2/3x3/4x4 presentes | 2 layouts |
| Gravação contínua 24/7 | VIDEO_STREAMING.md:110 | 🟨 | `docker/mediamtx-recording.yml:26-46` (`record: yes`, fmp4) + `workers/media-uploader` → `upload-media`, mas `media_assets/stream_recordings` vazias e 0 de 10 buckets com objetos (BRIEF) | Ativar em prod |
| Gravação por evento / agendada | VIDEO_STREAMING.md:111,113 | 🟨 | NÃO VERIFICADO de ponta a ponta. `camera_schedules`/`camera_schedule_runs` vazias (_FATOS_RUNTIME.md:66) | Prova de execução |
| `cameraService.takeSnapshot` persistindo imageUrl/thumbnailUrl | VIDEO_STREAMING.md:128-144 | 🟨 | `takeSnapshot` só devolve dataURL local (`src/hooks/video-stream/useStreamControls.ts:92`). Bucket `camera-snapshots` inexistente | Persistência |
| Picture-in-Picture | VIDEO_STREAMING.md:148-158 | ❌ | grep `pictureInPicture` em src → 0 | — |
| Métricas de player (stalls <1/h, startup <2s, rebuffer <1%) | VIDEO_STREAMING.md:173-179 | 🟨 | `preview_telemetry_events` existe, mas vazia (_FATOS_RUNTIME.md:74). Alvos sem medição | Telemetria ativa |
| HW decode / WebGL rendering / ABR | VIDEO_STREAMING.md:164-171 | ⚪ | Comportamento do browser/hls.js, não feature do produto | — |

### Analytics/Relatórios

| Item planejado | Fonte | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| KPI "Tempo de Resposta" (média de ack) | ANALYTICS_GUIDE.md:16 | ❌ | grep `responseTime\|response_time\|acknowledged_at` em AnalyticsPage/components/analytics → 0 | KPI |
| `DashboardWidget` configurável (stat/chart/table/map, refreshInterval) | ANALYTICS_GUIDE.md:20-29 | ❌ | grep `DashboardWidget` → 0 (`refreshInterval` só em settings gerais) | — |
| Métricas `recognition_count/latency/match_confidence/false_positive_rate` | ANALYTICS_GUIDE.md:33-42 | 🟨 | `/recognition-analytics` existe, mas 0 métricas com esses nomes. `metrics-prometheus` só exporta tiering/glacier (`visao_tiering_*`, `visao_glacier_*`). `detection_reviews` vazia | Métricas de reconhecimento |
| Relatórios Diário / Mensal | ANALYTICS_GUIDE.md:46-48 | 🟨 | Semanal existe (`/relatorio-semanal`); diário/mensal agendados: 0 (ReportsPanel é ad hoc, `src/components/ReportsPanel.tsx:99-239`) | Agendamento diário/mensal |
| Exportação Excel / JSON + `exportService.export({type,format,filters})` | ANALYTICS_GUIDE.md:104-130 | 🟨 | CSV e PDF ok (`src/lib/exportUtils.ts:27,57,221,231`). `xlsx/exceljs` ausentes do package.json; JSON: 0; `exportService`: 0 | Excel/JSON; API de exportação genérica |

---

## Itens ✅ (lista compacta)

1. Edge `public-api` v1 (health/status/cameras/arm/disarm/alerts/ack/panic/clips/events) — `supabase/functions/public-api/index.ts:194-510`
2. GET `/v1/alerts` com filtro por severity/type/acknowledged — `public-api/index.ts:23,477`
3. PATCH→POST `/alerts/:id/acknowledge` — `public-api/index.ts:327`
4. Página `/docs/api` com OpenAPI — `src/App.tsx:230`, `public/openapi.yaml:17-119`
5. Dashboard `/admin/api-usage` (registro em `api_usage_logs`) — `src/App.tsx:933`, `public-api/index.ts:140` (tabela vazia em prod)
6. Realtime `postgres_changes` em alerts/cameras/recognition_logs… — `ALTER PUBLICATION … public.alerts…` em migrations; `useRealtimeAlerts.ts` alcançável
7. Realtime Broadcast — `src/hooks/useModelThresholds.ts`
8. `useRealtimeRecognition` (chama compare-faces) — `src/hooks/useRealtimeRecognition.ts:138`
9. `detect-faces` (LLM) — 2 chamadores alcançáveis
10. `analyze-license-plate` (LLM, BR) — 1 chamador alcançável
11. `analyze-image` aceita `imageUrl` e `analysisType` — `_shared/validation.ts:42-46`
12. Envio de e-mail via Resend — `send-alert-notification/index.ts:93-139`
13. Telegram sendPhoto/sendMessage — `send-alert-notification/index.ts:155-180`; `send-telegram/index.ts:81`
14. WhatsApp (Evolution API) — `send-alert-notification/index.ts:216-246`
15. Mapbox via edge — `get-mapbox-token` com 1 chamador alcançável
16. `mediamtx-proxy`: browser nunca fala com a 9997 — `src/hooks/useMediaMTX.ts:80-93`; `StreamSettingsPage.tsx`
17. Gates `check:mediamtx-path-contract` e `check:no-plain-rtsp` no prebuild — `package.json:15-16,150`
18. HLS com hls.js `lowLatencyMode` — `package.json:397`; `src/components/StreamPlayer.tsx:72`
19. RTSP como fonte via MediaMTX + resolve-camera-url/cofre — `useCameraStreamUrl.ts`, `useFirstSnapshot.ts`
20. Métricas Prometheus do MediaMTX — `docker/mediamtx.yml:36`
21. Layouts 1x1/2x2/3x3/4x4 + `CameraGrid` — `src/components/CameraGrid.tsx`
22. Gravação manual de clipe → `video_clips` — `src/components/ClipRecorderControls.tsx`; `RecordingsPage` from('video_clips')
23. face-api.js (landmarks68 + recognitionNet), `useFaceAPI` alcançável — `src/hooks/useFaceAPI.ts:74-77`
24. Zonas restricted/counting/tripwire/dwell — literais em `useZoneDetection`/`zone-detection`
25. Heatmap com decay e `heatmap_snapshots` — `src/hooks/useHeatmap.tsx:182-187`
26. Fluxo de análise frame → IA → regras → alertas — `useContinuousAnalysis`/`useRuleEvaluation`; `analysis_history` 40 linhas e alerts 26.879 (_FATOS_RUNTIME.md)
27. Login e-mail/senha, signup, logout, refresh — `src/contexts/AuthContext.tsx:45`; `Auth.tsx`
28. Reset de senha — `src/pages/Auth.tsx` (`resetPasswordForEmail`); rota `/reset-password`
29. 2FA TOTP (enroll/challenge) — `SecurityMFAPanel.tsx:20,40`; `Auth.tsx:47-58`
30. AuthContext + ProtectedRoute/ProtectedLayoutRoute com `minRole` — `src/components/ProtectedRoute.tsx:11-27`
31. RBAC admin/manager/operator/viewer + `has_role` SECURITY DEFINER — enum `app_role`; migration 20260403194027:19
32. RLS em 169/169 tabelas — _FATOS_RUNTIME.md:9
33. `audit_logs` imutável (triggers BEFORE UPDATE/DELETE) — migration 20260712212801:17,22
34. Entidades do dicionário (profiles, cameras, alerts, registered_persons, registered_plates, rules, zones, audit_logs) + `cameras.version` + `list_type` whitelist/blacklist/vip — types.ts; CHECK `persons_list_type_valid`
35. Índices cameras(status), plate_detections(plate) — `idx_cameras_status`, `idx_plate_detections_plate`
36. LGPD direito ao esquecimento (conta + mídia) — `AccountDeletionCard.tsx`, `ForgetUserMediaCard.tsx` alcançáveis → `delete-my-account`/`forget-user-media`
37. Dependabot — `.github/dependabot.yml`
38. Recharts Line/Bar/Pie/Area/Radar, KPI uptime, alertas por hora (HourlyHeatmap), exportação CSV/PDF — `DashboardStats.tsx:20`; `src/components/analytics/HourlyHeatmap.tsx`; `exportUtils.ts:27,57`; `ProductivityDashboardPage.tsx` (Radar)
