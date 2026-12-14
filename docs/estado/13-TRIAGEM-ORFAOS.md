# 13 — Triagem dos órfãos do frontend (2026-12-08)

Arquivos `.ts/.tsx` de `src/` que nenhum outro arquivo importa (fora testes), triados com prova de
importador. Fonte: script que percorre `src/` e cruza cada arquivo com os `import` de `src/` +
`supabase/functions/`. Importador = 0 significa **nenhum** módulo do app ou edge referencia o arquivo.

Legenda de disposição:

- **ESPELHO** — o módulo é a cópia TypeScript de uma implementação `_shared` que as edges realmente usam.
  O domínio está vivo no servidor; a cópia do cliente simplesmente não tem consumidor.
- **SUPERSEDIDO** — existe implementação viva equivalente, usada em produção.
- **PENDENTE** — funcionalidade exclusiva, sem equivalente vivo. Não é duplicata: precisa ser ligada ou
  virar item de inventário.
- **OBSOLETO** — nem duplicata útil nem funcionalidade: só repetição de algo que já está no `App.tsx`/lib viva.

## Domínio (hooks e libs)

| Arquivo                                                            | Linhas    | Importadores | Disposição  | Evidência                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------ | --------- | ------------ | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/hooks/zone-detection/matchesRuleZone.ts`                      | 65        | 0            | ESPELHO     | Espelho Deno em `supabase/functions/_shared/zoneMatcher.ts`; consumido por `process-automation-rules/index.ts:596` (`matchesRuleZone(rule, detection, zonesById, { requireDetection: true })`). O avaliador do cliente (`src/hooks/analysis/useRuleEvaluation.ts`) passou a exigir zona (N-442)                                                                                                                                                                                                                                                                                                           |
| `src/lib/testMode/isTestModeActive.ts`                             | 55        | 0            | ESPELHO     | `_shared/testMode.ts` importado por `send-telegram/index.ts:9-13` e `send-alert-notification/index.ts:12`; a tela de modo teste e `pages/TestModePage.tsx` (`App.tsx:92,831`) com implementação própria                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/hooks/useCamera.ts`                                           | 64        | 0            | SUPERSEDIDO | `useCameras.ts` (plural) é o hook vivo: `CamerasPage.tsx:20,130` e `RecordingsPage.tsx:23`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/hooks/useRecording.ts`                                        | 51        | 0            | SUPERSEDIDO | `RecordingsPage.tsx:23` usa `useCameras` e a retenção vem de `useRecordingRetention.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/hooks/useSettings.ts`                                         | 352       | 0            | SUPERSEDIDO | `contexts/SettingsContext.tsx:39` exporta o `useSettings` vivo, dentro do `SettingsProvider`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/hooks/useFleetHealthEndpoint.ts`                              | 72        | 0            | SUPERSEDIDO | `CameraFleetHealthPage.tsx:25` consulta `supabase` direto; a edge `fleet-health` existe                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/hooks/useVisionPipeline.ts` / `useVisionMetrics.ts`           | 141 / 83  | 0            | SUPERSEDIDO | `components/vision/VisionFleetPanels.tsx:23-24` usa `lib/vision/pipelineFleet` + `lib/vision/pipelineMetrics`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/hooks/useAlarmRecurrenceQueue.ts`                             | 211       | 1            | LIGADO      | **Deixou de ser órfão em 2026-12-14**: `src/hooks/useAlarmEpisodeIngest.ts` importa o hook e é chamado por `pages/MaintenanceConsolePage.tsx:44` (`useAlarmEpisodeIngest({ organizationId })`), que renderiza `components/maintenance/AlarmIngressCard.tsx`. A linha anterior dizia SUPERSEDIDO porque só os módulos puros apareciam em teste — o adaptador React era justamente o elo ausente                                                                                                                                                                                                            |
| `src/hooks/useFaceRecognition.ts`                                  | 334       | 0            | SUPERSEDIDO | O `faces` vem de `_shared/storagePurge.ts:26-28` da versao ANTERIOR do arquivo; hoje `:153` sobe para bucket existente (`person-photos`) e `:78/:101` leem `registered_persons`/`recognition_logs`, tabelas vivas. A camada viva e o dominio `lib/faces/*` + `components/faces/*` roteado em `pages/FaceSearchPage.tsx:14-20`, escrito por `lib/insightface/useInsightFace.ts:30` e `functions/insightface-migrate-batch/index.ts:99` em `face_embeddings`; o cadastro com foto e `components/people/PersonFormDialog.tsx:183`. Nenhum bucket `faces` existe em `storage.buckets` (10 buckets, conferido) |
| `src/hooks/useAnalysisStream.ts` / `useCameraStreamUrl.ts`         | 66 / 10   | 0            | SUPERSEDIDO | `useCameraStreamUrl` nao e resolvedor: lanca de proposito (`resolve-camera-url` e service_role only — contrato da Wave Fortress 3). `useAnalysisStream` so devolve `substream_url` e ja tem equivalentes vivos: `components/behavior/useBehaviorAnalysis.ts:131` (`hlsUrl: substream_url`) e `hooks/useMultiCameraRecognition.ts`; a analise server-side usa `stream-health-probe`/`validate-rtsp-stream`                                                                                                                                                                                                 |
| `src/lib/alarms/admissionOrphanAlert.ts` / `admissionRetention.ts` | 220 / 213 | 0 UI         | CONSUMIDO   | **Tem consumidor** fora da UI: `scripts/check-admission-orphan.ts`, `scripts/check-admission-retention.ts`, `scripts/simulate-wave230-admission-retention.ts`, `scripts/simulate-wave234-orphan-alert.ts` e `lib/alarms/__tests__/admissionOrphanAlert.test.ts`. A triagem anterior dizia “sem consumidor”; conferido em `main` em 2026-12-08 — os quatro scripts importam os dois módulos. Não é código morto, é automação de admissão                                                                                                                                                                   |
| `src/lib/sanitization.ts`                                          | 101       | 0            | SUPERSEDIDO | 7 helpers sem ponto de entrada: o unico `dangerouslySetInnerHTML` (`components/ui/chart.tsx:73`) injeta variavel CSS, nao HTML de usuario, e as duas bordas reais de HTML externo ja sanitizam localmente (`lib/devices/onvifPullPointParse.ts:134`). Ligar os helpers sem consumidor seria codigo morto com aparencia de protecao                                                                                                                                                                                                                                                                        |
| `src/config/lazyRoutes.ts`                                         | 17        | 0            | OBSOLETO    | `App.tsx` declara os mesmos `lazy(() => import(...))` inline (`:92` e vizinhos)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

**Correção (2026-12-08, auditoria do descartado):** as três linhas que esta tabela marcava como
PENDENTE foram relidas no código de `main` e reclassificadas como SUPERSEDIDO — nenhuma delas é
trabalho perdido:

- `useFaceRecognition.ts` — `:153` já sobe para `person-photos` (bucket existente) e a camada de
  reconhecimento viva é `lib/faces/*` + `components/faces/*` (`pages/FaceSearchPage.tsx:14-20`), com
  embeddings escritos por `lib/insightface/useInsightFace.ts:30` e
  `functions/insightface-migrate-batch/index.ts:99`; o cadastro com foto é
  `components/people/PersonFormDialog.tsx:183`. O `faces` citado na evidência antiga era o bucket da
  versão anterior do hook, e não existe em `storage.buckets` (10 buckets conferidos em produção).
- `useAnalysisStream.ts` / `useCameraStreamUrl.ts` — o `useCameraStreamUrl` lança de propósito
  (`resolve-camera-url` é service_role only) e o fallback de substream para a IA já existe em
  `components/behavior/useBehaviorAnalysis.ts:131` (`hlsUrl: substream_url`).
- `sanitization.ts` — 7 helpers sem ponto de entrada: o único `dangerouslySetInnerHTML` do app
  (`components/ui/chart.tsx:73`) injeta variável CSS, e as bordas reais de HTML externo sanitizam
  localmente (`lib/devices/onvifPullPointParse.ts:134`). Ligá-los sem consumidor seria código morto
  com aparência de proteção.

Varredura complementar da mesma auditoria: `TODO`/`FIXME`/`WIP`/`não implementado` em `src/` e
`supabase/functions/` não aponta nenhum stub vivo — o único acerto é `WidgetRenderer.tsx:64`, cujo
`default` é inalcançável porque os 9 tipos de `WIDGET_CATALOG` têm `case` próprio.

Telas e rotas na mesma varredura: 87 arquivos em `src/pages/` para 78 `lazy(() => import('@/pages/...'))`
em `App.tsx` — a diferença são 7 subcomponentes importados pela própria página (`auth/AuthForms`,
`evaluation/KpiCard`/`ThresholdCard`, `goals-alerts/CollaboratorKPICard`/`GoalsSettingsPanel`,
`zones/ZonesHeader`/`ZonesStats`) e `AuthCallback`/`ResetPasswordPage`, que `App.tsx:120-121` importa por
caminho relativo. Nenhuma tela construída ficou sem rota.

## UI sem consumidor (genéricos)

Já catalogados em `02-LOGICA.md:181-184`: biblioteca de hooks genéricos reexportada por barrel morto,
utilitários (`useLatest`, `useMap`, `useSet`, `useQueue`, `useFilter`, `usePagination`, `useOnScreen`,
`useInfiniteScroll`, `useCopyToClipboard`, `useLongPress`) e componentes de UI sem uso
(`AccessDenied`, `AlertDetail`, `DateRangePicker`, `Pagination`, `Gauge`, `LoadingOverlay`,
`NotificationSettings`, `TelegramSettings`, `ui/carousel`, `ui/StepIndicator`…). Nenhum tem tabela,
edge ou coluna própria: são apresentação pura — **OBSOLETO** como feature, preservados no repo.

## Duplicatas de componentes já resolvidos

| Órfão                                 | Vivo equivalente                                                        | Prova                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/PersonForm.tsx`       | `components/people/PersonFormDialog.tsx`                                | `PeoplePage.tsx` importa o dialog                                                                                                                                                                                                                                                                                      |
| `src/components/RecognitionLogs.tsx`  | `pages/RecognitionLogsPage.tsx`                                         | a página tem implementação própria e é roteada                                                                                                                                                                                                                                                                         |
| `src/components/SecuritySettings.tsx` | `components/security/*` + `pages/SecurityPage.tsx`                      | só o tipo é importado por `hooks/settings/types.ts`                                                                                                                                                                                                                                                                    |
| `components/monitor-groups/*`         | —                                                                       | **não era duplicata**: ligados em `CamerasPage.tsx` na #430 (N-440)                                                                                                                                                                                                                                                    |
| `components/AuthCallback.tsx`         | `pages/AuthCallback.tsx` (rota `/auth/callback`, `App.tsx:120,229-230`) | 0 importadores. A página já cobre os dois formatos de token (hash e query) e limpa os timeouts; os deltas do componente órfão são cosméticos — tela de e-mail confirmado (o `signUp` redireciona para `/`, `contexts/AuthContext.tsx:41-49`) e `error_description` do provedor, que a página reduz a mensagem genérica |

## Stories

14 arquivos `src/components/widgets/*.stories.tsx` sem `.test`/importador: alimentam Storybook apenas.
Não são funcionalidade — **OBSOLETO** como feature, mantidos para a documentação visual.

## Itens propostos para o inventário mestre

Estes dois itens nascem aqui e serão registrados em `10-PLANEJADO-VS-IMPLEMENTADO.md` quando as PRs
#414 e #417 (que editam o mesmo arquivo) entrarem em `main` — registrar agora criaria conflito com
trabalho de outra sessão.

- **N-441 — triagem dos órfãos do frontend: ✅** (este documento). 78 arquivos sem importador cruzados com
  os `import` de `src/` e `supabase/functions/`: 4 ESPELHO de `_shared` usado por edge, 6 SUPERSEDIDO por
  implementação viva, nenhum PENDENTE de funcionalidade exclusiva hoje (as cinco foram ligadas ou reclassificadas - #569 e #586), 1 OBSOLETO, 4 duplicatas de componente e
  14 stories. Nenhum arquivo apagado.
- **N-442 — avaliador de regras do cliente exige `zone_id`: ✅** (resolvido na PR #437). `public.rules.zone_id`
  existe em produção e a edge `process-automation-rules` já aplicava a zona (`_shared/zoneMatcher.ts`, chamado
  em `index.ts:596`); o caminho client-side a ignorava e disparava em qualquer detecção do frame. Agora
  `useRuleEvaluation.ts` recebe `zonesById` e só dispara regra de zona com **prova de posição** (caixa dentro do
  perímetro, via `countPersonsInZone`); sem essa prova a regra fica `deferredToServer: true` e quem decide é a
  edge. `VideoStreamPlayer` calcula `hasZoneRules` e só busca zonas nesse caso (`useZonesById({ enabled })`), e
  `ZoneEditorSheet` grava `coordinates`, que o `normalizeGeometry` passou a aceitar (antes lia só `points`).

## Auditoria dos refs arquivados (2026-12-08)

Varredura das 382 tags `arquivo/*` (336 com commits sem equivalente em `main`, 158 pontas distintas), das
branches `heads/claude/*`, dos 2 stashes e das PRs fechadas sem merge. Metodo: `git cherry origin/main <ref>`
para achar commits unicos e, para cada arquivo tocado, `git cat-file -e origin/main:<path>`; diff global entre
ref antigo e `main` nao serve (mostra como "removido" tudo que e mais novo que o ref).

Resultado: **17 pontas** tinham arquivo ausente em `main`. Destas:

| Ponta                                                  | Arquivo                                                | Disposicao                                                                                                                                                  |
| ------------------------------------------------------ | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `91d61c225`                                            | `migrations/20261207140000_analytics_api_v1.sql`       | **RECUPERADO** (PR #465). RPC ja existia em producao; o repo nao sabia cria-la                                                                              |
| `91d61c225`                                            | `migrations/20261207100000_limpa_alertas_semeados.sql` | **RECUPERADO** (PR #465). Apaga 24.312 alertas sinteticos; **aplicada** — medido em 13/12: 0 alertas com `camera_id IS NULL` nesses nomes                   |
| `19eebcdfb`, `3a39ec415`                               | catalogo/parceiros/colaboradores, `user_feedback`      | REVERTIDO pelos proprios agentes (`5f235a42a`, `06c76037f`, `e968c2eea`): Singu/DP sao a fonte, Visao espelha por rotina. `deno.json` recuperado na PR #464 |
| `29735db72`, `958f5290b4`, `deafad8fc`                 | `docs/contexto/**` (grafo de codigo, regras 07/10/11)  | GERADO por `scripts/inventario/gerar-repo.mjs`, presente em `main`. Copia arquivada e foto velha; regenerar quando precisar                                 |
| `42bd5d0b9c`, `5c49f2ea77`, `a9925715cb`, `f084f800b9` | `migrate-helper`                                       | REMOVIDO por seguranca. Fica fora                                                                                                                           |
| `47b525edb`                                            | `cron_secret_no_orchestrator_de_tiering.sql`           | JA EM `main` como `20261205140000_cron_secret_em_todas_as_edges_protegidas.sql`                                                                             |
| `4ba4d30c2b`                                           | `VideoPlayer.tsx`                                      | OBSOLETO: removido por `9e8032eb11` (mostrava video e eventos falsos)                                                                                       |
| `5e0fc4bfb6`                                           | `tests/load/reports/*`                                 | ARTEFATO de execucao                                                                                                                                        |
| `6df7a60fde`                                           | `scripts/vite-env-precedence.mjs`                      | COBERTO por `check-supabase-build-env.mjs` + `check-env-contract.mjs` + `simulate-env-contract-scenarios.mjs`                                               |
| `94eecd3006`                                           | `_shared/motionMaskGate.ts`                            | SUPERSEDIDO por `filtrarPorMascaras` em `process-frame/index.ts:62-98` + `motionMaskRedaction.ts`                                                           |
| `13b92797eb`                                           | `.lintstagedrc*`                                       | SUBSTITUIDO por `lint-staged.config.js` (`1a78842e71`)                                                                                                      |
| `c9b18a1e89`                                           | `audit_report.pdf`, `reports/mobile-nav/*`             | ARTEFATO gerado                                                                                                                                             |

## Orfaos de UI: decisao de nao ligar (com motivo)

- **N-221 — `PullToRefresh`.** `useSwipe`/`SwipeableView` ja estao vivos em `MainLayout.tsx` e
  `MobileInteractions.tsx`. O `PullToRefresh` so teve um consumidor (`Dashboard.tsx`, morto) e funcionava
  dentro de um container com scroll proprio (`className="h-full"`). As telas vivas rolam no documento
  (`PageContent` nao tem `overflow`), entao monta-lo exigiria assumir o scroll vertical de todas as telas
  mobile — risco real de quebrar rolagem — para duplicar o botao "Atualizar" que `CamerasPage` ja tem.
  Componente fica; ligar so junto de um redesenho de scroll, se pedido.
- **N-298 — `useFleetHealthEndpoint`.** `CameraFleetHealthPage` consulta `cameras` + `camera_health_state`
  direto e funciona; trocar pelo endpoint agregado mudaria a fonte de verdade da tela sem ganho visivel.
- **N-258 — `SkeletonErrorBoundary`/`withLazyLoad`.** `App.tsx:201` usa `<Suspense fallback={<PageLoader />}>`
  e todas as rotas carregam. Substituir a cadeia e refactor sem efeito para o usuario.
- **N-387 — Storybook `addon-themes` + decorators + `play`.** 16 stories existem, `.storybook/preview.ts` nao
  tem `decorators` e nao ha `play:`; Storybook **nao roda em CI**. Fechar exige `@storybook/addon-themes` com
  major divergente (addon-essentials 8 vs react-vite 10). Ferramenta de dev sem consumidor: nao vale a
  cirurgia de dependencia.

## Camadas de descarte conferidas (2026-12-08, rodada 2)

A triagem das linhas deste arquivo cobre o que _está_ no repo sem consumidor. Esta rodada conferiu as
quatro camadas em que trabalho de outro agente poderia ter desaparecido **sem deixar arquivo**: deleção,
PR fechada sem merge, commit inalcançável e rotina de produção chamando edge inexistente. Resultado:
nenhuma funcionalidade perdida.

**1. Arquivos removidos do repositório.** `git log --diff-filter=D` nos últimos 80 commits, restrito a
`src/`, `supabase/`, `scripts/` e `docs/` (o resto do histórico é `.npm-cache` e artefato de build),
devolve **10 remoções**, todas já registradas como superadas: o grupo `RuleEditor.tsx` +
`rule-editor/*` + `data/mockData.ts` + `data/mockRules.ts` (motor de regras vivo é `pages/RulesPage`
com `useAutomationRules`), `VideoPlayer.tsx` (o player vivo é `components/VideoStreamPlayer.tsx`),
`functions/migrate-helper` (removida por segurança — entregava a chave de serviço), `config/sentry.ts`
(`@sentry/react` saiu das dependências) e `20261204200000_limpa_cameras_semeadas.sql`, substituída por
`20261205132000_limpa_cameras_ficticias_completo.sql` no mesmo commit (#388), com o motivo medido no banco.

**2. PRs fechadas sem merge.** São 42 (a #264 é bump do dependabot, fechada sem efeito). A varredura
pegou até 8 linhas adicionadas de cada uma e procurou o texto em `main`: **33 tinham rastro direto**. Das
restantes, 3 foram reenviadas por `merge/*` (#304 → #319 e #333; #305 → #320) e 5 foram conferidas uma a
uma no código, não pelo título:
`#308` → `functions/_shared/visionProvider.ts` existe em `main` com a SiliconFlow e é importado pelas 7
edges de IA; `#309` → `tests/e2e/helpers/authSession.ts` e o skip de incidente estão em `main`;
`#397` → `components/behavior/useBehaviorAnalysis.ts:170,265` declara a análise indisponível e não grava;
`#403` → `scripts/generate-api-sdk.mjs` + `format-sdk.mjs` existem e `package.json:31,56,57` registra
`gen:api-sdk`, `sdk:generate` e `sdk:check`; `#382` → mesma migration do #388 (acima, commit sem diff porque a migration foi removida
e recriada com outro nome no mesmo merge).

**3. Commits inalcançáveis.** `git fsck --unreachable --no-reflogs` lista 250 commits sem ref; 173 têm
diff e 62 não têm nenhuma linha literal em `main`. Triados: 25 são `chore(contexto)` (documentação
gerada, regerada a cada `main`), 5 são "foto completa" de snapshot de workspace, 10 são commits
`WIP on <branch>` de stash (índice sem arquivo), 6 são as migrations da auditoria inversa que estão na
PR #469 aberta (`baseline_profiles_telemetria_behavior`, `cron_jobs_orfaos_n284`,
`storage_buckets_orfos_n286`, `realtime_publication_orfos_n444`, `indices_e_policy_orfos_n445`,
`fix_user_id_cameras_alerts_rules_n446` — conferidos um a um na árvore da branch) e 2 são o widget de
feedback: o hook `useSubmitFeedback` virou implementação inline em `components/FeedbackWidget.tsx:44`
com `__tests__/FeedbackWidget.test.tsx` cobrindo envio, página de origem, recusa do banco e mensagem
vazia. O resto é `docs(estado)` cujo texto evoluiu em commits posteriores.

**4. Cron de produção chamando edge que o repo não tem.** As 19 edges acionadas por `cron.job` em
produção (`camera-health-monitor`, `cron-watchdog`, `cron-watchdog-escalate`, `csp-anomaly-notify`,
`frame-producer`, `glacier-stuck-monitor`, `maintenance-alerts-dispatch`, `monitoring-center-dispatch`,
`preview-telemetry-alert`, `rtsp-revalidate-scheduler`, `storage-tiering-orchestrator`,
`stream-health-probe`, `timelapse-capture`, `timelapse-render`, `vault-coverage-watchdog`,
`watchdog-ack-sla-alert`, `webhook-events-dispatch`, `webhook-retry`, `connectivity-resolution-alert`)
existem todas em `supabase/functions/<nome>/index.ts`. Rotina viva sem código versionado: **nenhuma**.

## Órfãos de frontend conferidos (2026-12-08, rodada 3)

Varredura por nome de arquivo em todo o `src/` (68 arquivos sem referência; os `.d.ts`, `.stories.tsx` e
`vite-env.d.ts` são declaração/Storybook, não código de produto). Cada peça foi aberta e comparada com a
implementação viva antes de ser classificada.

**1. Duplicata de implementação viva — não religar.** `components/DetectionOverlay.tsx` não é usado porque
o player já desenha as caixas: `components/VideoStreamPlayer.tsx:414` renderiza `VideoDetectionOverlay` e a
linha 418 `FaceRecognitionOverlay` (com similaridade e animação). `components/ErrorFallback.tsx` é o
fallback de `react-error-boundary`; o vivo é `RouteErrorBoundary` (`App.tsx`, `withRouteErrorBoundary`).
`components/AlertNotification.tsx` é toast próprio; os avisos vivos são `sonner` + `lib/browserNotifications`.
`components/Head.tsx` é um `<head>` caseiro; o SEO vivo é `components/PageMeta.tsx`.

**2. API documentada — aplicada só onde a capacidade existe.** `components/permissions/RequireCapability.tsx`
é o guarda declarativo das Ondas 150 e está documentado com exemplo em `docs/AUTHENTICATION.md:194`
(`<RequireCapability capability="recordings.delete">`). Até 2026-12-12 nenhuma tela o importava; a #586 o ligou nos
quatro botões de cadastro de `src/pages/CamerasPage.tsx` com `capability="cameras.manage"`, que **existe** em
`src/lib/permissions/capabilities.ts`. O exemplo da própria documentação continua **sem poder ser aplicado como
está**: `recordings.delete` não está em `VIEWER_BASELINE`, `OPERATOR_BASELINE` nem `MANAGER_BASELINE`
(`src/lib/permissions/capabilities.ts:120-142`), então envolver o botão de apagar gravação esconderia a ação de
todo papel abaixo de `admin` — perda de função, não ganho. Decidir o piso de `recordings.delete` segue sendo
decisão de doutrina de permissão, não de código.

**3. Recorrência de alarmes — o canal de entrada foi implementado (2026-12-14).** A régua
(`alarmAggregation`), a ponte (`alarmEpisodeBridge`), a fila durável (`episodeCommandQueue`) e as RPCs
(`record_alarm_episode_open`/`_close`, `reconcile_abandoned_episodes`) existiam sem nenhum produtor de
`SourceReport`; `alarm_recurrence_episodes` estava vazia em produção (0 linhas). O elo que faltava é
`onvif_event_deliveries`: `supabase/functions/onvif-event-puller/index.ts:403` chama `record_onvif_event`, que
grava o carimbo **do equipamento** (`device_utc_time`) nessa tabela — exatamente o contrato exigido por
`alarmAggregation.ts:49-54` — e nenhum código a lia. Agora o caminho está fechado:
`src/lib/alarms/onvifAlarmIngest.ts` traduz entrega ONVIF → `SourceReport` → `applySourceReport` →
`bridgeAggregation` → comandos; `src/hooks/useAlarmEpisodeIngest.ts` lê as entregas (watermark em
`localStorage`) e enfileira; `useAlarmRecurrenceQueue` drena por RPC; e
`components/maintenance/AlarmIngressCard.tsx` mostra na tela o que entrou, o que foi descartado e por quê.
Sem esquema cadastrado nada é processado e o watermark **não** avança, então eventos que chegam
antes do cadastro não somem. O sintoma residual é de dados, não de código: produção tem 0
câmeras e 0 esquemas, então a tela mostra `not_admitted` até o primeiro cadastro.
só produz fila vazia; a tela de séries crônicas continuará vazia até a central reportar.

**4. Ligações que são decisão de arquitetura, não de código.** `hooks/useVisionPipeline.ts` (Onda 210) e
`hooks/useVisionMetrics.ts` (Onda 212) ligam ao React os módulos puros de `lib/vision/` (cadência, fila de
admissão, livro de métricas), mas nenhum consumidor os usa. Encaixá-los no `VideoStreamPlayer` mexe no
caminho crítico de streaming (um frame por instante, sem render por frame) — arquitetura.

**5. UI sem provedor por trás.** `components/ImageAnalysis.tsx` foi **removido em `501b9f896`** (#507, poda
de 27 componentes mortos) — o item deixou de existir. `components/scanner/DetectedRisksCard.tsx` **tem
consumidor vivo**: `pages/EventAlertsDashboardPage.tsx:24,270`. O que continua sem existir é a análise
server-side de risco que alimentaria um scanner; é frente nunca iniciada do lado servidor, não trabalho
parcial a religar.

**6. Restos de protótipo de shell e utilitários sem consumidor.** `components/Dock.tsx`,
`components/FloatingAction.tsx`, `components/TourHighlight.tsx`, `components/KeyboardShortcuts.tsx`,
`components/analytics/analyticsConstants.ts`, `components/notifications/notificationHelpers.ts`,
`hooks/useOnScreen.ts`, `hooks/useLongPress.ts`, `hooks/useInfiniteScroll.ts`, `hooks/useLatest.ts`,
`hooks/useFilter.ts`, `hooks/useRecording.ts` e `config/lazyRoutes.ts` não escondem fluxo quebrado: o shell
vivo é a sidebar (`components/sidebar/config/categories.ts`), o lazy das rotas está inline em `App.tsx`, a
persistência de filtros viva é `hooks/useManagedFilters.ts` (N-257) e não há tela de gravação manual. O único
com conteúdo enganoso é `hooks/useCamera.ts:3` — `// Simulação - em produção seria chamada real` —, um mock
que nunca foi ligado a nada e não deve ser usado como referência.

**Resultado:** o único trabalho parcial real desta lista era a cadeia de episódios, bloqueada por falta
do canal de entrada — agora implementada ponta a ponta (`onvifAlarmIngest` → `useAlarmEpisodeIngest` →
`useAlarmRecurrenceQueue` → RPCs → `AlarmIngressCard`). `RequireCapability` segue bloqueada por doutrina
de permissão. As demais peças são duplicatas da implementação viva ou infraestrutura à espera de
integração.
integração.

## Esquema de producao x migrations (auditoria 08/12/2026)

Comparacao do banco `pmzxbffnbenkmzpnbehb` com o historico do repo, para achar trabalho de outro
agente que existe no banco e nunca chegou a uma migracao (o inverso da triagem acima):

- `public`: 176 tabelas, 2 views, 407 funcoes. Migrations no repo: 407 arquivos.
- **5 tabelas sem `CREATE TABLE`**: `profiles`, `query_telemetry`, `behavior_analyses` (fechadas na
  `20261208180000_baseline_profiles_telemetria_behavior.sql`) e as particoes `plate_detections_default` /
  `recognition_logs_default`, que nascem da tabela-mae particionada.
- **51 funcoes sem `CREATE` textual**: 46 sao das extensoes `pg_trgm` e `fuzzystrmatch` (o `CREATE EXTENSION`
  cuida delas); `exec_sql` e nome antigo — em producao sao `mcp_exec`/`mcp_exec_many`, ja em
  `20261127113000_restore_mcp_exec_functions.sql`; `drain_default_partitions` e
  `admission_ledger_selftest_verified` existem no historico (o segundo sem consumidor — ver N-450). Restam
  `db_health_check`, `fix_cron_jobs_to_correct_project` e `rls_auto_enable`, que nenhum arquivo do repo chama —
  utilitarios operacionais criados no painel, sem consumidor para reconstruir.
- **Conferido de novo em 08/12/2026, objeto por objeto:** `handle_new_user` existe no ar mas **nenhum gatilho** a
  chama — o unico gatilho de `auth.users` e o de papel (`handle_new_user_role`), e a `20260711154024_...` faz
  `REVOKE` na funcao, prova de que o autor contava com ela ativa. Corrigido em
  `20261208193000_bootstrap_perfil_signup.sql` (N-449): funcao recriada com `ON CONFLICT`, gatilho
  `on_auth_user_created_profile` e backfill das linhas faltantes (`auth.users`=6 x `profiles`=1).
- **Autoteste reprovando a propria invariante:** `admission_ledger_selftest()` compara o erro do gatilho com
  `'admission_ledger_immutable%'`, texto antigo; o gatilho vivo desde `20260728211428_...:165` responde
  `'admission_ledger_windows e append-only (operacao: ...)'`, entao UPDATE/DELETE recusados saiam `ok=false`
  (15 fronteiras, 2 falsos negativos em producao). O contorno de outro agente
  (`admission_ledger_selftest_verified`, criado no painel) nao tem consumidor nenhum no repo. Corrigido em
  `20261208194000_admission_ledger_selftest_append_only.sql` (N-450).
- **Triggers de `public`**: 117 vivos, 138 declarados; os 2 sem declaracao (`set_ppe_configs_updated_at`,
  `set_ppe_zones_updated_at`) so duplicam os triggers das proprias tabelas.
- **Views**: as 2 de `public` (`camera_bandwidth_hourly`, `camera_vault_coverage_alerts`) estao declaradas.
- **Policies de `public`**: 399 vivas; 38 sem `CREATE POLICY` no repo. 19 sao particoes (o laco versionado de
  `20260726155453_...:47` cria `_user_isolation` em toda particao nova), 12 sao duplicata declarada e 7 nao
  tinham nenhuma policy em 5 tabelas (`admission_reconcile_snapshots`, `agent_healing_runs`,
  `dry_run_report_snapshots`, `rule_action_log`, `test_mode_suppressions`) — versionadas em
  `20261208195000_policies_rls_orfas_n451.sql` (N-451).
- **Foreign keys**: 224 em producao, 157 fora de `auth.users`. Comparadas por triplo (tabela, coluna, tabela
  referenciada) contra `CREATE TABLE (... REFERENCES)`, `ADD COLUMN ... REFERENCES` e `ADD CONSTRAINT ...
FOREIGN KEY`: as 33 que sobram sao as FKs de `camera_id`/`person_id` das particoes de `plate_detections` e
  `recognition_logs`, copiadas da tabela-mae no `PARTITION OF`. Nenhuma FK de negocio orfa.
- **Sequencias e defaults**: 4 sequencias em `public`, todas declaradas; nenhuma coluna tem `DEFAULT` que nao
  esteja no repo (as 12 com expressao — `auth.uid()`, `gen_random_bytes(32)` — estao na `CREATE TABLE`
  correspondente).
- **Privilegios de tabela**: 176 tabelas com `relacl` explicito, mas o motivo nao e `GRANT` pontual: o banco de
  producao carrega `ALTER DEFAULT PRIVILEGES` em `pg_default_acl` para `supabase_admin`/`postgres` em `public`
  (`authenticated`, `service_role` e ate `anon` com ARWD); a `relacl` so congela esse default. Nenhuma grant de
  negocio ficou fora do repo — o que as migrations declaram e o que o projeto concede explicitamente.
- **Branches de trabalho (auditoria de 08/12/2026):** das 1.746 refs remotas, 15 sao espelhos de branches
  reais (`all/heads/*`); as demais sao refs de arquivamento (`all/arquivo`, `all/pull`, `all/tags`) e os 2126
  originais ja triados. Das 13 com commit proprio, **2 estao integralmente incorporadas** (`fix-limpa-cameras-recuperada`,
  `fix-tiering-finally-500`: conteudo identico ao da `main`) e as outras 11 foram mergeadas (arquivos existem na
  `main`, com versao igual ou mais nova). O unico arquivo que a `main` nao tem e o par
  `20261205180000_user_feedback.sql` + `useSubmitFeedback.ts` das branches `feat-webhook-eventos-n185` e
  `docs-edges-deno-readme`: e uma segunda implementacao do widget de feedback, **superada** por
  `app_feedback` + `FeedbackWidget` (N-242, `20261206000000_feedback_widget.sql`), que tem todas as colunas dela
  (`tipo`/`mensagem`/`nota`/`pagina`/`user_agent`) mais `status` de triagem e contador de atualizacao, e ja esta
  aplicada em producao. Nada de trabalho real ficou fora da `main`.
- **RPC chamada pelo codigo**: 130 nomes distintos em `src/`/edges/scripts; todos existem em producao (os 10
  que nao existem sao fixtures de `scripts/ai-context/*` e `pg_try_advisory_lock`/`pg_advisory_unlock`).
- **Views**: `0` sem `CREATE`.
- **Storage**: 10 buckets em producao, 9 declarados no repo; 40 policies em `storage.objects`, 17 sem nenhuma
  declaracao. Os 5 buckets que so existiam no painel (`camera-clips`, `camera-continuous`, `camera-snapshots`,
  `nvr-recordings`, `site-plans`) e as 17 policies foram versionados em
  `20261208184000_storage_buckets_orfos_n286.sql` (N-274/N-286). Todos tem consumidor no codigo, entao sem essa
  migracao um ambiente reconstruido perderia upload e leitura de midia.
- **Extensoes**: 9 em producao (`pg_cron`, `pg_net`, `pgcrypto`, `pg_trgm`, `fuzzystrmatch`, `pg_stat_statements`,
  `supabase_vault`, `uuid-ossp`, `plpgsql`); so `pg_cron`, `pg_net` e `pgcrypto` precisam de `CREATE EXTENSION`,
  porque as demais nao tem nenhum uso nas migrations (sem `gin_trgm_ops`, `soundex`, `uuid_generate_v4` ou
  `vault.secrets`).
- **PR #465 (fechada) x PR #418 (aberta)**: a #465 recuperava as mesmas duas migrations de
  `20261207100000_limpa_alertas_semeados.sql` e `20261207140000_analytics_api_v1.sql`, e foi fechada como
  duplicata da #418. Conferido arquivo por arquivo: o SQL e **identico** nas duas branches (a #465 so tem
  comentarios a mais), entao nada de codigo se perdeu. Mas os comentarios **se contradizem**, e um deles e falso:
  a #465 diz que o filtro preserva os 8 alertas da conta real; medido em producao, os **24.312** alertas tem
  `camera_id IS NULL` e nome de camera da lista do `mockData.ts` (24.296 de `e2e@visao.test`, 8 de
  `owner_migrated@visao.system`, 8 de `ti@promobrindes.com.br`), logo o `DELETE` filtrado remove **todos** - e o
  que a #418 afirma corretamente. `rule_alert_queue` e `rule_action_log` estao vazias (0 linhas), entao as duas
  delecoes previas sao no-op. Os 8 alertas do dono sao de 2026-08-07, com camera que nao existe (`cameras` = 0),
  ou seja tambem semeados. A branch da #465 ficou preservada na tag `arquivo/2026-12-08/migrations-perdidas-465`.
- **Merged x aplicado**: das 183 tabelas declaradas nas migrations, **10 nao existem em producao**. Nove sao
  planejamento antigo sem nenhum consumidor no codigo (`analysis_sessions`, `continuous_analysis_configs`,
  `rule_violations`, `camera_snapshots`, `stream_stats`, `recording_sessions`, `heatmap_data`,
  `notification_history`, `notification_templates`) - ficam como pendencia de produto, nao como bug.
  A decima e um bug real: `app_feedback` (N-242) tem consumidor nos dois lados
  (`src/components/FeedbackWidget.tsx:44` grava, `src/pages/AdminFeedbackPage.tsx:70,90` le e triagem) e a
  tabela nunca foi criada em producao - o widget responde erro ao usuario. A migration
  `20261206000000_feedback_widget.sql` ja esta na `main`, e idempotente (testada 2x em Postgres 16
  descartavel: tabela + 3 policies + 3 indices + 1 trigger) e a RLS foi provada nos 4 caminhos — item N-447 **aplicado em producao**
  (medido em 13/12: `to_regclass('public.app_feedback')` resolve para a tabela).
- **Colunas**: das 2162 colunas de `public` em producao, 3 nao existiam em nenhuma migracao - `cameras.user_id`,
  `alerts.user_id` e `rules.user_id` (as colunas de dono das tabelas centrais, com FK `auth.users` e
  `DEFAULT auth.uid()`). Como `20260404155606_...` cria policies `USING (auth.uid() = user_id)` nelas, o replay
  morria com `column "user_id" does not exist`; a correcao entrou como
  `20260404150000_fix_user_id_cameras_alerts_rules_n446.sql` (N-446), com data anterior a essa migracao.
- **Realtime**: 23 tabelas em `supabase_realtime` em producao, 8 declaradas. As 15 restantes foram versionadas em
  `20261208190000_realtime_publication_orfos_n444.sql` (N-444). `postgres_changes` em tabela fora da publicacao nao
  falha nem avisa: a tela abre e congela, entao sem essa migracao um ambiente reconstruido perderia atualizacao ao
  vivo de agenda, grupos de monitor, mascaras, downloads do NVR, timelapse, pessoas cadastradas e eventos de zona.
- **Indices e policies**: 491 indices e 396 policies em `public`. Descontando particoes e indices de constraint
  (nascem da tabela-mae), 8 indices e 1 policy nao tinham declaracao - versionados em
  `20261208192000_indices_e_policy_orfos_n445.sql` (N-445). As 4 policies `Users can * own ppe_configs`, os
  triggers `set_ppe_*_updated_at`, `Users can view own roles` e `Users can manage their notification configs` sao
  duplicatas em producao das policies de `20251220_ppe_heatmap_tables.sql` / `user_roles` / `notification_configs`
  - nao foram versionadas de proposito.
- **Cron**: 77 jobs ativos em `cron.job`, 60 com `cron.schedule` no historico. Os 21 que so existiam no banco
  foram versionados em `20261208182000_cron_jobs_orfaos_n284.sql` (N-284); `daily-retention-cleanup` ficou de
  fora por ser duplicata de `visao-daily-retention`.

- **`app_feedback` aplicada em producao (2026-12-08)**: era a decima tabela do gap e a unica com consumidor dos dois lados (`FeedbackWidget` grava, `AdminFeedbackPage` le e triagem). Aplicada duas vezes seguidas com `psql -f` sobre o pooler (RC 0 nas duas; `create table if not exists` + `drop policy if exists`), medido depois: `tabela=1 policies=3 indices=3 triggers=1 rls=t` e `authenticated` com SELECT/INSERT/UPDATE/DELETE. O widget deixa de responder erro.
- **PR #418 mergeada e aplicada (2026-12-08, squash `69dc5a565`)**: 5 migrations, todas executadas no pooler com `ON_ERROR_STOP=1` e conferidas depois. (a) `20261207100000_limpa_alertas_semeados` -> `alerts` 24.312 -> **0** (todas `camera_id IS NULL` com nome de camera do `mockData.ts`; backup CSV de 5,6 MB guardado em `~/projetos/_tmp/copilot/alertas_semeados_20261208.csv` antes do DELETE); (b) `20261207110000_escalonamento_regras_n080` -> `alerts.escalation_level`/`last_escalated_at` presentes, `rule_alert_escalations` criada, `escalate_stale_rule_alerts` existe e o cron **149 `escalar-alertas-de-regra`** (`5-59/15 * * * *`) esta ativo, entao a escada sobe de verdade; (c) `20261207140000_analytics_api_v1` -> `analytics_alerts_series` e `analytics_recognition_series` (`CREATE OR REPLACE`, as versoes preexistentes foram sobrescritas pela declarada no repo); (d) `20261207160000_restaura_publication_realtime` -> `supabase_realtime` com **23** tabelas e `REPLICA IDENTITY FULL` nas 6 filtradas por coluna; (e) `20261207180000_retencao_video_por_camera` -> `video_clips.storage_path`/`thumbnail_storage_path`, indice `recording_configs_camera_user_uniq` e cron **147 `video-retention-cleanup`** (`45 3 * * *`) ativo.
- **Stashes**: os 2 stashes do clone nao tem trabalho perdido. `stash@{0}` (`useRealtimeAlerts`, +50 linhas) foi incorporado pela PR #360 e a versao da `main` e superconjunto (tem `channelSeq`, filtro de severidade e retorno `{alerts, isConnected}`); `stash@{1}` e so mudanca de modo de arquivo (`100755 -> 100644`), zero linhas.
- **Contrato publico da API recuperado (2026-12-08)**: a PR #402 (escrita de cameras, gravacoes, zonas e SDK) foi
  **fechada sem merge**, e o contrato ficou congelado no estado anterior — `public/openapi.yaml` declarava apenas
  `GET` em `/v1/cameras` e `/v1/cameras/{id}` (sem `POST`/`PATCH`/`DELETE`), sem `POST /v1/recordings` e sem
  `POST /v1/trigger-alert`, embora `supabase/functions/public-api/index.ts:406,425,452,486,738` implemente todas.
  Recuperado em duas PRs de documentacao: **#471** (squash `7ef4efe78`) repoe as 5 operacoes no YAML com os schemas
  de `_shared/publicApiSchemas.ts` (inclui `version` + **409** no `PATCH` e o enum dos 15 `alert_type`), e **#472**
  (squash `d6f46ab28`) corrige `docs/API_REFERENCE.md`, que pedia `rtsp_url`/`location:{lat,lng}` no `POST /cameras`
  (o schema real usa `location` texto + `latitude`/`longitude`) e nao documentava `POST /recordings` nem
  `POST /trigger-alert`.

## Componentes de UI orfaos — triagem de 2026-12-12

Sete modulos de UI foram triados por comparacao com a implementacao viva equivalente, arquivo por arquivo.
Nenhum foi ligado por "ligar": cinco continuam sem consumidor por serem duplicatas de algo que ja esta
na tela. Dois (PersonCardCompact e usePerformance) ja tinham consumidor e foram ligados pela PR #569
(squash `7b937d8b3`), em 2026-12-12 — esta tabela ficou desatualizada naquela rodada e foi corrigida em
2026-12-13, ao recontar importadores. O guarda de capacidade ficou LIGADO onde a capacidade realmente
existe (#586). Ligar os duplicados criaria dois controles para a mesma coisa.

| Arquivo                                           | Linhas | Disposicao  | Evidencia                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------- | ------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/dashboard/DashboardControlsBar.tsx`   | 76     | SUPERSEDIDO | A barra agruparia `SearchInput` + toggle de streams + `CameraLayoutControls` + `EventSimulator` + botao de mapa. O `DashboardV2` ja tem todos: `:217` `SegmentedControl` para `viewMode` (grade/stream/mapa), `:242` `Select` de `gridLayout` (1x1..lista), `:365` `SearchInput` com contagem de cameras/alertas, `:431` mapa condicionado a `settings.showMap` e `CameraMap`. Usar a barra duplicaria o seletor de layout e o toggle de mapa na mesma tela                                                                                                                                                                                                    |
| `components/NotificationConfig.tsx`               | 337    | SUPERSEDIDO | Versao legada da tela. A viva e `pages/NotificationSettingsPage.tsx:8-12` com `notification-settings/{useNotificationConfig,ChannelsTab,ScheduleTab,FiltersTab,WebhooksTab}`, que persiste em `notification_configs` (`useNotificationConfig.ts:17-90`). O legado guarda estado proprio (`onChange`/`onSave` do pai), nao le o banco, e tem `_addPhone`/`_removePhone` (linhas 95/107) mortos com underscore — a UI de SMS foi removida e o handler ficou. O module vivo ja cobre email, SMS/WhatsApp, webhook, severidade e agendamento                                                                                                                       |
| `components/notifications/notificationHelpers.ts` | 58     | OBSOLETO    | `createListHelpers` opera sobre `NotificationConfigData`, o tipo do legado acima. Nenhum dos cinco arquivos de `notification-settings/` usa helpers: cada um faz o `onUpdate({...})` direto                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `components/person-card/PersonCardCompact.tsx`    | 57     | LIGADO      | **Ligado em 2026-12-12 (#569)**: `src/pages/RecognitionLogsPage.tsx:29` importa o card e o monta na lista filtrada, alimentado por `personFromRegistered()` (`src/components/person-card/personFromRegistered.ts`), que traduz `registered_persons` -> `Person`. O `components/people/PersonCard` continua sendo o card de `pages/PeoplePage.tsx:24,212`: sao telas diferentes (cadastro de pessoas x log de reconhecimento), entao nao ha duplicidade                                                                                                                                                                                                         |
| `components/analytics/analyticsConstants.ts`      | 45     | OBSOLETO    | Paleta paralela a `constants/chartColors.ts`, que e a viva (`AnalyticsPage`, `ALPRDashboard`, `zonesConfig`, `cameraMapPopup`, `types/zones/helpers`). `AlertTrendsChart.tsx:52-59,142-152` — unico grafico com mapa de tipo/severidade — usa categorias que a constante nao tem (`productivity`, `intrusion`), entao ligar exigiria inventar categoria nova. Corrigir a cor de `security` (0,84%,60% -> 0,72%,51%) seria mudanca visual sem pedido                                                                                                                                                                                                            |
| `components/ui/motion/motionVariants.ts`          | 47     | OBSOLETO    | Dez componentes usam `framer-motion` (`EnhancedCameraGrid`, `BottomNavigation`, `RuleCard`, `SwipeableView`, `WidgetWrapper`, ...) e cada um declara as proprias transicoes inline; nenhum importa as variantes                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `hooks/usePerformance.ts`                         | 52     | LIGADO      | **Ligado em 2026-12-12 (#569)**: os dois exports tem consumidor vivo — `usePerformanceMonitor` instrumenta `src/components/scanner/DetectedRisksCard.tsx:11,34` (avisa no console de DEV quando o render passa de 16 ms) e `useInView` monta o grafico da timeline de `src/pages/EventAlertsDashboardPage.tsx:26,110` so quando o bloco entra na viewport. A classificacao anterior ("sem consumidor hoje") media so os importadores no momento da triagem e ficou obsoleta no mesmo dia                                                                                                                                                                       |
| `components/permissions/RequireCapability.tsx`    | 48     | LIGADO      | **Ligado em 2026-12-13 (#586)**: nos botões de cadastro de câmera em `src/pages/CamerasPage.tsx`, que antes só verificavam papel e ofereciam ação a quem não tem a capacidade. Os quatro botões passaram a ficar embrulhados em `<RequireCapability capability="cameras.manage">`, que resolve pela mesma RPC `my_capabilities()` de `useCapabilities`. O `CameraIoPanel.tsx` **continua** com a mensagem por porta (`REFUSAL_LABEL.missing_capability`): o guard genérico não substitui explicação por porta. Coberto por `src/components/permissions/__tests__/requireCapability.test.tsx` (84 l.) e por 11 l. novas em `CamerasPage.monitorGroups.test.tsx` |

**Correcao aplicada nesta triagem** — `components/notification-settings/ChannelsTab.tsx` nao e orfao, mas
carregava dois residuos do mesmo abandono: `RecipientList` recebia `testChannel` e `onTest` que eram
renomeados para `_testChannel`/`_onTest` e nunca usados (o teste por canal ja existe no cabecalho de cada
card), e o card de Webhook envolvia o `RecipientList` em um segundo `CardContent` (padding duplicado, HTML
com `CardContent` dentro de `CardContent`). Props mortas removidas, aninhamento desfeito; comportamento
coberto por `src/__tests__/components/channelsTab.test.tsx` (7 casos: canais, teste por canal, listas
condicionais, add/remove/duplicata/vazio/Enter).

## Órfãos restantes de `src` — triagem de 2026-12-14

Recontagem por importador nas mesmas 25 entradas da varredura de 2026-12-08, agora uma a uma contra a
implementação viva. Doze são `.stories.tsx` (catálogo Storybook, fora do app). As demais:

| Arquivo                                        | Linhas | Disposição  | Evidência                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------- | ------ | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/ptz/lib/calibrationRules.ts`       | 74     | LIGADO      | **Ligado em 2026-12-14 (#643)**: as regras puras existiam com 84 testes e o painel as ignorava — `PtzCalibrationPanel.tsx` mantinha `RECAPTURE_THRESHOLD_PCT = 10` local, `pick()` inline e validação min/max dentro do handler. Agora `computeRecaptureRequired`, `hasAnyRecaptureRequired` e `validateObservedRange` vêm do módulo; o teste de fronteira continua cobrindo os mesmos limites, mas passa a valer para a tela de fato (`PtzSetupWizard.tsx:757` monta o painel)                                                                           |
| `components/dashboard/DashboardCameraGrid.tsx` | 136    | SUPERSEDIDO | Grade de câmeras que nunca é montada. A tela viva é `pages/DashboardV2.tsx` (616 l.), que já separa `priorityCameras`/`normalCameras`, alterna grade/stream/mapa e embrulha cada card em zonas e regras de análise — o grid extraído usa `StreamCameraCard`, que renderiza HLS puro e perderia as sobreposições de zona da tela atual. Único consumidor é `src/__tests__/components/controlesInertes.test.tsx:12` (teste que existe para provar que os controles seguem inertes). Ligar = regressão visual                                                |
| `components/TableSkeleton.tsx`                 | 33     | SUPERSEDIDO | Duplicata de `components/PageSkeletons.tsx:50` (`TableSkeleton({ rows })`), que é o módulo exportado e consumido por `components/ProtectedRoute.tsx:28`. A cópia acrescenta só `columns`, parâmetro que nenhuma tela passa                                                                                                                                                                                                                                                                                                                                |
| `components/ui/carousel.tsx`                   | 240    | OBSOLETO    | Scaffold shadcn (embla) sem nenhum consumidor: nenhum arquivo de `src/` menciona `embla`/`useEmbla`/`carousel` além dele mesmo. Não é trabalho interrompido — é componente de biblioteca que o projeto nunca adotou                                                                                                                                                                                                                                                                                                                                       |
| `hooks/global-streaming/streamingTypes.ts`     | 59     | PLANEJADO   | Único arquivo de `hooks/global-streaming/` — descreve um gerente global de streams (`StreamConnection` com `hlsInstance`, `bitrate`, `latency`, `buffered`), mas não há hook, provider nem UI. O streaming real já existe por player em `hooks/video-stream/{useHLSConnection,useStreamStats,useStreamControls}.ts` + `hooks/useVideoStream.ts`, consumidos por `components/StreamPlayer.tsx`. Implementar o gerente seria funcionalidade nova (troca do modelo por player), não finalização de trabalho parcial — fica registrado aqui para quem retomar |
