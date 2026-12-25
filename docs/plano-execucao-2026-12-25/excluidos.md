# Apêndice: excluídos do plano

## Itens em aberto que ficam sem etapa

<!-- prettier-ignore-start -->

| ID | Item | Motivo |
| --- | --- | --- |
| N-039 | Consumidor de resolve-camera-url | já resolvido: `rtsp-preview/index.ts:97` e `stream-health-probe/index.ts:54` chamam a edge |
| N-076 | RulesPanel, RuleBuilder, RuleEngine | não se aplica mais: grep nos 3 nomes em src e no README de componentes: 0; UI viva é AutomationRulesManager |
| N-096 | AnalyticsDashboard, AIAnalysisPanel, BlacklistAlertBanner | removidos de propósito, com substituto |
| N-097 | CustomizableDashboard, NetworkGraph, Treemap, Sunburst | removidos de propósito, com substituto |
| N-115 | EventManager tipado dominio.fato | coberto por equivalente vivo |
| N-144 | Upload de avatar | já resolvido: `src/hooks/useAvatarUpload.ts:36-37` reassina a URL; `src/lib/avatarUrl.ts`; `admin-users/index.ts:106` assina em lote |
| N-163 | `.env`.production fora do git | não se aplica mais: .gitignore:26-28 declara rastreado de propósito; só `VITE_*`; `scripts/check-env-contract.mjs` exige o arquivo |
| N-164 | Docker sem root e serviços protegidos | já resolvido: Dockerfile:37 nginx-unprivileged; `docker-compose.yml:47,66` em 127.0.0.1 e :71 requirepass; .dockerignore cobre segredos |
| N-222 | Alvos de toque de 44 px | refinamento visual, tratado no `docs/auditoria-design/PLANO-150.md` (E144 e E147) |
| N-226 | Locale es-ES | política do dono é só PT-BR |
| N-227 | fr-FR, de-DE, zh-CN, ja-JP | política do dono é só PT-BR |
| N-243 | `JsonLd.tsx` e `StructuredData.tsx` | coberto por PageMeta |
| N-270 | SuspenseWrapper, codeSplitting, bundleAnalyzer | nunca existiram e há equivalente vivo |
| N-276 | Arquivos de desfazer migration | não se aplica mais: Substituído pelo bloco ROLLBACK obrigatório: `scripts/lint-migrations.mjs:138-152` (R7) |
| N-290 | Migrations dentro de transação | já resolvido: `scripts/lint-migrations.mjs:114-136` (R6) reprova arquivo novo sem BEGIN/COMMIT; 107 arquivos já seguem |
| N-306 | Dockerfile.dev, Dockerfile.prod, `docker-compose.test.yml`,… | só citado em plano antigo (V8); o Dockerfile único substitui os quatro arquivos |
| N-337 | dbHealthGuard | já resolvido: arquivo removido |
| N-344 | Hooks prepare-commit-msg, post-merge, post-checkout | o plano V8 não diz o que os três hooks fariam; commit-msg, pre-commit e pre-push cobrem os gates |
| N-364 | qa:gates ligado no CI | repetiria gates que o CI já roda; fica como comando manual citado no `AGENTS.md` |
| N-366 | Timer noturno 04:30 | serviço local fora do repositório; conferir na máquina com systemctl status repo-maintenance.service |
| N-368 | Testes de hooks mortos | não se aplica mais: 34 dos 35 hooks foram apagados; usePerformance está vivo |
| N-371 | Testes dos primitivos ui/ (shadcn) | são componentes de biblioteca, sem regra do VISÃO; o E2E e as telas já os exercitam. |
| N-376 | Teste da integração Supabase | arquivos gerados pelo Lovable; fora do domínio de prévia do Lovable o código só devolve localStorage. |
| N-377 | Type-tests e testes de utils | a conferência de tipos já é feita por type-check:strict, que é trava do CI. |
| N-378 | Testes de config, constants, layouts, middleware, providers | não se aplica mais: os alvos foram apagados; restou `models_config`, que tem teste |
| N-379 | Testes de stores | não se aplica mais: as 18 stores foram apagadas |
| N-380 | Testes de módulos inexistentes | não se aplica mais: módulos nunca voltaram |
| N-384 | Testes de performance (stress, render, memória) | sem problema medido que os peça; carga é a decisão D44 e tela lenta já é medida por `perfMetrics.ts`. |
| N-395 | QA manual e execuções versionadas | a auditoria visual de 25/12 e o PLANO-150 (ondas 1 e 9) já refazem essa conferência tela a tela. |
| N-427 | @tailwindcss/forms | os campos já têm estilo próprio em components/ui; o pacote mudaria o visual sem ganho. |
| N-428 | try/catch em 5 hooks | não se aplica mais: 4 dos 5 hooks foram apagados e use-toast não faz chamada externa |
| N-437 | Canonical e robots de sistema privado | já resolvido: noindex ligado e domínio morto removido |
| DIV-07 | migrate-helper dito removido mas presente | resolvido na PR #275 |
| OBS-10-02 | migrate-helper no repositório | resolvido |
| OBS-10-03 | Cofre de credenciais nunca grava | resolvido na PR #270 |
| OBS-10-06 | Motor de regras sem gatilho | resolvido |
| OBS-10-07 | Cabeçalhos de segurança fora do ar | resolvido |
| OBS-12-02 | PR do Dependabot sempre vermelha | resolvido |
| OBS-12-03 | Site de produção não abria | resolvido na PR #279 |
| OBS-13-03 | Policies e triggers de EPI duplicados em produção | decisão registrada, sem efeito para o usuário |
| OBS-14-02 | PRs que esperavam aprovação (#457, #599, #607, #609, #615, #619) | resolvido |
| OBS-15-01 | Órfãos A: zoneGeometry e EventSimulator | resolvido |
| OBS-C-01 | Itens abertos do lote C sem linha própria | sem ação própria |

<!-- prettier-ignore-end -->

## Concluídos na auditoria

185 linhas já estavam ✅ em `10-PLANEJADO-VS-IMPLEMENTADO.md`, com a prova lá. Motivo único: planejado e entregue.

- **4.1 Câmeras:** N-003 Detector de movimento; N-004 Cadastro de NVR passa pelo cofre; N-006 Rota /cameras/:id (detalhe da câmera); N-007 CRUD de câmeras e alertas "100%, sem mock" —…; N-008 "Pessoas detectadas em tempo real"; N-009 CameraModal / VideoStreamPlayer / EventTimeline…; N-010 Mapa de câmeras (CameraMap, useMap); N-014 Cofre `audit/migrate_batch` acham senhas embutidas; N-015 Browser nunca recebe `cameras.stream_url`; N-016 StreamSettingsPage salva URL pelo cofre; N-017 Senha PTZ só via cofre; N-018 CameraSettings / detalhe da câmera; N-022 Proxy OSD / configuração do equipamento.
- **4.2 Streaming/MediaMTX:** N-027 Player WebRTC/WHEP de baixa latência (+…; N-029 Picture-in-Picture; N-032 MJPEG; N-035 Qualidade Ultra 4K; N-036 Coluna `cameras.stream_type`; N-037 Snapshot persistido (imageUrl/thumbnailUrl); N-038 Métricas de player (stalls, startup, rebuffer).
- **4.3 Alertas:** N-043 Presets de som "Discreto, Padrão, Urgente"; N-044 Painel de notificações com histórico e filtros…; N-045 Volume global dos alertas sonoros; N-046 Som critical.mp3; N-047 useRealtimeAlerts({severity}) devolvendo…; N-048 Alertas lidos/tratados (99,97% nunca lidos).
- **4.4 Notificações:** N-050 Canal SMS; N-051 Web Push (assinatura + VAPID + envio do…; N-057 Centrais de monitoramento (SIA/Contact ID,….
- **4.5 Facial/Biometria:** N-059 Reconhecimento em tempo real contra o cadastro…; N-063 Hook useFaceRecognition (realtime + blacklist).
- **4.6 ALPR:** N-067 Timeline visual de detecções/gravações (zoom,…; N-070 Confiança da leitura.
- **4.8 Zonas:** N-074 Alertas de permanência/contagem por zona…; N-075 Sessões de permanência (`dwell_sessions`).
- **4.9 Regras/Automação:** N-077 Motor de regras executando sobre eventos…; N-078 Ações record, lockdown, dispatch; N-079 RuleEditor; N-080 Escalonamento automático de alerta de regra; N-081 Modo Teste / promote-test-executions /…; N-082 Esquemas de alarme e libs lib/alarms,…; N-442 Avaliação de regra de zona no cliente….
- **4.10 Gravações/Evidências:** N-083 Gravações locais offline; N-084 Link de compartilhamento efemero + marca d'agua; N-088 Retenção configurável por câmera…; N-089 Rotina de retenção agendada…; N-092 Cadeia evidence-custody → evidence-seal →…; N-094 Snapshot com bounding box salvo no evento.
- **4.11 Analytics/Relatórios:** N-098 Catálogo de widgets do dashboard…; N-099 Personalização do dashboard (ligar/desligar e…; N-100 KPI "Tempo de Resposta" (média de ack); N-101 Comparação entre períodos (AnalyticsComparison); N-102 Estatísticas em tempo real (RealTimeStats); N-103 Export XLSX / PDF / JSON do Analytics; N-106 Dashboard "visão geral" e StatsCard; N-107 Analytics /analytics sem dado inventado; N-110 Fluxo de colaboradores e relatórios de jornada.
- **4.12 IA/ML:** N-113b Pipeline de visão ligado à tela: órbita 206–214…; N-113 Warmup declarado com estado na UI; N-114 Overlay com hold + idade visível; N-123 Análise comportamental sem persistir dado…; N-124 Avaliação de detecções /evaluation, thresholds….
- **4.13 Auth/RBAC/Multi-tenant/Segurança:** N-125 Remover migrate-helper (o doc dá ✅ "Concluída"); N-126 Magic Link; N-128 usePermissions().can('delete','cameras'); N-131 Cookies HttpOnly; N-134 `event_alerts` com policy de dono; N-135 XSS no popup do mapa; N-136 XSS / injeção de fórmula no export HTML/CSV; N-139 Nenhuma credencial em doc versionado; N-140 CORS com allowlist incluindo produção ("nunca "); N-141 Headers X-Frame-Options, nosniff, HSTS, X-XSS,…; N-142 Relatórios de CSP chegando ao projeto oficial; N-157 Timeout de sess?o por inatividade; N-159 "Todas as edges requerem autenticação" — 6…; N-167 Rotas de dev (/cls-report, /dev/loading-states)….
- **4.14 LGPD:** N-170 Consentimento explícito para coleta (biometria); N-171 Exportação dos dados do titular (portabilidade); N-173 Exclusão de conta ponta a ponta…; N-174 Esquecimento de mídia (forget-user-media).
- **4.15 API/SDK/Webhooks:** N-176 POST/PATCH/DELETE /cameras; N-177 GET/DELETE /alerts/:id; N-178 /people CRUD; N-179 /zones GET/POST; N-180 /recognition/identify, /recognition/compare; N-182 Autenticação por API Key para integradores; N-185 Webhooks de saída: cadastro + eventos…; N-186 Assinatura HMAC X-Visao-Signature nos webhooks; N-187 Retry de webhook (5 tentativas: 1m/5m/15m/1h); N-188 POST /webhooks/test e webhookService.getLogs; N-189 POST /v1/trigger-alert (v1.1); N-190 WebSocket nativo wss://api.visao.app/ws (auth,…; N-191 Presence (usuarios online); N-193 GET /v1/cameras com filtro type; N-194 GET /v1/clips/:id/url (URL assinada); N-195 GET /v1/alerts com filtro acknowledged; N-196 Acknowledge idempotente; N-197 API pública v1 usada (telemetria…; N-198 SDK TypeScript gerado…; N-199 GET /alerts com `start_date/end_date`; N-200 /recordings listar/baixar/apagar; N-201 /analytics/dashboard,alerts,recognition; N-202 Envelope {data, meta, error{code, message,…; N-203 Canal webhook genérico em alertas; N-204 Canais realtime zones:{id} e system; N-205 Import/Export de configuração (settings-backup….
- **4.16 Integrações externas:** N-207 IA via OpenAI/Anthropic (`OPENAI_API_KEY`).
- **4.17 Mobile/PWA/Offline:** N-215 Prompt de instalação PWA (beforeinstallprompt); N-216 public/og-image.png e twitter-image.png…; N-217 Atalhos e screenshots do manifest; N-218 apple-touch-icon; N-219 maskable-icon.png; N-220 Fila de requisições offline; N-223 Imagens loading="lazy"; N-224 Service worker com versão de cache.
- **4.18 i18n:** N-228 Motor i18next (`src/i18n/index.ts`, detector,…; N-229 Política "só PT-BR, sem src/i18n e sem….
- **4.19 Acessibilidade:** N-230 `<A11yAnnouncer />`; N-231 `ScreenReaderOnly.tsx`; N-232 Modo daltônico (color-blind); N-235 Componentes/utilitários a11y: FocusTrap,…; N-236 Respeitar prefers-contrast: high; N-237 Contexto de acessibilidade (`accessibility.tsx`); N-238 aria-label em SettingsPage,….
- **4.20 UX/Componentes:** N-239 Componentes de catálogos/guias inexistentes:…; N-241 CommandPalette (Cmd+K); N-242 FeedbackWidget; N-244 DashboardFooter (status do sistema); N-245 Hooks documentados inexistentes:…; N-248 Busca global no header (debounce 300 ms, setas,…; N-249 Layouts AuthLayout, DashboardLayout,…; N-250 Providers (AppProviders, QueryProvider,…; N-251 Contextos UserContext, SettingsContext,…; N-252 Estado global em Zustand (17-18 stores:…; N-253 Constantes em src/constants/ (routes, api,…; N-254 Configuração em src/config/ (index, api, env,…; N-256 Hooks utilitários que existem mas são código…; N-257 Sistema de filtros: persistência por usuário…; N-258 Estados de carregamento: cadeia…; N-260 Menu aponta para rotas canônicas; N-261 components/monitor-groups/.
- **4.21 Performance:** N-262 Virtualização de listas longas…; N-265 Cache em memória LRU; N-266 API de cache…; N-268 Memoização / React Query em useCameras.
- **4.22 Dados/Banco:** N-274 Buckets camera-snapshots, camera-clips,…; N-281 Ambiente reconstruível: profiles,…; N-283 Migrations de correção de 2026-11 aplicadas:…; N-284 Cron jobs vivos versionados (18 sem declaração:…; N-289 Índice alerts(`camera_id`, `created_at`); N-443 Tabelas assinadas pelo Realtime fora da…; N-444 15 tabelas da publicacao `supabase_realtime` que…; N-445 8 indices e 1 policy de producao sem declaracao…; N-446 `user_id` de cameras, alerts e rules versionado…; N-447 `app_feedback` aplicada em produção (widget de…; N-448 Sugestão de condições por tipo de zona no…; N-449 `handle_new_user()` versionado e religado ao…; N-450 Autoteste do livro de admissao deixa de…; N-451 7 policies de RLS que existiam em producao e….
- **4.23 Edge/Backend:** N-294 Edges analyze-frame e process-alert; N-295 `deno.json` e `README.md` por função (8 + 8).
- **4.24 Infra/Deploy:** N-304 AWS S3+CloudFront, Google Cloud Run, Azure…; N-312 `nginx.conf` da raiz (gzip, headers, /api, /ws,….
- **4.25 Observabilidade:** N-335 Endpoint /health (+ /health/live,….
- **4.26 CI/CD:** N-340 npm run lighthouse; N-346 Matriz Node 18/20 × ubuntu/macos; N-355 Configuração única do Prettier.
- **4.27 Testes:** N-373 Testes de libs alcançáveis:…; N-393 E2E de rotas autenticadas no CI (runtime de…; N-396 Regressao de CLS no CI (test:cls-regression).
- **4.28 Agente/Workers:** N-408 Instrução de Docker do agente lendo o projeto….
- **4.29 Documentação:** N-409 Variável `VITE_SUPABASE_ANON_KEY` no guia de…; N-412 import { Database } from '@/types/supabase'; N-417 URL do repositório; N-418 README com badges e versões reais; N-419 Links entre docs.
- **4.30 Outros:** N-420 Camada de services (src/services/); N-421 Utilitários src/utils/; N-422 Libs genéricas de src/lib/; N-423 Tipos documentados em src/types/; N-424 Pastas src/styles, src/assets, src/routes,…; N-425 `sampleData.ts`, `testData.ts`; N-436 description do `package.json`; N-438 POST /v1/recognition/identify e POST…; N-440 Grupos de monitoramento ligados na tela de….
