# Lote F — Estratégia, auditorias arquivadas e regras de domínio

HEAD `36b1dba`. Repo só lido (um gate, `check:mobile-nav`, regravou `reports/mobile-nav/*`; revertido com `git checkout`, `git status` limpo).

**Docs lidos por inteiro (linhas):** agentes/regras-dominio.md (81) · agentes/banco.md (88) · agentes/mapa-repo.md (109) ·
contexto/regras/manual/README.md (3) + TEMPLATE-regras-de-negocio.md (32) · audits/2026-07-16-frigate-vs-visao.md (195) ·
audits/SYSTEM_ANALYSIS_2026-07-18.html (2.243 → 783 linhas de texto extraído) · analysis/vision-agents-teardown.md (138) ·
reverse/legal.md (58) · reverse/sim-next-1.26-delta.md (52) · reverse/sim-play-catalog.md (126) ·
archive/ (21 arquivos, 3.524 linhas): ANALISE_EXAUSTIVA_MELHORIAS_2024-12-27 (308), ANALISE_QA_PhD_FASE2 (201), FASE3 (205),
AUDITORIA_2026_01_16 (91), AUDITORIA_EXAUSTIVA_2024-12-21 (417), _2026-01-10 (163), _2026-01-11 (117), _V17_FINAL (102),
_v2_2026-01-15 (173), AUDITORIA_FINAL_2024-12-24 (116), _FINAL_2026-01-11 (98), _FINAL_GITHUB (91), _FINAL_V7 (203),
AUDITORIA_MELHORIAS_2024-12-21 (197), PERFECCIONISTA 2026-01-15 (138) / v3 (124) / v4 (131) / v5 (169), AUDITORIA_QA_2026-01-14 (133), AUDITORIA_V10 (90).

**Totais (deduplicados): 131 itens · ✅ 52 · 🟨 38 · ❌ 29 · ⚪ 12** (cada linha ✅ agrupada conta 1; itens de higiene das 21 auditorias arquivadas contam como 1 linha ⚪)

Nota de método: as auditorias de `archive/` são do repo antigo `adm01-debug/vis-o` (2024-12 a 2026-01) e listam sobretudo
contagens/limpeza (console.log, `any`, trailing whitespace, número de stories). Esses itens de higiene foram agrupados; só
viraram linha os que prometem arquivo/feature/gate verificável hoje. Gates estáticos executados nesta auditoria (saída real):
`check:migrations` → "Migration lint OK — 372 arquivos, 153 tabelas"; `check:no-plain-rtsp` → OK; `check:vault-audit-coverage` →
"9 actions + catch todos auditados"; `check:csp` → 0 violações; `check:page-content` → 65/65; `check:mobile-nav` → OK.

## 1. Itens não-✅

### Câmeras / Vault de credenciais

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
|---|---|---|---|---|
| Vault `store` grava credencial (envelope) ao cadastrar câmera | regras-dominio.md:19-27; legal.md:46-47 | 🟨 | `camera-credentials-vault/index.ts:205-209` chama `rpc('set_camera_credentials',{p_camera_id,p_stream_url,p_key})`, mas a função é `(_camera_id,_url,_key)` (`migrations/20260722101516_*.sql:74-76`; `types.ts:10727-10728`) — PostgREST resolve por nome → chamada não casa. Mesmo erro em `reveal` (`index.ts:282-285` vs `get_camera_stream_url(_camera_id,_key)` `types.ts:9784-9786`). Runtime: `camera_credentials` VAZIA com 35 câmeras e 878 linhas em `camera_vault_audit` (`_FATOS_RUNTIME.md:34,41,69`) | Corrigir nomes dos args nas 2 chamadas e testar store/reveal com câmera real. Runtime NÃO VERIFICADO (sem banco) |
| Vault `audit`/`migrate_batch` acham câmeras com senha embutida | regras-dominio.md:19-27 | 🟨 | `audit_cameras_embedded_credentials()` filtra por `auth.uid()` (`20260722101516_*.sql:147-155`) mas a edge chama com cliente service_role (`index.ts:191`) → `auth.uid()` NULL → 0 linhas; e o retorno não tem `user_id`/`stream_url` que `index.ts:194,226,232` lê (`types.ts` Returns: camera_id,name,stream_url_masked) | Função dedicada a service_role que devolva user_id + stream_url; ajustar filtro |
| Cadastro de NVR passa pela vault | regras-dominio.md:21-23 | ❌ | `src/components/cameras/AddNvrDialog.tsx:134-146` (`withCreds`) monta RTSP com usuário/senha e envia a `create_nvr_with_channels` (`AddNvrDialog.tsx:172-184`), que faz `INSERT ... stream_url, substream_url` em texto puro (`migrations/20260723173347_*.sql:101-114`). Nenhum `storeCredentials` no fluxo; componente alcançável (`reachable.txt:160`) | Enviar cada canal ao `camera-credentials-vault` (store) após o RPC, ou RPC chamar `set_camera_credentials` |
| Só 2 edges leem `cameras.stream_url` (browser nunca recebe credencial) | regras-dominio.md:21-23 | 🟨 | Gate `check-no-plain-rtsp.mjs:9-10` só varre `supabase/functions` e passa. Mas o browser lê a coluna: `AddCameraDialog.tsx:974`, `RelayCameraTestCard.tsx:74`, `CameraStatusPage.tsx:125`, `useBehaviorAnalysis.ts:58` (`select(... stream_url)`), sem column-grant/REVOKE na coluna (grep `REVOKE.*stream_url` em migrations → 0) | Estender o gate a `src/` ou REVOKE SELECT(stream_url) de `authenticated`; hoje câmera não migrada (NVR acima) expõe senha ao front |
| `StreamSettingsPage` salva URL de stream | regras-dominio.md:21-23 | 🟨 | `src/pages/StreamSettingsPage.tsx:50` `updateCamera(id,{stream_url: configData.url})` — grava URL digitada direto em `cameras.stream_url`, sem vault | Rotear pela vault como `AddCameraDialog.tsx:889` |
| Mosaico 5x5 / 6x6 / custom | sim-play-catalog.md:204 | ❌ | Grep de layouts em `src/components/mosaic src/pages` só acha 1x1/2x2/3x3/4x4 (e 6x1); grep `5x5|6x6|mosaic.*(25|36)` → 0 | Layouts 25/36 |
| Cadastro de usuários do NVR remoto (CGI `userManager.cgi`) | sim-play-catalog.md:210 | ❌ | grep `userManager\.cgi` em src/functions → 0 | Tudo |
| Proxy OSD / config do equipamento (imagem, horário, rede) | sim-next-1.26-delta.md:87-88,101; sim-play-catalog.md:211 | 🟨 | Só admissão de comando remoto: `src/lib/devices/remoteCommandAdmission.ts:2,7` ("abrir o menu OSD"); edge `device-commands` sem chamador em src (`edge_callers.txt`); `device_remote_commands` vazia (`_FATOS_RUNTIME.md:73`); grep `configManager` → 0 | UI de OSD, CGI por fabricante, entrega real ao equipamento |

### Streaming / MediaMTX

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| WebRTC baixa latência | frigate:38,183 | ❌ | grep `RTCPeerConnection|WHEP|useWebRTCStream` em src/functions → 0; `useVideoStream.ts:6` só afirma em comentário "Suporta ... WebRTC" | Player WHEP via MediaMTX |
| Áudio bidirecional (talk-back) | frigate:42,183; sim-play-catalog.md:207 | ❌ | grep `talkback|two-way|getUserMedia({audio` → 0 | Tudo (WebRTC → agente → G.711) |
| Alarmes nativos do NVR (`SubscribeToEvents`) | sim-play-catalog.md:208 | 🟨 | edge `onvif-event-puller` existe, chamada só por cron (`edge_callers.txt`: src 0, migrations 1); `onvif_event_subscriptions`/`onvif_event_deliveries` vazias (`_FATOS_RUNTIME.md:73`); cron apontava para host morto (`20261126221000_*.sql:3-10`) | Confirmar cron aplicado no banco oficial e ter assinatura ativa |
| Backup `.dav` → MP4 / Export MP4 | frigate:91; sim-play-catalog.md:212 | 🟨 | `nvr-recording-convert/index.ts:1-12,55-63` usa ffmpeg.wasm carregado de esm.sh dentro da edge; `nvr_recording_downloads` vazia (`_FATOS_RUNTIME.md:73`) | Prova de execução real (ffmpeg.wasm em Deno edge, limite de heap). NÃO VERIFICADO |

### Alertas / Notificações

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| SMS nativo | frigate:76 | ❌ | `send-alert-notification/index.ts:93,154,216,251` — canais só email/telegram/whatsapp/webhook; grep `twilio|'sms'` → 0 | Canal SMS |
| Notificações push | frigate:73 | 🟨 | grep `pushManager|VAPID|web-push` em src/functions/public → 0; só notificação de navegador com aba aberta | Web Push (service worker + VAPID) |
| Telegram nativo | frigate:74 | 🟨 | edge `send-telegram` com 2 chamadores alcançáveis (`edge_callers.txt`), mas Telegram não configurado em produção (BRIEF / `08-RUNTIME.md`) | Configurar bot/secret |
| MQTT publisher (Onda 45) | frigate:78,99,176 | ❌ | grep -i `mqtt` em src, supabase/functions, agent, workers → 0 arquivos | Edge/conector MQTT |
| Volume global dos alertas sonoros | SYSTEM_ANALYSIS (texto:366-374) | ❌ | `src/lib/alertSounds.ts:58,189` grava `globalVolume`, mas `:136` toca com `config.volume`; nenhum uso de `globalVolume` na reprodução | Aplicar `globalVolume` |
| Centrais de monitoramento (`monitoring_centers`) | regras-dominio.md:75-81 | 🟨 | Tabela `monitoring_centers` não existe (há `monitoring_center_accounts`/`_dispatches`, `types.ts`), ambas vazias (`_FATOS_RUNTIME.md:79`); `src/lib/integrations/monitoringCenter.ts` inalcançável; edge `monitoring-center-dispatch` sem chamador em src | UI de contas, dispatch rodando; corrigir nome no doc |

### Facial / Biometria / ALPR / EPI

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Reconhecimento facial casa com cadastrados | SYSTEM_ANALYSIS (texto:397-411) | ❌ | `src/hooks/useStreamFaceDetection.ts:113` ainda `matchFaceWithRegistered(null)` → manda `encoding: null` a `compare-faces` (`:68-69`); hook alcançável | Passar o encoding real da face |
| Capacete via classe COCO `hat` | SYSTEM_ANALYSIS (texto:430-440) | ❌ | `src/hooks/ppe/usePPELocalML.ts:47` ainda testa `'hat'` (não existe no COCO-SSD) | Modelo de EPI dedicado |
| Inferência ML em Web Worker | SYSTEM_ANALYSIS (texto:442-450,777) | ❌ | grep `new Worker|OffscreenCanvas` em src → 0 | Worker + OffscreenCanvas |
| Biometria nunca vai a serviço externo fora de `.env.example`/CSP | regras-dominio.md:44-45 | ❌ | Imagens de rosto/placa vão a `https://ai.gateway.lovable.dev` em 7 edges (detect-faces, compare-faces, analyze-license-plate, detect-behavior, analyze-image, process-frame, generate-face-encoding) e a `https://api.replicate.com/v1` (`_shared/replicate.ts:14`, InsightFace). `.env.example` só tem `OPENAI_API_KEY` (linha 30); `LOVABLE_API_KEY`/`REPLICATE` ausentes; Replicate fora do CSP (`public/_headers:connect-src`) | Documentar provedores (base legal LGPD) ou trocar; registrar no `.env.example` |
| Procedência da leitura (`sensor`/`modelo`/`llm`) até o atestado | vision-agents-teardown.md:114,131 | 🟨 | `src/lib/provenance/readingProvenance.ts` + `ProvenanceBadge` usados em `FaceEventTimeline.tsx:27-28,85` (alcançável); mas `supabase/functions/timeline-attest/index.ts` não tem campo de procedência (grep `provenance|llm` → 0) | Propagar a procedência para `timeline_attestations`/selo |
| Presença correlacionada rotulada `candidate` (sumiço de objeto) | vision-agents-teardown.md:93,138 | ❌ | grep `presente_no_instante|disappeared_at|PICKUP_THRESHOLD` → 0 | Correlação de presença com trava semântica |

### Gravações / Evidências / Retenção

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Cadeia `evidence-custody → evidence-seal → evidence-dossier → evidence-exports` como edges | regras-dominio.md:31-33 | 🟨 | Só existem as edges `evidence-seal` e `timeline-attest` (`ls supabase/functions`). Custódia/dossiê são lib cliente (`src/lib/evidence/custodyDossier.ts`, `DossierVerifierCard.tsx`, alcançáveis) + tabela `evidence_exports` (25 linhas, `_FATOS_RUNTIME.md:43`). Os nomes citados são scripts `db:check:evidence-*` (package.json) | Corrigir o doc (não há edges custody/dossier/exports); decidir se o dossiê deve ser gerado no servidor |
| Retenção configurável por câmera/objeto (Onda 40) | frigate:87,171 | 🟨 | `recording_configs.retention_days` + `camera_id` existem (`types.ts`, tabela `recording_configs`), mas nenhum arquivo de `src/` usa `recording_configs` (grep → só types.ts) e `run_retention_cleanup` não lê `retention_days`; `src/lib/clipRetention.ts` inalcançável | UI por câmera + limpeza que respeite o valor |
| Rotina `run-retention` agendada | regras-dominio.md:35-36 | 🟨 | edge `run-retention` sem chamador em src nem `cron.schedule` em migrations (grep `run-retention|run_retention_cleanup` com schedule → 0) | Agendar (cron com `x-retention-secret`) |
| Quente→frio por `archive-warm-to-cold` | regras-dominio.md:34-35 | 🟨 | Chamado pelo `storage-tiering-orchestrator/index.ts:107` via cron; os 14 jobs apontavam p/ host morto; correção `migrations/20261126221000_cron_edge_function_url_helpers.sql` existe, mas `banco.md:22-25` diz débito aberto | Confirmar aplicação no banco oficial. NÃO VERIFICADO |
| Snapshot com bounding box salvo no evento (Onda 41) | frigate:89,172 | 🟨 | `src/lib/snapshotAnnotator.ts` existe mas está em `unreachable.txt` | Ligar ao fluxo de captura/evento |
| Clips por evento (`VideoClipsPage`) | frigate:88 | 🟨 | `src/pages/VideoClipsPage.tsx` não existe; `video_clips` e `media_assets` vazias (`_FATOS_RUNTIME.md:73,77`); 0 de 10 buckets com objeto (BRIEF) | Fluxo de clip automático por evento |
| Link de compartilhamento efêmero + marca d'água | sim-next-1.26-delta.md:89-90,108 | ❌ | grep `share_link|shareLink` → 0; `watermark` só em `custodyManifest.ts` (texto) | Tudo |

### Analytics / Observabilidade

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Página `/system` com FPS/latência/detecções por câmera (Onda 42) | frigate:121,173 | 🟨 | Sem rota `/system` (`routes.txt`); `BandwidthMonitorPage.tsx:167,185` mostra FPS de `camera_bandwidth_samples`, que só é escrita pelo próprio cliente (`useBandwidthMonitor.ts:75`) e está vazia (`_FATOS_RUNTIME.md:68`) | Coleta servidor/agente de FPS/latência |
| Sentry / error monitoring | frigate:124; ANALISE_QA_PhD_FASE3:383; AUDITORIA_FINAL_V7:66,93 | ❌ | `package.json` sem `@sentry/*` (grep → 0); `src/lib/sentry.ts` não existe; `src/lib/errorTracking.ts` inalcançável | Integrar ou retirar a alegação |
| Guarda de saúde DB (`dbHealthGuard`) | frigate:128 | 🟨 | `src/lib/dbHealthGuard.ts` em `unreachable.txt:279` (há `DbHealthCard.tsx` alcançável, sem o guard) | Usar o guard ou remover |
| Métrica por estágio (TTFT vs total) | vision-agents-teardown.md:64,136 | ❌ | grep `ttft|time_to_first` → 0 em src/functions | Histogramas por estágio em `metrics-prometheus` |

### IA/ML (pipeline de visão)

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| `FrameBus` por câmera (latest-wins, FPS por consumidor) | vision-agents-teardown.md:38,133 | 🟨 | `src/lib/vision/frameBus.ts`, `pipelineCycle.ts`, `pipelineFleet.ts`, `useVisionPipeline.ts` — todos inalcançáveis | Ligar ao player/mosaico |
| Contrato `VisionProcessor` unificando as funções de IA | vision-agents-teardown.md:58,134 | 🟨 | `src/lib/vision/processorContract.ts`, `processors/index.ts`, `visionPipeline.ts` inalcançáveis; edges de IA seguem formatos próprios | Adotar nas 8 funções |
| Duas cadências (rastrear 0,3 s / identificar 2 s) | vision-agents-teardown.md:82-87,132 | 🟨 | `src/lib/vision/inferenceCadence.ts` inalcançável | Ligar aos hooks de detecção |
| Warmup declarado com estado na UI | vision-agents-teardown.md:46,135 | ❌ | grep `warmup` só acha prefetch de rota (`routePrefetch.ts`, `IdleRoutePrefetcher.tsx`) e tipo em `mlModelTypes.ts`; nada de "modelo aquecendo" | Estágio de warmup + estado na UI |
| Overlay com hold + idade visível | vision-agents-teardown.md:52,137 | ❌ | grep `holdLast|lastKnown|staleAgeMs` nos overlays de detecção → 0 (só em PTZ/emap) | Implementar |
| `EventManager` tipado (`dominio.fato`) | vision-agents-teardown.md:66-70 | ❌ | grep `eventRegistry|registerEvent|'x.y_detected'` → 0 | Registro tipado de eventos |
| Estado tri-estatal de desaparecimento / janela 30 min | vision-agents-teardown.md:78-101 | ❌ | grep `disappeared_at|uniqueVisitors|slidingWindow` → 0 | Implementar |
| Modelos customizados além de prompt | frigate:56 | ⚪ | Doc: depende de troca de provedor (frigate:185) | — |

### Auth / RBAC / Multi-tenant / Segurança

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Isolamento por `organization_id` em toda tabela + policy por organização | regras-dominio.md:6-13 | 🟨 | Só 12 de 153 tabelas criadas em migrations têm `organization_id` (alarm_recurrence_episodes, camera_detection_rules, camera_events, collab_*, event_*, organization_members); 34 de 655 `CREATE POLICY` citam organização vs 521 com `auth.uid()`; `cameras`, `alerts`, `zones`, `recognition_logs` isolam por `user_id` (ex.: `20260722101516_*.sql:87`). `lint-migrations.mjs:6-7` só cobra RLS/GRANT, não `organization_id` | Decidir modelo de tenant (o doc está errado ou o schema está) e cobrar no lint |
| Check `Guardrails de banco` falha o merge | regras-dominio.md:15-17; banco.md:61-76 | 🟨 | `.github/workflows/pr-test-suite.yml:297-317`: sem `SUPABASE_DB_URL` só emite `::warning` e o job passa; secret ausente (`docs/estado/05-INFRA-CI.md:764-772`) | Criar o secret; até lá o check não mede nada |
| JWT com assinatura verificada nas edges | SYSTEM_ANALYSIS (texto:65-82,753) | 🟨 | `supabase/functions/_shared/auth.ts:48-60` ainda só decodifica (rejeita `alg:none`, não verifica assinatura); único usuário `mediamtx-proxy` tem `verify_jwt=true` (`supabase/config.toml:3-5`) → mitigado pela plataforma | Usar `auth.getUser`/`getClaims` no helper para não depender da config |
| IP real sem confiar no 1º IP do `X-Forwarded-For` | SYSTEM_ANALYSIS (texto:84-98) | 🟨 | `src/lib/ipUtils.ts:94-106` ainda pega o 1º IP da cadeia (arquivo alcançável) | Usar IP do proxy confiável |
| `.env.production` fora do git | SYSTEM_ANALYSIS (texto:51-64,750) | 🟨 | `git ls-files` lista `.env.production`, `.env.development`, `.env.test`; contém só `VITE_*` (chave publishable, pública por desenho; 0 ocorrências de service_role) | Remover do índice (PR #163 de segredos — conferir antes) |
| Docker sem root / Redis e Control API protegidos | SYSTEM_ANALYSIS (texto:169-189) | 🟨 | `Dockerfile` sem `USER` (grep `^USER` → 0; HEALTHCHECK presente :50); `docker-compose.yml:47,66` expõe `9997` (Control API) e `6379` sem `requirepass` | USER não-root; bind 127.0.0.1; senha no Redis |
| CSP sem `unsafe-inline`/`unsafe-eval` (nginx) | SYSTEM_ANALYSIS (texto:191-204); AUDITORIA_MELHORIAS:228 | 🟨 | `nginx.conf:32` mantém `'unsafe-inline' 'unsafe-eval'` | Nonce/hash |
| XSS no popup do mapa | SYSTEM_ANALYSIS (texto:247-258,762) | ❌ | `src/components/CameraMap.tsx:148-150` ainda `setHTML(`...${camera.name}...${camera.location}`)` sem escape (alcançável) | `setText`/`setDOMContent` ou escape |
| XSS/fórmula no export HTML/CSV | SYSTEM_ANALYSIS (texto:260-272) | ❌ | `src/lib/exportUtils.ts:138` `document.write(htmlContent)` com células `${formatValue(...)}` sem escape; grep de prefixo `=+-@` no CSV → 0 | Escapar HTML e neutralizar fórmulas |
| MFA obrigatório para admin | frigate:112,177 | 🟨 | TOTP existe e é desafiado no login (`SecurityMFAPanel.tsx:20-26`, `Auth.tsx:54-58`), mas é opt-in; nada força AAL2 para `admin` | Exigir AAL2 para admin |

### LGPD / API / Integrações

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| API REST pública `/api/events` para integradores (Onda 43) | frigate:98,174 | 🟨 | `public-api/index.ts:394,430,443` expõe `/v1/events`, `/count`, `/summary`, mas só aceita JWT de usuário (`:110-120`, `getClaims`), sem chave de API; SDK `src/sdk/visao-api-client.ts` é o único chamador e está inalcançável; `api_usage_logs` vazia (`_FATOS_RUNTIME.md:67`) | Chave de API por organização |
| Home Assistant nativo | frigate:101,184 | ⚪ | Doc: "webhook + MQTT resolvem 90%" — mas MQTT não existe (acima) | — |
| Frigate+ / labels custom | frigate:102,185 | ⚪ | Fora de escopo pelo doc | — |
| Integração com controle de acesso (InControl) | sim-next-1.26-delta.md:85-86,100 | ❌ | grep `InControl|access_control|accessControl` → 0 | Origem de alarme no livro |
| P2P Cloud Intelbras | sim-play-catalog.md:209 | ⚪ | Doc: "requer conta 3ª-parte"; legal.md proíbe uso de marca | — |

### UX / i18n / Acessibilidade

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Acessibilidade color-blind | frigate:141 | ❌ | grep `colorblind|daltoni|deuteran|protanopia` em src → 0 | Modo daltônico ou retirar a alegação |
| i18n em es-ES (e 8 idiomas) | ANALISE_EXAUSTIVA_MELHORIAS:95-104; AUDITORIA_FINAL_GITHUB:277 ("es-ES.json ✅") | ❌ | `src/i18n/locales/` só `en-US.json`, `pt-BR.json` | es-ES prometido como entregue não existe |
| `accessibility.tsx` (skip links, anúncios) | ANALISE_QA_PhD_FASE3:311-318 | 🟨 | `src/contexts/accessibility.tsx` inalcançável; skip link real está em `MainLayout.tsx:46,62` | Remover o morto ou integrar |

### Dados / Banco

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| 14 jobs `pg_cron` no host certo | banco.md:22-25 | 🟨 | Correção em repo: `migrations/20261126221000_cron_edge_function_url_helpers.sql:1-40`; aplicação no `pmzxbffnbenkmzpnbehb` NÃO VERIFICADA (sem MCP do VISÃO) | Aplicar/confirmar com query |
| Nenhum artefato aponta ao projeto antigo | banco.md:11,20 | 🟨 | `public/_headers:12-13` (`Report-To`/`Reporting-Endpoints` do CSP → `fsisdfdwlbfeadwfqpir.supabase.co/functions/v1/csp-report`) e `index.html:39` (preconnect ao host antigo); `csp_violation_reports` vazia (`_FATOS_RUNTIME.md:71`) | Trocar para o projeto oficial |
| Regras de negócio manuais → `07-REGRAS-DE-NEGOCIO.md` seção A | contexto/regras/manual/README.md:3; TEMPLATE:1-9 | ❌ | Pasta só tem README + TEMPLATE (nenhum `regras.md`); `find -name 07-REGRAS-DE-NEGOCIO.md` → 0; gerador `scripts/regras_negocio/generate.py` sem entrada em `package.json` (grep → 0) | Dono preencher; gerar o doc |
| Contagens do mapa (83 páginas, ~645 componentes, 363 migrations, 335 scripts, 74 `db:check`) | mapa-repo.md:24-27,63; regras-dominio.md:61,73; banco.md:63 | 🟨 | Hoje: 75 `src/pages/*.tsx`, 577 `.tsx` em components, 372 migrations, 351 entradas em `scripts/`, 81 `db:check:*` (`node -e` em package.json) | Atualizar números nos docs |

### CI/CD / Infra / Testes (recomendações das auditorias)

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| CD falha quando o build falha | SYSTEM_ANALYSIS (texto:469-484,756) | ❌ | `.github/workflows/cd.yml:20-23` ainda `npm install ... || true` + `continue-on-error: true` e `npm run build || true` | Remover `|| true`/continue-on-error |
| ESLint como gate | AUDITORIA_PERFECCIONISTA:74; V10:172-179 | 🟨 | `.github/workflows/ci.yml` comenta o passo ESLint (bloco após "CSP Allowlist") por incompatibilidade TS 7 | Reativar quando typescript-eslint suportar |
| Cobertura mínima 80% no Vitest | AUDITORIA_V10:183; FASE3:384 | ❌ | grep `threshold` em `vitest.config.ts` → 0 | Definir thresholds |
| Testes das 8 edges (analyze-image … send-telegram) | AUDITORIA_FINAL_V7:116-125; ANALISE_EXAUSTIVA:152-164 | ❌ | Nenhum `*test*`/`__tests__` em `supabase/functions/{analyze-image,analyze-license-plate,compare-faces,detect-faces,generate-face-encoding,get-mapbox-token,send-alert-notification,send-telegram}` (ls → vazio) | Criar |
| MSW / `src/mocks/handlers.ts`, `src/lib/sentry.ts`, `src/components/DevTools.tsx` | AUDITORIA_FINAL_V7:66,69,173-176; FINAL_GITHUB:265 | ⚪ | Arquivos não existem mais (`ls` → missing); docs são histórico de outro repo | — |
| `.dockerignore` completo | SYSTEM_ANALYSIS (texto:517-527) | 🟨 | `.dockerignore` tem 9 linhas; conteúdo NÃO VERIFICADO item a item | Conferir node_modules/.git/.env* |
| Service worker com versão de cache | SYSTEM_ANALYSIS (texto:504-515) | 🟨 | `public/sw.js:12` tem handler `activate`; estratégia de versão NÃO VERIFICADA | Conferir limpeza de caches antigos |

### Outros / histórico (⚪)

| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Gravação contínua 24×7 / Coral TPU | frigate:86,181-182 | ⚪ | Fora do modelo SaaS (doc) | — |
| `authStore`/`ipWhitelist` cliente/`sanitizeSql`/`rateLimit` cliente/stores duplicados (theme/notification/settings/user) | SYSTEM_ANALYSIS (texto:100-153,615-656) | ⚪ | Todos em `unreachable.txt` (`src/stores/authStore.ts`, `src/middleware/ipWhitelist.ts`, `src/lib/sanitization.ts`, `src/middleware/rateLimit.ts`, `themeStore/notificationStore/settingsStore/userStore.ts`, `UserContext.tsx`) — risco só se voltarem a ser importados | Apagar código morto (fila de dead code) |
| `AppProviders` nunca montado; `useRecording` sem cleanup; Sentry sem contexto | SYSTEM_ANALYSIS (texto:345-364,668-674) | ⚪ | `AppProviders.tsx`, `useRecording.ts`, `errorTracking.ts`, `middleware/errorHandler.ts` inalcançáveis | Apagar |
| Ably + Pusher + Socket.io; `useHLSStream`/`useWebRTCStream`/`offlineSync`/`useSupabaseRealtime`/`useALPR` | SYSTEM_ANALYSIS (texto:538-612) | ⚪ | Arquivos não existem mais (`ls` → missing) | — |
| `src/integrations/{s3,webrtc,whatsapp,slack,sms,…}.ts`, `bitrix24Integration.ts`, `encryptionService.ts`, `cacheService.ts`, `AppRoutes.tsx`, `useI18n.ts` | AUDITORIA_EXAUSTIVA_2026-01-10:57-69; FASE2:170; FASE3:241-306; ANALISE_EXAUSTIVA:112-128 | ⚪ | Não existem mais (`ls` → missing); substituídos (`src/i18n/`, edges) | — |
| Higiene de código (console.log, `any`, TODOs, trailing whitespace, contagens de stories/testes, "score 100/100") | todos os 21 `archive/*.md` | ⚪ | Métricas de outro repo/época; hoje 3 TODO/FIXME em src (grep) e 16 `*.stories.tsx` (vs 134-304 alegados) | — |
| Download de firmware / extrator de config | legal.md:50-51 | ⚪ | Proibido pelo doc; `firmware-fingerprint` só identifica | — |

## 2. Itens ✅ (nome — evidência curta)

1. RLS em toda tabela nova — `check:migrations` OK 372 arquivos/153 tabelas; 169/169 com RLS (`_FATOS_RUNTIME.md:9`)
2. GRANT explícito (R2) — `lint-migrations.mjs:7,175`
3. R3/R5/R6/R7 + baselines 20260716/20260905 — `lint-migrations.mjs:8-12,26,37`
4. Gate `check:no-plain-rtsp` nas edges — executado OK; roda no `prebuild` (`package.json:15`) → `ci.yml` Build
5. `logVaultAudit` em toda action da vault — `check:vault-audit-coverage` OK (9 actions)
6. `AddCameraDialog` cria câmera sem senha e manda URL ao cofre — `AddCameraDialog.tsx:877-889`
7. Edges de stream usam `substream_url`, não `stream_url` — `stream-health-probe/index.ts:90,110-112`, `validate-rtsp-stream/index.ts:135`
8. `resolve-camera-url` é service-only no browser — `useCameraStreamUrl.ts:3-8`
9. Selo de evidência — `useEvidenceExports.ts:108,154` → edge `evidence-seal`
10. Tabela `evidence_exports` com dados — 25 linhas (`_FATOS_RUNTIME.md:43`)
11. Dossiê/verificador de custódia — `custodyDossier.ts`, `DossierVerifierCard.tsx` alcançáveis
12. Atestação de timeline + conferência — `/conferencia-atestado` (`App.tsx:101,891`) → `timeline-attest` (`AttestationConferencePage.tsx:77`) (tabela vazia em runtime)
13. `/registro-probatorio` (EvidenceExportsPage) — `App.tsx:100,904`
14. `db:check:retention-registry`/`retention-alerts` — `package.json`
15. `delete-my-account` → `delete_user_data` + purge de storage — `delete-my-account/index.ts:72,88,102`; chamador `AccountDeletionCard.tsx:54`
16. `check:csp` — executado, 0 violações
17. `db:check:alarm-schemes`/`alarm-recurrence`/`armed-now`/`event-admission`/`admission-ledger`/`admission-*`/`escalation*`/`device-silence`/`quarantine`/`suppression-retention` — todos em `package.json` (`db:check:all`)
18. Esquemas de alarme — `/alarm-schemes`, `useAlarmSchemes.ts`, `useSaveAlarmScheme.ts`
19. Arm/disarm agendado — `useArmDisarm.ts` alcançável (`arm_disarm_states` vazia)
20. Silêncio de dispositivo — `useDeviceSilence.ts` alcançável
21. Malha de colaboração — `/rede-colaborativa`, `collab_networks` 2, `collab_memberships` 2
22. `<PageContent>` — `check:page-content` 65/65, `PENDING_MIGRATION` vazio (`check-page-content.mjs:36`)
23. `mb-mobile-nav` único — `check:mobile-nav` OK, `ci.yml:65`
24. Gate anti-CLS de skeleton no CI — `ci.yml:80`
25. Rotas `lazy()` — 79 `lazy(` em `App.tsx`
26. Seeds/tooling no projeto oficial — `supabase/seed_gestao.sql:3`, `scripts/seed-rules.mjs:6`
27. `qnjozykmaeifjqpicaue` só em fixture de teste — grep: `health/index.test.ts`, `admin-slow-queries/index.test.ts`, `run-retention/index.test.ts`
28. Estrutura do mapa (runbooks, tests/e2e|load|rls, eslint-rules, reports, agent, workers, k8s, observability, scripts/README.md, `check-agents-md-integrity.mjs`, `tsconfig.strict.json`, scripts npm citados) — `ls`/`node -e`
29. RTSP nativo via MediaMTX — `docker/mediamtx.yml`, `useVideoStream.ts`
30. HLS output — `StreamPlayer.tsx` alcançável
31. Sub-stream configurável na UI — `AddCameraDialog.tsx:883` (`substream_enabled`), `validate-rtsp-stream/index.ts:141-143`
32. Detecção/comportamento/face/ALPR/EPI/heatmap (telas) — `BehaviorDetectionPage`, `FaceRecognitionPage`, `LicensePlatePage`, `ALPRDashboard`, `PPEPage`, `HeatmapPage` alcançáveis
33. Zonas poligonais — `ZoneEditor.tsx` alcançável; `zones` 32, `zone_events` 384
34. Máscara de movimento (Onda 44) — `/motion-masks`, `MotionMaskEditor.tsx`, aplicada à captura (`VideoStreamPlayer.tsx:119-130`, `frameCapture.ts:1`)
35. Lógica de objeto perdido na zona não é mais identicamente zero — `useZoneDetection.ts:244`
36. Templates de regras — `src/data/ruleTemplates.ts`, `RuleTemplateSelector.tsx` alcançáveis
37. Email (Resend) — `send-alert-notification/index.ts:93-126`; `RESEND_*` em `.env.example:33-34`
38. Webhooks — `send-alert-notification/index.ts:251-255`, `process-automation-rules/index.ts:227`
39. Botão de pânico — `PanicEventsPage.tsx`; `panic_events` 6
40. Timeline de alertas — `AlertsTimelinePage.tsx` alcançável
41. Auditoria imutável — `audit_logs` 9 linhas
42. WebSocket/Realtime — Supabase Realtime (cliente)
43. MFA/TOTP (opt-in) — `SecurityMFAPanel.tsx:20`, desafio AAL2 em `Auth.tsx:54-58`
44. OAuth Google — `signInWithOAuth` em 2 arquivos alcançáveis
45. Rate limiting nas edges — `checkRateLimit` em 33 arquivos de `supabase/functions`
46. `has_role()` / RBAC — 10 arquivos, migrations
47. `CronStaleWatcher` — 2 arquivos alcançáveis
48. PWA — `main.tsx:14-33` registra SW; `public/manifest.json`
49. i18n PT-BR + EN — `src/i18n/locales/{pt-BR,en-US}.json`
50. Onboarding tour + atalhos globais — `useOnboardingTour`/`GlobalShortcuts` alcançáveis
51. Visualizações favoritas (Onda 188) + multimonitor destacado (189) — `/favoritos` `/visualizacoes`, `useFavoriteViews.ts:84` (`monitor_groups`, RLS `auth.uid() = user_id` `20260721222153_*.sql:20`), `useDetachedMonitors.ts` + BroadcastChannel
52. Registro de dispositivo (Onda 190) — `device_registrations.secret_hash` sha256 (`20260728130721_*.sql:12,26`), `/dispositivos`, `device-connect` com chamador; playback sincronizado (`/playback`, `SyncPlaybackPage`) e download do NVR (`nvr-recording-download`, `/nvr-downloads`) com chamadores alcançáveis — (tabelas vazias em runtime)

(Também conferidos e coerentes: `useMediaMTX` sem loop infinito — `useMediaMTX.ts:173-185`; browser fala com a Control API só via `mediamtx-proxy` — `useMediaMTX.ts:80`; error boundary por rota — `withRouteErrorBoundary` em `App.tsx`; `HEALTHCHECK` no `Dockerfile:50`; LICENSE/CONTRIBUTING/CHANGELOG/CODEOWNERS/PR template/dependabot/.prettierrc/husky pre-commit|pre-push|commit-msg/cypress.config.ts existem; SDK Dahua não incluído — grep `dhnetsdk|playSDK` fora de docs → 0; marcas "SIM Play/SmartPSS" ausentes da UI — grep em `src/**/*.tsx` → 0.)
