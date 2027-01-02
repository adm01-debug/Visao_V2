# Separacao de dados — anexo da E122

Levantamento gerado pela regra **R9** de `scripts/lint-migrations.mjs` na `main`
de 29/12/2026. Sao as tabelas criadas **antes** da regra que ainda nao declaram
dono (ou declaram a coluna e nao a usam em policy). A R9 nao retroage: migrar
dado existente muda policy e coluna no ar, entao e etapa propria com aprovacao.

A regra vale para tabela nova a partir de agora. As abaixo ficam como divida
declarada, agrupadas por natureza, para migrar por bloco — comecando pelas que
guardam dado de alguem de verdade e nao apenas registro de maquina.

Total: 46 tabelas.

### Sem coluna de dono (42 tabelas)

| Tabela                               | Grupo                                          | Migration de criacao                                      |
| ------------------------------------ | ---------------------------------------------- | --------------------------------------------------------- |
| `admission_ledger_purge_runs`        | Historico de rotinas de limpeza (*_purge_runs) | `20260728211428_cd9d5bf0-be45-40d9-bcae-57b996d27d60.sql` |
| `admission_reconcile_purge_runs`     | Historico de rotinas de limpeza (*_purge_runs) | `20260728222828_5ff679f5-2d95-4e7c-815b-5ee4ffbc2826.sql` |
| `admission_reconcile_snapshots`      | Admissao de evento                             | `20260728221148_d1e46a1a-e9cd-4bb8-a86d-875804100f02.sql` |
| `agent_discoveries_purge_runs`       | Historico de rotinas de limpeza (*_purge_runs) | `20260723152313_5f2f9f3f-9eeb-4b48-b8e9-018305dd51b6.sql` |
| `agent_healing_runs`                 | Historico de execucao de rotina (*_runs)       | `20260726170712_7387281b-5d67-4c52-843a-809f062cf42c.sql` |
| `agent_relay_purge_runs`             | Historico de rotinas de limpeza (*_purge_runs) | `20260723151848_a11cba0b-0835-49a1-9ea3-6c934ecdc7e9.sql` |
| `alarm_recurrence_purge_runs`        | Historico de rotinas de limpeza (*_purge_runs) | `20260728113255_55a06d58-5b6e-46d8-9b28-3a9cb31930c2.sql` |
| `alertmanager_silences_audit`        | Auditoria                                      | `20260721181802_30486a8b-3816-4ce1-b40a-2acb3ea49a32.sql` |
| `camera_clock_skew_runs`             | Historico de execucao de rotina (*_runs)       | `20260726164045_4f752cdc-864d-4d6e-9af1-01bb6bd4ace1.sql` |
| `camera_patrol_stops`                | Ronda de camera                                | `20260717144715_79dfc401-82e7-43ef-ba15-6ec6970c6533.sql` |
| `camera_vault_audit`                 | Auditoria                                      | `20260722115754_fe922115-724f-4f62-b8a4-65d59f2020fb.sql` |
| `collab_entry_purge_runs`            | Rede colaborativa (collab_*)                   | `20260726213824_8e8ceb67-bec1-4f50-8621-0a7977747cad.sql` |
| `collab_invitations`                 | Rede colaborativa (collab_*)                   | `20260726204821_b4180d0a-9586-4123-9321-8a19ab12edb9.sql` |
| `collab_network_secrets`             | Rede colaborativa (collab_*)                   | `20260726203734_0206ee26-df9b-4719-94aa-268a9d6b786d.sql` |
| `collab_notification_purge_runs`     | Rede colaborativa (collab_*)                   | `20260726213106_2c3f4717-a3f7-485b-b657-23fd8161b8be.sql` |
| `cron_watchdog_escalations`          | Vigia de cron                                  | `20260723164151_f00a08e6-0296-4734-9c12-dfbb6644f7fd.sql` |
| `cron_watchdog_runs`                 | Historico de execucao de rotina (*_runs)       | `20260723163456_93aea3f6-3451-4a78-a44c-bb1fdb30fb0e.sql` |
| `csp_violation_reports`              | Outros                                         | `20260717130857_f001ea1a-5845-4110-a336-57ee1f0eb3f8.sql` |
| `db_health_snapshots`                | Snapshot de saude                              | `20260717132043_a9103876-7f0d-4daa-aa58-cb52363fc345.sql` |
| `edge_cache`                         | Cache do sistema                               | `20260716175946_c396bb4d-ce9c-4055-8f71-ab2625e0ba79.sql` |
| `glacier_stuck_alerts`               | Alerta preso                                   | `20260717202732_09450288-1d61-4974-bc09-0cbab9b7d1bf.sql` |
| `internal_cron_secrets`              | Segredo interno                                | `20260727215240_50209121-e802-4bef-8614-73ef9d70c854.sql` |
| `maintenance_alert_dispatches`       | Manutencao e alertas operacionais              | `20260726163231_161aa556-2b59-412e-ab65-3eceadd4eccc.sql` |
| `maintenance_alert_escalations`      | Manutencao e alertas operacionais              | `20260726172747_7190253e-386d-4d99-a373-996787d3b767.sql` |
| `maintenance_alert_events`           | Manutencao e alertas operacionais              | `20260726162557_5a851bad-4c84-45f8-8c4e-faef1d9f61d2.sql` |
| `maintenance_dispatch_runs`          | Historico de execucao de rotina (*_runs)       | `20260729154724_c83ef0d3-2399-4478-a5d5-eecb43e63785.sql` |
| `maintenance_dispatch_suppressions`  | Manutencao e alertas operacionais              | `20260729145038_6e687a03-21d4-4f28-8f18-f6fcf754b503.sql` |
| `maintenance_suppression_purge_runs` | Historico de rotinas de limpeza (*_purge_runs) | `20260729151504_b1d0a76a-7e8e-4068-b8c9-67da29e913ac.sql` |
| `media_forget_audit`                 | Auditoria                                      | `20260717195647_fd7923b2-b028-4e12-811b-c6c3eb10baa4.sql` |
| `partition_backlog_samples`          | Manutencao de particao                         | `20260726165123_bf1cbeb3-8556-483b-8157-dcb7fac91032.sql` |
| `partition_drain_runs`               | Historico de execucao de rotina (*_runs)       | `20260726161031_f6cd3ef5-c6e9-449d-a26e-275592a89a9a.sql` |
| `partition_maintenance_runs`         | Historico de execucao de rotina (*_runs)       | `20260726160312_a030319d-6cbf-4eda-8f72-534488c93caf.sql` |
| `partition_quarantine_runs`          | Historico de execucao de rotina (*_runs)       | `20260726161919_2dcc9663-b934-4550-8dee-e5a5bc153c1f.sql` |
| `push_vapid_config`                  | Push (VAPID)                                   | `20261208234000_web_push_subscriptions.sql`               |
| `rate_limit_hits`                    | Limite de requisicao                           | `20261226180000_rate_limit_persistente.sql`               |
| `root_cause_correlation_runs`        | Historico de execucao de rotina (*_runs)       | `20260726171536_0c67e895-1d6a-4abb-ac82-5c5b62aefce7.sql` |
| `service_locks`                      | Locks de servico                               | `20261210130000_lock_do_tiering_em_tabela.sql`            |
| `storage_purge_queue`                | Fila de storage                                | `20261209140000_retencao_video_fila_purga.sql`            |
| `storage_tiering_runs`               | Historico de execucao de rotina (*_runs)       | `20260717194825_76c71968-3018-4f7a-b3a1-d11c325795b0.sql` |
| `webhook_deliveries`                 | Entrega de webhook                             | `20261205190000_webhook_deliveries.sql`                   |
| `webhook_event_cursor`               | Entrega de webhook                             | `20261206000000_webhook_event_cursor.sql`                 |
| `webhook_retry_queue`                | Entrega de webhook                             | `20261205220000_webhook_retry_queue.sql`                  |

### Com coluna de dono, sem policy que a use (4 tabelas)

| Tabela                        | Grupo                         | Migration de criacao                                      |
| ----------------------------- | ----------------------------- | --------------------------------------------------------- |
| `edge_function_error_audit`   | Auditoria                     | `20260723160840_596c0977-bbf2-410c-a98a-97e8a64ff954.sql` |
| `rule_alert_queue`            | Outros                        | `20261203190000_liga_motor_de_regras.sql`                 |
| `user_capability_grant_audit` | Auditoria                     | `20260727205212_75513959-861a-4f27-b5d3-2ce28ade6c76.sql` |
| `web_vitals_events`           | Metrica de front (web vitals) | `20261214140000_web_vitals_events.sql`                    |

## Como migrar (proxima etapa, R3)

1. Comecar por `collab_*` e `web_vitals_events`: tem dado de pessoa/organizacao e
   hoje ninguem separa por dono.
2. Depois as filas e historicos (`*_runs`, `*_purge_runs`): o dono natural e a
   organizacao do alerta que gerou a linha.
3. Por ultimo as puramente internas (`edge_cache`, `service_locks`,
   `internal_cron_secrets`, `rate_limit_hits`): nessas o caminho correto e a
   excecao escrita `-- lint-ignore: R9 <motivo>`, nao coluna de dono.

Nenhum item de 1 e 2 deve ser migrado sem conferir antes em `pg_policies` e
`information_schema.columns` de producao, porque migration antiga pode ter sido
editada depois de aplicada (o caso de `collab_notifications`, que tem policy e o
lint acusava por engano).
