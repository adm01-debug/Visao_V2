# Lote D — Inventários de módulos/funcionalidades × código atual

Repo `/home/user/Visao_V2` @ `36b1dba` (somente leitura). Data: 2026-11-28. Banco de produção **não acessível**:
runtime citado de `docs/estado/_FATOS_RUNTIME.md` / `08-RUNTIME.md` / `09-VALIDACAO.md` / `06-INTEGRACOES.md`.
`node_modules` ausente → nada foi compilado nem testado; nenhum item é "testado".

## Docs lidos (por inteiro)

| Doc | Linhas | Sigla |
|---|---|---|
| docs/INVENTARIO_COMPLETO.md (20/12/2025, repo antigo `vis-o`) | 487 | IC |
| docs/INVENTARIO_COMPLETO_2024-12-23.md | 342 | IC23 |
| docs/INVENTARIO_EXAUSTIVO_2024-12-22.md | 723 | IE22 |
| docs/INVENTARIO_EXAUSTIVO_2024-12-27.md | 1043 | IE27 |
| docs/INVENTARIO_EXAUSTIVO_2026-01-09.md | 295 | IE09 |
| docs/INVENTARIO_EXAUSTIVO_PROJETO.md | 542 | IEP |
| docs/INVENTARIO_MINUCIOSO_2024-12-22.md | 364 | IM22 |
| docs/CODE_MARKERS_TRACKING.md | 87 | CMT |
| inventario/estado/README.md + rotas.json (`problemas[]`) + edges.json (`sem_chamador_no_repo`) | gerados | INV |

`inventario/` não tem `.md` de plano; só os 3 artefatos gerados acima (usados como insumo).

## Método

1. Extração automática de todo nome de arquivo/identificador citado (tabelas, listas, árvores, bullets) com
   `doc:linha` → 1.184 menções → deduplicado por nome = **751 itens de arquivo** (componente, hook, página,
   lib, util, service, store, type, context, provider, config, constant, layout, middleware, integração,
   edge, migration, workflow, teste, asset). Ruído (palavras soltas) descartado.
2. Cada item resolvido contra o repo (busca por basename em todo o repo, fora `node_modules`/`docs`),
   cruzado com `reachable.txt`/`unreachable.txt`. Ausentes → `git log --diff-filter=D` (13.293 commits
   disponíveis) para achar o commit de remoção e se houve substituto.
3. **84 itens manuais**: 30 tabelas, 3 enums, 2 buckets, 7 secrets, 41 afirmações funcionais
   ("Completas/Parciais/Pendentes", "Conclusões", PWA, Segurança, A11y, Qualidade), 1 contagem de TODO.
4. Grep atual de `TODO|FIXME|HACK|XXX|mock|simulad|fake|stub|Math.random|não implementad` em `src/` e
   `supabase/functions/` (sem testes/stories).

## Totais

| | Itens | ✅ | 🟨 | ❌ | ⚪ |
|---|---|---|---|---|---|
| Arquivos/identificadores | 751 | 194 | 190 | 0 | 367 |
| Tabelas/enums/buckets/secrets | 42 | 19 | 16 | 7 | 0 |
| Afirmações funcionais + TODO | 42 | 20 | 16 | 2 | 4 |
| **Total** | **835** | **233** | **222** | **9** | **371** |

Linha de arquivos = classificador automático (reprodutível: `D/classify.py` → `D/rows.json`). Linhas manuais têm margem ±3 (ex.: os 4 cabeçalhos de segurança de IM22:292-295 contam como 1 afirmação).

Leitura: estes inventários são **históricos** (repo `vis-o` Lovable, dez/2024–jan/2026). 367 dos arquivos
listados foram apagados em limpezas em massa de 2026 (commits `9be293d3a`, `8331ab268`, `c171dbb33`,
`af9c5dd4f`, `928de7ac5`, `ab7401526`, `fdd99def4`, `8c30c06d2`, `ba916c157`, `00f7f4900`, `16a854de2`,
`642a944c1`) — quase todos eram código nunca importado (IE22:296-319, IM22:71-148 já diziam "NÃO USADO").
O que importa para o negócio está nos 🟨/❌ de domínio abaixo, não no volume de ⚪.

## 5 gaps mais graves (negócio)

1. **Câmeras e alertas falsos gravados no banco real**: `useCameras.ts:39-64,125` e `useAlerts.ts:40-75,179`
   inserem `mockCameras`/`mockAlerts` (`src/data/mockData.ts:3`) quando o usuário não vê nenhum registro —
   todo tenant novo nasce com "Entrada Principal", "Linha de Produção 1"… Ambos alcançáveis (CamerasPage,
   AlertsPage, DashboardV2…). *(09-VALIDACAO.md:106 checou só outro padrão de dado fabricado.)*
2. **Modal de câmera do Dashboard é cenográfico**: `CameraModal.tsx:110,132` renderiza `VideoPlayer`
   ("Simulated video feed", caixas de detecção fixas — `VideoPlayer.tsx:32,116,126`) e `EventTimeline` com
   `mockTimelineEvents` (`EventTimeline.tsx:47,86`); botões Sino/Config/Abrir sem `onClick`
   (`CameraModal.tsx:87-95`). Mapa usa coordenadas inventadas (`CameraMap.tsx:25`), cards com sparkline fake
   (`StatsCard.tsx:149-169`).
3. **Regras de automação não disparam**: edge `process-automation-rules` (executor) só é chamada por
   `replay-rule-execution/index.ts:142`; 0 chamadas em `src/`, migrations/cron, agent ou workers
   (`rg process-automation src supabase/migrations agent workers` → só um comentário de índice). `rules`
   tem 8 linhas e `rule_executions` 0 (_FATOS_RUNTIME.md:56,83).
4. **EPI "ML" é heurística**: modo local mapeia capacete = classes COCO `sports ball/bowl/frisbee/hat`,
   colete = `backpack/handbag`, máscara/óculos = `cell phone/remote` (`src/hooks/ppe/usePPELocalML.ts:44-90`);
   luvas/botas sempre `unknown`. Pendência "Modelo ML de PPE real (não mock)" (IC:458) continua aberta.
   Modo nuvem depende de `LOVABLE_API_KEY`, ausente de todo `.env*` (06-INTEGRACOES.md:83,253).
5. **Cabeçalhos de segurança não chegam ao usuário**: CSP/X-Frame-Options/HSTS estão só em
   `public/_headers` (formato Netlify/Cloudflare), que a Vercel ignora; `vercel.json` não tem `headers`
   (arquivo inteiro: build+rewrite). E `public/_headers:12-13` manda relatórios CSP para o **host morto**
   `fsisdfdwlbfeadwfqpir`. IM22:292-295 marca tudo ✅.
   *(Colateral: as edges `analyze-*`, `detect-faces`, `compare-faces`, `generate-face-encoding`,
   `send-alert-notification`, `send-telegram` não validam usuário no código — só `verify_jwt` default, que a
   anon key pública satisfaz; `send-alert-notification` aceita destinatários/webhooks do corpo
   (`index.ts:56-59,95,217`). NÃO VERIFICADO no deploy.)*

## Itens não-✅ por módulo

`| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |`
(Linhas agrupadas contam 1 item por nome listado.)

### Câmeras
| Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Gerenciamento de câmeras "CRUD completo" (`useCameras`) | IC:432, IC:228, IC23:147, IE09:73 | 🟨 | `src/hooks/useCameras.ts:5` importa `mockCameras`; `:49-64` insere no banco; `:125` roda a cada login se a lista vier vazia | Remover o auto-seed; câmera só nasce pelo wizard real |
| Tabela `cameras` | IC:321, IEP:373, IC23:214 | 🟨 | Criada c/ RLS (`20251219013704_…sql`); 35 linhas em prod (_FATOS_RUNTIME.md:40) — parte pode ser seed mock (não verificável sem banco) | Auditar linhas com nomes de `mockData.ts` |
| `CameraModal` (detalhe de câmera) | IC:116, IE22:117, IE09:60 | 🟨 | Alcançável via `DashboardV2.tsx:23,580`; usa `VideoPlayer` simulado e `<EventTimeline />` sem dados (`CameraModal.tsx:110,132`); botões sem handler `:87-95` | Ligar ao player HLS real (`StreamPlayer`/`LivePreviewPlayer`) e a eventos reais |
| `VideoPlayer` | IC:158, IC23:296, IE09:66 | 🟨 | `VideoPlayer.tsx:32` `mockEvents`; `:116` "Simulated video feed"; `:126` bounding boxes fixas | Substituir por player real ou apagar |
| `EventTimeline` | IC:123, IE22:136, IEP:131 | 🟨 | `EventTimeline.tsx:47` `mockTimelineEvents` como default `:86` | Alimentar com `alerts`/`zone_events` |
| `CameraMap` (mapa geográfico) | IC:115, IE22:126, IE09:60 | 🟨 | `CameraMap.tsx:25` "Simulated coordinates…in production, these would come from the database" | Coluna lat/lng em `cameras` + leitura |
| `CameraGrid`, `CameraLayoutControls` | IE27:252-255, IC:114 | 🟨 | Existem, em `unreachable.txt` | Integrar ou apagar |
| Integração com câmeras reais RTSP | IC:457 | 🟨 | Código existe (`rtsp-preview`, vault, wizard em `/cameras`), mas `camera_credentials`, `rtsp_preview_sessions`, `camera_ingest_endpoints` = 0 linhas (_FATOS_RUNTIME.md:69,83) | Primeira câmera real cadastrada ponta a ponta |

### Streaming/MediaMTX
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Streaming HLS hls.js + MediaMTX (`useMediaMTX`) | IC:438, IC:242, IE22:273 | 🟨 | `useMediaMTX.ts:75-77` defaults `http://localhost:8888/8889`, `rtsp://localhost:8554`; 06-INTEGRACOES.md:62 "PARCIAL"; env `VITE_MEDIAMTX_*` na Vercel NÃO VERIFICADO | Setar `VITE_MEDIAMTX_HLS_URL/WEBRTC_URL` no Vercel e validar 1 stream |
| WebRTC com servidor TURN | IC:451 | ❌ | `rg -il 'turn:|iceServers' src` → só `src/integrations/supabase/types.ts` | Config ICE/TURN (ou assumir só HLS) |
| `HLSStreamGrid`, `StreamingCameraGrid` | IC:127,155, CMT:52 | ⚪ | Removidos `c171dbb33`/`af9c5dd4f`; substituto `src/components/dashboard/CameraStreamCard.tsx` (R) | — |
| Arquivos de deploy `docker-compose.mediamtx.yml`/`mediamtx.yml` | IC:43-44 | ✅ (lista final) | — | — |

### Alertas
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Sistema de alertas (`useAlerts`) | IC:433, IC:226, IE09:72 | 🟨 | `useAlerts.ts:5,64-75` insere `mockAlerts`; `:179` chama `seedAlerts()` após cada fetch | Remover seed |
| `StatsCard` (cards do dashboard) | IC:152, IE22:140, IE27:297 | 🟨 | `StatsCard.tsx:149-169` `useFakeSparkline` usado quando não há `sparklineData`; importado por `DashboardV2.tsx:21` | Série real ou ocultar sparkline |
| Dashboard "visão geral" | IC:431 | 🟨 | `DashboardV2` R em `/dashboard`, mas inclui itens acima (StatsCard fake, CameraModal simulado) | Idem |
| `Dashboard.tsx` (antigo) | IC:121, IC23:84 | 🟨 | Existe, U; contém `EventSimulator` (`Dashboard.tsx:127`) | Apagar |
| `BlacklistAlertBanner`/`useBlacklistAlerts` | IC:112,227 | ⚪ | Removidos `af9c5dd4f`/`61ed4d47f`; blacklist tratada em `useFaceAPI`/`useMultiCameraRecognition` (R) | — |

### Notificações
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Notificações Push/som/Telegram/Webhook | IC:439 | 🟨 | SW é "Push-only" (`public/sw.js:1`); Telegram e Resend "credencial ausente em produção — provado" (06-INTEGRACOES.md:99-100); `notification_dispatches` = 0 linhas (_FATOS_RUNTIME.md:79) | Cadastrar segredos Telegram/Resend no projeto `pmzxbffnbenkmzpnbehb` e validar 1 envio |
| Edge `send-telegram` | IC:353, IE09:207, IE27:917 | 🟨 | Chamada por `useTelegramConfig.ts:54` (R); credencial ausente (acima) | Idem |
| Edge `send-alert-notification` | IC:352, IE09:206 | 🟨 | Chamadores R (`useNotifications.ts:225`, `usePlateDetections.ts:110`, `useNotificationConfig.ts:132`); `RESEND_API_KEY` ausente; sem checagem de usuário; destinatários vêm do corpo (`index.ts:56-59,95,131,217`) | Segredo + autorização por tenant |
| `TelegramSettingsPage`/`TelegramConfigPanel` | IC:156,283, IE22:107 | 🟨 | Página R em `/telegram-settings`; envio depende da credencial | Idem |
| Tabelas `notification_history`, `notification_templates` | IE22:223-224, IM22:239-240 | 🟨 | Só em `00003_notification_config.sql` (com RLS); ausentes de `types.ts` e das 169 tabelas de prod (_FATOS_RUNTIME.md:26-86); 0 uso em `src/` | Apagar migration órfã ou aplicar + usar |
| `useNotificationFlow/History/Templates/Permission` | IC:243, IE22:286,293 | ⚪ | Removidos `9be293d3a`/`b47eb206b`/`306af750c` | — |

### Facial/Biometria
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Reconhecimento facial face-api.js + Supabase | IC:434, IC:232 | 🟨 | `useFaceAPI` R; pesos via CDN (`models_config.ts`, 06-INTEGRACOES.md:85); `face_embeddings` = 0 linhas, `face_recognition_configs` = 0 (_FATOS_RUNTIME.md:74,73) | Primeiro rosto cadastrado/reconhecido real |
| `FaceRecognitionPage` | IC:269, IC23:182 | 🟨 | R em `/face-recognition`; chama `compare-faces` (rotas.json) | Idem |
| Cadastro de pessoas com foto e encoding | IC:435 | 🟨 | `PeoplePage` R chama `detect-faces`/`generate-face-encoding`; `registered_persons`=12, mas **0 objetos em 10 buckets** (09-VALIDACAO.md:103) ⇒ nenhuma foto subiu | Validar upload em `person-photos` |
| `useFaceRecognition` (hook "completo") | IC:234, IC23:130 | 🟨 | Existe, U | Apagar ou integrar |
| Edges `detect-faces`, `compare-faces`, `generate-face-encoding` | IC:348-350, IE27:912-914 | 🟨 | Chamadores R (edge_callers.txt); dependem de `LOVABLE_API_KEY` (`detect-faces/index.ts:50`), ausente dos `.env*` (06-INTEGRACOES.md:253); sem auth de usuário no código | Confirmar segredo no projeto novo + auth |
| Tabelas `faces`, `face_encodings`, `face_recognition_alerts`, `people` | IM22:235-241, IE22:225-226 | ❌ | `grep -iE "create table … <nome>" supabase/migrations` → 0; ausentes de `types.ts` | (substituídas por `registered_persons`/`face_embeddings`/`recognition_logs`) |
| Tabela `face_recognition_configs` | IC:322, IEP:374 | 🟨 | Existe c/ RLS, 4 refs em src; 0 linhas | Uso real |

### ALPR
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Detecção de placas ALPR | IC:444 | 🟨 | `LicensePlatePage` R; `plate_detections`=100 linhas (seed? _FATOS_RUNTIME.md:38); edge `analyze-license-plate` depende de `LOVABLE_API_KEY` (`index.ts:41-48`) | Confirmar segredo e 1 leitura real |
| Edge `analyze-license-plate` | IC:347, IE27:910 | 🟨 | 1 chamador R; mesma dependência; sem auth | Idem |

### EPI
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Detecção de EPIs (`usePPEDetection`) / "Modelo ML de PPE real (não mock)" | IC:446, IC:458, IE09:74 | 🟨 | Heurística COCO em `usePPELocalML.ts:44-90`; caminho nuvem `usePPEVisionAI.ts:12` → `analyze-image` (LLM) | Modelo de EPI treinado ou só modo nuvem |
| Tabela `ppe_configs` | IE22:228 | 🟨 | 3 linhas em prod; `rg -w ppe_configs src supabase/functions` → 0 (só migrations de LGPD) | Usar ou remover |

### Zonas / Heatmap
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Tabela `heatmap_snapshots` | IE22:229, IM22:237 | 🟨 | Existe; 1 ref (`useHeatmap.tsx`); 0 linhas (_FATOS_RUNTIME.md:75) | Gravar snapshots ou remover |
| `useHeatmapSnapshots`, `useCameraSnapshots` | IC23:149 | ⚪ | Removidos `9be293d3a` | — |

### Regras/Automação
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Edge `process-automation-rules` | IE09:205 | 🟨 | Único chamador `replay-rule-execution/index.ts:142`; 0 em src/migrations/agent/workers | Gatilho (trigger/cron/edge de eventos) que a invoque |
| `useRuleActions` (execução de ações) | IC:250, IE22:274 | 🟨 | Removido `61ed4d47f`; execução real ficaria na edge acima, sem chamador | Idem |
| `RuleEditor` | IC:146, IE22:102 | 🟨 | Existe, U; usa `mockCameras` (`RuleEditor.tsx:6,224`) | Apagar (substituído por `/automation-rules`) |
| Tabelas `rule_violations`, `rule_actions` | IM22:246-247 | 🟨 / ❌ | `rule_violations` só em `20251219_continuous_analysis.sql` (+RLS), ausente de prod/types; `rule_actions` 0 migrations | — |
| `RulesPanel`, `RuleBuilder`, `RuleEngine` | IC:147, IE09:65 | ⚪ | Removidos `af9c5dd4f`/`c171dbb33` → `AutomationRulesPage` (R) | — |

### Gravações/Evidências
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Gravação de clips (MediaRecorder) | IC:437 | 🟨 | `ClipRecorderControls` R + `hooks/clip-recorder/useClipStorage.ts`; `video_clips`=0, `stream_recordings`=0 (_FATOS_RUNTIME.md:84,82) | 1 clip gravado e listado |
| `RecordingsPage` | IC:278, IE09:130 | 🟨 | R; lê `video_clips` (vazia) | Idem |
| Tabela `video_clips` | IC:330, IEP:382 | 🟨 | Criada c/ RLS; 0 linhas | Idem |
| Tabela `recording_configs` | IE22:220 | 🟨 | Existe (9 migrations), 0 linhas, `rg "from('recording_configs')" src` → 0 | Usar ou remover |
| Tabela `recording_sessions` | IM22:245 | 🟨 | Só `20251219_clips.sql`; ausente de prod/types | Apagar migration órfã |
| Tabela `clips` | IM22:233 | ❌ | 0 `create table clips` | (é `video_clips`) |
| Buckets `person-photos`, `camera-thumbnails` | IEP:388-391 | 🟨 | Em migrations (44 refs) e `useStorage.ts:289-290` (R); 0 objetos em 10 buckets (09-VALIDACAO.md:103) | Primeiro upload real |
| `useStorage` | IC:253, IE22:275 | 🟨 | Idem | Idem |

### Analytics/Relatórios
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Tabelas `continuous_analysis_configs`, `analysis_sessions` | IE22:217-218 | 🟨 | Só em `00001_*.sql`/`20251219_continuous_analysis.sql` (+RLS); ausentes de prod (_FATOS_RUNTIME) e `types.ts`; 0 uso | Migration órfã: apagar ou aplicar |
| `useAnalysisConfigs` | IC23:148, IE22:290 | ⚪ | Removido `b47eb206b` | — |
| Busca global (`SearchDropdown`, "Busca global com filtros") | IC:148, IC23:83 | 🟨 | Removido `c171dbb33`; `src/components/GlobalSearch.tsx` existe mas U | Montar GlobalSearch no Header ou desistir |

### Auth/RBAC/Segurança
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| CSP Headers / X-Frame-Options DENY / X-XSS / nosniff | IM22:292-295 | 🟨 (4) | Só em `public/_headers:1-13`; `vercel.json` sem `headers`; meta CSP em `index.html:6` (meta não aplica frame-ancestors/X-Frame) | Mover para `headers` do `vercel.json` |
| Report-To / Reporting-Endpoints CSP | IM22:292 (CSP) | 🟨 | `public/_headers:12-13` → `fsisdfdwlbfeadwfqpir.supabase.co` (projeto morto); idem `index.html:39` preconnect | Apontar para `pmzxbffnbenkmzpnbehb` |
| Edge `check-ip` / restrição por IP (`useIPRestriction`, `ipWhitelist`) | IE27:911, IE27:514 | 🟨 | `src/middleware/ipWhitelist.ts:155` `fetch('/api/check-ip')` (arquivo U) → rewrite SPA (03-BACKEND-EDGE.md:158); `useIPRestriction` removido `61ed4d47f` | Decidir: apagar ou ligar via `functions.invoke` |
| `accessibility.tsx` (context) | IC:294, IE22:678 "não integrado" | 🟨 | Existe, U (continua não integrado) | Apagar ou montar no App |
| `SecurityProvider` | IE27:867 | ⚪ | Removido `61ed4d47f` | — |
| Secret `LOVABLE_API_KEY` | IEP:395 | 🟨 | Lido por 7 edges; ausente de todo `.env*` (06-INTEGRACOES.md:83,253); presença no projeto novo NÃO VERIFICADO | `supabase secrets list` no projeto oficial |
| Secret `MAPBOX_PUBLIC_TOKEN` (edge `get-mapbox-token`) | IEP:396, IC:351 | 🟨 | Ausente dos `.env*` (06-INTEGRACOES.md:253); `useMapboxToken.ts:12` (R) chama | Idem |
| Edge `analyze-image` | IC:346, IE27:909 | 🟨 | 3 chamadores R; `LOVABLE_API_KEY` (`index.ts:30-33`); sem auth de usuário | Idem + auth |

### i18n
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Internacionalização PT/EN/ES (`i18n.tsx`, `LanguageSelector`) | IC:440, IC:295, IE22:450 | ⚪ | Removido `a5aafaf98` "remove i18n - sistema exclusivo PT-BR" | Resíduo: `src/i18n/index.ts` (U) + deps `i18next`/`react-i18next` (`package.json:399,415`) só usadas por arquivo U |
| "Implementar i18n 50+ strings" | IE27:991,1014 | ⚪ | Idem | — |

### Mobile/PWA/Offline
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| PWA offline ("precisa testar offline", "Offline support ⚠️") | IC:453, IM22:284 | ⚪ | `public/sw.js:1` "Push-only… NEVER caches app shell" — decisão explícita; `service-worker.ts` removido `491c0c9b9` | — |
| Hooks PWA/device (`usePWA`, `useInstallPrompt`, `useServiceWorker`, `useUpdatePrompt`, `useWakeLock`, `useOffline`…) | IE27:516-524, IE09:79 | ⚪/🟨 | Removidos `9be293d3a`; `useOffline`, `useNetworkState` existem U | — |

### UX/Componentes
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Atalhos de teclado (`useKeyboardShortcuts`, `KeyboardShortcutsHelp`) | IC:239, IC:131 | 🟨 | Hook existe U; help removido `c171dbb33` | Montar no layout ou apagar |
| `CommandPalette` | IE27:318 | 🟨 | Removido `c171dbb33`; `ui/command.tsx` U | Idem |
| Componentes utilitários existentes mas U: `DataTable`, `DateRangePicker`, `DetectionOverlay`, `ErrorFallback`, `FocusTrap`, `Head`, `LiveRegion`, `LoadingOverlay`, `Meta`, `NavLink`, `Pagination`, `StatCard`, `TableSkeleton`, `Timeline`, `TourHighlight`, `VisuallyHidden` (16) | IE22:144-180, IE27:320-365, IM22:75-104 | 🟨 | Todos em `unreachable.txt` | Integrar ou apagar (código morto) |
| shadcn/ui não usados: `aspect-ratio`, `breadcrumb`, `carousel`, `chart`, `combobox`, `command`, `context-menu`, `drawer`, `form`, `hover-card`, `input-otp`, `menubar`, `navigation-menu`, `pagination`, `sidebar` (15) | IC:164-216, IE27:188-243 | 🟨 | Em `unreachable.txt` | Baixa prioridade |
| Hooks utilitários U: `use-mobile`, `useAnalytics`, `useAsync`, `useClipboard`, `useCopyToClipboard`, `useDebounce`, `useEventListener`, `useFullscreen`, `useInfiniteScroll`, `useInterval`, `useLatest`, `useLocalStorage`, `useLongPress`, `useMediaQuery`, `useMount`, `useMounted`, `useNetworkState`, `useOffline`, `useOnScreen`, `usePerformance`, `useScrollPosition`, `useSpeechRecognition`, `useSpeechSynthesis`, `useThrottle`, `useTimeout`, `useToggle`, `useWindowSize`, `useSettings` (28) | IE22:296-319, IE27:438-561, IM22:108-128 | 🟨 | Em `unreachable.txt` ("NÃO USADO" desde IE22) | Apagar |
| Storybook "100+ / 214 stories" + Chromatic | IE27:24,366, IE09:258 | 🟨 | `find src -name '*.stories.tsx'` → 16; `chromatic.yml` com `continue-on-error`+`\|\| true` | — |

### Arquitetura de estado (Outros)
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Stores Zustand (17 existentes: `aiStore`…`userStore`) | IE27:814-838, IE09:90-97,283 | 🟨 (17) | Todos U; `zustand` importado só por arquivos U (17/0 alcançáveis) | Apagar ou adotar |
| Stores `offlineStore`, `queueStore`, `reportStore`, `searchStore` (4) | IE27:828-833 | ⚪ | Removidos `61ed4d47f` | — |
| Providers `AnalyticsProvider`, `AppProviders`, `ModalProvider`, `QueryProvider`, `ToastProvider` (5) | IE27:859-869 | 🟨 | U | Idem |
| Layouts `Auth/Dashboard/Error/Main/MinimalLayout` (5) | IE09:165-166 | 🟨 | U; layout vivo é `src/components/layout/MainLayout.tsx` (R) | Idem |
| Contexts `AnalyticsContext`, `CameraContext`, `SettingsContext`, `UserContext` (4) | IE27:842-856 | 🟨 | U | Idem |
| `src/config/*` (`api`, `env`, `features`, `ipWhitelist`, `locale`, `routes`, `supabase`, `theme`) (8) | IE27:873-886, IE09:153-154 | 🟨 | U (só `models_config.ts` R) | Idem |
| `src/constants/*` (14: animations…transitions) | IE09:158-161 | 🟨 | U (só `app.ts`, `chartColors.ts` R) | Idem |
| `src/middleware/*` (`errorHandler`, `logging`, `rateLimit`) (3) | IE27:890-900, IE09:170-171 | 🟨 | U | Idem |
| Types U: `clips`, `faceRecognition`, `widgets` (3); lib `errorTracking` (1) | IC:303-305, IE09:102-107, IE27:723 | 🟨 | U | Idem |

### Integrações externas
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| "IA: Integração com OpenAI, Anthropic" ✅ | IE09:111,285 | ❌ | `src/integrations/{openai,anthropic}` removidos `8c30c06d2`; `OPENAI_API_KEY` sem consumidor (06-INTEGRACOES.md:198-200); motor real = Lovable AI Gateway | Corrigir doc |
| Bitrix24 (sync colaboradores/CRM) | IC:378-382, IE22:463 | ⚪ | `bitrix24Integration.ts` removido `8c30c06d2`; `grep -ri bitrix src supabase` → 0 (06-INTEGRACOES.md:195) | Drift: `src/integrations/README.md:39` ainda promete |
| 19 pastas de integração (`openai`, `anthropic`, `aws`, `azure`, `gcp`, `firebase`, `mercadopago`, `stripe`, `discord`, `slack`, `whatsapp`, `email`, `sms`, `twitch`, `youtube`, `zoom`, `webrtc`, `google-calendar`, `microsoft-graph`) | IE09:111-116 | ⚪ | Removidas `8c30c06d2`/`70251ad0f`/`ba916c157` | — |

### Infra/Deploy
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| `fly.toml`, `railway.json`, `render.yaml`, `app.yaml`, `netlify.toml` | IE09:242-244 | 🟨 (5) | Existem na raiz; nenhum workflow publica nesses alvos (AGENTS.md §Serviços; `deploy-infra.md`) | Apagar alvos mortos |
| CI/CD pipeline | IC:460 | 🟨 | 43 workflows; `deploy.yml`/`cd.yml` só buildam (AGENTS.md) | Deploy real (Vercel Git já conectado — mas falhando, deploy-infra.md §1) |

### CI/CD (workflows listados em IE27:63-97 / IE09:182-190)
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| 9 workflows-fantasma `accessibility`, `bundle-size`, `chromatic`, `feature-flags`, `lighthouse`, `performance`, `semantic-release`, `size`, `visual-regression` | IE27:65-97 | 🟨 (9) | Cada um com 2 `continue-on-error: true` + 2 `\|\| true`; "9 workflows-fantasma de corpo idêntico" (09-VALIDACAO.md:101) | Apagar ou implementar |
| `cd`, `deploy` | IE27:70,77 | 🟨 (2) | Só build (AGENTS.md); `cd.yml` 2 coe + 2 `\|\|true` | — |
| Manuais sem alvo: `blue-green`, `canary-deploy`, `k8s-deploy`, `rollback`, `terraform`, `stress-test` | IE27:67-95 | 🟨 (6) | `on: workflow_dispatch` (stress-test também schedule) com `\|\| true` | — |
| Não-bloqueantes: `lint` (`lint.yml:35` coe), `test` (`test.yml:29` coe, `:59` `npm audit \|\| true`), `coverage`, `codeql` (3 coe), `dependency-audit`, `security-scan`, `preview`, `release` | IE27:72-91 | 🟨 (9; `ci.yml` fica ✅: só 2 passos visuais têm coe, `ci.yml:110,116`) | contagem `continue-on-error`/`\|\| true` por arquivo | Tornar bloqueantes os que importam |
| `e2e.yml` | IE27:79, IE09:186 | ⚪ | Removido hoje `361fbfba0` → `e2e-playwright.yml` | — |

### Testes
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| 40 testes de hooks `src/hooks/__tests__/*.test.ts` (17 "reais" + 22 "mock vazio" + use-toast) | IE22:320-370, IM22:256-260 | ⚪ (40) | Removidos `16a854de2` (2026-01-14); hoje `find src/hooks -name '*.test.*'` → 5 | — |
| 6 testes de componentes (`Header`, `Sidebar`, `VideoPlayer`, `RulesPanel`, `ZoneEditor`, `NotificationsPanel`) | IE22:236-245, IM22:262-271 | ⚪ (6) | Removidos `8d859ff62` | — |
| `tests/` E2E (12 de 15), integração (5), performance (5) | IE27:921-961 | ⚪ (22) | Removidos `642a944c1`/`16a854de2`; restam `tests/e2e/{accessibility,navigation,performance}.spec.ts` + 27 outros | — |
| "Cobertura de testes ~60%" | IC23:333 | 🟨 | NÃO VERIFICADO: `node_modules` ausente, nenhum teste rodado | Rodar `vitest --coverage` |

### Dados/Banco (demais tabelas do doc)
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| `user_preferences`, `rule_actions` | IM22:247,249 | ❌ | 0 em migrations e `types.ts` | (doc inventou ou nome antigo) |

### Dados/Banco — migrations listadas
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| `00001_consolidated_all_gaps.sql`, `00003_notification_config.sql`, `20251219_continuous_analysis.sql`, `20251219_clips.sql` | IC:359-364, IE22:489-498 | 🟨 (4) | Arquivos existem, mas `continuous_analysis_configs`, `analysis_sessions`, `rule_violations`, `notification_history`, `notification_templates`, `recording_sessions` não estão nas 169 tabelas de prod nem em `types.ts` ⇒ essas migrations (sem timestamp) não tiveram efeito integral | Decidir em `banco.md`: remover do repo ou recriar via migration nova |

### Edge/Backend
| Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|
| Status de build "conflitos de corsHeaders / erros de sintaxe" | IEP:529-532 | ⚪ | Doc histórico; compilação atual NÃO VERIFICADO (sem `node_modules`) | — |

### ⚪ Removidos conscientemente (código nunca usado, apagado nas limpezas de 2026) — contados 1 por nome

Soma dos ⚪ de arquivo = 367: grupos abaixo (69+32+27+24+64+47+7+3 = 273) + testes (40+6+22) + integrações (19+bitrix 1) + stores 4 + `SecurityProvider` 1 + `e2e.yml` 1.

| Grupo | Fonte | Nº | Commit(s) de remoção |
|---|---|---|---|
| `src/lib/*` (alertManager, anomalyDetection, apiError, arrayUtils, auditLogger, auditTrail, auth, backgroundSync, batch, biometricAuth, bundleOptimizer, cache, cacheStrategy, colorUtils, complianceChecker, compression, connectionPool, constants, contentSecurityPolicy, costMonitor, criticalCSS, csrf, deviceFingerprint, encryptedStorage, encryption, eventEmitter, formatters, grafana, healthCheck, imageOptimizer, incidentManager, indexedDB, intrusionDetection, jaeger, keyRotation, lazyModules, memoize, memoization, memoryManager, metrics, objectUtils, offline, opentelemetry, passwordPolicy, performance, performanceMonitoring, prometheus, pushManager, rateLimiter, renderOptimizer, requestDedup, resourceHints, retry, sanitize, secureSession, security, sessionManager, sla, statusPage, storage, stringUtils, telemetry, threatMonitor, throttle, tokenBlacklist, twoFactorAuth, validators, webVitals, xss) | IE27:693-771, IE22:403-426, IE09:133-140, CMT:31-63 | 69 | `8331ab268`, `306af750c`, `3ab008ced`, `00f7f4900`, `ba916c157`, `fc7a044ab` |
| `src/services/*` (35 do doc; 30 nomes distintos) — hoje só `src/services/README.md`, que ainda descreve "35 serviços" (drift) | IE27:774-810, IE09:81-88 | 32 | `928de7ac5`, `ab7401526` |
| `src/utils/*` (array…url, inclusive `crypto`/`uuid` do CMT) | IE27:647-689, IE09:142-149 | 27 | `ba916c157`, `00f7f4900`, `09102ea94` |
| `src/types/*` (camera, common, database, dto, enums, extended, forms, guards, http, navigation, notification(s), person, props, recording, responses, schemas, settings, socket, state, store, user, vehicle, zone) | IE27:595-643 | 24 | `fdd99def4`, `ba916c157`, `642a944c1` |
| Hooks genéricos/device/mídia/PWA (useAmbientLight, useBattery, useGamepad, useGeolocation, useVibration, useSpeech, useVoice, useWebGL, useWebWorker, useWebSocket, useWebRTCPeer, usePictureInPicture, useScreenShare, usePWA…, useDocumentTitle, useOnClickOutside, usePrevious, usePermission(s), useFeatureFlags, useIndexedDB(Sync), useSessionStorage…) + hooks de domínio sem tabela (useRecordingConfigs/Sessions, useStreamRecordings, usePPEConfigs, useRuleViolations, useMediaRecorder, useRecordings, useGlobalStreaming) | IE27:372-561, IC23:147-162, IE22:588-599 | 64 | `9be293d3a` (46), `306af750c`, `91ea35e0d`, `b47eb206b`, `61ed4d47f`, `70251ad0f`, `293261c81` |
| Componentes (A11yAnnouncer, AriaLive, ScreenReaderOnly, SEO, Meta-tags: OpenGraph/TwitterCard/StructuredData/JsonLd, CopyButton, CountUp, InfoTooltip, KeyValue, ProgressRing, PageWrapper, FilterDropdown, ThemeToggle*, MetricCard, SearchBar, Kanban, NetworkGraph, RecognitionDashboard, Changelog, FeedbackWidget, Skeleton, CardSkeleton + domínio com substituto: ClipGallery, AIAnalysisPanel, AnalyticsDashboard, ContinuousAnalysisPanel, CameraWithContinuousAnalysis, AnalysisHistoryTable, NotificationSecretsConfig, NotificationsPanel, PreferencesPanel, SoundSettingsPanel, FloorPlanMap, FaceEnrollment, LanguageSelector, + stories) | IE27:245-365, IE22:79-180, IEP:101-190, CMT:30-52 | 47 | `c171dbb33`, `af9c5dd4f`, `49449938c`, `87600b3dc`, `2e8588520` (*tema segue alternável em `SidebarFooter`/`Header`, R) |
| `ui/data-table`, `ui/date-picker`, `ui/resizable`; `config/sentry`, `config/sidebar-config`; `contexts/AlertContext`, `contexts/i18n` | IE27:209-225,884,846, IC:295 | 7 | `af9c5dd4f`, `61ed4d47f`, `daeb0ca71` |
| Raiz: `AppRoutes.tsx` (rotas migraram p/ `src/App.tsx`), `service-worker.ts`, `.lintstagedrc.json` | IC:69, IC:56, IE22:37 | 3 | `4b4d0a067`, `491c0c9b9`, `35b6e52d0` |

## Grep atual (2026-11-28): marcadores e funcionalidade incompleta em `src/` + `supabase/functions/` (sem testes/stories)

- `TODO|FIXME|HACK|XXX` → **0 ocorrências** (`rg -c … | wc -l` = 0). IM22:205-216 (12 TODOs) e os 25 markers
  do CMT estão resolvidos: arquivos ainda existentes (`models_config.ts`, `ipUtils.ts`, `ErrorBoundary.tsx`,
  `i18n/index.ts`, `logger.ts`, `useMLModels.ts`, `useRealtimeAlerts.ts`, `ThemeContext.tsx`) não têm mais
  marcador; os demais 17 arquivos do CMT foram apagados. CMT continua com todos os checkboxes `[ ]` (drift).
- `Math.random` → 20 ocorrências; 16 são IDs/jitter (benignas). Indicam dado inventado:
  `src/components/dashboard/EventSimulator.tsx:77,92` (U), `ZoneEditorSheet.tsx:82`/`zones/helpers.ts:86` (só cor).
- `mock|simulad|fake|stub|não implementado` que indicam **feature incompleta em código alcançável (R)**:

| Arquivo:linha | Rota | O que é |
|---|---|---|
| `src/hooks/useCameras.ts:5,49,125` / `src/hooks/useAlerts.ts:5,64,179` | /cameras, /alerts, /dashboard… | auto-seed de dados mock no banco |
| `src/components/VideoPlayer.tsx:32,116,126` + `EventTimeline.tsx:47,86` (via `CameraModal`) | /dashboard | vídeo e eventos simulados |
| `src/components/CameraMap.tsx:25` | /dashboard | coordenadas simuladas |
| `src/components/StatsCard.tsx:149-169` | /dashboard | sparkline fake |
| `src/components/behavior/useBehaviorAnalysis.ts:121,174,317-381` | /behavior-detection | se a IA falha, gera "Análise simulada" determinística com padrões/locais inventados |
| `src/components/journey/useJourneyData.ts:161-210` | /journey-reports | sem dados de jornada, fabrica entradas/saídas/pontualidade a partir do nome da pessoa |
| `src/pages/ProductivityDashboardPage.tsx:166-172` | /productivity | gráfico "atividade por hora" é curva determinística por `timeFilter`, não dado |
| `src/hooks/ppe/usePPELocalML.ts:44-90` | /ppe | EPI por classes COCO aleatórias |
| `supabase/functions/nvr-recording-download/index.ts:56,437-450` | /nvr-downloads | **não é gap** — upload resumable em blocos de 5 MiB: `CHUNK_SIZE = 5 * 1024 * 1024` (`:56`) e o laço `PATCH` com `Upload-Offset` (`:437-450`). A célula anterior dizia "planejado e não implementado"; conferido no código em 2026-12-14 |

  Em arquivos U (código morto, não afeta usuário): `RuleEditor.tsx:6,224` (mockCameras),
  `RuleEditorConstants.ts:11` (mockRules), `widgets/WidgetRenderer.tsx:64` ("Widget não implementado"),
  `widgets/PeopleCountWidget.tsx:13` (trend simulado), `dashboard/EventSimulator.tsx`/`DashboardControlsBar.tsx:57`.
  Legítimos (não são gap): `pages/dev/LivePreviewHarnessPage.tsx` (harness de teste), `testMode/DryRunReportCard.tsx`
  e `process-automation-rules/index.ts:294` (modo teste/dry-run por desenho).

### Verificação item a item desta tabela (2026-12-13) — todos fechados no código

- `useCameras.ts` / `useAlerts.ts` — **zero** ocorrência de `mock|seed|simulad|fake`: o auto-seed foi removido.
  As linhas que ele gravou continuam no banco e saem pela migration de
  `20261213141500_remove_registros_simulados.sql` (PR #599).
- `VideoPlayer.tsx` — **apagado**; `EventTimeline.tsx:60` documenta que o default `mockTimelineEvents` deixou de
  existir e a timeline só mostra `events` reais de `CameraModal.tsx:178`.
- `CameraMap.tsx:22-35` — a tabela de coordenadas inventadas por nome de local foi removida e documentada
  ("pino em lugar errado é pior que pino nenhum").
- `StatsCard.tsx:149-153` — `serieReal()` devolve `[]` sem série real; a senoide em cima do próprio valor não existe.
- `useBehaviorAnalysis.ts:154-160` — a "Análise simulada" do caminho de erro foi removida e documentada.
- `useJourneyData.ts` / `ProductivityDashboardPage.tsx` / `flowMetrics.ts` — números inventados substituídos por
  `null` com justificativa no próprio arquivo.
- `usePPELocalML.ts:8-30` — devolve `status: 'unknown', confidence: 0` para todo EPI: não adivinha mais por classe COCO.
- `nvr-recording-download/index.ts:56,388-445` — o upload em blocos de 5 MiB **está implementado** (`uploadChunks`,
  progresso gravado entre blocos); o `PENDENTE` desta tabela está obsoleto.

Regra para quem vier depois: antes de "consertar" um item desta tabela, confirme o estado em `origin/main` — a lista
descreve o código de 2026-11-28, não o de hoje.

## inventario/estado (gerado 2026-11-08)

- `rotas.json problemas[]` = 42, todos `rota_sem_menu` — mas o gerador só lê `bottomNavData.ts`: **34/42 estão
  no menu lateral** (`src/components/sidebar/config/categories.ts`). Órfãs de fato: `/cls-report`,
  `/dev/loading-states`, `/help`, `/playback`, `/playback/downloads(/history)` (só linkadas entre si), `/profile`,
  `/test-mode`. Falso-positivo do gerador `scripts/inventario/gerar-rotas.mjs`.
- `edges.json sem_chamador_no_repo` (17) é heurística por nome literal: ex. `mediamtx-proxy` aparece em
  `edge_callers.txt` com 0 chamadores, mas é invocada via constante `PROXY_FN` (`useMediaMTX.ts:80,93`).

## ✅ Implementados (compacto) — 233
Critério: arquivo existe e é alcançável (R) ou é config/asset existente; afirmações conferidas por grep. "Funciona em produção" só onde há linha de runtime citada.

### Arquivos/identificadores (194)

**Páginas** (20): AlertsPage (IC23:177) · AnalyticsPage (IC23:178) · HeatmapPage (IC:270) · NotificationSettingsPage (IC23:180) · PPEPage (IC23:181) · PeoplePage (IC23:171) · SecurityPage (IC23:173) · SettingsPage (IC23:172) · ZonesPage (IC23:170) · CamerasPage (IC23:174) · RecognitionLogsPage (IC23:179) · StreamSettingsPage (IC23:184) · AcessoNegado (IE27:590) · Auth (IC23:183) · DashboardV2 (IC23:175) · Index (IC23:185) · LicensePlatePage (IC23:187) · NotFound (IC23:190) · RecognitionAnalyticsPage (IC23:186) · ReportsPage (IC23:188)

**Componentes** (45): ErrorBoundary (CMT:42) · Header (IC23:295) · MultiCameraRecognition (IC23:299) · Sidebar (IC23:295) · ALPRDashboard (IC23:94) · AlertCard (IC23:297) · AlertFilters (IC:107) · AlertTrendsChart (IC:108) · AlertsByCameraChart (IC:109) · Breadcrumbs (IE22:155) · CameraCard (IC23:297) · ConfirmDialog (IC23:117) · Divider (IE22:177) · EmptyState (IC23:114) · ErrorState (IC23:114) · ExportMenu (IC:124) · FaceRecognitionOverlay (IC:125) · HeatmapVisualization (IC23:299) · HighlightText (IC:130) · LicensePlateRecognition (IC23:96) · LiveFaceRecognition (IC:133) · LoadingSpinner (IC23:114) · NotificationBell (IE22:165) · OnboardingTour (IC:138) · PageHeader (IC23:115) · PageSkeletons (IC:139) · PaginationControls (IC:140) · PersonCard (IC23:297) · ProtectedRoute (IE22:148) · RecognitionAnalytics (IC23:97) · ReportsPanel (IC:144) · RuleCard (IC:145) · SearchInput (IC:149) · SeverityBadge (IC23:116) · SkipLink (IE22:179) · StatusBadge (IC23:116) · StatusIndicator (IC23:116) · StreamConfigPanel (IC23:91) · StreamPlayer (IE09:65) · TimeAgo (IC23:117) · UserAvatar (IC23:118) · VideoStreamPlayer (IC23:296) · WebcamCapture (IC:160) · ZoneEditor (IC23:300) · ZoneOverlay (IC:162)

**Hooks** (17): useMLModels (CMT:47) · useRealtimeAlerts (CMT:49) · useContinuousAnalysis (IC23:128) · useFaceDetection (IC:233) · useNotifications (IC23:137) · usePlateDetections (IC23:138) · useVideoStream (IC23:132) · useZoneDetection (IC23:131) · useFaceRecognitionAlerts (IC23:143) · useHeatmap (IC23:141) · useImageAnalysis (IC:238) · useMapboxToken (IC:241) · useOnboardingTour (IC:245) · useOnlineStatus (IC23:159) · useRealtimeRecognition (IC23:152) · useRules (IC23:147) · useStreamFaceDetection (IC23:139)

**UI shadcn** (34): accordion (IC:168) · alert-dialog (IC:169) · alert (IC:170) · avatar (IC:172) · badge (IC:173) · button (IC:175) · calendar (IC:176) · card (IC:177) · checkbox (IC:180) · collapsible (IC:181) · dialog (IC:184) · dropdown-menu (IC:186) · input (IC:190) · label (IC:191) · popover (IC:195) · progress (IC:196) · radio-group (IC:197) · scroll-area (IC:199) · select (IC:200) · separator (IC:201) · sheet (IC:202) · skeleton (IC:204) · slider (IC:205) · sonner (IC:206) · switch (IC:207) · table (IC:208) · tabs (IC:209) · textarea (IC:210) · toast (IC:211) · toaster (IC:212) · toggle-group (IC:213) · toggle (IC:214) · tooltip (IC:215) · use-toast (IC:216)

**Libs** (9): ipUtils (CMT:29) · logger (CMT:46) · alertSounds (IC23:237) · analytics (IE09:101) · browserNotifications (IC23:238) · dateUtils (IC23:243) · exportUtils (IC23:240) · pdfGenerator (IC23:239) · utils (IC23:255)

**Types** (6): continuousAnalysis (IC23:267) · rules (IC23:270) · streaming (IC23:268) · surveillance (IC23:271) · themes (IE09:107) · zones (IC23:265)

**Contexts** (4): ThemeContext (CMT:72) · AuthContext (IC23:283) · NotificationContext (IE09:121) · ThemeProvider (IC23:282)

**Outros src** (2): models_config (CMT:21) · app (IE09:158)

**Edge** (1): edge:_shared/validation.ts (IC23:206)

**Supabase/migrations** (7): config.toml (IC23:50) · 00002_storage_buckets.sql (IC:360) · 20251219_facial_recognition.sql (IC:364) · 20251219_streaming_support.sql (IC:365) · 20251219_zones.sql (IC:366) · 20251220_ppe_heatmap_tables.sql (IE22:495) · seed.sql (IC23:51)

**Workflows** (6): auto-merge.yml (IE27:66) · ci.yml (IC23:16) · dependency-review.yml (IE27:76) · docker-security.yml (IE27:78) · security.yml (IE09:187) · stale.yml (IE09:190)

**.github** (5): FUNDING.yml (IE27:106) · dependabot.yml (IC23:20) · labeler.yml (IE27:112) · renovate.json (IE27:114) · semantic.yml (IE27:115)

**public/** (17): alert.mp3 (IEP:55) · apple-touch-icon.png (IE22:546) · favicon.ico (IC23:33) · manifest.json (IC23:34) · maskable-icon.png (IE22:547) · notification.mp3 (IEP:56) · success.mp3 (IEP:57) · sw.js (IE22:536) · warning.mp3 (IEP:58) · icon-128x128.png (IE22:540) · icon-144x144.png (IE22:541) · icon-152x152.png (IE22:542) · icon-192x192.png (IE22:543) · icon-384x384.png (IE22:544) · icon-512x512.png (IE22:545) · icon-72x72.png (IE22:538) · icon-96x96.png (IE22:539)

**docker/** (2): docker-compose.mediamtx.yml (IC23:25) · mediamtx.yml (IC23:26)

**tests/** (3): test:accessibility.spec.ts (IE27:927) · test:navigation.spec.ts (IE27:934) · test:performance.spec.ts (IE27:936)

**Raiz/config** (16): components.json (IC:83) · docker-compose.yml (IE09:242) · eslint.config.js (IC:84) · nginx.conf (IC23:27) · package-lock.json (IC:86) · package.json (IC:392) · postcss.config.js (IC:88) · tailwind.config (IC:89) · tsconfig.app.json (IC:90) · tsconfig.json (IC:91) · tsconfig.node.json (IC:92) · vite.config (IC:93) · vitest.config (IE09:238) · playwright.config (IE09:238) · prettier.config.js (IE09:237) · vercel.json (IE09:243)

### Tabelas/enums/secrets (19)
Tabelas c/ CREATE + RLS em migrations e uso em src/edge: `alerts` (26.879 linhas), `analysis_history` (40), `notification_configs` (2), `plate_detections` (100), `profiles` (1), `recognition_logs` (250), `registered_persons` (12), `registered_plates` (15), `rules` (8), `zone_events` (384), `zones` (32) — linhas de _FATOS_RUNTIME.md:26-61. Enums `alert_type`, `camera_status`, `rule_severity` (`20251219013704_…sql:5`; `types.ts`). Secrets de plataforma `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`, `SUPABASE_PUBLISHABLE_KEY` (injetados pelo Supabase; valor não verificado).

### Afirmações funcionais (20)
Zonas editor visual (ZonesPage R, zones=32) · Tema claro/escuro (`ThemeProvider` R; toggle em `SidebarFooter`/`Header`) · Acessibilidade skip-link/ARIA (`common/SkipLink` R, `layout/MainLayout.tsx:62` id=main-content, 104 `aria-label` em src/pages) · Analytics (AnalyticsPage R, analysis_history) · Heatmap (HeatmapPage R, calcula de zone_events) · ML TF.js/COCO/MoveNet (`useMLModels.ts:12,32` R; deps package.json:380-382) · Relatórios PDF (jspdf em 4 arquivos R) · Testes automatizados existem (180 `*.test.*` em src, 30 em tests/e2e — não executados) · SW registrado (`main.tsx:14-16`) · Lazy loading (79 `lazy(` em App.tsx) · Auth (Auth.tsx R, /auth) · Validação nas edges (`_shared/validation.ts` importado por 11 edges, `safeParse`) · console.log ~100 → 3 · `any` ~30 → 10 · React.memo 0 → 65 · RLS nas tabelas · husky (`.husky/{commit-msg,pre-commit,pre-push}`) · msw/cypress/playwright (`package.json:477,462,441`) · branding Lovable removido do index.html (`grep -i lovable index.html` → 0) · TODO/FIXME 12 → 0.
