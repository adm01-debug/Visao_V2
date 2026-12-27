# 17 — Mapa de migrations: repositorio x producao

Gerado por `node scripts/mapa-migrations.mjs --md` em **2026-12-27** contra o projeto `pmzxbffnbenkmzpnbehb`.

O criterio **nao** e a linha em `schema_migrations`: e o objeto existir no catalogo do banco.
Cada arquivo e classificado pelo que ele cria (tabela, view, funcao, policy, job de cron) e pela
resposta do catalogo de producao (`pg_class`, `pg_proc`, `pg_policies`, `cron.job`).

## Resumo

| Classificacao   | Arquivos | %     | O que significa                                                                      |
| --------------- | -------- | ----- | ------------------------------------------------------------------------------------ |
| **aplicado**    | 301      | 63.6% | tudo o que o arquivo cria existe no banco                                            |
| **sem-objeto**  | 114      | 24.1% | o arquivo nao cria tabela, funcao, policy nem job (so ALTER, GRANT, COMMENT, INSERT) |
| **parcial**     | 42       | 8.9%  | parte dos objetos existe — o arquivo foi aplicado pela metade ou por outro caminho   |
| **ausente**     | 15       | 3.2%  | nenhum objeto do arquivo existe no banco                                             |
| **substituido** | 1        | 0.2%  | versao repetida, superada por outro arquivo da mesma versao                          |
| **total**       | **473**  | 100%  |                                                                                      |

## Versoes repetidas

O Supabase usa a versao (prefixo numerico) como chave; dois arquivos com a mesma versao sao um
problema de `db push`. A proposta e renomear os arquivos abaixo, mantendo o conteudo, para que a
versao volte a ser unica.

| Versao           | Arquivos                                                                                                                                                    | Proposta                                                                                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20251219`       | `20251219_clips.sql`<br>`20251219_continuous_analysis.sql`<br>`20251219_facial_recognition.sql`<br>`20251219_streaming_support.sql`<br>`20251219_zones.sql` | 20251219_clips.sql<br>2025121901_continuous_analysis.sql<br>2025121901_facial_recognition.sql<br>2025121901_streaming_support.sql<br>2025121901_zones.sql |
| `20261206000000` | `20261206000000_feedback_widget.sql`<br>`20261206000000_webhook_event_cursor.sql`                                                                           | 20261206000000_feedback_widget.sql<br>2026120600000001_webhook_event_cursor.sql                                                                           |
| `20261210160000` | `20261210160000_escrita_so_por_rotina_nas_tabelas_de_prova.sql`<br>`20261210160000_revoga_execute_das_rotinas_internas.sql`                                 | 20261210160000_escrita_so_por_rotina_nas_tabelas_de_prova.sql<br>2026121016000001_revoga_execute_das_rotinas_internas.sql                                 |

## Ausentes — nenhum objeto existe (15)

Estes arquivos **nao** valem em producao. Cada um precisa de decisao propria antes de qualquer repair:

| Arquivo                                                   | Objetos | Faltando | Exemplos do que falta                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------------------------------------------- | ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20251220133241_797dd185-299e-4900-b4b4-3e036523802e.sql` | 8       | 8        | `policy:storage.objects.public can view person photos`, `policy:storage.objects.users can upload person photos`, `policy:storage.objects.users can update their person photos`, `policy:storage.objects.users can delete their person photos`, `policy:storage.objects.public can view camera thumbnails`, `policy:storage.objects.users can upload camera thumbnails`                    |
| `20260114003411_c3617580-8948-4b78-b3bc-de10e39553fe.sql` | 4       | 4        | `policy:storage.objects.avatar images are publicly accessible`, `policy:storage.objects.users can upload their own avatar`, `policy:storage.objects.users can update their own avatar`, `policy:storage.objects.users can delete their own avatar`                                                                                                                                        |
| `20260315200012_b72f7b30-2948-4d27-9b0a-1ca7df9b1fb2.sql` | 6       | 6        | `policy:storage.objects.authenticated users can upload heatmap snapshots`, `policy:storage.objects.anyone can view heatmap snapshots`, `policy:storage.objects.users can delete own heatmap snapshots`, `policy:storage.objects.authenticated users can upload recordings`, `policy:storage.objects.anyone can view recordings`, `policy:storage.objects.users can delete own recordings` |
| `20260404164601_f7a0fad1-5485-4c65-bfbc-16b663a5b1f6.sql` | 4       | 4        | `policy:storage.objects.authenticated users can view person-photos`, `policy:storage.objects.authenticated users can view camera-thumbnails`, `policy:storage.objects.authenticated users can view heatmap-snapshots`, `policy:storage.objects.authenticated users can view recordings`                                                                                                   |
| `20260404170428_8a5b7931-4ef6-40de-a88b-f175f7cd78d0.sql` | 1       | 1        | `policy:public.user_roles.admins can insert roles`                                                                                                                                                                                                                                                                                                                                        |
| `20260404170447_deb31a3b-4433-492c-bc33-5931ae2e8a1c.sql` | 4       | 4        | `policy:storage.objects.authenticated users can view avatars`, `policy:storage.objects.users can upload their own avatar`, `policy:storage.objects.users can update their own avatar`, `policy:storage.objects.users can delete their own avatar`                                                                                                                                         |
| `20260711153254_f49ea98f-d218-44f0-a8a0-333a3fdfd6bc.sql` | 2       | 2        | `policy:public.public.users manage own plate detections`, `policy:public.public.users manage own recognition logs`                                                                                                                                                                                                                                                                        |
| `20260717193620_9cfbc9f3-a346-4850-9856-9a542239723e.sql` | 4       | 4        | `policy:storage.objects.media_%s_select_own`, `policy:storage.objects.media_%s_insert_own`, `policy:storage.objects.media_%s_update_own`, `policy:storage.objects.media_%s_delete_own`                                                                                                                                                                                                    |
| `20260731144805_38b87846-b2f6-4a1d-b598-592a1bee9de6.sql` | 1       | 1        | `funcao:_migrate_read_sql`                                                                                                                                                                                                                                                                                                                                                                |
| `20260805000001_fix-rls-idor-anon-access-audit-forge.sql` | 23      | 23       | `policy:public.stream_stats.stream_stats_select_own`, `policy:public.stream_stats.stream_stats_insert_own`, `policy:public.stream_stats.stream_stats_update_own`, `policy:public.stream_stats.stream_stats_delete_own`, `policy:public.camera_snapshots.camera_snapshots_select_own`, `policy:public.camera_snapshots.camera_snapshots_insert_own`                                        |
| `20261205221000_agenda_webhook_retry.sql`                 | 1       | 1        | `job:webhook-retry-tick`                                                                                                                                                                                                                                                                                                                                                                  |
| `20261208192000_indices_e_policy_orfos_n445.sql`          | 1       | 1        | `policy:public.collab_network_secrets.collab_network_secrets_admin_select`                                                                                                                                                                                                                                                                                                                |
| `20261211140000_restaura_tick_timelapse_capture.sql`      | 1       | 1        | `job:tick-timelapse-capture-mark`                                                                                                                                                                                                                                                                                                                                                         |
| `20261218100000_kpi_goals_metas_de_produtividade.sql`     | 5       | 5        | `tabela:kpi_goals`, `policy:public.kpi_goals.kpi_goals owner select`, `policy:public.kpi_goals.kpi_goals owner insert`, `policy:public.kpi_goals.kpi_goals owner update`, `policy:public.kpi_goals.kpi_goals owner delete`                                                                                                                                                                |
| `20261226180000_rate_limit_persistente.sql`               | 3       | 3        | `tabela:rate_limit_hits`, `funcao:consume_rate_limit`, `funcao:limpar_rate_limit_expirados`                                                                                                                                                                                                                                                                                               |

## Parciais — parte dos objetos existe (42)

Aplicados pela metade. **Nao** entram no repair: o repair aqui esconderia tabela ou funcao faltando.

| Arquivo                                                         | Objetos | Faltando | Exemplos do que falta                                                                                                                                                                                                                                                                                                                        |
| --------------------------------------------------------------- | ------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20251219013114_ca9ebcd9-c0f9-4e08-ac58-61f681d93ea4.sql`       | 3       | 1        | `policy:public.rules.allow all operations on rules`                                                                                                                                                                                                                                                                                          |
| `20251219013704_3337c9cb-99f0-4885-8aea-248bda06c5b2.sql`       | 4       | 2        | `policy:public.cameras.allow all operations on cameras`, `policy:public.alerts.allow all operations on alerts`                                                                                                                                                                                                                               |
| `20251219013705_consolidated_all_gaps.sql`                      | 30      | 21       | `tabela:continuous_analysis_configs`, `tabela:analysis_sessions`, `tabela:cameras_streaming_status`, `tabela:face_recognition_dashboard`, `tabela:zones_dashboard`, `funcao:get_clip_stats`                                                                                                                                                  |
| `20251219013706_notification_config.sql`                        | 8       | 7        | `tabela:notification_history`, `tabela:notification_templates`, `tabela:notifications_dashboard`, `funcao:process_alert_notification`, `policy:public.notification_configs.allow all on notification_configs`, `policy:public.notification_history.allow all on notification_history`                                                        |
| `20251219_clips.sql`                                            | 14      | 12       | `tabela:recording_sessions`, `tabela:clips_dashboard`, `funcao:start_clip_recording`, `funcao:finish_clip_recording`, `funcao:get_clip_stats`, `funcao:toggle_clip_favorite`                                                                                                                                                                 |
| `20251219_continuous_analysis.sql`                              | 14      | 13       | `tabela:continuous_analysis_configs`, `tabela:analysis_sessions`, `tabela:rule_violations`, `tabela:analysis_dashboard`, `funcao:start_analysis_session`, `funcao:update_session_stats`                                                                                                                                                      |
| `20251219_facial_recognition.sql`                               | 15      | 12       | `tabela:face_recognition_dashboard`, `tabela:most_seen_persons`, `funcao:register_person`, `funcao:update_person_last_seen`, `funcao:get_persons_by_list_type`, `funcao:get_recognition_stats`                                                                                                                                               |
| `20251219_streaming_support.sql`                                | 9       | 8        | `tabela:stream_stats`, `tabela:camera_snapshots`, `funcao:update_camera_stream_status`, `funcao:start_stream_recording`, `funcao:stop_stream_recording`, `policy:public.stream_recordings.allow all operations on stream_recordings`                                                                                                         |
| `20251219_zones.sql`                                            | 10      | 8        | `tabela:zones_dashboard`, `funcao:create_zone`, `funcao:record_zone_event`, `funcao:get_zone_stats`, `funcao:cleanup_old_zone_events`, `funcao:update_zones_updated_at`                                                                                                                                                                      |
| `20251220144540_d12715e7-8ff8-4800-82d4-3a24801d05af.sql`       | 9       | 4        | `policy:public.registered_plates.users can view their own registered plates`, `policy:public.registered_plates.users can insert their own registered plates`, `policy:public.registered_plates.users can update their own registered plates`, `policy:public.registered_plates.users can delete their own registered plates`                 |
| `20251220_ppe_heatmap_tables.sql`                               | 19      | 10       | `tabela:heatmap_data`, `funcao:cleanup_old_heatmap_data`, `policy:public.ppe_violations.anyone can view ppe_violations`, `policy:public.ppe_violations.system can insert ppe_violations`, `policy:public.ppe_violations.users can update ppe_violations`, `policy:public.ppe_configs.users can manage own ppe_configs`                       |
| `20260315204921_9f59d3b8-139f-4fa0-9f60-c4acaaa27478.sql`       | 10      | 3        | `policy:public.panic_events.users can insert their own panic_events`, `policy:public.panic_events.users can update their own panic_events`, `policy:public.panic_events.users can delete their own panic_events`                                                                                                                             |
| `20260403194027_72ae1ab3-6cfc-40f1-990b-444276dcfe16.sql`       | 9       | 5        | `policy:public.user_roles.users can view their own roles`, `policy:public.user_roles.admins can view all roles`, `policy:public.user_roles.admins can insert roles`, `policy:public.user_roles.admins can update roles`, `policy:public.user_roles.admins can delete roles`                                                                  |
| `20260404155606_76d7a62e-b825-499f-92ac-5b7d6f304ad8.sql`       | 82      | 1        | `policy:public.panic_events.users can view their own panic events`                                                                                                                                                                                                                                                                           |
| `20260404155743_c3275080-055e-47c5-a4c2-0eefc01910c2.sql`       | 5       | 1        | `policy:public.user_roles.admins can update roles`                                                                                                                                                                                                                                                                                           |
| `20260404183620_fa76dfe2-bce3-44f6-a213-2e5677bb6b64.sql`       | 6       | 3        | `policy:storage.objects.users can view own avatars`, `policy:public.user_roles.admins can view all roles`, `policy:public.user_roles.users can view own role`                                                                                                                                                                                |
| `20260405195719_a8eb4c4b-d435-4ce8-8d46-e54c88999bb7.sql`       | 5       | 3        | `policy:public.audit_logs.users can view their own audit logs`, `policy:public.audit_logs.admins can view all audit logs`, `policy:public.audit_logs.system can insert audit logs`                                                                                                                                                           |
| `20260712113637_28f97ee4-9c75-4f26-a709-8cb6387b21ac.sql`       | 7       | 1        | `policy:public.recognition_logs_m2026_10.own_rows`                                                                                                                                                                                                                                                                                           |
| `20260712115534_dc9e1119-53ae-4e1a-b911-e7eab08363f3.sql`       | 7       | 1        | `policy:public.recognition_logs_m2027_01.own_rows`                                                                                                                                                                                                                                                                                           |
| `20260712223409_937d686b-e62c-4060-b38b-35350cfaf935.sql`       | 33      | 1        | `policy:public.event_alerts.ealert_select`                                                                                                                                                                                                                                                                                                   |
| `20260715190446_73040798-50a9-4a11-b06f-b2b4a2918e0e.sql`       | 3       | 1        | `policy:public.panic_events.admins and managers can view all panic events`                                                                                                                                                                                                                                                                   |
| `20260716181225_8dc3d9c1-b327-4eef-ba7d-811feaa5de85.sql`       | 2       | 1        | `tabela:`                                                                                                                                                                                                                                                                                                                                    |
| `20260721223250_826b4eec-9373-499c-a8dd-ca1ec3bc9c2e.sql`       | 11      | 1        | `job:camera-schedules-tick`                                                                                                                                                                                                                                                                                                                  |
| `20260721224434_d87b33aa-87de-4a92-8cb0-5859f4dfaee3.sql`       | 18      | 1        | `job:timelapse-capture-tick`                                                                                                                                                                                                                                                                                                                 |
| `20260721224716_872d45f9-4211-4c12-9fae-da486eebdfc2.sql`       | 7       | 1        | `funcao:point_triggers_motion`                                                                                                                                                                                                                                                                                                               |
| `20260722154205_5339226b-52b4-486b-bd8b-fc81f24dae65.sql`       | 8       | 1        | `job:close-expired-test-sessions`                                                                                                                                                                                                                                                                                                            |
| `20260722161441_6c8be835-6470-4d0f-8c3e-ab8af63b4a0d.sql`       | 7       | 1        | `job:rtsp-revalidate-scheduler-every-minute`                                                                                                                                                                                                                                                                                                 |
| `20260723211953_cdbec6a3-fe76-43eb-8210-b74197964ae6.sql`       | 6       | 4        | `policy:storage.objects.users read their own nvr recordings`, `policy:storage.objects.users upload their own nvr recordings`, `policy:storage.objects.users update their own nvr recordings`, `policy:storage.objects.users delete their own nvr recordings`                                                                                 |
| `20260726155453_2303799f-6bd6-4f20-bb53-4fae1d384640.sql`       | 2       | 1        | `tabela:`                                                                                                                                                                                                                                                                                                                                    |
| `20260726160312_a030319d-6cbf-4eda-8f72-534488c93caf.sql`       | 7       | 2        | `tabela:`, `job:ensure-future-partitions-daily`                                                                                                                                                                                                                                                                                              |
| `20260726161031_f6cd3ef5-c6e9-449d-a26e-275592a89a9a.sql`       | 8       | 2        | `tabela:...`, `tabela:`                                                                                                                                                                                                                                                                                                                      |
| `20260726161239_27f9cf0b-0b1a-46ed-8088-d0f8f4989c8e.sql`       | 3       | 2        | `tabela:...`, `tabela:`                                                                                                                                                                                                                                                                                                                      |
| `20260726200504_20a67fc8-ccd6-456d-82ba-7bd5050b7178.sql`       | 7       | 1        | `funcao:generate_ingest_stream_key`                                                                                                                                                                                                                                                                                                          |
| `20260727215240_50209121-e802-4bef-8614-73ef9d70c854.sql`       | 4       | 1        | `job:onvif-event-puller-minutely`                                                                                                                                                                                                                                                                                                            |
| `20261127103000_close_open_rls_policies.sql`                    | 31      | 29       | `policy:public.zones.allow all on zones`, `policy:public.zone_events.allow all on zone_events`, `policy:public.site_plans.anyone can view site_plans`, `policy:public.site_plan_placements.anyone can view placements`, `policy:public.cameras.allow_select_authenticated_cameras`, `policy:public.alerts.allow_select_authenticated_alerts` |
| `20261202201000_dispatch_pending_rule_alerts.sql`               | 2       | 1        | `job:dispatch-pending-rule-alerts`                                                                                                                                                                                                                                                                                                           |
| `20261203190000_liga_motor_de_regras.sql`                       | 10      | 1        | `job:avaliar-regras-de-automacao`                                                                                                                                                                                                                                                                                                            |
| `20261205161000_agenda_timelapse_capture.sql`                   | 3       | 1        | `job:timelapse-capture-tick`                                                                                                                                                                                                                                                                                                                 |
| `20261206000000_webhook_event_cursor.sql`                       | 3       | 1        | `job:webhook-events-dispatch-tick`                                                                                                                                                                                                                                                                                                           |
| `20261208180000_baseline_profiles_telemetria_behavior.sql`      | 14      | 1        | `tabela:no`                                                                                                                                                                                                                                                                                                                                  |
| `20261208182000_cron_jobs_orfaos_n284.sql`                      | 21      | 4        | `job:close-stale-dwell-sessions`, `job:evaluate-dwell-alerts`, `job:monitoring-center-dispatch-every-minute`, `job:relay-lease-reaper`                                                                                                                                                                                                       |
| `20261210160000_escrita_so_por_rotina_nas_tabelas_de_prova.sql` | 2       | 1        | `policy:public.collab_network_secrets.collab_network_secrets_admin_select`                                                                                                                                                                                                                                                                   |

## Sem objeto comparavel (114)

Nao criam tabela, funcao, policy nem job. Para estes, a unica comparacao possivel e a linha em

| Arquivo                                                     | Objetos | Faltando | Exemplos do que falta |
| ----------------------------------------------------------- | ------- | -------- | --------------------- |
| `20251219015950_00555992-cffc-4f6b-8f3a-3cc711aa5eea.sql`   | 0       | 0        | —                     |
| `20251219165249_2428f607-a9e4-4fbe-81d6-d2a43ac6c764.sql`   | 0       | 0        | —                     |
| `20251220140137_965f1b72-84f0-4ac7-8397-8e817a90cbb2.sql`   | 0       | 0        | —                     |
| `20260404150000_fix_user_id_cameras_alerts_rules_n446.sql`  | 0       | 0        | —                     |
| `20260404170412_d43c569f-db33-4986-83b4-a4f9e54bfe18.sql`   | 0       | 0        | —                     |
| `20260404172830_f9b71a89-89de-41b6-a7be-764ca79ba007.sql`   | 0       | 0        | —                     |
| `20260404183534_8aae3e28-38df-492a-a29b-268958443f95.sql`   | 0       | 0        | —                     |
| `20260404183628_7415e54c-358f-4c9f-ad25-f58f135c4541.sql`   | 0       | 0        | —                     |
| `20260404193831_e9bde7c7-4c85-4f25-a513-8b3d65ac0eff.sql`   | 0       | 0        | —                     |
| `20260405203528_bce07c06-7fac-47c2-af39-35c20a9c2c7d.sql`   | 0       | 0        | —                     |
| `20260513172156_adaad796-462b-4ccf-81c7-be42c4145991.sql`   | 0       | 0        | —                     |
| `20260513174133_6aec1336-6f8d-40b2-898c-74c47a5d02ad.sql`   | 0       | 0        | —                     |
| `20260711142635_12e09e41-6f54-4879-a9cd-5f86ce609155.sql`   | 0       | 0        | —                     |
| `20260711154002_d76f03fa-f0c0-40fb-9dc5-6e84b0f85a1c.sql`   | 0       | 0        | —                     |
| `20260711154040_fa178dc9-83d7-4019-b57b-682479520db6.sql`   | 0       | 0        | —                     |
| `20260711164720_aa1a70da-b3b1-4f6c-9a8a-97d630c9ecc3.sql`   | 0       | 0        | —                     |
| `20260711165356_cb6873f6-33bc-4ccd-a789-e68a0989cf95.sql`   | 0       | 0        | —                     |
| `20260711182343_9ef6b9f0-6100-4373-8154-1f7fbf2dc4c9.sql`   | 0       | 0        | —                     |
| `20260712195408_ee884bec-e6ca-4d50-8bfc-2095afb7f869.sql`   | 0       | 0        | —                     |
| `20260712195532_0efcf5f2-587e-4eae-8c75-9590aa84f581.sql`   | 0       | 0        | —                     |
| `20260712195803_0984e40f-fcbd-4f5f-baa1-1c4f34c92dbe.sql`   | 0       | 0        | —                     |
| `20260712200039_4faa96fa-dc5c-40a2-a15c-17acb246cb45.sql`   | 0       | 0        | —                     |
| `20260712200455_df120c87-924e-4772-8b94-dc28e0313db1.sql`   | 0       | 0        | —                     |
| `20260712202125_8ecd21aa-6c21-46c6-a234-6064f3b036e4.sql`   | 0       | 0        | —                     |
| `20260712202304_fb13b203-c424-4846-86b4-f5a592dae60c.sql`   | 0       | 0        | —                     |
| `20260712202514_eafc5475-7e0a-451f-82e4-e5e651eba9bb.sql`   | 0       | 0        | —                     |
| `20260712203117_cee19035-51b4-42e8-8b0e-aae4f1083dda.sql`   | 0       | 0        | —                     |
| `20260712212522_b5bf7cf5-c472-4063-a71b-c3b06bc58293.sql`   | 0       | 0        | —                     |
| `20260712213439_7221d403-1ab5-4959-8ab7-5444325da0dd.sql`   | 0       | 0        | —                     |
| `20260712213501_36159b35-de24-436f-b05a-9d34367fbc42.sql`   | 0       | 0        | —                     |
| `20260712213651_8bf83f51-4cb4-42bf-b69f-5292da8ea237.sql`   | 0       | 0        | —                     |
| `20260712213750_f9f8d4fe-a596-4d12-962d-67f61a2a5882.sql`   | 0       | 0        | —                     |
| `20260712214657_66dca138-01a8-4065-84a9-a69e952e3116.sql`   | 0       | 0        | —                     |
| `20260712214758_a7d4387d-0378-46cc-b753-0eea63436721.sql`   | 0       | 0        | —                     |
| `20260712223425_233f98e6-898e-47a9-a69c-fc33223a8c46.sql`   | 0       | 0        | —                     |
| `20260713105735_873d491c-a00e-481e-9bc4-1e0218611ba9.sql`   | 0       | 0        | —                     |
| `20260715190459_59ea3b1b-f1e4-4e28-b94c-9a4affe3eb0e.sql`   | 0       | 0        | —                     |
| `20260716180004_d98c8be0-8b21-47b8-8e2e-974f0e862644.sql`   | 0       | 0        | —                     |
| `20260716180436_eff5f5fe-b8d3-42f9-b9e9-859b1ba2bb88.sql`   | 0       | 0        | —                     |
| `20260716182217_2356b34a-750a-429b-8189-add8238cca58.sql`   | 0       | 0        | —                     |
| `20260716183645_f0071397-d44d-46b0-812f-43cb606d9f08.sql`   | 0       | 0        | —                     |
| `20260716184312_12a115ff-d4d8-4d0c-b7f9-3f065d969956.sql`   | 0       | 0        | —                     |
| `20260717120044_b840472c-fb6c-4a22-868b-cabe20728353.sql`   | 0       | 0        | —                     |
| `20260717132226_fb12b1a7-3eca-467d-a80d-df70b21f504e.sql`   | 0       | 0        | —                     |
| `20260717194535_90e09d57-8453-437f-92c1-6a84b362f0e9.sql`   | 0       | 0        | —                     |
| `20260717195105_a8705d64-d4e2-4d40-a21f-721eb8e476a5.sql`   | 0       | 0        | —                     |
| `20260721182009_f1309df2-b1a8-4a6e-bfe4-7ef75751a2e5.sql`   | 0       | 0        | —                     |
| `20260722150022_a856e0a3-0802-431e-9c8e-190bf3c612cd.sql`   | 0       | 0        | —                     |
| `20260722155023_fba3ee9a-ec53-45b0-ac59-1a07999ff6be.sql`   | 0       | 0        | —                     |
| `20260722160138_83f8c3e5-a2ff-4a86-baf4-a642562d4b5b.sql`   | 0       | 0        | —                     |
| `20260722161135_ed03b645-bb46-43cf-80ed-c00882a17f95.sql`   | 0       | 0        | —                     |
| `20260722203034_50a54d4a-85ab-4ec0-9b17-9152346c7c72.sql`   | 0       | 0        | —                     |
| `20260723181105_f873fa70-653b-4f20-bb1a-a85f2e126a84.sql`   | 0       | 0        | —                     |
| `20260723190616_0675f56e-a83d-4251-9eb2-accbf0948b4a.sql`   | 0       | 0        | —                     |
| `20260723204450_8ec20d64-efdd-4a5b-ab8c-569825b380f7.sql`   | 0       | 0        | —                     |
| `20260723213051_84de55a2-61e8-4057-ab5d-09c1ee18dd4e.sql`   | 0       | 0        | —                     |
| `20260723221426_60c552ef-ca13-445d-815c-88ff25f2eca7.sql`   | 0       | 0        | —                     |
| `20260725135521_bba7c970-8fc9-45a2-9e75-995e2ff8dca1.sql`   | 0       | 0        | —                     |
| `20260726144538_441f2e9b-05d3-4ca3-b88e-9fc08b40e951.sql`   | 0       | 0        | —                     |
| `20260726144648_d5dd8723-1771-4ed9-b479-7e4f2d326a1e.sql`   | 0       | 0        | —                     |
| `20260726144754_cadbd503-d022-4967-a3be-bbe5de63797b.sql`   | 0       | 0        | —                     |
| `20260726160406_81fe0b09-6f1d-44c3-8f55-f7e4b6ad5c5b.sql`   | 0       | 0        | —                     |
| `20260726163410_7bc264dd-654d-4970-9970-fe375b39775c.sql`   | 0       | 0        | —                     |
| `20260726164449_07a00471-7b72-4e34-852e-17c03437e1ff.sql`   | 0       | 0        | —                     |
| `20260726171955_87f61f8a-2a90-4191-bf6b-2e04222f31b2.sql`   | 0       | 0        | —                     |
| `20260726175154_cae8356f-ba71-4be2-86f0-27ee2c511cac.sql`   | 0       | 0        | —                     |
| `20260726175403_321c6589-c61c-48a8-8791-f15c0327f2e2.sql`   | 0       | 0        | —                     |
| `20260726180230_306911b1-f1ec-4f32-b0d6-08fa1bf91670.sql`   | 0       | 0        | —                     |
| `20260726181717_feb206cb-c793-42c6-a311-733f4f391cf9.sql`   | 0       | 0        | —                     |
| `20260726181913_332c04ed-3c21-43de-b96c-746430890c1f.sql`   | 0       | 0        | —                     |
| `20260726200956_907b8578-1bfe-4bf3-a139-4412f26ce367.sql`   | 0       | 0        | —                     |
| `20260726202817_ed2a7a9c-c681-476c-9819-3d59a2769c92.sql`   | 0       | 0        | —                     |
| `20260726204004_26c45e2f-888f-43ee-9292-93c624b97861.sql`   | 0       | 0        | —                     |
| `20260726211550_f07bb2e5-29d3-48ac-824c-44b84fe6ce61.sql`   | 0       | 0        | —                     |
| `20260726215759_a2742820-eda3-4e29-9008-d2f4cb8d72bd.sql`   | 0       | 0        | —                     |
| `20260727190116_9d2e94d2-bac6-4dde-8bea-e70eac35a34a.sql`   | 0       | 0        | —                     |
| `20260727212813_c9d193c0-21aa-46c1-bff0-85808c51c637.sql`   | 0       | 0        | —                     |
| `20260727222016_545d1398-ecb6-47c0-8b57-11b21ab1a185.sql`   | 0       | 0        | —                     |
| `20260728125511_7a9253fa-3b35-47e7-9c6d-01d022f8815c.sql`   | 0       | 0        | —                     |
| `20260728130947_d7d0009d-dacc-4390-bd17-a8510df3623b.sql`   | 0       | 0        | —                     |
| `20260728203800_cc24bf79-8e35-43c0-9fc8-4ef9b7fb10ab.sql`   | 0       | 0        | —                     |
| `20260731000000_recuperacao_historico_audit_snapshot.sql`   | 0       | 0        | —                     |
| `20260731152031_0934b5e2-c822-42b7-bcde-54151e8adc62.sql`   | 0       | 0        | —                     |
| `20260731180000_recuperacao_historico_cron_endpoint.sql`    | 0       | 0        | —                     |
| `20260731200000_recuperacao_historico_fixes_lgpd.sql`       | 0       | 0        | —                     |
| `20260808150000_seed_automation_rules.sql`                  | 0       | 0        | —                     |
| `20260810170000_notification_configs_user_id.sql`           | 0       | 0        | —                     |
| `20261202190000_monitor_groups_layouts_2x1_3x2.sql`         | 0       | 0        | —                     |
| `20261203210000_espalha_crons_startup_timeout.sql`          | 0       | 0        | —                     |
| `20261204130000_regra_camera_offline.sql`                   | 0       | 0        | —                     |
| `20261204220000_revoga_anon_funcoes_internas.sql`           | 0       | 0        | —                     |
| `20261205120000_offline_alert_backoff.sql`                  | 0       | 0        | —                     |
| `20261205132000_limpa_cameras_ficticias_completo.sql`       | 0       | 0        | —                     |
| `20261207100000_limpa_alertas_semeados.sql`                 | 0       | 0        | —                     |
| `20261207160000_restaura_publication_realtime.sql`          | 0       | 0        | —                     |
| `20261208170000_publication_realtime_tabelas_faltantes.sql` | 0       | 0        | —                     |
| `20261208190000_realtime_publication_orfos_n444.sql`        | 0       | 0        | —                     |
| `20261208233000_grants_anon_fora_das_funcoes.sql`           | 0       | 0        | —                     |
| `20261208235000_drain_default_partitions_anon_fora.sql`     | 0       | 0        | —                     |
| `20261210150000_revoga_truncate_e_trigger_das_tabelas.sql`  | 0       | 0        | —                     |
| `20261210160000_revoga_execute_das_rotinas_internas.sql`    | 0       | 0        | —                     |
| `20261211100000_restaura_cadencia_por_minuto_dos_crons.sql` | 0       | 0        | —                     |
| `20261211103000_attestations_somente_insercao.sql`          | 0       | 0        | —                     |
| `20261211180000_forca_rls_historico_conciliacoes.sql`       | 0       | 0        | —                     |
| `20261211194500_grants_das_validadoras_de_check.sql`        | 0       | 0        | —                     |
| `20261211201000_grants_silences_so_leitura_direta.sql`      | 0       | 0        | —                     |
| `20261211220000_fecha_definer_residual.sql`                 | 0       | 0        | —                     |
| `20261211233000_acl_trilhas_append_only.sql`                | 0       | 0        | —                     |
| `20261211234000_forca_rls_trilhas_de_retencao.sql`          | 0       | 0        | —                     |
| `20261211235000_remove_funcoes_orfas_restantes.sql`         | 0       | 0        | —                     |
| `20261211240000_desativa_cron_particionamento_orfao.sql`    | 0       | 0        | —                     |
| `20261212100000_revoga_grants_excedentes_residual.sql`      | 0       | 0        | —                     |
| `20261213141500_remove_registros_simulados.sql`             | 0       | 0        | —                     |
| `20261225120000_pausa_rotinas_de_expurgo.sql`               | 0       | 0        | —                     |

## Aplicados (301)

Tudo o que o arquivo cria ja existe no banco.

| Arquivo                                                                   | Objetos | Faltando | Exemplos do que falta |
| ------------------------------------------------------------------------- | ------- | -------- | --------------------- |
| `00002_storage_buckets.sql`                                               | 12      | 0        | —                     |
| `20251220111343_3d7ae36c-413b-47a8-88b2-a33365397f3a.sql`                 | 27      | 0        | —                     |
| `20251220131541_53902ece-fd06-4048-975d-4f9b29300006.sql`                 | 10      | 0        | —                     |
| `20260107162747_fb2a5d8a-5257-4281-a001-298c85c64b76.sql`                 | 4       | 0        | —                     |
| `20260315195956_93a4160d-785a-4824-83f7-3832a564dd7c.sql`                 | 24      | 0        | —                     |
| `20260404150500_cria_profiles_e_query_telemetry_antes_do_uso.sql`         | 7       | 0        | —                     |
| `20260404155413_d1bbecf7-b5c9-423b-ab66-2b28cfb68c1c.sql`                 | 12      | 0        | —                     |
| `20260404155708_79558c8f-37ad-447e-b1bd-89e999fad12e.sql`                 | 3       | 0        | —                     |
| `20260404164717_82fcf6f1-f266-4560-a942-3dee0baf7a1c.sql`                 | 1       | 0        | —                     |
| `20260404191944_29cc592e-495e-40f3-88d5-d75f8412fcf3.sql`                 | 1       | 0        | —                     |
| `20260404192040_e64ccef0-0603-472b-a08a-c12bfe9282aa.sql`                 | 3       | 0        | —                     |
| `20260405200047_03f0d3b4-c12d-422d-93f5-fe3c9cbed6ee.sql`                 | 1       | 0        | —                     |
| `20260422113541_2f6bce45-53fd-495f-be3c-b98a05a81a42.sql`                 | 10      | 0        | —                     |
| `20260422191622_2582a6b8-8abf-4c1d-ac46-0fcec3a18038.sql`                 | 5       | 0        | —                     |
| `20260513172249_b9e44575-54ed-410c-862b-1f28baef9942.sql`                 | 2       | 0        | —                     |
| `20260513172507_a273368b-18d4-44e8-a3d2-93256a18cab5.sql`                 | 1       | 0        | —                     |
| `20260513180019_1b004e60-d0e7-408f-bb40-a38563dc6aa4.sql`                 | 18      | 0        | —                     |
| `20260711154024_d2971199-bcf3-4346-96c5-c95fd392a634.sql`                 | 1       | 0        | —                     |
| `20260712200158_09aefe6f-de0a-4a1a-a75b-dd1be01d66bf.sql`                 | 2       | 0        | —                     |
| `20260712203101_5c17fa62-23c1-4193-9b97-ed9a520095bf.sql`                 | 1       | 0        | —                     |
| `20260712203138_3cddfb9f-ab09-4a8d-8608-e320c7edb821.sql`                 | 1       | 0        | —                     |
| `20260712212801_603c343a-8a17-41b8-8f2b-d505676a4903.sql`                 | 1       | 0        | —                     |
| `20260712212813_74233b9c-99ad-4bf8-b0b7-372e9871f105.sql`                 | 1       | 0        | —                     |
| `20260712213046_43a31e7d-a0f8-4707-9437-7d3954408614.sql`                 | 1       | 0        | —                     |
| `20260712214013_32f9eb63-3bea-4d03-abd8-4887d7d5ad00.sql`                 | 1       | 0        | —                     |
| `20260712214537_5c06469b-1790-4611-bffb-0650d3aa77f2.sql`                 | 1       | 0        | —                     |
| `20260712214551_00b34acd-b855-40a1-9532-fedbccd61924.sql`                 | 1       | 0        | —                     |
| `20260712223634_1ca1b12b-88de-4f83-be7b-0bbd1020bc1f.sql`                 | 5       | 0        | —                     |
| `20260716174920_1b447383-93c3-4f30-a543-11fbde36b68e.sql`                 | 5       | 0        | —                     |
| `20260716175946_c396bb4d-ce9c-4055-8f71-ab2625e0ba79.sql`                 | 4       | 0        | —                     |
| `20260716180919_0effa1a0-2cef-4be0-90e1-e24482afaffe.sql`                 | 1       | 0        | —                     |
| `20260716181506_9c143275-174e-44c9-a779-ed7d414224e4.sql`                 | 1       | 0        | —                     |
| `20260716181723_a1ed9d73-53f6-4f65-8eef-fb39aa838b07.sql`                 | 1       | 0        | —                     |
| `20260716182343_92607bb5-d418-4259-9d74-08e8f6794f75.sql`                 | 1       | 0        | —                     |
| `20260716184050_49cbb978-493d-4975-9007-30b007cca24c.sql`                 | 1       | 0        | —                     |
| `20260716184250_c0c4fd91-0a51-463a-8d7c-c74d98b86582.sql`                 | 1       | 0        | —                     |
| `20260717115007_a8191482-15ac-4801-9180-bb179b34e9ba.sql`                 | 5       | 0        | —                     |
| `20260717115419_16aad66e-691b-44e9-8ea4-6102e686496e.sql`                 | 1       | 0        | —                     |
| `20260717130857_f001ea1a-5845-4110-a336-57ee1f0eb3f8.sql`                 | 3       | 0        | —                     |
| `20260717131135_1a2d7173-1498-49fe-a856-7b15ae508702.sql`                 | 1       | 0        | —                     |
| `20260717131325_8693bbee-57b5-4645-875e-83bd1681f913.sql`                 | 2       | 0        | —                     |
| `20260717132043_a9103876-7f0d-4daa-aa58-cb52363fc345.sql`                 | 4       | 0        | —                     |
| `20260717133548_c0aaa9c7-81bf-4b3e-b901-34680c898ef1.sql`                 | 3       | 0        | —                     |
| `20260717133732_3ab231b8-6a76-4397-ac14-fbb8dee4b5b2.sql`                 | 2       | 0        | —                     |
| `20260717134013_2180f304-b9ba-47c0-bb07-9d8ba9d29cfa.sql`                 | 1       | 0        | —                     |
| `20260717134140_7d6f280e-61fc-4e57-9147-40c9b41b14e0.sql`                 | 1       | 0        | —                     |
| `20260717134408_1757e6f5-afc0-4485-9d8b-18f0ce2edb24.sql`                 | 1       | 0        | —                     |
| `20260717134533_11c99727-851c-4c78-b181-f028748a177d.sql`                 | 1       | 0        | —                     |
| `20260717134808_b2d6ac76-0e82-4619-bce1-7cef48a9712d.sql`                 | 1       | 0        | —                     |
| `20260717134947_e7eb3d6a-6f39-4d64-b719-1a0d5f88a1ce.sql`                 | 2       | 0        | —                     |
| `20260717140703_8f71bd25-a41c-40b7-beb7-5f29f51a76ec.sql`                 | 1       | 0        | —                     |
| `20260717140901_17080c93-3062-4b2f-8801-861060f97da9.sql`                 | 1       | 0        | —                     |
| `20260717141046_0e43442e-3087-49ad-8461-006e43868263.sql`                 | 1       | 0        | —                     |
| `20260717141308_384a707c-5f38-4c4d-8e0d-a6dc0ebf2d7e.sql`                 | 1       | 0        | —                     |
| `20260717141440_2f4706ab-da62-41eb-b5fe-680ad297ae94.sql`                 | 1       | 0        | —                     |
| `20260717141616_965dec2c-ebf7-462e-8861-7010223d1a9b.sql`                 | 2       | 0        | —                     |
| `20260717141759_230184bb-1522-4088-aea6-92f1333caba3.sql`                 | 1       | 0        | —                     |
| `20260717142223_c6e927cc-aaaf-4c77-a72b-74e246c3745a.sql`                 | 1       | 0        | —                     |
| `20260717142439_f533f877-1cfb-403b-b467-ff61102613c3.sql`                 | 1       | 0        | —                     |
| `20260717142824_e4ac7123-0f10-4ab5-83f4-fbfa309c8202.sql`                 | 1       | 0        | —                     |
| `20260717142952_7c6d9377-f249-4081-8ab8-96413de9413e.sql`                 | 1       | 0        | —                     |
| `20260717144715_79dfc401-82e7-43ef-ba15-6ec6970c6533.sql`                 | 24      | 0        | —                     |
| `20260717173421_311e97e9-cfb9-40fc-aaca-4ec4f48f06b5.sql`                 | 1       | 0        | —                     |
| `20260717173608_a8c9f046-f5c4-4cea-96fc-59ae9e615624.sql`                 | 1       | 0        | —                     |
| `20260717173749_c52121bb-4bc1-4a7f-b316-bd2f4158fdeb.sql`                 | 1       | 0        | —                     |
| `20260717174058_10e05f6e-caa2-424e-b1c8-9964d4e7c2f7.sql`                 | 1       | 0        | —                     |
| `20260717174230_7c1fc17f-e36e-4bb8-9ec4-faa9f52068b0.sql`                 | 1       | 0        | —                     |
| `20260717180608_4ebc8010-394b-4ae3-af80-702fe4d3df89.sql`                 | 1       | 0        | —                     |
| `20260717180751_fe61a643-d2f3-45ac-9acd-82cda1c53210.sql`                 | 1       | 0        | —                     |
| `20260717181004_0335a608-fa99-480c-a117-244affa7768e.sql`                 | 1       | 0        | —                     |
| `20260717181618_e8b3affb-cfb9-459e-8ff9-059db59637d9.sql`                 | 1       | 0        | —                     |
| `20260717181650_517ade1e-9c92-4054-99c3-ecf856ee0659.sql`                 | 1       | 0        | —                     |
| `20260717181929_3dcd298b-044d-4912-9b57-97f79ef7c2a8.sql`                 | 1       | 0        | —                     |
| `20260717184326_114aca07-dff2-45f8-9bf2-a977c21a2d2c.sql`                 | 1       | 0        | —                     |
| `20260717193527_950d98a8-9001-42b8-818e-dbee362a238d.sql`                 | 7       | 0        | —                     |
| `20260717193553_ddebcc00-1d04-42d4-b05a-73f9224a45dc.sql`                 | 2       | 0        | —                     |
| `20260717194825_76c71968-3018-4f7a-b3a1-d11c325795b0.sql`                 | 3       | 0        | —                     |
| `20260717195413_041ce4df-bf64-49f0-bef4-a5a3893a6576.sql`                 | 1       | 0        | —                     |
| `20260717195647_fd7923b2-b028-4e12-811b-c6c3eb10baa4.sql`                 | 4       | 0        | —                     |
| `20260717202224_5e6a9ea3-91bb-44b2-848c-0eccf5c92578.sql`                 | 2       | 0        | —                     |
| `20260717202431_1f77f20d-674e-41c0-a045-6b6bc2e001ba.sql`                 | 1       | 0        | —                     |
| `20260717202732_09450288-1d61-4974-bc09-0cbab9b7d1bf.sql`                 | 3       | 0        | —                     |
| `20260721153427_4c65d494-000e-428b-ad81-afc4876f3be5.sql`                 | 1       | 0        | —                     |
| `20260721181802_30486a8b-3816-4ce1-b40a-2acb3ea49a32.sql`                 | 4       | 0        | —                     |
| `20260721215717_e40aa8d5-24e4-4d6d-84c3-d24f98879216.sql`                 | 1       | 0        | —                     |
| `20260721222153_762b5cac-1fdb-431b-bc86-246438377a2c.sql`                 | 11      | 0        | —                     |
| `20260721224954_defe3350-72e4-4a38-95ca-2a165a0b0fca.sql`                 | 10      | 0        | —                     |
| `20260722100501_6c6475a8-ae89-40ab-a941-f8ae8923996e.sql`                 | 6       | 0        | —                     |
| `20260722101516_03fe85ad-52d5-4daa-bf25-83d6ec8f4b26.sql`                 | 9       | 0        | —                     |
| `20260722103300_61f2ca71-8712-41c7-b360-672ed1415603.sql`                 | 1       | 0        | —                     |
| `20260722115002_545e3eb7-8dd6-4c31-b62a-32eb3c9cb443.sql`                 | 8       | 0        | —                     |
| `20260722115754_fe922115-724f-4f62-b8a4-65d59f2020fb.sql`                 | 5       | 0        | —                     |
| `20260722160517_e09ef3b9-cf60-4380-9b63-be6b03f1da08.sql`                 | 3       | 0        | —                     |
| `20260722165039_2c85f204-eb83-4425-ad8a-c17847ee2b91.sql`                 | 2       | 0        | —                     |
| `20260722165748_3cb6111c-091f-4aac-848d-5cac47ddf698.sql`                 | 3       | 0        | —                     |
| `20260722203150_7b9c8d81-074f-47f2-b4f3-13a81a5e241c.sql`                 | 4       | 0        | —                     |
| `20260723103743_4169c056-124f-46d4-a95e-ff218ed4771b.sql`                 | 5       | 0        | —                     |
| `20260723131800_93619d5f-401f-4569-aedc-a5e726fa20af.sql`                 | 3       | 0        | —                     |
| `20260723134311_1c97a958-bd22-4ef3-a8c7-6646897f464b.sql`                 | 5       | 0        | —                     |
| `20260723134742_03a140d8-7fcf-457a-b391-10d08bf2f25a.sql`                 | 2       | 0        | —                     |
| `20260723134845_f47bcbe1-cf20-49e5-b149-3c2b923e59bd.sql`                 | 1       | 0        | —                     |
| `20260723134939_31d48320-1eaa-4448-9d0e-38cff13cdc95.sql`                 | 1       | 0        | —                     |
| `20260723143810_b19191f1-353f-43ba-bdb7-33835af06897.sql`                 | 10      | 0        | —                     |
| `20260723145152_9bbd7a68-c09c-447b-9540-99c0061aa372.sql`                 | 6       | 0        | —                     |
| `20260723151143_e25ff4ac-eaf5-442d-9926-a58726f95383.sql`                 | 1       | 0        | —                     |
| `20260723151433_06e2e954-1fc2-40a6-b731-68809c507e57.sql`                 | 2       | 0        | —                     |
| `20260723151542_7896555a-0955-468f-8280-b381fad151c0.sql`                 | 2       | 0        | —                     |
| `20260723151848_a11cba0b-0835-49a1-9ea3-6c934ecdc7e9.sql`                 | 3       | 0        | —                     |
| `20260723152212_f1fb73ae-411a-4be8-bb9c-7dc8e7dd67a5.sql`                 | 2       | 0        | —                     |
| `20260723152313_5f2f9f3f-9eeb-4b48-b8e9-018305dd51b6.sql`                 | 4       | 0        | —                     |
| `20260723152414_6e26ced3-b39c-49ea-ad49-85968f101beb.sql`                 | 1       | 0        | —                     |
| `20260723160840_596c0977-bbf2-410c-a98a-97e8a64ff954.sql`                 | 5       | 0        | —                     |
| `20260723161917_4505e8bc-1c27-4209-9193-62f3ec9033c6.sql`                 | 6       | 0        | —                     |
| `20260723162939_c4fdbe76-2ca2-469c-92f5-20920705b87b.sql`                 | 1       | 0        | —                     |
| `20260723163125_b62b4956-37df-4ab4-9288-e2d63becd664.sql`                 | 1       | 0        | —                     |
| `20260723163313_603353a9-5961-4ca9-8eed-7c5c420a7213.sql`                 | 1       | 0        | —                     |
| `20260723163456_93aea3f6-3451-4a78-a44c-bb1fdb30fb0e.sql`                 | 5       | 0        | —                     |
| `20260723163756_2948eb77-8906-4e95-8346-b65c536b4358.sql`                 | 1       | 0        | —                     |
| `20260723164151_f00a08e6-0296-4734-9c12-dfbb6644f7fd.sql`                 | 5       | 0        | —                     |
| `20260723164428_8a1553c7-d19b-424c-ad03-21aa11e49717.sql`                 | 2       | 0        | —                     |
| `20260723165844_1f3f09a4-9967-481b-869c-cdaa0315a8b1.sql`                 | 1       | 0        | —                     |
| `20260723173347_2bbef37a-6711-406a-ba32-a9febe02b39f.sql`                 | 6       | 0        | —                     |
| `20260723184853_3c16a720-9f01-4347-9252-e62bca788d42.sql`                 | 3       | 0        | —                     |
| `20260723192830_4504dca9-ca3f-47e2-bead-45fcadb47147.sql`                 | 3       | 0        | —                     |
| `20260723211626_379d2ca8-246c-40e6-a8a7-61b013ed7a03.sql`                 | 1       | 0        | —                     |
| `20260723220248_2b9b7cc6-74cf-40a7-809d-8f5be5606d41.sql`                 | 3       | 0        | —                     |
| `20260725161713_c6fa4b96-4325-4992-857f-082bdff28225.sql`                 | 9       | 0        | —                     |
| `20260726122532_938d013f-c15d-4f3c-a5c5-a8aa748094b1.sql`                 | 3       | 0        | —                     |
| `20260726144906_12059980-8278-4c96-9a0a-eff6f93f3b5e.sql`                 | 5       | 0        | —                     |
| `20260726151023_949c1004-b792-435d-89e6-9701091180d0.sql`                 | 12      | 0        | —                     |
| `20260726161919_2dcc9663-b934-4550-8dee-e5a5bc153c1f.sql`                 | 5       | 0        | —                     |
| `20260726162557_5a851bad-4c84-45f8-8c4e-faef1d9f61d2.sql`                 | 5       | 0        | —                     |
| `20260726163231_161aa556-2b59-412e-ab65-3eceadd4eccc.sql`                 | 3       | 0        | —                     |
| `20260726164045_4f752cdc-864d-4d6e-9af1-01bb6bd4ace1.sql`                 | 7       | 0        | —                     |
| `20260726164149_f062f0c7-a2e3-4192-8143-d20315b3671b.sql`                 | 1       | 0        | —                     |
| `20260726165123_bf1cbeb3-8556-483b-8157-dcb7fac91032.sql`                 | 4       | 0        | —                     |
| `20260726165931_3f5ee341-c304-4048-8282-cac690623f86.sql`                 | 1       | 0        | —                     |
| `20260726170712_7387281b-5d67-4c52-843a-809f062cf42c.sql`                 | 8       | 0        | —                     |
| `20260726171536_0c67e895-1d6a-4abb-ac82-5c5b62aefce7.sql`                 | 5       | 0        | —                     |
| `20260726171624_cc78edd8-1e2a-46ec-a7fe-f6e1cd22e432.sql`                 | 1       | 0        | —                     |
| `20260726172747_7190253e-386d-4d99-a373-996787d3b767.sql`                 | 4       | 0        | —                     |
| `20260726173104_f7ebb025-7ac2-4c65-b64d-ce248bace2c9.sql`                 | 1       | 0        | —                     |
| `20260726174136_1d187722-8a65-44f1-be47-05bfb41f4082.sql`                 | 3       | 0        | —                     |
| `20260726175106_6b377269-2791-42fd-8b30-6f15fe181cc6.sql`                 | 2       | 0        | —                     |
| `20260726181324_3fd8d72f-6f5f-41a7-87f9-df7b83a7d54d.sql`                 | 5       | 0        | —                     |
| `20260726182514_daa52b02-2cd7-469b-9ca2-1e3ac235b3b3.sql`                 | 3       | 0        | —                     |
| `20260726185310_b2676b93-7251-468c-87ab-31bcd7bc73c5.sql`                 | 2       | 0        | —                     |
| `20260726201237_ed634e34-3c1b-48fd-a900-cdb5b14e4e22.sql`                 | 9       | 0        | —                     |
| `20260726201421_4b71e1b4-200e-48ce-8e3c-62512aaafc4c.sql`                 | 1       | 0        | —                     |
| `20260726202326_6d2f3443-ce5b-4649-ad96-59c45aefb69f.sql`                 | 11      | 0        | —                     |
| `20260726202632_e03eb2ba-64c3-4ab8-8ec6-d3e60b69d8c6.sql`                 | 1       | 0        | —                     |
| `20260726203734_0206ee26-df9b-4719-94aa-268a9d6b786d.sql`                 | 18      | 0        | —                     |
| `20260726204821_b4180d0a-9586-4123-9321-8a19ab12edb9.sql`                 | 14      | 0        | —                     |
| `20260726205221_6c93b00d-3154-4cd6-b5d5-f012fa2ee90a.sql`                 | 1       | 0        | —                     |
| `20260726205357_0d2ee20c-89f9-48fa-b062-771f247461f2.sql`                 | 5       | 0        | —                     |
| `20260726205526_ac148629-ced7-40c8-9d7e-dd5227e47101.sql`                 | 1       | 0        | —                     |
| `20260726205626_1ccf676a-76cb-43ae-be5c-072dc7bc1c07.sql`                 | 1       | 0        | —                     |
| `20260726211231_7178e6d5-c1d4-448f-afe8-dbb7dc7f7702.sql`                 | 13      | 0        | —                     |
| `20260726212442_5f3237a5-ac30-4a61-a5e6-c71cbaeb3a1b.sql`                 | 9       | 0        | —                     |
| `20260726213106_2c3f4717-a3f7-485b-b657-23fd8161b8be.sql`                 | 5       | 0        | —                     |
| `20260726213323_a51dadea-1b39-4872-a508-6d55c3d4f28d.sql`                 | 2       | 0        | —                     |
| `20260726213824_8e8ceb67-bec1-4f50-8621-0a7977747cad.sql`                 | 7       | 0        | —                     |
| `20260726214428_e601ffc2-d4ea-4122-b25b-d9a672cb0153.sql`                 | 4       | 0        | —                     |
| `20260726214946_94268541-a9fc-4df5-8a7e-296c711c84be.sql`                 | 2       | 0        | —                     |
| `20260726215227_f389325c-4a6c-453f-8b52-c250a315c4e9.sql`                 | 1       | 0        | —                     |
| `20260726221629_9dac9f97-e67c-419e-87b7-1f9763fb6f40.sql`                 | 1       | 0        | —                     |
| `20260726223435_580842df-8177-4dd2-97db-0bd9f2bf353a.sql`                 | 1       | 0        | —                     |
| `20260726224034_977837ef-2fce-4bf0-8cd4-37b0340380e4.sql`                 | 1       | 0        | —                     |
| `20260727191150_d75437e5-2b45-4389-aede-2fc23c9936df.sql`                 | 4       | 0        | —                     |
| `20260727191239_0eab0f70-2e6b-48df-8958-df0c515d78d0.sql`                 | 1       | 0        | —                     |
| `20260727191436_04fd0e19-40cb-4e72-af20-092ffc54b264.sql`                 | 1       | 0        | —                     |
| `20260727201301_0fc76c9b-27fd-42f6-875b-d9a79e03019f.sql`                 | 9       | 0        | —                     |
| `20260727205212_75513959-861a-4f27-b5d3-2ce28ade6c76.sql`                 | 5       | 0        | —                     |
| `20260727210756_5c3e2f07-b28a-4f85-a636-d6694dbd6928.sql`                 | 2       | 0        | —                     |
| `20260727212728_6ef1f88c-6b8c-43cb-aefe-2d8c78fe21d8.sql`                 | 10      | 0        | —                     |
| `20260727213509_c9975e34-ae18-4dd3-b8ac-3cc9996cce1f.sql`                 | 1       | 0        | —                     |
| `20260727213544_129552fc-a6f3-4c2b-81f6-1b04c777f970.sql`                 | 1       | 0        | —                     |
| `20260727214637_2f1be4d1-1fe0-41f2-95a0-a4d2ef9f6d4c.sql`                 | 8       | 0        | —                     |
| `20260727221631_af491bad-8bef-4e74-809f-0d5858cf529f.sql`                 | 7       | 0        | —                     |
| `20260727221747_dc9cb65a-45de-49ab-a7e3-cdc7c57caef2.sql`                 | 1       | 0        | —                     |
| `20260727221919_8ab315c0-208d-4b21-a759-627f995a5530.sql`                 | 2       | 0        | —                     |
| `20260727225328_beccd5e7-9c2f-427e-9153-5146125ee610.sql`                 | 15      | 0        | —                     |
| `20260728103928_b84bed79-1b05-48cb-bde5-1161fec57bbe.sql`                 | 5       | 0        | —                     |
| `20260728104049_0318e907-5b12-4dda-a207-84b7ed93f53c.sql`                 | 1       | 0        | —                     |
| `20260728105916_ae4f4767-825e-463d-973b-6ac36a7aed24.sql`                 | 6       | 0        | —                     |
| `20260728112448_c4e752d0-f6b4-442f-a23a-d2149d518cf9.sql`                 | 1       | 0        | —                     |
| `20260728113255_55a06d58-5b6e-46d8-9b28-3a9cb31930c2.sql`                 | 8       | 0        | —                     |
| `20260728114249_a1cdab20-ef01-430f-a4a7-6373a4f61f2e.sql`                 | 2       | 0        | —                     |
| `20260728114331_9fc51fcf-f5e4-4eda-a8c0-db8fd216b923.sql`                 | 1       | 0        | —                     |
| `20260728115459_1fac1b3d-2b98-43cd-9ca7-02c696cb3ad0.sql`                 | 3       | 0        | —                     |
| `20260728125024_0c5c72f7-58ba-4a01-bee7-adaf00b2b206.sql`                 | 3       | 0        | —                     |
| `20260728130721_101d2f32-8576-4a97-9e04-822f32a0a7d3.sql`                 | 6       | 0        | —                     |
| `20260728130810_c119f856-27e9-4491-8a30-9345abdc4291.sql`                 | 3       | 0        | —                     |
| `20260728132715_25d51dfc-b806-4239-9ca3-1f19a925e460.sql`                 | 4       | 0        | —                     |
| `20260728133707_8928683b-42ce-4e11-993d-a13b95d3ae33.sql`                 | 7       | 0        | —                     |
| `20260728133943_897e1b06-0e5e-4109-8e12-edf43b904ed8.sql`                 | 1       | 0        | —                     |
| `20260728134817_cc353891-a3d5-42e2-bbf5-d37fdaf0d844.sql`                 | 2       | 0        | —                     |
| `20260728140937_6c268d06-6142-4fcd-91c5-2033abd841d0.sql`                 | 4       | 0        | —                     |
| `20260728141046_26d6d180-d01a-4ccc-b565-d1ab37165d59.sql`                 | 1       | 0        | —                     |
| `20260728161423_30d9e149-3627-49e4-85bf-a254dda65d41.sql`                 | 6       | 0        | —                     |
| `20260728161930_72b20534-8232-43f4-aea8-382135393845.sql`                 | 1       | 0        | —                     |
| `20260728162045_4d86ee3c-3b66-4806-8434-c50ef55e27f6.sql`                 | 1       | 0        | —                     |
| `20260728183549_c34b9951-1b0d-40d6-a428-a618afa7da98.sql`                 | 5       | 0        | —                     |
| `20260728193258_b2cebc3a-c15a-449c-adc7-678bf0335b44.sql`                 | 1       | 0        | —                     |
| `20260728202332_b5122d9f-eb09-40ea-b6ce-0b3241356e68.sql`                 | 2       | 0        | —                     |
| `20260728202549_fef011e0-ffa9-4ca2-b404-7b25b5029497.sql`                 | 1       | 0        | —                     |
| `20260728203631_2f65f8ab-8172-444e-9662-3929ae259fdd.sql`                 | 3       | 0        | —                     |
| `20260728204345_cb05dc49-732f-4e00-9266-71ecae95d5c9.sql`                 | 3       | 0        | —                     |
| `20260728205845_80d192ee-d05d-4b49-a672-07fcf3993d29.sql`                 | 8       | 0        | —                     |
| `20260728210120_71149675-d5ff-4f44-a1a6-36ac1ff1f693.sql`                 | 1       | 0        | —                     |
| `20260728211428_cd9d5bf0-be45-40d9-bcae-57b996d27d60.sql`                 | 7       | 0        | —                     |
| `20260728211519_21c8c5e2-c6f8-4ff9-8d16-485be8aa6a0e.sql`                 | 1       | 0        | —                     |
| `20260728214725_dd10a129-4393-4fdd-bcf1-9ee1e9aebea0.sql`                 | 4       | 0        | —                     |
| `20260728215232_4daecd0c-cc38-44de-9712-67378ac3d547.sql`                 | 2       | 0        | —                     |
| `20260728220009_6f6f2266-2f7b-4c85-a1ba-77ef0c107960.sql`                 | 4       | 0        | —                     |
| `20260728221148_d1e46a1a-e9cd-4bb8-a86d-875804100f02.sql`                 | 7       | 0        | —                     |
| `20260728221817_40ddd631-d738-47a4-a38d-75fa95a6ad6b.sql`                 | 4       | 0        | —                     |
| `20260728222828_5ff679f5-2d95-4e7c-815b-5ee4ffbc2826.sql`                 | 6       | 0        | —                     |
| `20260728222929_afc0c8d1-9b1f-4ad7-80b1-18cb1c187ee4.sql`                 | 1       | 0        | —                     |
| `20260728224107_1158eef7-d7a7-4ecf-b3bb-f3613b784628.sql`                 | 4       | 0        | —                     |
| `20260728224344_e735bd2a-8f09-43e9-afd7-dd426d148b7b.sql`                 | 1       | 0        | —                     |
| `20260728224526_5b2522e2-b94b-49d1-9843-2ccb1cb0c093.sql`                 | 1       | 0        | —                     |
| `20260728224641_aeb57eed-709d-4a2c-88d1-9176e9027791.sql`                 | 1       | 0        | —                     |
| `20260729145038_6e687a03-21d4-4f28-8f18-f6fcf754b503.sql`                 | 5       | 0        | —                     |
| `20260729151504_b1d0a76a-7e8e-4068-b8c9-67da29e913ac.sql`                 | 5       | 0        | —                     |
| `20260729152247_c834c24a-4e4c-4c8f-a542-9a201d4b8793.sql`                 | 3       | 0        | —                     |
| `20260729152540_99abdb73-b206-42d6-864c-2cb83a9d4173.sql`                 | 1       | 0        | —                     |
| `20260729152622_a4fd2500-354d-4b34-8dd3-3992d7a4999d.sql`                 | 1       | 0        | —                     |
| `20260729153347_9020ec62-cc46-45df-876a-1b54dbd11d82.sql`                 | 2       | 0        | —                     |
| `20260729154724_c83ef0d3-2399-4478-a5d5-eecb43e63785.sql`                 | 4       | 0        | —                     |
| `20260729155838_a9f41c5a-17d3-4ecd-9208-d1776d6ed4fe.sql`                 | 5       | 0        | —                     |
| `20260729160626_a67d96e8-a2c2-42bd-9d5a-dd7e1edb9bf6.sql`                 | 6       | 0        | —                     |
| `20260729160727_f182a1bd-79c7-4399-81e4-4143c7bb00b2.sql`                 | 1       | 0        | —                     |
| `20260729161919_00bc1ea4-b469-4a82-8c5e-ec1a06bcbcad.sql`                 | 5       | 0        | —                     |
| `20260808143000_fix_get_operational_metrics_remove_role_check.sql`        | 1       | 0        | —                     |
| `20260901113134_10e609c8-515e-4569-a03c-094fa8bc1050.sql`                 | 2       | 0        | —                     |
| `20260906120000_drop_redundant_service_role_policies.sql`                 | 19      | 0        | —                     |
| `20260907120000_fix_operational_metrics_cron_health_and_purge.sql`        | 3       | 0        | —                     |
| `20261126150000_fix_execute_camera_schedules_array_agg.sql`               | 1       | 0        | —                     |
| `20261126221000_cron_edge_function_url_helpers.sql`                       | 4       | 0        | —                     |
| `20261126233000_delete_user_data_identidade_privilegiada.sql`             | 1       | 0        | —                     |
| `20261127113000_restore_mcp_exec_functions.sql`                           | 2       | 0        | —                     |
| `20261127120000_fix_import_settings_backup_schema.sql`                    | 1       | 0        | —                     |
| `20261127140000_delete_user_data_lgpd_storage_e_trilha.sql`               | 1       | 0        | —                     |
| `20261128113000_fix_stream_restart_backoff_overflow.sql`                  | 1       | 0        | —                     |
| `20261128133000_fix_evaluate_maintenance_alerts_severity.sql`             | 1       | 0        | —                     |
| `20261202143000_restore_select_policies_core_tables.sql`                  | 11      | 0        | —                     |
| `20261202180000_scope_event_alerts_select_to_org.sql`                     | 1       | 0        | —                     |
| `20261204160000_guarda_x_cron_secret_edges.sql`                           | 1       | 0        | —                     |
| `20261204180000_guarda_maitenance_alerts_dispatch.sql`                    | 1       | 0        | —                     |
| `20261204190000_guarda_stream_health_probe.sql`                           | 1       | 0        | —                     |
| `20261204210000_corrige_check_relay_purge_watchdog.sql`                   | 1       | 0        | —                     |
| `20261204230000_camera_host_sem_credencial.sql`                           | 1       | 0        | —                     |
| `20261205010000_ptz_senha_cifrada.sql`                                    | 2       | 0        | —                     |
| `20261205020000_purge_cron_history_em_lotes.sql`                          | 1       | 0        | —                     |
| `20261205130000_cron_guard_nas_tres_edges_abertas.sql`                    | 1       | 0        | —                     |
| `20261205140000_cron_secret_em_todas_as_edges_protegidas.sql`             | 1       | 0        | —                     |
| `20261205160000_corrige_execute_camera_schedules.sql`                     | 1       | 0        | —                     |
| `20261205170000_agenda_frame_producer.sql`                                | 1       | 0        | —                     |
| `20261205190000_webhook_deliveries.sql`                                   | 2       | 0        | —                     |
| `20261205220000_webhook_retry_queue.sql`                                  | 1       | 0        | —                     |
| `20261206140000_evidence_share_links.sql`                                 | 5       | 0        | —                     |
| `20261207110000_escalonamento_regras_n080.sql`                            | 4       | 0        | —                     |
| `20261207140000_analytics_api_v1.sql`                                     | 2       | 0        | —                     |
| `20261207180000_retencao_video_por_camera.sql`                            | 2       | 0        | —                     |
| `20261208184000_storage_buckets_orfos_n286.sql`                           | 17      | 0        | —                     |
| `20261208193000_bootstrap_perfil_signup.sql`                              | 1       | 0        | —                     |
| `20261208194000_admission_ledger_selftest_append_only.sql`                | 1       | 0        | —                     |
| `20261208195000_policies_rls_orfas_n451.sql`                              | 7       | 0        | —                     |
| `20261208200000_report_email_daily.sql`                                   | 1       | 0        | —                     |
| `20261208234000_web_push_subscriptions.sql`                               | 7       | 0        | —                     |
| `20261208234100_web_push_dispatch_trigger.sql`                            | 3       | 0        | —                     |
| `20261209140000_retencao_video_fila_purga.sql`                            | 5       | 0        | —                     |
| `20261210120000_cron_secret_lista_completa.sql`                           | 1       | 0        | —                     |
| `20261210130000_lock_do_tiering_em_tabela.sql`                            | 3       | 0        | —                     |
| `20261210140000_convergencia_helpers_cron.sql`                            | 2       | 0        | —                     |
| `20261210170000_politicas_storage_plantas_emap.sql`                       | 4       | 0        | —                     |
| `20261211120000_crons_entregam_segredo_a_todas_as_edges.sql`              | 1       | 0        | —                     |
| `20261211190000_restaura_reconhecimento_alertas_manutencao.sql`           | 1       | 0        | —                     |
| `20261211210000_guarda_funcoes_operacionais_sensiveis.sql`                | 3       | 0        | —                     |
| `20261211230000_rls_policies_to_authenticated.sql`                        | 11      | 0        | —                     |
| `20261212010000_fix_coletor_backlog_sem_default.sql`                      | 1       | 0        | —                     |
| `20261212020000_fix_autoteste_decaimento_honrado.sql`                     | 1       | 0        | —                     |
| `20261212120000_heatmap_snapshots_produtor.sql`                           | 6       | 0        | —                     |
| `20261212130000_telegram_config_no_servidor.sql`                          | 10      | 0        | —                     |
| `20261212160000_selftest_retencao_ignora_fotos_reais.sql`                 | 1       | 0        | —                     |
| `20261212180000_autoteste_decaimento_congelamento_limitado.sql`           | 1       | 0        | —                     |
| `20261212193000_consentimento_biometrico.sql`                             | 5       | 0        | —                     |
| `20261212200000_api_keys_integradores.sql`                                | 7       | 0        | —                     |
| `20261212210000_centroide_com_security_definer.sql`                       | 1       | 0        | —                     |
| `20261212220000_resolucao_automatica_de_alertas.sql`                      | 2       | 0        | —                     |
| `20261212233000_tique_do_minuto_consolidado.sql`                          | 2       | 0        | —                     |
| `20261213050000_tique_do_minuto_absorve_tres_jobs.sql`                    | 2       | 0        | —                     |
| `20261213120000_tique_webhook_retry_segredo_certo.sql`                    | 2       | 0        | —                     |
| `20261213140000_vigia_nao_cobra_rotina_sem_como_agir.sql`                 | 1       | 0        | —                     |
| `20261213150000_escalada_nao_escala_despachante_mudo.sql`                 | 1       | 0        | —                     |
| `20261214014000_alerta_de_particionamento_aposentado_nao_e_incidente.sql` | 1       | 0        | —                     |
| `20261214140000_web_vitals_events.sql`                                    | 3       | 0        | —                     |
| `20261218120000_corrige_guarda_x2_da_prova_adversarial.sql`               | 1       | 0        | —                     |
| `20261224120000_cron_secret_camera_health_e_rtsp.sql`                     | 1       | 0        | —                     |
| `20261226120000_alerta_mudanca_de_papel.sql`                              | 1       | 0        | —                     |

## Substituidos (1)

Versao repetida superada.

| Arquivo                              | Objetos | Faltando | Exemplos do que falta |
| ------------------------------------ | ------- | -------- | --------------------- |
| `20261206000000_feedback_widget.sql` | 5       | 0        | —                     |

## Lista de repair proposta

Podem ser marcados como aplicados (302 arquivos) — o objeto existe, so o registro falta.
Comando, **somente depois de aprovado**:

```bash
# conferir o que sobra antes
supabase db push --dry-run
```

**Nao entram no repair:** os `parcial` e os `ausente` acima.
