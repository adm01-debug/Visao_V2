# Matriz de rastreabilidade

343 itens em aberto ou com ação concreta: 266 linhas da tabela da auditoria e 77 derivados das outras seções e dos documentos 11 a 16. Estado conferido em 25/12/2026 na `main` `0c13374`: ❌ não feito, 🟨 parcial, ✅ resolvido depois da auditoria, ⬛ abandonado, ⚠️ só dá para medir fora do repositório.

<!-- prettier-ignore-start -->

| ID | Item | Estado | Etapas ou destino |
| --- | --- | --- | --- |
| N-001 | Câmera USB/webcam como fonte | ❌ | E026 |
| N-002 | CameraThumbnail | ✅ | E072 |
| N-005 | Cadastro de usuários no NVR remoto | ❌ | D38 (E197) |
| N-011 | CameraGrid / EnhancedCameraGrid | 🟨 | E072 |
| N-012 | Câmera RTSP real ponta a ponta | 🟨 | E011, E144, E150 · D05 |
| N-013 | Cofre grava credencial ao cadastrar | 🟨 | E150 |
| N-019 | PTZ com equipamento real | ⚠️ | E150 |
| N-020 | ONVIF I/O, autodiscover e firmware | ⚠️ | E150 |
| N-021 | Alarmes nativos ONVIF (PullPoint) | 🟨 | E149, E150 |
| N-023 | NVRs /nvrs | ⚠️ | E107, E151 |
| N-024 | Visualizações favoritas | ⚠️ | E107 |
| N-025 | Agendamentos, timelapse e máscaras | 🟨 | E069, E107, E149 · D23 |
| N-026 | Dispositivos por registro | ⚠️ | E107 |
| N-028 | Áudio bidirecional | ❌ | D38 (E197) |
| N-030 | Mosaico 5x5, 6x6 e personalizado | 🟨 | D38 (E197) |
| N-031 | `VITE_MEDIAMTX_URL` legada | ❌ | E126 |
| N-033 | Servidor MediaMTX em produção | ❌ | E138, E140, E141, E142 · D05 |
| N-034 | RTMP ingest e ingest-auth | 🟨 | E020, E139, E141 |
| N-039 | Consumidor de resolve-camera-url | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-040 | Saúde de stream, banda e stream-settings | 🟨 | E009, E145 |
| N-041 | Reinício de RTSP | ❌ | E009, E146 |
| N-042 | Preview RTSP efêmero | ❌ | E020, E143 |
| N-049 | Tratamento de alertas de evento | ⚠️ | E107 |
| N-052 | Comandos do bot do Telegram | 🟨 | E057, E059 · D12 |
| N-053 | Aviso de alerta sai do sistema | 🟨 | E008, E053, E054, E055, E059 · D12 |
| N-054 | Cooldown e janela de horário | 🟨 | E012, E054 |
| N-055 | Telegram: página, bot e envio | 🟨 | E055, E056, E059 · D12 |
| N-056 | Templates de e-mail no Resend | 🟨 | E058, E059 · D12 |
| N-058 | Notificações de incidente e despachos | 🟨 | E058, E060 |
| N-060 | Encodings faciais criptografados | ❌ | E026 · D22 |
| N-061 | generate-face-encoding 128D | 🟨 | E155 · D04 |
| N-062 | Configuração de reconhecimento | 🟨 | E012, E156 |
| N-064 | Foto de pessoa em person-photos | 🟨 | E132 |
| N-065 | Reconhecimento e busca de faces | 🟨 | E155 · D04 |
| N-066 | InsightFace via Replicate | 🟨 | E023 · D04 |
| N-068 | ALPR com Tesseract | ❌ | E026 |
| N-069 | Leitura de placas | 🟨 | E056, E136 |
| N-071 | Capacete por classe adequada | 🟨 | E158 · D18 |
| N-072 | Detecção dos 6 EPIs | 🟨 | E010, E158 · D18 |
| N-073 | Configuração de EPI | 🟨 | E010 |
| N-076 | RulesPanel, RuleBuilder, RuleEngine | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-085 | Gravações e clipes persistidos | 🟨 | E053, E151 |
| N-086 | Gravação contínua 24/7 | 🟨 | E138, E159 · D17 |
| N-087 | Gravação por evento e agendada | 🟨 | E053, E151 |
| N-090 | Tiering hot, warm e cold | ⚠️ | D17 (E197) |
| N-091 | Download e conversão do NVR | 🟨 | E151 |
| N-093 | Procedência da leitura no atestado | 🟨 | E163, E164 |
| N-095 | Conferência de atestado | ⚠️ | E107 |
| N-096 | AnalyticsDashboard, AIAnalysisPanel, BlacklistAlertBanner | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-097 | CustomizableDashboard, NetworkGraph, Treemap, Sunburst | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-104 | Métricas de reconhecimento | 🟨 | E165 |
| N-105 | Relatórios diário e mensal agendados | 🟨 | E021, E061, E062 |
| N-108 | Produtividade e Metas | 🟨 | E013, E014, E123 · D07 |
| N-109 | Mapa de calor | 🟨 | E016, E066 |
| N-111 | Inferência em Web Worker | ❌ | E152 |
| N-112 | faceExpressionNet e ageGenderNet | ❌ | E178 |
| N-115 | EventManager tipado dominio.fato | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-116 | Estado de desaparecimento em 3 fases, janela de 30 min | ❌ | D40 (E197) |
| N-117 | Presença correlacionada a sumiço de objeto | ❌ | D40 (E197) |
| N-118 | Análise de imagem por provedor do dono | 🟨 | E005, E047, E178 · D19 |
| N-119 | face-api com modelos servidos pelo próprio site | 🟨 | E154, E178 · D24 |
| N-120 | Metas de FPS, precisão e latência | ⚠️ | E152, E178 |
| N-121 | Simulação de detecção com F1 de 100% | ❌ | E152, E177 |
| N-122 | FrameBus, contrato VisionProcessor, duas cadências | 🟨 | E157 · D25 |
| N-127 | Login com GitHub | ❌ | E188 |
| N-129 | Senha forte também no servidor | 🟨 | E041, E042 · D14 |
| N-130 | 2FA com códigos de recuperação | ❌ | E028 |
| N-132 | Bibliotecas de segurança prometidas nos READMEs | 🟨 | E188 |
| N-133 | Lista de IPs autorizados (painel, hook, log) | 🟨 | E085 |
| N-137 | Varredura OWASP com ZAP | ❌ | E188 |
| N-138 | Repositório privado | ⚠️ | D43 (E197) |
| N-143 | CSP sem unsafe-inline | ✅ | E032 (resolvido por terceiros, provado) |
| N-144 | Upload de avatar | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-145 | Confirmação automática de e-mail | ⚠️ | E041, E042 · D14 |
| N-146 | Entrar com Google | ❌ | E048, E049 · D08 |
| N-147 | Validade da sessão (JWT e refresh) | ⚠️ | E041, E042, E188 · D14 |
| N-148 | Assinatura do token conferida nas edges | 🟨 | E033 |
| N-149 | Limite de requisições | 🟨 | E022, E035, E036, E041 |
| N-150 | Sanitização de entrada | 🟨 | E188 |
| N-151 | Validação de entrada nas edges | 🟨 | E100, E101 |
| N-152 | Logs sem dado pessoal | 🟨 | E039 |
| N-153 | Chave PGP para avisar falha | ❌ | E188 · D27 |
| N-154 | Aviso de mudança de papel e login incomum | 🟨 | E030, E031 |
| N-155 | Criptografia em repouso descrita como pronta | 🟨 | E188 |
| N-156 | Troca do token de gestão e das chaves antigas | ⚠️ | E046 |
| N-158 | Separação de dados por empresa | ❌ | E122 · D28 |
| N-160 | Edges de IA e aviso exigem usuário | 🟨 | E033, E034, E037 |
| N-161 | Middleware de IP, sessão e log no navegador | 🟨 | E085 |
| N-162 | IP real do cliente | ❌ | E085 |
| N-163 | `.env`.production fora do git | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-164 | Docker sem root e serviços protegidos | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-165 | 2FA obrigatório para administrador | ❌ | E028, E029 · D26 |
| N-166 | Permissões finas (capabilities) | 🟨 | E038 |
| N-168 | `k8s/secrets.yaml` versionado | ❌ | E086 (mesmo assunto de N-311) |
| N-169 | Calendário de revisões de segurança | ❌ | E188 |
| N-172 | Biometria a serviço externo não declarado | 🟨 | E047 · D19 |
| N-175 | Base URL api.visao.app | ❌ | E176 |
| N-181 | Convenção REST /api/resource com PUT | ❌ | E176 |
| N-183 | Pacote npm @visao/sdk | ❌ | D39 (E197) |
| N-184 | SDK: auth.signIn, alerts.onNew, `recognition.*`, realtime | 🟨 | E176 |
| N-192 | Sistema de plugins | ❌ | D39 (E197) |
| N-206 | 24 integrações anunciadas | ❌ | E176 · D37 |
| N-208 | Twilio e SendGrid | ❌ | E176 · D37 |
| N-209 | Slack, Discord, IFTTT, Zapier, Make, PagerDuty, Jira | ❌ | E176 · D37 |
| N-210 | MQTT, InfluxDB, centrais MQTT, nuvem S3/Azure | ❌ | D37 (E197) |
| N-211 | Integração com controle de acesso (InControl) | ❌ | D37 (E197) |
| N-212 | Mapbox | 🟨 | E015, E176 |
| N-213 | Modo offline PWA | ❌ | E026 |
| N-214 | Background Sync | ❌ | E026 |
| N-221 | Gestos useSwipe e usePullToRefresh | ✅ | E026, E076 |
| N-222 | Alvos de toque de 44 px | 🟨 | excluído, ver excluidos.md |
| N-225 | Interface traduzida | ✅ | E173 |
| N-226 | Locale es-ES | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-227 | fr-FR, de-DE, zh-CN, ja-JP | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-233 | WCAG 2.1 A/AA e axe como barreira | 🟨 | E090, E114 |
| N-234 | Contraste 7:1, 4,5:1 e 3:1 | ⚠️ | E090 |
| N-240 | Componentes dados como entregues nos relatórios | ❌ | E191 |
| N-243 | `JsonLd.tsx` e `StructuredData.tsx` | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-246 | AlertContext | ✅ | E174 |
| N-247 | Componentes nunca renderizados | ✅ | E072, E074, E076 |
| N-255 | Feature flags em runtime | ✅ | E084 |
| N-259 | Refatoração de arquivos grandes | ✅ | E072 |
| N-263 | Orçamento de bundle | ❌ | E091, E092, E192 · D13 |
| N-264 | Nenhum componente acima de 10/15/20 KB | ❌ | E185, E186, E187 · D03 |
| N-267 | React.memo nos cards de lista | ✅ | E171 |
| N-269 | Imagens srcSet e WebP | ❌ | D13 (E197) |
| N-270 | SuspenseWrapper, codeSplitting, bundleAnalyzer | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-271 | Configuração do React Query | ✅ | E192 |
| N-272 | Metas Lighthouse, TTI, FCP | 🟨 | E092, E192 · D13 |
| N-273 | Documentos citam tabelas que não existem | ❌ | E175 |
| N-275 | Tabelas planejadas e nunca usadas | ❌ | E096 |
| N-276 | Arquivos de desfazer migration | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-277 | Particionamento de placas e reconhecimento | ❌ | E120, E121, E199 · D09 |
| N-278 | Backup e recuperação de desastre | ❌ | E108, E109 · D20 |
| N-279 | Encerrar o plano de migração da Lovable | ❌ | E193 · D31 |
| N-280 | Histórico de migrations reconciliado | ❌ | E093, E094, E095 |
| N-282 | Rotinas do banco entregando nas edges | ⬛ | E004 |
| N-285 | Dados reais de negócio | ⚠️ | E011, E144, E150 (mesmo assunto de N-012) |
| N-286 | Buckets em uso | ✅ | E017 |
| N-287 | Extensões de busca declaradas | ❌ | E096 |
| N-288 | Dados de exemplo (seeds) | ❌ | E097 |
| N-290 | Migrations dentro de transação | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-291 | Tipos fiéis ao banco | 🟨 | E089 |
| N-292 | Avisos do Supabase zerados | ⬛ | E110 |
| N-293 | Backup automático do plano pago | ⬛ | E108 · D20 |
| N-296 | Helpers compartilhados das edges | ✅ | E033 |
| N-297 | Publicação das edges | 🟨 | E002, E098, E103 · D30 |
| N-298 | Edge fleet-health | ❌ | E085 · D29 |
| N-299 | Edge resolve-media-url | ❌ | E022, E077 |
| N-300 | Registros de erro das edges | ⚠️ | E004, E199 |
| N-301 | `config.toml` declara as edges | ✅ | E102 |
| N-302 | Deploy funcionando (Vercel) | 🟨 | E006, E007, E199 · D06 |
| N-303 | Ambientes dev/staging/prod com domínios visao.app | ✅ | E180, E181 |
| N-305 | Volumes /app/recordings, /app/logs, /app/models | ✅ | E180 |
| N-306 | Dockerfile.dev, Dockerfile.prod, `docker-compose.test.yml`,… | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-307 | Deploy automático por GitHub Actions | ❌ | E116 |
| N-308 | Alvos de deploy alternativos | ❌ | E086 · D02 |
| N-309 | docker:run e docker:push | ❌ | E126 · D02 |
| N-310 | docker-compose dev e prod | ❌ | E126 · D02 |
| N-311 | Kubernetes | ❌ | E086 · D02 |
| N-313 | nx, turbo, pnpm-workspace, Renovate em dobro | ❌ | E083 |
| N-314 | Versão de Node unificada | ✅ | E007, E180 |
| N-315 | Sentry | ❌ | E084 · D32 |
| N-316 | APM e tracing (Datadog, OpenTelemetry, Better Stack, Vercel Analytics) | ❌ | E189 |
| N-317 | Alertas de CPU, RAM, disco e taxa de erro | ❌ | E189 |
| N-318 | Pasta e modelo de post-mortem | ❌ | E179 |
| N-319 | Métrica por estágio (primeiro resultado × total) | ❌ | E166 |
| N-320 | Detecção de travamento e queda de sessão | ❌ | E162 |
| N-321 | Logs centralizados | ❌ | E189 |
| N-322 | Prometheus, Grafana, Alertmanager e uptime provisionados | ❌ | E070 · D01 |
| N-323 | Rotas e inibição do Alertmanager | 🟨 | E129 · D01 |
| N-324 | Job de scrape visao-metrics | ❌ | E129 |
| N-325 | `runbook_url` dos alertas | ❌ | E129 |
| N-326 | SLO e runbooks medem o site de produção | 🟨 | E127 · D06 |
| N-327 | Silences do Alertmanager na tela /operations | ❌ | E025 · D01 |
| N-328 | Runbooks de tiering e Glacier executáveis | ❌ | E179 |
| N-329 | Watchdog do cofre avisa no Telegram | 🟨 | E008, E053, E054, E055, E059, E056 (mesmo assunto de N-053, N-055) |
| N-330 | SLOs de produto medidos | ❌ | E133, E166 |
| N-331 | Web Vitals com telemetria de campo | ✅ | E065 |
| N-332 | Logs JSON com retenção de 30 dias | ⚠️ | E189 |
| N-333 | Analytics de produto | ❌ | E084 |
| N-334 | errorTracking, useAnalytics, AnalyticsProvider | ✅ | E084 |
| N-336 | metrics-prometheus com a versão real | ❌ | D01 (E197) |
| N-337 | dbHealthGuard | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-338 | FPS, latência e consumo por câmera | ❌ | E153 |
| N-339 | CD falha quando o build falha | ❌ | E116 |
| N-341 | Validação do título da PR | ❌ | E169 · D21 |
| N-342 | Comandos npm documentados que não existem | ✅ | E181 |
| N-343 | Regras estritas de lint e TypeScript | ❌ | E172 |
| N-344 | Hooks prepare-commit-msg, post-merge, post-checkout | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-345 | Proteção da main descrita como é | ✅ | E181 |
| N-347 | Processo de release e versão | ❌ | E169 · D21 |
| N-348 | Template de issue Documentation | ✅ | E181 |
| N-349 | Secrets do GitHub documentados | ✅ | E181 |
| N-350 | ESLint como trava | ❌ | E117, E130 · D15 |
| N-351 | Workflows que só fingem | 🟨 | E045, E114, E116 |
| N-352 | Workflows reais com passos que não bloqueiam | ❌ | E045, E115, E130 · D15 |
| N-353 | npm audit bloqueando high+ | ❌ | E045, E130 · D15 |
| N-354 | Scripts npm quebrados | ❌ | E078 |
| N-356 | Gates de layout estritos | ❌ | E118 |
| N-357 | Gates do pre-push conforme o doc | ✅ | E181 |
| N-358 | Guardrails de banco protegem o merge | ❌ | E124, E125, E198 · D10 |
| N-359 | Trava de deploy por SLO | ❌ | E128 · D01 |
| N-360 | Dead code estrito no semanal | ✅ | E181 |
| N-361 | Notificação de CI no Slack | ✅ | E181 |
| N-362 | Verificações da fase 3 da migração | ✅ | E118 |
| N-363 | TypeScript estrito em 100% | ✅ | E172 |
| N-364 | qa:gates ligado no CI | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-365 | Scripts sem chamador | ❌ | E078, E177 |
| N-366 | Timer noturno 04:30 | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-367 | Testes de hooks vivos | 🟨 | E009, E010, E052, E134, E135, E155 |
| N-368 | Testes de hooks mortos | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-369 | Testes de componentes vivos | ✅ | E043, E134 |
| N-370 | Testes de componentes mortos | ✅ | E072, E074, E076 (mesmo assunto de N-247) |
| N-371 | Testes dos primitivos ui/ (shadcn) | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-372 | Testes de páginas | 🟨 | E008, E009, E168 |
| N-374 | Testes das edges | 🟨 | E067, E068, E137 |
| N-375 | Testes de contextos | ✅ | E043 |
| N-376 | Teste da integração Supabase | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-377 | Type-tests e testes de utils | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-378 | Testes de config, constants, layouts, middleware, providers | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-379 | Testes de stores | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-380 | Testes de módulos inexistentes | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-381 | Fixtures e cobertura do Cypress | ❌ | E182 |
| N-382 | E2E de análise de reconhecimento e stream | ❌ | E167, E168 |
| N-383 | Suíte de integração com banco descartável | ❌ | E099, E125 |
| N-384 | Testes de performance (stress, render, memória) | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-385 | Cobertura mínima | ✅ | E112, E183 |
| N-386 | Stories do Storybook | ❌ | E087 · D16 |
| N-387 | Temas, decorator e play functions do Storybook | ❌ | E087 · D16 |
| N-388 | `UPDATE_VISUAL_BASELINES`=1 | ❌ | E183 |
| N-389 | MSW | ❌ | E080, E183 |
| N-390 | Extras do teste de carga | ❌ | E183 |
| N-391 | Cypress E2E | 🟨 | E167, E168, E182 |
| N-392 | E2E funcional por página | 🟨 | E167, E168 |
| N-394 | Regressão visual com imagens de referência | 🟨 | D41 (E197) |
| N-395 | QA manual e execuções versionadas | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-397 | Atributo data-dynamic nos widgets | ❌ | D41 (E197) |
| N-398 | Teste de RBAC real | ✅ | E044 |
| N-399 | Testes que cobrem código morto | ✅ | E081 |
| N-400 | Teste de carga k6 | 🟨 | D44 (E197) |
| N-401 | Painel /coverage em produção | ✅ | E079 |
| N-402 | `vitest.setup.ts` em uso | ❌ | E111 |
| N-403 | Qualidade das suítes | ✅ | E111, E112 |
| N-404 | Storybook funcional e Chromatic | 🟨 | E087 · D16 |
| N-405 | E2E Playwright estável na main | ⬛ | E113 |
| N-406 | Agente local | 🟨 | E018, E147, E148 · D33 |
| N-407 | Uploader de gravações | 🟨 | E160 · D34 |
| N-410 | Variáveis documentadas que não existem | ✅ | E173 |
| N-411 | `docs/I18N.md` | ✅ | E173 |
| N-413 | Regras de negócio manuais | ❌ | D45 (E197) |
| N-414 | Contagens dos documentos normativos | ❌ | E007, E198 |
| N-415 | Docs de API refletindo o código | ✅ | E175 |
| N-416 | Exemplos de banco e RLS corretos | ❌ | E175 |
| N-426 | Cobrança e preços | ❌ | E024 · D35 |
| N-427 | @tailwindcss/forms | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-428 | try/catch em 5 hooks | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-429 | Dependências sem uso | ✅ | E080 |
| N-430 | Barrels (índices de pasta) | ✅ | E081 |
| N-431 | 0 console.log e 0 any | 🟨 | E089 |
| N-432 | Regras de estilo (key por índice, 300 linhas, JSDoc) | 🟨 | E172, E117, E130 (mesmo assunto de N-343, N-350) |
| N-433 | ADR 0001 e árvore de pastas | ✅ | E173 |
| N-434 | Tipos documentados x reais | ❌ | E081 |
| N-435 | Módulos de src/lib vivos de verdade | ✅ | E081 |
| N-437 | Canonical e robots de sistema privado | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| N-439 | Publicação da public-api | ⚠️ | E119 |
| DIV-01 | Guia de CI diz que o repositório é privado | ✅ | E007 |
| DIV-02 | Guia de deploy diz que a Vercel falha na main | 🟨 | E006, E007, E199 (mesmo assunto de N-302) |
| DIV-03 | Guias dizem que os lockfiles estão fora de paridade | ✅ | E007 |
| DIV-04 | Inventário de edges desatualizado | ✅ | E184 |
| DIV-05 | fleet-health marcada como pronta sem chamador | ✅ | E085 (mesmo assunto de N-298) |
| DIV-06 | Guia do banco diz que 14 crons chamam o host morto | ✅ | E007 |
| DIV-07 | migrate-helper dito removido mas presente | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| DIV-08 | Cofre de câmera com argumentos trocados | ✅ | E150 (mesmo assunto de N-013) |
| DIV-09 | Versão do Node divergente nos guias | ✅ | E007, E180 (mesmo assunto de N-314) |
| DIV-10 | Contagens erradas nos guias | ❌ | E001, E200 |
| DIV-11 | Guia diz que o pre-commit não barra lint | ✅ | E007 |
| DIV-12 | Nove alvos de deploy, guia fala em oito | ❌ | E086 (mesmo assunto de N-308) |
| DIV-13 | Isolamento por organização prometido em toda tabela | ❌ | E122 (mesmo assunto de N-158) |
| DIV-14 | Guia de domínio cita edges e tabela que não existem | ❌ | E007 |
| DIV-15 | Artefatos ainda apontando para o projeto antigo | ✅ | E176 |
| DIV-16 | Guia diz que o check de banco barra o merge | ✅ | E007 |
| DIV-17 | Política só PT-BR com resto de i18n | ✅ | E173 (mesmo assunto de N-225, N-411) |
| DIV-18 | Inventário de funções diz 95 a 100% pronto | ❌ | E007, E198 (mesmo assunto de N-414) |
| DIV-19 | Trava de deploy por SLO sempre passa | ❌ | E128 (mesmo assunto de N-359) |
| DIV-20 | Plano de migração marca como feito o que ninguém provou | ⬛ | E002 |
| DIV-21 | Migration na main não é schema aplicado | ⚠️ | E003, E064 |
| OBS-10-01 | Repositório público e prefixo de token em documento | 🟨 | D43 (mesmo assunto de N-138) |
| OBS-10-02 | migrate-helper no repositório | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| OBS-10-03 | Cofre de credenciais nunca grava | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| OBS-10-04 | Reconhecimento facial não funcionava | 🟨 | E155, E132 (mesmo assunto de N-061, N-064, N-065) |
| OBS-10-05 | CORS das edges e domínio de produção | ✅ | E040 |
| OBS-10-06 | Motor de regras sem gatilho | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| OBS-10-07 | Cabeçalhos de segurança fora do ar | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| OBS-11-01 | Segredos de serviços externos ausentes | ⚠️ | E138, E140, E141, E142, E020, E143, E057, E059, E008, E053, E054, E055, E023, E005, E047, E178, E015, E176, E002, E098, E103 (mesmo assunto de N-033, N-042, N-052, N-053, N-066, N-090, N-118, N-212, N-297) |
| OBS-11-02 | Variáveis das edges que não são credencial | ⬛ | E002 |
| OBS-12-01 | Testes E2E rodam contra o banco de produção | ❌ | E105, E106 · D11 |
| OBS-12-02 | PR do Dependabot sempre vermelha | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| OBS-12-03 | Site de produção não abria | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| OBS-13-01 | Quem pode apagar gravação | ❌ | E050 · D36 |
| OBS-13-02 | Peças de tela decididas como não ligar | ⬛ | E026, E076, E085, E087 (mesmo assunto de N-221, N-298, N-387) |
| OBS-13-03 | Policies e triggers de EPI duplicados em produção | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| OBS-14-01 | Cópias de trabalho antigo guardadas no GitHub | ⚠️ | D46 (E197) |
| OBS-14-02 | PRs que esperavam aprovação (#457, #599, #607, #609, #615, #619) | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| OBS-15-01 | Órfãos A: zoneGeometry e EventSimulator | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| OBS-15-02 | Órfãos B/C: 7 pastas de componente duplicado | ❌ | E082 |
| OBS-15-03 | Órfãos B/C: telas antigas e peças soltas | ❌ | E082 |
| OBS-15-04 | Órfãos B/C: widgets Enhanced | ❌ | E072 |
| OBS-15-05 | Órfãos C: barrels sem consumidor | ❌ | E081 |
| OBS-15-06 | Órfãos B/C: painel antigo (components/dashboard) | ❌ | E072 (mesmo assunto de N-259, N-011, N-370) |
| OBS-15-07 | Órfãos B/C: componentes de src/components e ui/ | ❌ | E072, E074, E076 (mesmo assunto de N-247, N-370, N-371) |
| OBS-15-08 | Órfãos B/C: bibliotecas sem importador | ❌ | E081, E188, E084 (mesmo assunto de N-435, N-150, N-334) |
| OBS-15-09 | Órfãos D: regras de negócio, SDK e tipos | ⬛ | E081 (mesmo assunto de N-434) |
| OBS-15-10 | Gates de paridade com o banco não rodam | ❌ | E124, E125, E198 (mesmo assunto de N-358) |
| OBS-16-01 | Metas de produtividade sem tabela em produção | ⚠️ | E003, E123 |
| OBS-16-02 | Páginas sem teste próprio | ❌ | E008, E009, E168 (mesmo assunto de N-372) |
| OBS-16-03 | Banco reconstruível do zero sem trava no CI | 🟨 | E124 |
| OBS-16-04 | Funções de autoteste não executadas | ✅ | E124, E125, E198 (mesmo assunto de N-358) |
| OBS-16-05 | Tabelas, views e funções antigas ausentes | ⬛ | E175, E096 (mesmo assunto de N-273, N-275) |
| OBS-A1-01 | Licença MIT com página de preços (A1, Outros) | ❌ | D42 (E197) |
| OBS-A1-02 | Precisão facial 99%/95% (A1, Facial) | ❌ | E026 |
| OBS-A2-01 | Limitador chamado com nível que não existe | ❌ | E022 |
| OBS-A2-02 | Regra "gravar" chama edge que não existe | ❌ | E053 |
| OBS-A3-01 | Preferência de alto contraste do sistema (A3 §2 Acessibilidade) | ❌ | E073 |
| OBS-A3-02 | Guias do front que ensinam o que não existe (A3 §2 Hooks e estado, §3… | ❌ | E174 |
| OBS-A3-03 | lib/cacheUtils sem uso (A3 §2 Performance/cache) | ❌ | E081, E174 |
| OBS-B2a-01 | Virtualização de listas longas (B2a §2 Performance) | ❌ | E075 |
| OBS-BANCO-01 | Migration de crons que não pode ser aplicada | ❌ | E104 |
| OBS-BANCO-02 | 108 tabelas mensais soltas e vazias | ❌ | E120, E121, E199 (mesmo assunto de N-277) |
| OBS-BANCO-03 | Detecção parada por não haver câmera | ⚠️ | E011, E144, E150 (mesmo assunto de N-012) |
| OBS-BANCO-04 | Aviso aberto: despachante sem canal externo | ⚠️ | E008, E053, E054, E055, E059 (mesmo assunto de N-053) |
| OBS-C-01 | Itens abertos do lote C sem linha própria | ⬛ | excluído de propósito, ver excluidos.md (E076) |
| OBS-D-01 | `CODE_MARKERS_TRACKING` com 25 pendências já resolvidas (D §Grep atual) | ❌ | E191 |
| OBS-D-02 | Ação Gravar da regra chama função inexistente (D §Regras,… | ❌ | E053 |
| OBS-E-01 | docs/agentes com fatos vencidos (E seção 1 e tabela CI/CD) | ❌ | E007 |
| OBS-E-02 | Voltar versão em produção (E, tabela Infra, linha Rollback) | ❌ | E116, E180 |
| OBS-E-03 | `version.json` do build (E, linha Deploy automático e item 4 dos… | ❌ | E019 |
| OBS-E-04 | Checklist de release aponta o preview Lovable (E, tabela Testes) | ❌ | E169 |
| OBS-E-05 | Docs mandam clonar adm01-debug/vis-o (E, tabela Infra) | ❌ | E180 |
| OBS-ESTADO-01 | READMEs de src descrevem código apagado | ❌ | E174 |
| OBS-ESTADO-02 | Veredito e próximos passos do `ESTADO_ATUAL` superados | 🟨 | E001, E194, E200 |
| OBS-ESTADO-03 | Registros de demonstração em placas e comportamento | ⬛ | E003 |
| OBS-G-01 | Padrão único de segredo nas rotinas internas | 🟨 | E063, E064 |

<!-- prettier-ignore-end -->
