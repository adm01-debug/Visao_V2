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

| Arquivo                                                            | Linhas    | Importadores | Disposição  | Evidência                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------ | --------- | ------------ | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/hooks/zone-detection/matchesRuleZone.ts`                      | 65        | 0            | ESPELHO     | Espelho Deno em `supabase/functions/_shared/zoneMatcher.ts`; consumido por `process-automation-rules/index.ts:596` (`matchesRuleZone(rule, detection, zonesById, { requireDetection: true })`). O avaliador do cliente (`src/hooks/analysis/useRuleEvaluation.ts`) passou a exigir zona (N-442)                                                                                                                                         |
| `src/lib/testMode/isTestModeActive.ts`                             | 55        | 0            | ESPELHO     | `_shared/testMode.ts` importado por `send-telegram/index.ts:9-13` e `send-alert-notification/index.ts:12`; a tela de modo teste e `pages/TestModePage.tsx` (`App.tsx:92,831`) com implementação própria                                                                                                                                                                                                                                 |
| `src/hooks/useCamera.ts`                                           | 64        | 0            | SUPERSEDIDO | `useCameras.ts` (plural) é o hook vivo: `CamerasPage.tsx:20,130` e `RecordingsPage.tsx:23`                                                                                                                                                                                                                                                                                                                                              |
| `src/hooks/useRecording.ts`                                        | 51        | 0            | SUPERSEDIDO | `RecordingsPage.tsx:23` usa `useCameras` e a retenção vem de `useRecordingRetention.ts`                                                                                                                                                                                                                                                                                                                                                 |
| `src/hooks/useSettings.ts`                                         | 352       | 0            | SUPERSEDIDO | `contexts/SettingsContext.tsx:39` exporta o `useSettings` vivo, dentro do `SettingsProvider`                                                                                                                                                                                                                                                                                                                                            |
| `src/hooks/useFleetHealthEndpoint.ts`                              | 72        | 0            | SUPERSEDIDO | `CameraFleetHealthPage.tsx:25` consulta `supabase` direto; a edge `fleet-health` existe                                                                                                                                                                                                                                                                                                                                                 |
| `src/hooks/useVisionPipeline.ts` / `useVisionMetrics.ts`           | 141 / 83  | 0            | SUPERSEDIDO | `components/vision/VisionFleetPanels.tsx:23-24` usa `lib/vision/pipelineFleet` + `lib/vision/pipelineMetrics`                                                                                                                                                                                                                                                                                                                           |
| `src/hooks/useAlarmRecurrenceQueue.ts`                             | 211       | 0            | SUPERSEDIDO | A camada viva é `useChronicSeries.ts` + `lib/alarms/{alarmEpisodeBridge,chronicSeriesBoard,episodeCommandQueue}.ts`, consumidos por `ChronicSeriesCard.tsx`                                                                                                                                                                                                                                                                             |
| `src/hooks/useFaceRecognition.ts`                                  | 334       | 0            | PENDENTE    | `_shared/storagePurge.ts:26-28` registra que ele e "o unico codigo que escreveria" no bucket `faces`, que nem existe em `storage.buckets`; `:92` usa `.from('faces' as never)` — a feature nunca foi ligada na UI; cadastro hoje é `components/people/PersonFormDialog.tsx`                                                                                                                                                             |
| `src/hooks/useAnalysisStream.ts` / `useCameraStreamUrl.ts`         | 66 / 10   | 0            | PENDENTE    | Resolvedores de protocolo HLS/WebRTC/RTSP sem consumidor; o player vivo (`VideoStreamPlayer.tsx`) resolve URL por dentro                                                                                                                                                                                                                                                                                                                |
| `src/lib/alarms/admissionOrphanAlert.ts` / `admissionRetention.ts` | 220 / 213 | 0 UI         | CONSUMIDO   | **Tem consumidor** fora da UI: `scripts/check-admission-orphan.ts`, `scripts/check-admission-retention.ts`, `scripts/simulate-wave230-admission-retention.ts`, `scripts/simulate-wave234-orphan-alert.ts` e `lib/alarms/__tests__/admissionOrphanAlert.test.ts`. A triagem anterior dizia “sem consumidor”; conferido em `main` em 2026-12-08 — os quatro scripts importam os dois módulos. Não é código morto, é automação de admissão |
| `src/lib/sanitization.ts`                                          | 101       | 0            | PENDENTE    | 7 helpers (`sanitizeHtml`, `sanitizeSql`, `sanitizeFilename`, `sanitizeUrl`, `sanitizeJson`, `stripHtml`, `escapeSpecialChars`). O único `dangerouslySetInnerHTML` do app (`components/ui/chart.tsx:73`) injeta variáveis CSS, não HTML de usuário — por isso os helpers não têm onde entrar hoje                                                                                                                                       |
| `src/config/lazyRoutes.ts`                                         | 17        | 0            | OBSOLETO    | `App.tsx` declara os mesmos `lazy(() => import(...))` inline (`:92` e vizinhos)                                                                                                                                                                                                                                                                                                                                                         |

## UI sem consumidor (genéricos)

Já catalogados em `02-LOGICA.md:181-184`: biblioteca de hooks genéricos reexportada por barrel morto,
utilitários (`useLatest`, `useMap`, `useSet`, `useQueue`, `useFilter`, `usePagination`, `useOnScreen`,
`useInfiniteScroll`, `useCopyToClipboard`, `useLongPress`) e componentes de UI sem uso
(`AccessDenied`, `AlertDetail`, `DateRangePicker`, `Pagination`, `Gauge`, `LoadingOverlay`,
`NotificationSettings`, `TelegramSettings`, `ui/carousel`, `ui/StepIndicator`…). Nenhum tem tabela,
edge ou coluna própria: são apresentação pura — **OBSOLETO** como feature, preservados no repo.

## Duplicatas de componentes já resolvidos

| Órfão                                 | Vivo equivalente                                   | Prova                                                               |
| ------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------- |
| `src/components/PersonForm.tsx`       | `components/people/PersonFormDialog.tsx`           | `PeoplePage.tsx` importa o dialog                                   |
| `src/components/RecognitionLogs.tsx`  | `pages/RecognitionLogsPage.tsx`                    | a página tem implementação própria e é roteada                      |
| `src/components/SecuritySettings.tsx` | `components/security/*` + `pages/SecurityPage.tsx` | só o tipo é importado por `hooks/settings/types.ts`                 |
| `components/monitor-groups/*`         | —                                                  | **não era duplicata**: ligados em `CamerasPage.tsx` na #430 (N-440) |

## Stories

14 arquivos `src/components/widgets/*.stories.tsx` sem `.test`/importador: alimentam Storybook apenas.
Não são funcionalidade — **OBSOLETO** como feature, mantidos para a documentação visual.

## Itens propostos para o inventário mestre

Estes dois itens nascem aqui e serão registrados em `10-PLANEJADO-VS-IMPLEMENTADO.md` quando as PRs
#414 e #417 (que editam o mesmo arquivo) entrarem em `main` — registrar agora criaria conflito com
trabalho de outra sessão.

- **N-441 — triagem dos órfãos do frontend: ✅** (este documento). 78 arquivos sem importador cruzados com
  os `import` de `src/` e `supabase/functions/`: 4 ESPELHO de `_shared` usado por edge, 6 SUPERSEDIDO por
  implementação viva, 5 PENDENTE de funcionalidade exclusiva, 1 OBSOLETO, 4 duplicatas de componente e
  14 stories. Nenhum arquivo apagado.
- **N-442 — avaliador de regras do cliente exige `zone_id`: ✅** (resolvido na PR #437). `public.rules.zone_id`
  existe em produção e a edge `process-automation-rules` já aplicava a zona (`_shared/zoneMatcher.ts`, chamado
  em `index.ts:596`); o caminho client-side a ignorava e disparava em qualquer detecção do frame. Agora
  `useRuleEvaluation.ts` recebe `zonesById` e só dispara regra de zona com **prova de posição** (caixa dentro do
  perímetro, via `countPersonsInZone`); sem essa prova a regra fica `deferredToServer: true` e quem decide é a
  edge. `VideoStreamPlayer` calcula `hasZoneRules` e só busca zonas nesse caso (`useZonesById({ enabled })`), e
  `ZoneEditorSheet` grava `coordinates`, que o `normalizeGeometry` passou a aceitar (antes lia só `points`).
