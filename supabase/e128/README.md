# E128 — a lacuna entre o repositório e o registro do banco

## O problema, medido em 2026-12-30

|                                                    |         |
| -------------------------------------------------- | ------- |
| Arquivos em `supabase/migrations`                  | **485** |
| Versões em `supabase_migrations.schema_migrations` | **62**  |
| Versões sem registro                               | **423** |
| Tabelas em produção (`public`)                     | 185     |
| Funções em `public`                                | 427     |

O DDL desses 423 arquivos está no banco — foi aplicado à mão pelo SQL Editor. O que falta é o
**registro**. Consequências reais:

- `db push` (e qualquer ferramenta que compare repositório com registro) acha que o banco está
  virgem e tenta reaplicar 423 migrations, inclusive `create table`.
- Recriar o banco do zero a partir do repositório não reproduz produção: existem 2 tabelas em
  produção que nenhum arquivo cria (`plate_detections_default`, `recognition_logs_default`).
- Não há como saber o que já foi aplicado sem abrir cada arquivo.

## O que esta migration faz

`20261231090000_e128_registro_conciliado.sql` **só escreve no registro**. Nenhum DDL, nenhuma
tabela, nenhuma função. Para cada versão da lista confirmada:

```sql
INSERT INTO supabase_migrations.schema_migrations (version, name)
SELECT versao, nome FROM _e128 ON CONFLICT (version) DO NOTHING;
```

Rodar duas vezes não muda nada (a segunda insere 0). Guardas dentro do arquivo:

- lista com número de linhas diferente do esperado → aborta sem escrever nada;
- versão repetida na lista → aborta (foi uma versão repetida que deixou
  `20261229172000_limpar_dados_arquiva` fora do banco);
- a própria `20261231090000` fica fora do `INSERT` — ela entra pelo executor de migrations, não
  pela lista (senão o registro diz "aplicado" antes de o arquivo rodar).

## Como a lista foi montada

`scripts/e128/montar-lista.mjs` lê cada arquivo de `supabase/migrations`, extrai toda tabela e toda
função que ele **cria** (ignorando comentários) e confere contra o snapshot
`supabase/e128/objetos_do_banco.json` (tabelas de `information_schema.tables` e funções de
`pg_proc` em `public`, snapshot de 2026-12-30).

Regra única: **entra só quem não cria nada ausente.** Onde havia dúvida, a versão ficou de fora.
Marcar uma versão sem o objeto existir seria mentira permanente no registro e esconderia bug.

```bash
node scripts/e128/montar-lista.mjs            # regenera supabase/e128/versoes_confirmadas.sqlinc
node scripts/e128/montar-lista.mjs --conferir # falha se a lista commitada estiver desatualizada
```

Resultado atual: **491 arquivos → 473 confirmados, 18 recusados** (o snapshot e de 2026-12-30; as 4 versoes novas da main entraram na lista na regeneracao de 2027-01-01).

## As 18 recusadas

### Já resolvidas por migrations pendentes (entram quando a #959 aplicar)

Estas três criam objeto que ainda não existe em produção, mas **já têm migration com marca de
liberação**. Elas entram no registro quando forem aplicadas — não precisam de nada aqui.

| Versão           | Arquivo                                               | Tabelas ausentes   | Funções ausentes                                                                                                              |
| ---------------- | ----------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `20261229172000` | `20261229172000_limpar_dados_arquiva.sql`             | -                  | desarquivar, limpar_dados, listar_arquivados, resumo_arquivados, tg_arquivar_no_lugar_de_excluir, tg_arquivo_so_pelo_servidor |
| `20261230180000` | `20261230180000_e116_trilha_de_auditoria_arquiva.sql` | audit_logs_arquivo | -                                                                                                                             |
| `20261230190000` | `20261230190000_e391_guarda_de_30_dias_e_custo.sql`   | -                  | criar_config_de_gravacao_da_camera, custo_mensal_do_video_continuo                                                            |

### Falta de verdade — feature no ar e quebrada

| Versão           | Arquivo                                                 | Tabelas ausentes | Funções ausentes                                 |
| ---------------- | ------------------------------------------------------- | ---------------- | ------------------------------------------------ |
| `20261218100000` | `20261218100000_kpi_goals_metas_de_produtividade.sql`   | kpi_goals        | -                                                |
| `20261226180000` | `20261226180000_rate_limit_persistente.sql`             | rate_limit_hits  | consume_rate_limit, limpar_rate_limit_expirados  |
| `20261230200000` | `20261230200000_e116_cadastros_arquivam.sql`            | -                | arquivar_cadastro, desarquivar_cadastro          |
| `20261231190000` | `20261231190000_ver_e_desfazer_veiculos_arquivados.sql` | -                | desarquivar_cadastro, listar_veiculos_arquivados |

- `20261218100000_kpi_goals_metas_de_produtividade` — `src/hooks/useKpiGoals.ts` chama
  `supabase.from('kpi_goals')` e **lança erro** (não devolve lista vazia). A página de metas falha
  em produção.
- `20261226180000_rate_limit_persistente` — `supabase/functions/_shared/rateLimiter.ts` chama
  `rpc('consume_rate_limit')`, que não existe; o erro é engolido e o **controle de taxa fica
  desligado em todas as edges**.

### Features antigas que nunca existiram aqui

8 versões criam estruturas de recursos que **nunca foram aplicados** neste banco:
análise contínua, clips, reconhecimento facial, zonas, heatmap de EPI, notificações, streaming e
três funções auxiliares (`point_triggers_motion`, `generate_ingest_stream_key`, `_migrate_read_sql`).
Se o código dessas telas existir no repositório, ele está morto; se for para valer, precisa de
migration própria. Decisão do dono, não desta entrega.

| Versão           | Arquivo                                                   | Tabelas ausentes                                                | Funções ausentes                                                                                                                                                         |
| ---------------- | --------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `20251219013705` | `20251219013705_consolidated_all_gaps.sql`                | analysis_sessions, continuous_analysis_configs                  | cleanup_old_data, get_clip_stats, get_recognition_stats, get_zone_stats, toggle_clip_favorite, update_person_last_seen                                                   |
| `20251219013706` | `20251219013706_notification_config.sql`                  | notification_history, notification_templates                    | process_alert_notification                                                                                                                                               |
| `20251219165757` | `20251219165757_streaming_support.sql`                    | camera_snapshots, stream_stats                                  | start_stream_recording, stop_stream_recording, update_camera_stream_status                                                                                               |
| `20251219165811` | `20251219165811_continuous_analysis.sql`                  | analysis_sessions, continuous_analysis_configs, rule_violations | auto_create_alert_on_violation, cleanup_old_analysis_history, get_camera_analysis_stats, start_analysis_session, update_session_stats                                    |
| `20251219174956` | `20251219174956_clips.sql`                                | recording_sessions                                              | cleanup_old_clips, finish_clip_recording, get_clip_stats, mark_clip_viewed, start_clip_recording, toggle_clip_favorite, update_clips_updated_at                          |
| `20251219181439` | `20251219181439_facial_recognition.sql`                   | -                                                               | auto_alert_on_blacklist, cleanup_old_recognition_logs, get_persons_by_list_type, get_recognition_stats, register_person, update_face_updated_at, update_person_last_seen |
| `20251219182743` | `20251219182743_zones.sql`                                | -                                                               | cleanup_old_zone_events, create_zone, get_zone_stats, record_zone_event, update_zones_updated_at                                                                         |
| `20251220120000` | `20251220120000_ppe_heatmap_tables.sql`                   | heatmap_data                                                    | cleanup_old_heatmap_data                                                                                                                                                 |
| `20260721224716` | `20260721224716_872d45f9-4211-4c12-9fae-da486eebdfc2.sql` | —                                                               | point_triggers_motion                                                                                                                                                    |
| `20260726200504` | `20260726200504_20a67fc8-ccd6-456d-82ba-7bd5050b7178.sql` | —                                                               | generate_ingest_stream_key                                                                                                                                               |
| `20260731144805` | `20260731144805_38b87846-b2f6-4a1d-b598-592a1bee9de6.sql` | —                                                               | _migrate_read_sql                                                                                                                                                        |

## Como conferir

```sql
-- quantas versoes o registro conhece agora
select count(*) from supabase_migrations.schema_migrations;

-- versoes do repositorio que continuam sem registro (deve listar so as recusadas)
-- ver supabase/e128/versoes_confirmadas.sqlinc para a lista que entra
```

Depois de aplicar, a lista das 18 acima é o que resta. Cada uma precisa de decisão:
aplicar (após conferir se o objeto faz falta) ou aposentar de vez.

## Rollback

`supabase/volta/20261231090000_e128_registro.volta.sql` remove do registro **exatamente** as
versões que esta migration inseriu de fato. A ida anota cada versão inserida na tabela
`supabase_migrations.e128_inseridas` (sem acesso para `PUBLIC`, `anon` e `authenticated`); a volta
apaga só o que está nessa tabela e a derruba em seguida. Versão que já estava no registro antes da
E128 fica intacta.

Atenção: desfazer deixa o registro cego outra vez. Se alguém rodar `db push` nesse estado, ele
reaplica o DDL dessas versões.

## Ordem de aplicação

Esta migration só pode ir depois das que ela não cobre, pelo canal oficial da #959:

`20261229172000` → `20261229190000` → `20261230180000` → `20261230200000` → **`20261231090000` (esta)**
