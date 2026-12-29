# Banco de produção — estado real

**Medido em:** 2026-12-06 · **Projeto:** `pmzxbffnbenkmzpnbehb` (sa-east-1) · **Acesso:** pooler, apenas leitura.

Este arquivo é a fonte de verdade para tudo que o inventário `10-PLANEJADO-VS-IMPLEMENTADO.md` diz sobre tabelas,
buckets e partições. Doc antigo que citar tabela/bucket diferente disto está errado.

## 1. Storage — buckets existentes (10)

| Bucket              | Público | Limite |
| ------------------- | ------- | ------ |
| `avatars`           | não     | 2 MiB  |
| `camera-clips`      | não     | —      |
| `camera-continuous` | não     | —      |
| `camera-snapshots`  | não     | —      |
| `camera-thumbnails` | não     | 5 MiB  |
| `heatmap-snapshots` | não     | 5 MiB  |
| `nvr-recordings`    | não     | —      |
| `person-photos`     | não     | 10 MiB |
| `recordings`        | não     | 1 GiB  |
| `site-plans`        | não     | 20 MiB |

**Não existem** `face-images`, `exports` e `faces` — docs antigos que os citam usam `person-photos` (fotos de pessoa) e
`camera-thumbnails` (preview). Nenhum bucket é público: URL de mídia passa por `resolve-media-url`.

## 2. Partições

- Única tabela particionada de verdade: **`messages`** (`pg_partitioned_table`).
- `plate_detections` (100 linhas) e `recognition_logs` (250 linhas) são **tabelas comuns** (`relkind='r'`).
- As tabelas mensais `plate_detections_m2026_05…m2027_01` e `recognition_logs_m2026_*…m2027_01` existem **soltas**, sem
  `pg_inherits` apontando para as mães: são sobra da tentativa de particionamento.
- `ensure_future_partitions()` existe e escreve em `partition_maintenance_runs` (135 execuções), mas percorre
  `relkind='p'` e portanto não cria nada para essas duas. Três crons de partição (`ensure-future-partitions-daily`,
  `drain-default-partitions-daily`, `partition-backlog-sampler`) rodam sobre estrutura ausente.

Consequência prática hoje: nenhuma. 350 linhas no total. O rebuild (`ALTER TABLE … PARTITION BY RANGE (created_at)` +
migrar dados + `ATTACH PARTITION` das mensais + recriar índices) é migration de janela de manutenção e precisa de
aprovação do dono.

### 2.1 Remedido em 2026-12-13 ? o que o sweep dos 85 gates mostrou

Varredura individual de todas as 85 chaves `db:check:*` contra producao (a cadeia `db:check:all` usa `&&` e mascara
falhas): **84 verdes, 1 vermelho** ? `db:check:maintenance-alerts`. Nenhuma das "~40 falhas" de rodadas anteriores
reaparece; elas eram artefato da execucao encadeada.

O vermelho nao era de particionamento de dados, era de **alerta fantasma**: `evaluate_maintenance_alerts()` cobrava
`partition_maintenance` pela ultima linha de `partition_maintenance_runs` (2026-12-11 03:25), mas o cron
`ensure-future-partitions-daily` foi desligado de proposito em `20261211240000` porque `ensure_future_partitions()`
e no-op neste banco. A rotina nunca falhou (140 linhas, todas `ok=t`) ? ela parou. O critico ficava aberto para
sempre e `escalate_stale_maintenance_alerts()` o escalava a nivel 2 (`maintenance_escalation`, perfil operational).
A PR #597 propunha `maintenance_routine_retirements` + skip no avaliador + reconhecimento das escaladas filhas, e
foi **fechada sem merge**. O que entrou na `main` foi outro mecanismo, mais simples e auto-reversivel: a condicao
`particionamento_vivo` dentro de `evaluate_maintenance_alerts()` (`20261213140000`, reforcada por
`20261214014000`), que tira `partition_maintenance` da cobranca enquanto nao houver pai particionado em `public`
com `user_id` e volta a cobrar sozinha quando houver. Medido em producao em 2026-12-18:
`to_regclass('public.maintenance_routine_retirements')` = **NULL** (a tabela da #597 nunca existiu aqui),
`particionamento_vivo` = **false**, ultima execucao de `partition_maintenance_runs` em **2026-12-11 03:25**
(fora da janela de 48h, ou seja, silenciamento correto) e **0** incidentes criticos abertos. Resta **1** aberto,
de severidade `warning`: `dispatch_deliverability:maintenance_alerts_dispatch` - despachante sem canal externo
configurado (decisao de configuracao do dono, nao defeito de codigo).

Numeros remedidos agora:

| Metrica                                                 | Valor                                                        |
| ------------------------------------------------------- | ------------------------------------------------------------ |
| Tabelas particionadas reais em `public` (`relkind='p'`) | **0**                                                        |
| Tabelas `*_m20*` soltas em `public`                     | **108** (54 de `plate_detections`, 54 de `recognition_logs`) |
| Linhas nessas 108 (estimativa `reltuples`)              | **0**                                                        |
| Tabela particionada de verdade no banco inteiro         | apenas `realtime.messages` (7 filhos, ate `2026_12_16`)      |

A conclusao da secao 6 de `04-DADOS.md` continua valendo e agora esta quantificada: as 108 sobreviventes sao
**vazias**, portanto a reconstrucao de particionamento nao tem dado a migrar ? o que ela exigiria e apenas
`DROP` das sinalizadoras + recriacao com `PARTITION BY`, janela de manutencao e aprovacao do dono.

- Correção em 2026-12-13 (`20261213140000`): `evaluate_maintenance_alerts()` só cobra `partition_maintenance` quando
  existe pai particionado em `public` com `user_id` — a mesma condição de `ensure_future_partitions()`. Hoje é falso,
  então a rotina sai do resultado do vigia e os dois críticos fantasma foram reconhecidos (histórico preservado).
  Quando a condição voltar a ser verdadeira a rotina é cobrada sozinha, sem reaplicar nada.

## 3. Tabelas citadas por hooks da UI que não existem (7)

`notification_history`, `notification_templates`, `recording_sessions`, `continuous_analysis_configs`,
`analysis_sessions`, `rule_violations`, `camera_snapshots`.

Existem e estão em uso: `recording_configs`, `stream_recordings`, `ppe_configs`. Os equivalentes funcionais das ausentes
são `video_clips` (gravações), `alerts` + `useRealtimeAlerts` (notificações) e `camera-health-monitor` (saúde de câmera).

Criar tabela só para bater com doc antigo não é entrega: cada uma das 7 precisa da funcionalidade que a usa (hook + UI)
na mesma PR, com RLS e GRANT.

## 4. Como remedir

```bash
psql "$DATABASE_URL" -tA -c "SELECT id, public, file_size_limit FROM storage.buckets ORDER BY id;"
psql "$DATABASE_URL" -tA -c "SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_partitioned_table pt ON pt.partrelid=c.oid WHERE n.nspname='public';"
```

## 6. Contagens que definem o que o produto consegue fazer (2026-12-08)

Medido no pooler com `count(*)`, role `postgres` (`rolbypassrls`), portanto sem filtro de RLS.

| Tabela             | Linhas | O que isso significa                                                    |
| ------------------ | ------ | ----------------------------------------------------------------------- |
| `cameras`          | **0**  | Nenhuma câmera cadastrada: telas de câmera, monitoramento e mapa vazias |
| `zones`            | **0**  | Nenhuma zona: regra com perímetro, permanência e contagem sem alvo      |
| `rules`            | 9      | 9 regras reais, **0** com `zone_id` (todas valem para o frame inteiro)  |
| `camera_events`    | 0      | Nenhum evento de câmera registrado                                      |
| `event_detections` | 0      | Nenhuma detecção persistida                                             |
| `event_alerts`     | 0      | Nenhum alerta de evento                                                 |
| `ppe_violations`   | 0      | Nenhuma violação de EPI                                                 |
| `dwell_sessions`   | 0      | Nenhuma sessão de permanência                                           |
| `zone_events`      | 0      | Nenhum evento de zona                                                   |
| `alerts`           | 24.312 | 12.156 lidas (50%); último alerta em **2026-12-02**                     |

Cuidado ao ler isso: `pg_stat_user_tables.n_live_tup` está **desatualizado** e mente. Ele ainda reporta
`cameras = 50` (valor do último autovacuum, em 2026-12-05) e `rules = 1`, enquanto `count(*)` dá 0 e 9.
Também lista `cameras_seed_mock_20261202` como tabela existente, e ela já não existe. Só `count(*)` vale.

Consequências factuais:

- As 50 câmeras fictícias (seed de 2026-12-02) **já não existem** em produção. A migration
  `20261205132000_limpa_cameras_ficticias_completo.sql` (presente em `main`, não aplicada) seria um no-op
  hoje; aplicá-la não muda nada, só registra o estado.
- Nenhuma migration nova é necessária para "limpar câmeras": já está limpo.
- O pipeline de detecção está **parado por ausência de fonte**: sem câmera não há frame, sem frame não há
  detecção, sem detecção não há alerta novo. O último alerta é de 2026-12-02, véspera do seed.

## 7. Reconcíliação de migrations — 2026-12-08

`supabase_migrations.schema_migrations` tem apenas **25 linhas**, mas o schema real tem centenas de tabelas:
a maior parte do banco foi aplicada fora do CLI e nunca registrada. Comparar `version` com o nome dos
arquivos, portanto, não serve — a conferência abaixo foi feita **por existência de objeto**.

Aplicadas nesta data (todas já estavam em `main`, nenhuma altera dado de usuário):

| Migration                                            | Efeito verificado                                                                                         |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `20261204130000_regra_camera_offline`                | regra de câmera offline presente                                                                          |
| `20261204160000` a `20261205140000` (guarda de cron) | `edge_function_cron_extra_headers` + `internal_cron_secrets`; jobs de cron passam a levar `x-cron-secret` |
| `20261204220000_revoga_anon_funcoes_internas`        | `anon` executava 0 funções internas depois da migration                                                   |
| `20261204230000_camera_host_sem_credencial`          | `camera_host()` sem coluna de credencial                                                                  |
| `20261205010000_ptz_senha_cifrada`                   | `set_ptz_password` / `get_ptz_password` cifrados                                                          |
| `20261205020000_purge_cron_history_em_lotes`         | `purge_cron_job_run_details()` em lotes                                                                   |
| `20261205120000_offline_alert_backoff`               | `camera_health_state.offline_alert_count` existe — o backoff de alerta offline passa a valer              |
| `20261205132000_limpa_cameras_ficticias_completo`    | no-op hoje (0 câmeras); registra o estado                                                                 |
| `20261205160000` a `20261205170000` (agenda)         | `execute_camera_schedules`, `timelapse-capture-tick`, `frame-producer-tick`                               |
| `20261205190000_webhook_deliveries`                  | tabela `webhook_deliveries` (RLS on, 1 policy)                                                            |
| `20261205220000_webhook_retry_queue`                 | `webhook_retry_queue` + `webhook-retry-tick`                                                              |
| `20261205221000_agenda_webhook_retry`                | `webhook-events-dispatch-tick`                                                                            |
| `20261206000000_webhook_event_cursor`                | `webhook_event_cursor`                                                                                    |
| `20261206140000_evidence_share_links`                | tabela existia **não** (feature de link de evidência respondia erro); agora existe com RLS e 3 policies   |

Uma ficou de fora e está **obsoleta**: `20261203210000_espalha_crons_startup_timeout` usa `cron.alter_job`
por **id numérico** (31 a 119) e falha com `Job 36 does not exist`. Os horários que ela queria já estão
espalhados por nome em `cron.job` (conferido job por job), então o efeito existe e o arquivo por id não
tem mais como ser aplicado — não rodar `db push` sem antes convertê-la para `alter_job` por `jobname`.

Estado depois: `alerts` = 24.312 (inalterado), `cameras` = 0, `zones` = 0, `rules` = 9, `cron.job` = 75,
e nenhuma falha de cron nas 2 h seguintes à aplicação.

Ainda **não** aplicada por decisão (apaga dado): `20261207100000_limpa_alertas_semeados` (24.312 alertas
sintéticos). Backup completo em `_tmp/visao-backup-20261208/alerts.csv` antes de qualquer exclusão.

---

# Preparação do plano de 200 etapas — medidas de 2026-12-25 (E001 a E005)

Medido com SQL real no projeto `pmzxbffnbenkmzpnbehb` (PostgreSQL 17.6) e com chamada HTTP real às edge
functions publicadas. Tudo o que está aqui foi **observado**, não deduzido de código.

## E001 — a `main` não divergiu do plano

Base do plano: `0c13374`. Até 2026-12-25 a `main` andou **2 commits** (`#734`, que é o próprio plano, e o
grafo do Graphify em `#733`), tocando **28 arquivos, todos dentro de `docs/plano-execucao-2026-12-25/`**.
Nenhuma etapa cita arquivo alterado desde a base, então **nenhuma etapa ficou obsoleta**.

## E003 — migrations: aplicado de verdade ≠ registrado no histórico

**470** migrations no repositório, **53** no registro `schema_migrations`. A diferença são 416 migrations
antigas aplicadas por fora do CLI, sem registro — histórico não instrumentado, **não** funcionalidade
faltando.

Prova por resultado: as migrations de 13–24/12 criam 28 tabelas e **9 não existem no banco**. Essas 9 têm
**uso zero** no código (`git grep` em `src/` e `supabase/functions/` retorna 0 arquivos para cada):

| Tabela da migration que não existe | Uso no código |
| ---------------------------------- | ------------- |
| `analysis_sessions`                | 0             |
| `camera_snapshots`                 | 0             |
| `continuous_analysis_configs`      | 0             |
| `heatmap_data`                     | 0             |
| `notification_history`             | 0             |
| `notification_templates`           | 0             |
| `recording_sessions`               | 0             |
| `rule_violations`                  | 0             |
| `stream_stats`                     | 0             |

As demais **existem e são usadas**: `zones`, `zone_events`, `registered_persons`, `recognition_logs`,
`stream_recordings`, `video_clips`, `ppe_zones`, `recording_configs`.

**Regra prática:** neste repositório, "migration aplicada" se prova **pelo objeto existir**, nunca pela
linha do registro. Um `supabase db push` contra produção tentaria reexecutar 416 migrations antigas.

## E004 — as rotinas chegam às edges; o que falta é dado para processar

Os 70 jobs ativos **executam com sucesso** (`frame-producer-tick`: 6 execuções seguidas `succeeded`) e as
edges respondem **HTTP 200**. O problema não está no caminho banco → edge.

O que as respostas mostram é **volume zero**:

```
{"ok":true,"enviados":{"recognition_logs":0,"zone_events":0,"camera_events":0,"video_clips":0}}
{"ok":true,"processed":0,"captured":0,"skipped":0,"failed":0,"reasons":{}}
{"ok":true,"processed":0,"reason":"no_onvif_cameras"}
{"probed":2,"failed":2}
```

Contagens reais de produção:

| Tabela                   | Linhas | Leitura                                       |
| ------------------------ | -----: | --------------------------------------------- |
| `cameras`                |      2 | ambas `status=online`, `stream_url` **vazio** |
| `camera_events`          |  **0** | nada capturado                                |
| `zone_events`            |  **0** | detecção de zona nunca disparou               |
| `zones`                  |  **0** | nenhuma zona cadastrada                       |
| `event_detections`       |  **0** | —                                             |
| `event_alerts`           |  **0** | —                                             |
| `camera_detection_rules` |  **0** | nenhuma regra de detecção cadastrada          |
| `plate_detections`       |    100 | **100% mock** (ver abaixo)                    |
| `behavior_analyses`      |    100 | **100% mock** (todas `camera_id IS NULL`)     |

As duas câmeras são **dados de exemplo**: IDs sequenciais `d0a1b2c3-0000-4000-8000-00000000000{1,2}`,
`stream_url` vazio, `last_activity` nulo — e ainda assim marcadas `online`. É por isso que
`stream-health-probe` devolve `probed:2, failed:2`.

**Nenhum stream real foi processado.** O pipeline tem câmera cadastrada, não câmera conectada.

## E005 — IA de visão: código pronto, provedor ausente

`POST /functions/v1/detect-behavior` com payload válido devolve, literalmente:

```
{"error":"Nenhum provedor de vis?o configurado: defina SILICONFLOW_API_KEY
 (ou, no modo antigo, LOVABLE_API_KEY) nos segredos das edge functions."}
```

`analyze-license-plate` e `detect-faces` **validam entrada** (400 com detalhe de campo), ou seja, estão
publicadas e corretas. O bloqueio é o segredo, não o código. São **7 edges** no mesmo ponto.

## Segurança de cron — já resolvida (verificado, não presumido)

Chamada anônima com a chave pública devolve **401** em `cron-watchdog`, `monitoring-center-dispatch`,
`maintenance-alerts-dispatch`, `vault-coverage-watchdog`, `stream-health-probe` e `webhook-retry`.
`frame-producer` também devolve 401. A proteção vem de `edge_function_cron_extra_headers` +
`internal_cron_secrets`. **Nenhum dos 70 jobs está exposto.**

## O que destrava o sistema de visão (decisão do dono)

O código está inteiro e publicado. Falta, em ordem de custo:

1. **Conta no provedor de visão** (SiliconFlow ou Lovable) → destrava as 7 edges de IA com **uma** chave.
2. **Câmera real** com `stream_url` publicado no MediaMTX → destrava captura, zona, permanência e contagem.
   Sem isso, mesmo com provedor, o `process-frame` não tem imagem para analisar.
3. **Cadastrar zonas e regras de detecção** (`zones` e `camera_detection_rules` estão zeradas) → sem
   nenhuma regra, não há alerta a gerar.

## E110 — avisos de seguranca e desempenho do Supabase (medido em 29/12/2026)

Fonte: API de gestao, `GET /v1/projects/pmzxbffnbenkmzpnbehb/advisors/security` e `.../advisors/performance`, com o token de gestao da conta. As duas chamadas responderam HTTP 200. So a contagem esta aqui; a lista detalhada nao entra no repositorio.

### Seguranca — 109 avisos

| Nivel | Achados |
| ----- | ------- |
| ERROR | 2       |
| WARN  | 101     |
| INFO  | 6       |

| Tipo                                                 | Nivel     | Quantos |
| ---------------------------------------------------- | --------- | ------- |
| `authenticated_security_definer_function_executable` | WARN      | 97      |
| `rls_enabled_no_policy`                              | INFO      | 6       |
| `extension_in_public`                                | WARN      | 3       |
| `security_definer_view`                              | **ERROR** | 2       |
| `auth_leaked_password_protection`                    | WARN      | 1       |

Os dois ERROR apontam para views: `public.camera_bandwidth_hourly` e `public.camera_vault_coverage_alerts`, ambas definidas com `SECURITY DEFINER`.

### Desempenho — 708 avisos

| Nivel | Achados |
| ----- | ------- |
| ERROR | 0       |
| WARN  | 290     |
| INFO  | 418     |

| Tipo                           | Nivel | Quantos |
| ------------------------------ | ----- | ------- |
| `unused_index`                 | INFO  | 393     |
| `auth_rls_initplan`            | WARN  | 272     |
| `unindexed_foreign_keys`       | INFO  | 23      |
| `multiple_permissive_policies` | WARN  | 11      |
| `duplicate_index`              | WARN  | 7       |
| `no_primary_key`               | INFO  | 1       |
| `auth_db_connections_absolute` | INFO  | 1       |

### O que fica decidido

- **ERROR de seguranca → abre etapa propria.** As 2 views com `SECURITY DEFINER` rodam com o privilegio de quem as criou; quem tem `SELECT` nelas le linha que a policy nao deixaria ler.
- **Desempenho sem ERROR → registrar e escalonar por tipo**, sem etapa aberta agora. `auth_rls_initplan` (272) e o de maior efeito real: a expressao de RLS e reavaliada por linha.
- Nada foi corrigido nesta etapa, de proposito.
