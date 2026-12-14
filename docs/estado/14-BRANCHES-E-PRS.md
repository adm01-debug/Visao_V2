# 14 — Branches, PRs e merges: auditoria de zero perda

**Reconferido em 2026-12-13** (`1ac7e8a832`): o remoto tem 2.245 refs, e 1.608 delas não estão em `main` — todas em espaços de arquivo, nenhuma é ramo vivo: `pr/` (528), `origin-pull/` (388), `all/` (935: `pull/*/head`, `tags`, `autosave`, `heads`) e `origin-arquivo/` (380: `vigia`, `bundles`, `soltos`, `copilot`, `tmp-perdidas`, `apagadas`). Sob `origin/` existem 8 refs: `main` e os ramos das 6 PRs abertas. Ou seja, **nenhum ramo de agente (`claude/`, `codex/`, `devin/`) ficou fora de `main` sem PR** — a tabela abaixo continua válida item a item, e o número de 21 branches do levantamento original mudou de forma, não de conteúdo.
Levantamento feito em **2026-12-07** sobre `origin/main` (`0984f654`) e as 21 branches que
ainda existem no remoto. Objetivo: nenhuma branch é apagada sem prova de que o conteúdo dela
já está em `main` (Regra 5). O critério usado foi **existência e conteúdo** — não nome de
branch, não mensagem de commit, não número de PR.

## 1. Método

Para cada branch:

```bash
# 1) o commit está em main por conteúdo?
git cherry origin/main origin/<branch>        # '-' = patch equivalente já está em main
# 2) arquivos tocados pela branch existem em main?
for f in $(git diff --name-only origin/main...origin/<branch>); do
  git rev-parse origin/<branch>:"$f"   # hash do blob na branch
  git rev-parse origin/main:"$f"       # hash do blob em main
done
```

`git cherry` só reconhece patch idêntico; squash-merge muda o patch-id, então o resultado
`+` **não** significa "não incorporado". Por isso a decisão final foi sempre por blob em
`main` + leitura do trecho.

## 2. Resultado — 20 branches, nenhum trabalho perdido

| Branch                                             | Conteúdo                                                                                           | Veredito                      | Evidência                                                                                                             |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `claude/feat-dwell-sessions-produtor-1214-2300`    | `process-frame` grava `dwell_sessions` via RPC                                                     | **incorporado**               | bloco `3.1.1` existe em `main` (`process-frame/index.ts:423-482`), `N-075` marcado ✅ no inventário                   |
| `claude/feat-api-escrita-n184-200-1207-1930`       | `POST/PATCH/DELETE /v1/cameras`, `/v1/zones`, `/v1/recordings` + schemas Zod + SDK                 | **incorporado (reescrito)**   | `main` tem as 13 rotas (`public-api/index.ts:405-607`) e `_shared/publicApiSchemas.ts`, `src/sdk/visao-api-client.ts` |
| `claude/feat-api-escrita-cameras-zonas-1213-0400`  | idem, versão anterior da mesma entrega                                                             | **incorporado**               | mesmas rotas e schemas em `main`                                                                                      |
| `claude/fix-epi-vision-n114-recupera-1208-0500`    | `lib/vision/*` (pipelines, observada, hold), `useVisionFleetCycles`, `VisionFleetPanels`           | **incorporado**               | os 8 arquivos existem em `main`                                                                                       |
| `claude/feat-sdk-presence-dwell-n191-1208-0200`    | guarda-chuva de SDK + presence + dwell + modo daltônico                                            | **incorporado**               | 16 dos 18 arquivos idênticos a `main`; os 2 restantes evoluíram em `main`                                             |
| `claude/feat-sdk-gerado-n198-1214-0100`            | `scripts/format-sdk.mjs`, geração do SDK                                                           | **incorporado**               | arquivos presentes em `main`                                                                                          |
| `claude/feat-presence-usuarios-online-1214-0215`   | `usePresence`, `OnlineUsersBadge`                                                                  | **incorporado**               | arquivos presentes; PR #414 mergeada                                                                                  |
| `claude/feat-modo-daltonico-n232-1214-0145`        | `ThemeProvider` colorblind                                                                         | **incorporado**               | arquivos presentes; PR #414 mergeada                                                                                  |
| `claude/feat-feedback-widget-n242-1214-0230`       | widget de feedback + `AdminFeedbackPage` + migration                                               | **incorporado**               | arquivos presentes; PR #414 mergeada                                                                                  |
| `claude/feat-evidence-share-link-n084-1207-0330`   | `EvidenceSharePage`, edge `evidence-share`, `evidence_share_links`                                 | **incorporado**               | página, edge e migration em `main`; tabela criada em produção                                                         |
| `claude/fix-share-link-n084-recupera-1208-0400`    | mesma entrega, recuperação                                                                         | **incorporado**               | idem                                                                                                                  |
| `claude/feat-historico-acoes-regra-n077-1207-0320` | `RuleActionLogPanel`, `OfflineClipsPanel`, `RetentionSettingsPanel`                                | **incorporado**               | 40 dos 66 arquivos idênticos; os 3 componentes-chave em `main`                                                        |
| `claude/feat-regras-code-docs-1207-1200`           | mesma entrega + docs                                                                               | **incorporado**               | idem                                                                                                                  |
| `claude/feat-webhook-eventos-n185-1213-0200`       | catálogo de eventos, `webhook_deliveries`, retry, UI Webhooks                                      | **incorporado**               | 43 dos 66 idênticos; PR #417 mergeada                                                                                 |
| `claude/fix-tiering-finally-500-0512-1340`         | `storage-tiering-orchestrator` sem `TypeError` no `finally` + segredo em todas as edges protegidas | **incorporado**               | 100% dos arquivos idênticos a `main`                                                                                  |
| `claude/fix-limpa-cameras-recuperada-0512-1440`    | migration `limpa_cameras_ficticias_completo`                                                       | **incorporado**               | `supabase/migrations/20261205132000_limpa_cameras_ficticias_completo.sql` em `main`                                   |
| `claude/docs-edges-deno-readme-0612-0730`          | docs de edges/Deno + 23 commits                                                                    | **incorporado**               | 37 dos 61 arquivos idênticos; os demais evoluíram em `main`                                                           |
| `claude/chore-redige-prefixo-pat-1208-0900`        | redação do prefixo de PAT em 4 docs                                                                | **incorporado**               | `git cherry` = 0 commits sem patch em `main`                                                                          |
| `claude/fix-recupera-docs-perdidos-1207-1900`      | recuperação de docs                                                                                | **incorporado**               | `git cherry` = 0                                                                                                      |
| `claude/feat-regras-n077-recupera-1208-0700`       | 5 migrations (N-080, analytics, publication, retenção, limpeza de alertas)                         | **parcial — 1 item pendente** | ver §4 (PR #418)                                                                                                      |
| `contexto`                                         | 10 commits do bot `chore(contexto)`, sem merge-base com `main`                                     | **obsoleto**                  | só arquivos de contexto regenerados; nenhum código                                                                    |

## 3. O que foi recuperado nesta rodada

| PR   | Branch                                                   | Conteúdo                                            | Merge       |
| ---- | -------------------------------------------------------- | --------------------------------------------------- | ----------- |
| #433 | `claude/fix-zona-coordenadas-1208-1330`                  | matcher de zona lê `coordinates`                    | `dd3923e50` |
| #434 | `claude/chore-auditoria-estado-1208-1400`                | §6 do estado real do banco                          | `59a6c3a2d` |
| #435 | `claude/feat-bbox-deteccao-1208-1430`                    | `detectionGeometry.ts` + `bounding_box`             | `1f8bfa701` |
| #417 | `claude/feat-webhooks-n185-n188-recupera-1208-0600`      | eventos, deliveries, retry, UI Webhooks             | `3581675ed` |
| #437 | `claude/feat-regra-zona-cliente-1208-1530`               | regra de zona com prova de posição (N-442)          | `81e7bb032` |
| #414 | `claude/feat-recupera-agentes-n191-n242-1208-0100`       | feedback widget + presence                          | `3ea816f79` |
| #439 | `claude/chore-reconcilia-migrations-1208-1730`           | reconciliação de migrations + triagem de órfãos     | `2e60970be` |
| #440 | `claude/feat-regras-migrations-n080-retention-1208-1800` | escalonamento (N-080) + retenção por câmera (N-088) | `9cad6debe` |
| #438 | `claude/fix-realtime-publication-1208-1700`              | publication realtime com 23 tabelas (N-443)         | `10102e64`  |
| #441 | `claude/chore-inventario-zona-realtime-1207-1430`        | inventário N-442/N-443, N-080/N-088 fechados        | `0984f654`  |

## 4. O que continua pendente — e é o único item

`supabase/migrations/20261207100000_limpa_alertas_semeados.sql` (PR **#418**): apaga as
**24.312 linhas** de `public.alerts` com `camera_id IS NULL` (4 mensagens sintéticas repetidas
6.078 vezes cada). É deleção de dado em produção — Regra 8, precisa de `APROVADO` do dono.
Backup em CSV já exportado antes de qualquer ação. As outras 4 migrations da #418 são no-op
conferido no banco ou já estão em `main`.

## 5. Migrations aplicadas em produção nesta rodada

| Migration                                            | Efeito conferido                                                                                                                          |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| lote `20261204130000`…`20261206140000` (17 arquivos) | `evidence_share_links`, backoff de alerta offline, `internal_cron_secrets`, `purge_cron_job_run_details`, `webhook_*`, `set_ptz_password` |
| `20261205190000`/`220000`/`221000`, `20261206000000` | `webhook_deliveries`, `webhook_retry_queue`, `webhook_event_cursor`                                                                       |
| `20261207110000`                                     | `alerts.escalation_level`, `last_escalated_at`, `rule_alert_escalations`, `escalate_stale_rule_alerts()`                                  |
| `20261207180000`                                     | `run_video_retention_cleanup()`                                                                                                           |
| `20261208170000`                                     | publication `supabase_realtime` 20 → 23; `REPLICA IDENTITY FULL` em 6 tabelas                                                             |

`20261203210000_espalha_crons_startup_timeout.sql` **não tem como ser aplicada**: usa
`cron.alter_job` por id numérico e o job 36 não existe mais. O efeito dela já está em
`cron.job` (horários espalhados, 77 jobs ativos).

## 6. Branches locais do clone — 137 heads auditados

O clone tem 137 heads locais; 119 deles estão 100% em `origin/main` (0 commits à frente) e
18 têm commits à frente. Como `git cherry` não serve (squash troca o patch-id), a prova foi por
**conteúdo**: para cada arquivo tocado, comparei a versão da branch com a de `main` e, quando os
blobs divergiam, li o diff para decidir qual lado é mais novo.

| Branch local                                                                                                | Diff            | Veredito                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `p225` (6 commits, a11y/e2e)                                                                                | 55 arquivos     | **superado** — as correções de a11y já estão em `main` (`PanicButton` fora do `MainLayout`, `aria-label` nos controles) e `main` evoluiu mais: `App.tsx` de `p225` não tem `InstallBanner`, `FeedbackWidget`, `FilterPersistenceProvider`, `AdminFeedbackPage` nem `EvidenceSharePage`; o spec de a11y de `main` tem guarda de rota e filtro de animação infinita que `p225` não tem; os 4 helpers de e2e são byte a byte idênticos |
| `claude/feat-exclusao-conta-ui-261126-1916`                                                                 | 16 arquivos     | **superado** — `storagePurge.ts` de `main` lista 7 buckets (`person-photos`, `nvr-recordings`, `camera-thumbnails`, `heatmap-snapshots`, `recordings`…), a da branch lista 4 e ainda documenta `faces` como pendência que `main` já esclareceu (bucket inexistente em produção)                                                                                                                                                     |
| `claude/feat-backup-config-ui-261126-1935`                                                                  | 16 arquivos     | **incorporado** — `SettingsBackupCard.tsx`, `redactWebhookUrl.ts`, `tests/rls/settings-backup-import.sql` e a migration `20261127120000` têm o mesmo blob em `main`                                                                                                                                                                                                                                                                 |
| `claude/fix-cron-jobs-projeto-vivo-261126-2211`                                                             | 5 arquivos      | **incorporado** — a migration `20261126221000_cron_edge_function_url_helpers.sql` está em `main` numa versão posterior; produção tem `edge_function_url`, `edge_function_cron_headers` e `edge_function_cron_extra_headers`, usadas por 19 dos 77 jobs                                                                                                                                                                              |
| `claude/chore-deps-consolidado-261111`, `claude/fix-main-verde-261111`                                      | ~36/53 arquivos | **superado** — divergem em `package-lock.json`, `package.json` e docs; o conteúdo de código já está em `main`                                                                                                                                                                                                                                                                                                                       |
| `claude/fix-onvif-striptags-0512-0430`                                                                      | 3 arquivos      | **equivalente** — `main` já zera a entrada quando sobra `<`/`>` e remove `script`/`iframe`/`style` antes de tirar as tags de formato; a branch só troca a estratégia                                                                                                                                                                                                                                                                |
| `claude/fix-limpa-cameras-seed-0412-1400`                                                                   | 2 arquivos      | **superado** — `main` tem `20261205132000_limpa_cameras_ficticias_completo.sql`; produção está com `cameras = 0`                                                                                                                                                                                                                                                                                                                    |
| `style/prettier-main-29-10`, `style/prettier-migrate-helper-29-10`, `fix/remove-hardcoded-secrets-20261101` | 1–23 arquivos   | **obsoleto** — só formatação e `migrate-helper`, edge que não existe mais em `main` (removida no encerramento do plano de migração)                                                                                                                                                                                                                                                                                                 |
| `claude/fix-rule-editor-cameras-reais-0512-0700`                                                            | 1 arquivo       | **obsoleto** — `main` não tem `RuleEditor`; regras são editadas por `components/automation/RuleFormDialog.tsx`. Ressuscitar seria código morto                                                                                                                                                                                                                                                                                      |

Método automatizado usado para chegar nesses 18: para cada branch, extraí as linhas **adicionadas**
por `git diff origin/main...<branch>`, normalizei espaços e verifiquei presença no arquivo
correspondente de `main`; só 8 branches passaram de 25% de linhas ausentes e foram lidas uma a uma.
Nenhuma delas contém trabalho que `main` não tenha.

## 6.1 Segunda varredura das heads locais (2026-12-09)

Sobraram 17 heads locais `claude/*` depois da limpeza da secao 8. Cada uma foi conferida
**arquivo por arquivo** contra `origin/main` (`286106b9e`): o blob do arquivo foi comparado
com o de `main` e, quando diferente, **cada linha adicionada** pela branch foi procurada no
conteudo de `main`. Uma branch so foi considerada incorporada quando nenhuma linha ficou de
fora — exceto o contador vivo `> **Estado atual (dd/mm/aaaa) ... NN ok · NN parcial · NN nao`
do `10-PLANEJADO-VS-IMPLEMENTADO.md`, que `main` ja avancou e por isso nunca coincide.

| Branch local                           | Arquivos | Linhas ausentes em `main` | Situacao                 |
| -------------------------------------- | -------- | ------------------------- | ------------------------ |
| `chore-deno-config-n295`               | 2        | 0 (so o contador)         | incorporada — N-295 ok   |
| `chore-inventario-n167`                | 1        | 0                         | incorporada              |
| `chore-inventario-n295`                | 1        | 0                         | incorporada              |
| `chore-inventario-webhooks`            | 2        | 0                         | incorporada              |
| `chore-triagem-pendentes-supersedidos` | 1        | 0                         | incorporada              |
| `chore-triagem-refs-arquivados`        | 1        | 0                         | incorporada              |
| `docs-api-reference-escritas`          | 1        | 0                         | incorporada              |
| `docs-openapi-escritas`                | 1        | 0                         | incorporada              |
| `feat-fila-offline-220`                | 3        | 0                         | incorporada              |
| `feat-regras-n077-recupera`            | 4        | 0                         | incorporada              |
| `feat-resend-templates-n056`           | 3        | 0                         | incorporada              |
| `feat-selo-exportacao-n092`            | 6        | 0                         | incorporada              |
| `feat-status-sistema-n244`             | 7        | 0                         | incorporada              |
| `feat-sugere-regra-por-zona`           | 4        | 0                         | incorporada              |
| `fix-health-timeout`                   | 1        | 0                         | incorporada              |
| `fix-idiomas-es-226`                   | 3        | 0                         | incorporada              |
| `chore-migrations-perdidas`            | 2        | **14 (so comentarios)**   | incorporada — ver abaixo |
| `feat-email-relatorio-n056`            | 1        | **3**                     | conteudo na **PR #457**  |

`chore-migrations-perdidas` tinha 14 linhas de diferenca nas duas migrations
(`20261207100000_limpa_alertas_semeados.sql` e `20261207140000_analytics_api_v1.sql`).
Removendo os comentarios, o SQL das duas versoes e **identico** — a diferenca era so texto de
cabecalho, e as afirmacoes divergentes sobre o que a migration faz foram resolvidas a favor de
`main`, que e o historico efetivamente aplicado em producao.

`feat-email-relatorio-n056` guarda `20261208200000_report_email_daily.sql`, que nao existe em
`main` porque o trabalho segue vivo na **PR #457** (regra 8, depende de autorizacao). A branch
fica como esta.

## 7. Estado do banco depois de tudo (2026-12-07 16:45 UTC)

| Medida                                                                                 | Valor                                          |
| -------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `cameras`                                                                              | 0                                              |
| `zones`                                                                                | 0                                              |
| `rules`                                                                                | 9                                              |
| `alerts`                                                                               | 24.312 (todas sintéticas, `camera_id IS NULL`) |
| `cron.job`                                                                             | 77, todas ativas                               |
| `pg_publication_tables` (`supabase_realtime`)                                          | 23                                             |
| funções internas executáveis por `anon`                                                | 0                                              |
| `camera_events`, `event_detections`, `dwell_sessions`, `zone_events`, `ppe_violations` | 0                                              |

## 8. Fechamento da limpeza e o único conteúdo realmente recuperado

Depois das seções 2 a 6, a limpeza foi executada em 2026-12-07 e 08:

| Medida                                           | Antes | Depois |
| ------------------------------------------------ | ----- | ------ |
| heads locais no clone                            | 137   | 3      |
| branches remotas `claude/*`                      | 21    | 1      |
| tags de arquivo `arquivo/2026-12-07/*` no remoto | 20    | 131    |

Cada head local com commits à frente de `main` foi etiquetada como
`arquivo/2026-12-07/local-<slug>` e enviada ao GitHub **antes** de ser apagada
(`git ls-remote --tags` confirma 111 novas tags). Nada existiu apenas no disco.

Das 137 heads, **uma** guardava conteúdo que `main` não tinha: `claude/docs-edges-deno-readme-0612-0730`,
com 8 `README.md` de edge functions. `main` tinha **zero** README em `supabase/functions/`. Os 8 arquivos
foram recuperados em `supabase/functions/<edge>/README.md`, cada afirmação conferida contra o código antes
de entrar (PR #443):

| README           | Afirmação corrigida na recuperação                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------ |
| `analyze-image`  | não verifica JWT no código — depende só de `verify_jwt` do gateway                                                 |
| `compare-faces`  | idem                                                                                                               |
| `detect-faces`   | idem                                                                                                               |
| `frame-producer` | autentica por `Authorization: Bearer <SERVICE_ROLE_KEY>` **ou** `x-internal-secret` contra `internal_cron_secrets` |
| `process-frame`  | exige `auth.getUser()` **e** vínculo em `organization_members` da organização do corpo                             |
| `public-api`     | aceita apenas `Authorization: Bearer`, com rate limit por chave                                                    |
| `cron-watchdog`  | usa `assertCronSecret` (`_shared/cronGuard.ts`), não senha em query string                                         |
| `admin-users`    | chama `rpc('has_role', { _role: 'admin' })` antes de qualquer ação                                                 |

Também foi criado `supabase/functions/README.md`, que não existia: índice das 82 edges e a tabela dos
4 padrões reais de proteção. O `README.md` de `supabase/functions/` da branch antiga foi descartado
porque dizia "8 Edge Functions" quando existem 82.

As demais heads da seção 6 não foram recuperadas porque o conteúdo delas é **superado** ou **obsoleto**
frente a `main` — a tabela registra qual dos dois casos e a evidência.

### O que continua aberto de propósito

| Item                                                   | Por que não foi tocado                                                              |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| PR #418 (`claude/feat-regras-n077-recupera-1208-0700`) | aplica migrations que apagam 24.312 alertas; decisão destrutiva é do dono (Regra 8) |
| 6 PRs do dependabot                                    | bump de dependências; CI decide, não é trabalho de agente a preservar               |
| deploy Vercel                                          | HTTP 402 `DEPLOYMENT_DISABLED` — bloqueio de conta, não de código                   |

## 9. Commits inalcançáveis — `git fsck` (2026-12-14)

As auditorias anteriores (seções 1–8) cobriram branches, PRs e tags. Faltava a camada que **nenhuma
referência aponta**: `git fsck --unreachable --no-reflogs` achou **339 commits** inalcançáveis, todos
de 2026-12-07 a 2026-12-14 — trabalho de agente que ficou sem branch, sem PR e sem tag.

**Nada foi apagado.** Os 339 foram enviados para o remoto como `refs/arquivo/unreachable-20261214/<sha>`
(326 novos + 13 que já existiam de rodadas anteriores, **0 falhas**). As 56 heads locais `claude/*`
também foram arquivadas em `refs/arquivo/soltos-20261214/*` (101 refs) e a verificação
`git rev-list --count <sha> --not --remotes=origin --tags --glob='refs/arquivo/*'` deu **0 órfãs**.

### 9.1 Triagem — 145 commits com conteúdo diferente de `main`

Filtrando o ruído (`WIP on`, `index on`, `chore(contexto)`, fotos completas de 5k–66k arquivos) sobram
**180 commits reais / 1.418 pares commit:arquivo**. Desses, **145** têm conteúdo que difere de `main`
e **não estão contidos** nela (`git rev-list --count <commit> --not origin/main` ≥ 1).

Nenhum dos 145 toca arquivo inexistente em `main` (`aus=0` em todos) — o que já indicava versões
anteriores de trabalho entregue, não código inédito.

Prova em duas camadas:

1. `git rev-list --objects origin/main -- <121 caminhos tocados>` → **2.003 blobs** que já passaram pela
   `main` nessas trilhas. Dos **363 pares** commit:arquivo, **87** têm blob **idêntico byte a byte** a um
   desses — o conteúdo exato já esteve em `main`.
2. Para os 276 restantes, comparação de conteúdo: os identificadores introduzidos pelo commit foram
   procurados no arquivo atual da `main`. **90 dos 137 pares de código estão 100% presentes**; os 47
   restantes foram conferidos um a um, abaixo.

### 9.2 Onde cada candidato vive hoje

| Candidato (fsck)                                      | Assunto                                 | Onde o trabalho está                                                                                                                                           |
| ----------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `2b7e6038a` / `3dd69effa`                             | widget de feedback (N-242) + mutation   | `main`: `src/components/FeedbackWidget.tsx`, `src/pages/AdminFeedbackPage.tsx`, migration `20261206000000_feedback_widget.sql` (tabela `app_feedback` com RLS) |
| `a1d296927` / `e7b3d3ed4`                             | barra de status (N-244/N-335)           | `main`: `src/components/SystemStatusBar.tsx` montado em `MainLayout.tsx:82`, `src/lib/systemStatus.ts`, `systemStatusFetch.ts` + testes                        |
| `f9266a338`                                           | histórico/teste de webhook (N-188)      | `main` tem versão **posterior**: guarda compartilhada `_shared/webhookUrlGuard.ts` e auth real por `auth.getUser()`                                            |
| `21ee609ab` / `3ce6932f9` / `b05c8e668` / `d42d9b4bf` | Web Push (N-051)                        | `main`: `20261208234000_web_push_subscriptions.sql` + `20261208234100_web_push_dispatch_trigger.sql` (timestamps renomeados)                                   |
| `6af42d40e` / `8ac1a64b2` / `a4204ea45`               | chaves de API na sidebar (N-182)        | `main`: `categories.ts:429` (`api-usage`), `bottomNavData.ts:173`, rota em `App.tsx:986`                                                                       |
| `949e20200` / `d538234f4`                             | `start_date`/`end_date` no contrato v1  | `main`: `public-api/index.ts:148-151,490-491` aceita os dois nomes (N-199); `openapi.yaml` documenta `from`/`to`                                               |
| `f52038c59`                                           | senha do Redis no compose               | **PR #619** aberta (Regra 8 — infra)                                                                                                                           |
| `11e3bc61e`                                           | escalada não escala despachante mudo    | **PR #609** aberta (Regra 8 — DDL)                                                                                                                             |
| `eda04541b`                                           | alerta de particionamento fantasma      | **PR #615** aberta (Regra 8 — DDL)                                                                                                                             |
| `99d31541f`                                           | vigia não cobra rotina sem cron         | **PR #607** aberta (Regra 8 — DDL)                                                                                                                             |
| `7e01bfbe2`                                           | limpa câmeras semeadas                  | **PR #599** aberta (Regra 8 — deleção de dado)                                                                                                                 |
| `50fcca065`                                           | revoga `EXECUTE` das rotinas internas   | já em `main` (#532/#537/#550)                                                                                                                                  |
| `5f60133a9` / `f4c20cb2e`                             | selftest de retenção ignora fotos reais | já em `main` (`tests/rls`, `scripts/check-*`)                                                                                                                  |
| `580a11eb6`                                           | centrais de monitoramento               | `main`: `src/pages/MonitoringCentersPage.tsx`                                                                                                                  |

### 9.3 Conclusão

Os commits inalcançáveis são **forks pré-merge** do mesmo trabalho: o agente commitou local, o resultado
foi para `main` por outra PR, e os commits originais ficaram soltos. Não há funcionalidade inédita
escondida neles — e o que ainda não está em `main` está nas 5 PRs abertas de Regra 8, com o mesmo
conteúdo.

Ficam preservados no remoto até decisão do dono sobre retenção:

- `refs/arquivo/unreachable-20261214/*` — 339 refs (commits inalcançáveis)
- `refs/arquivo/soltos-20261214/*` — 101 refs (heads locais `claude/*`)
