# Repositório × produção — o que o repo declara e o banco não tem (2026-12-18)

> Inverso de `13-TRIAGEM-ORFAOS.md` e `15-ORFAOS-2026-12-17.md`: aqueles procuram o que existe
> **no banco** sem uso no código; este procura o que o **repositório cria** e produção não tem.
> Toda linha abaixo foi medida no projeto oficial `pmzxbffnbenkmzpnbehb`, somente leitura.
> Veredito: **nenhuma funcionalidade perdida**. Guarde este arquivo para não refazer a varredura.

## Produção hoje

| métrica                       | valor          |
| ----------------------------- | -------------- |
| tabelas em `public`           | 185            |
| funções em `public`           | 427            |
| policies RLS                  | 412            |
| tabelas com RLS               | **185 de 185** |
| linhas em `schema_migrations` | 52             |
| jobs em `pg_cron`             | 70             |

Arquivos em `supabase/migrations/`: 467. **Migration no repo não é schema aplicado** — a diferença
(467 contra 52) é o drift histórico da migração de 2026-07-31, não trabalho pendente.

## Tabelas criadas por migration e ausentes de produção — 10

Medido com `to_regclass` dentro do banco (não por comparação de lista, que erra por transcrição).

| tabela                        | migration de origem                                                   | referências em `src/` + `supabase/functions/` | veredito                                  |
| ----------------------------- | --------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------- |
| `kpi_goals`                   | `20261218100000_kpi_goals_*.sql`                                      | hook novo da PR #666                          | **pendente de aprovação do dono**         |
| `analysis_sessions`           | `00001_consolidated_all_gaps.sql`, `20251219_continuous_analysis.sql` | 0                                             | era Lovable, nunca usada                  |
| `camera_snapshots`            | `20251219_streaming_support.sql`                                      | 0                                             | era Lovable, nunca usada                  |
| `continuous_analysis_configs` | `00001_`, `20251219_continuous_analysis.sql`                          | 0                                             | era Lovable, nunca usada                  |
| `heatmap_data`                | `20251220_ppe_heatmap_tables.sql`                                     | 0                                             | substituída por `heatmap_snapshots`       |
| `notification_history`        | `00003_notification_config.sql`                                       | 0                                             | substituída por `notification_dispatches` |
| `notification_templates`      | `00003_notification_config.sql`                                       | 0                                             | era Lovable, nunca usada                  |
| `recording_sessions`          | `20251219_clips.sql`                                                  | 0                                             | era Lovable, nunca usada                  |
| `rule_violations`             | `20251219_continuous_analysis.sql`                                    | 0                                             | era Lovable, nunca usada                  |
| `stream_stats`                | `20251219_streaming_support.sql`                                      | 0                                             | substituída por `stream_health_checks`    |

As 9 da era Lovable vêm todas dos mesmos arquivos antigos (`00001_`, `00003_`, `20251219_*`,
`20251220_*`) — exatamente os que a PR #662 renomeia para ordenar o replay do zero. É por isso que
o replay cria **204** tabelas enquanto produção tem **185**: a diferença é schema planejado que o
sistema real nunca usou, não regressão.

## Funções criadas por migration e ausentes de produção — 36

`_migrate_read_sql`, `arbitrate_agent_healing`, `auto_alert_on_blacklist`,
`auto_create_alert_on_violation`, `classify_retention_health`, `cleanup_old_analysis_history`,
`cleanup_old_clips`, `cleanup_old_data`, `cleanup_old_heatmap_data`, `cleanup_old_recognition_logs`,
`cleanup_old_zone_events`, `create_zone`, `finish_clip_recording`, `generate_ingest_stream_key`,
`get_camera_analysis_stats`, `get_clip_stats`, `get_persons_by_list_type`, `get_recognition_stats`,
`get_zone_stats`, `mark_clip_viewed`, `point_triggers_motion`, `process_alert_notification`,
`record_zone_event`, `register_person`, `start_analysis_session`, `start_clip_recording`,
`start_stream_recording`, `stop_stream_recording`, `toggle_clip_favorite`,
`update_camera_stream_status`, `update_clips_updated_at`, `update_face_updated_at`,
`update_person_last_seen`, `update_session_stats`, `update_zones_updated_at`.

Duas verificações fecham o caso:

- **`rpc()` em código vivo: 0.** Nenhuma das 36 é chamada por `src/` nem por edge (busca por
  `rpc('<nome>')` em `.ts`/`.tsx`, fora de teste).
- **`pg_cron`: 0.** Nenhum dos 70 jobs cita qualquer uma delas. O único job que casa com o padrão
  `cleanup_old_` é o `jobid 11` → `public.cleanup_old_test_events()`, que **existe** em produção.

As de gatilho (`update_zones_updated_at`, `update_clips_updated_at`, `update_face_updated_at`,
`update_person_last_seen`) foram substituídas pela genérica `update_updated_at_column`, que existe.

## Edge functions — 90 de 90 publicadas

`OPTIONS` em `/functions/v1/<nome>` para cada diretório de `supabase/functions/`:
87 × `200`, 2 × `204`, 1 × `401` (publicada, exige auth no preflight). Os 2 × `404` são
`README.md` e `deno.json`, que não são funções. **Nenhuma edge parada no repositório.**

## Front-end — nenhum controle inerte

| varredura                                        | bruto | reais                                    |
| ------------------------------------------------ | ----- | ---------------------------------------- |
| `<Button>` sem `onClick`/`submit`/`asChild`      | 56    | **0**                                    |
| `<form>` sem `onSubmit`                          | 0     | **0**                                    |
| campo controlado (`value`/`checked`) sem handler | 4     | **0**                                    |
| comentário `TODO`/`FIXME`/`HACK` em `src/`       | 0     | **0**                                    |
| marcador em `supabase/functions/`                | 2     | **0** (`stub` é nome de helper de teste) |

Os 56 botões caem a zero assim: a maioria está sob `<*Trigger asChild>` (o `asChild` fica no pai),
6 são o texto `<Button>` dentro de comentários que documentam a correção já feita,
`PtzCalibrationPanel.tsx:997` usa `onMouseDown`/`onTouchStart` (jog de pressionar e segurar),
`RuleCard.tsx:102` é passado como prop `trigger={}`, e os da `HelpPage` já estão `disabled` com
rótulo honesto. Os 4 campos: `AlertsPage.tsx:428` tem `onCheckedChange` (o regex cortou no `>` de
`length > 0`); os dois `Checkbox` de `RuleFormDialog` e o `Switch` de `MultiCameraRecognition.tsx:160`
são decorativos — o `<div>` pai tem o `onClick` e o clique borbulha.

## Integridade estrutural de produção — 5 checagens, zero achados

Medido direto no catálogo, somente leitura:

| checagem                                           | resultado                                                  |
| -------------------------------------------------- | ---------------------------------------------------------- |
| triggers desabilitados (`tgenabled = 'D'`)         | **0** — nenhuma regra de negócio silenciosamente desligada |
| `SECURITY DEFINER` sem `search_path`               | **0**                                                      |
| índices inválidos (`indisvalid = false`)           | **0**                                                      |
| constraints não validadas (`convalidated = false`) | **0**                                                      |
| tabelas sem RLS                                    | **0**                                                      |

## As 427 funções fazem o que o nome diz?

Medido o que dá para medir sem executá-las em produção:

- **Nenhuma função cita tabela inexistente.** Busca em `pg_proc.prosrc` pelas 9 tabelas ausentes:
  **0 funções**. Ou seja, nada em produção quebra por depender do schema que nunca foi aplicado.
- **Nenhuma função é casca.** Das que têm corpo com menos de 40 caracteres, as 4 encontradas
  (`retention_health_thresholds`, `device_silence_thresholds`, `relay_lease_policy`,
  `blame_alert_thresholds`) são funções de constante de política — devolvem uma linha fixa por
  desenho, não são stub.

Não medido: se o corpo de cada função produz o resultado certo. Isso exige executá-las, e em
produção só leitura. As funções `*_selftest` do próprio projeto existem para isso e não foram
executadas nesta varredura.

## Cobertura de teste por tela — medida, não estimada

**71 de 75** páginas roteadas não têm arquivo de teste próprio. O repositório tem **299** arquivos
de teste, mas eles cobrem hooks, libs e componentes, não páginas. As maiores sem teste próprio:
`NvrDetailPage` (1.397 linhas), `AnalyticsPage` (766), `MonitoringCentersPage` (761),
`OperationsPage` (584), `NvrDownloadHistoryPage` (581).

Isso é dívida de teste, **não** funcionalidade perdida: as varreduras acima mostram que os caminhos
estão ligados. Fica registrado como número, não como tarefa.

## Views — 2 em produção, ambas usadas; 7 ausentes, nenhuma usada

Produção tem **2 views** e **0 materialized views**, e as duas estão vivas:
`camera_bandwidth_hourly` (1 arquivo em `src/`) e `camera_vault_coverage_alerts`
(2 em `src/`, 1 edge).

As migrations criam **9**. As 7 que faltam — `analysis_dashboard`, `cameras_streaming_status`,
`clips_dashboard`, `face_recognition_dashboard`, `most_seen_persons`, `notifications_dashboard`,
`zones_dashboard` — têm **0 referência** em `src/` e em `supabase/functions/`. Mesmo padrão e mesma
origem das 9 tabelas e das 36 funções: schema de painel da era Lovable que o sistema real nunca usou.

## O que NÃO foi medido aqui

- Se o corpo de cada função produz o resultado certo (as `*_selftest` não foram executadas).
