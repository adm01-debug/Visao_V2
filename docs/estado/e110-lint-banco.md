# E110 — Funções do banco: 22 com erro no lint, e o cofre de credenciais nunca funcionou

**Data da medição:** 29/12/2026. Comando: `supabase db lint --linked --project-ref pmzxbffnbenkmzpnbehb --level warning`.

## Números

| Nível               | Ocorrências        |
| ------------------- | ------------------ |
| `error`             | 22 (em 22 funções) |
| `warning`           | 105                |
| Funções verificadas | 69                 |

## As duas que importam agora: o cofre de credenciais

`public.set_camera_credentials` e `public.get_camera_stream_url` são chamadas **direto pela edge `camera-credentials-vault`** (`index.ts:352` para gravar, `index.ts:460` para revelar), que é a função por trás de toda a tela de câmeras.

As duas declaravam:

```sql
SET search_path = public
```

mas usam `pgp_sym_encrypt`, `pgp_sym_decrypt` e `digest`, que vivem no schema **`extensions`** — para onde o `pgcrypto` é criado neste projeto (`20260723143810_...sql:1`). Resultado em produção:

```
function pgp_sym_encrypt(text, text) does not exist
```

**Por que nunca apareceu:** as 2 câmeras de produção não têm linha em `camera_credentials`. Sem credencial salva, `set_camera_credentials` sai pelo `RAISE`/`RETURN` antes de chegar no `pgp_sym_encrypt`, e `get_camera_stream_url` devolve `sanitized_url`/`stream_url` antes do `digest`. Medido: as duas chamadas reais com a câmera `d0a1b2c3-…` devolveram `null` sem erro. **O caminho de gravação de senha de câmera estava quebrado desde que foi escrito e ninguém nunca o executou até o fim.**

As versões `_v2` já declaravam `public, extensions` corretamente — o defeito ficou só nas v1, que são justamente as que a edge usa.

## Prova A/B em banco descartável

Schema mínimo reproduzindo o original (`pgcrypto` em `extensions`, função com `search_path = public`):

| Passo                                                      | Resultado                                                                    |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Chamar `set_camera_credentials` com o corpo **original**   | ❌ `function pgp_sym_encrypt(text, text) does not exist` (contexto: linha 8) |
| Aplicar `20261229160000_cofre_pgcrypto_no_search_path.sql` | ✅ `CREATE FUNCTION` / `REVOKE` / `GRANT` sem erro                           |
| Chamar `set_camera_credentials` corrigida                  | ✅ devolve o id `35de8765-…`                                                 |
| `get_camera_stream_url` com a chave certa                  | ✅ devolve `rtsp://admin:segredo123@10.0.0.9/stream`                         |
| `cameras.stream_url` após a gravação                       | ✅ `rtsp://10.0.0.9/stream` (senha removida)                                 |
| `camera_credentials.encrypted_password`                    | ✅ 76 bytes, **sem texto claro**; `sanitized_url` sem senha                  |
| `get_camera_stream_url` com chave errada                   | ✅ `key mismatch`                                                            |

## As outras 20 funções com erro

Não foram mexidas nesta etapa — cada uma precisa do seu próprio diagnóstico. O que o lint aponta:

| Função                                            | Erro                                                             |
| ------------------------------------------------- | ---------------------------------------------------------------- |
| `check_relay_reliability_and_alert`               | `type "alert_severity" does not exist`                           |
| `run_index_maintenance`                           | erro de sintaxe                                                  |
| `acknowledgement_decay_selftest`                  | `cadência inválida …: 0`                                         |
| `apply_camera_setup`                              | `column "resource_type" of relation "audit_logs" does not exist` |
| `drain_default_partitions`                        | `cannot commit while a subtransaction is active`                 |
| `get_bgwriter_stats`                              | `column "checkpoints_timed" does not exist`                      |
| `cron_watchdog_ack_metrics`                       | `function round(double precision, integer) does not exist`       |
| `detect_stale_ingest_publishers`                  | referência ambígua a `severity`                                  |
| `get_maintenance_progress`                        | `column p.max_dead_tuples does not exist`                        |
| `get_media_forget_audit` / `set_media_legal_hold` | coluna `user_id` inexistente em `media_forget_audit`             |
| `get_missing_updated_at_triggers`                 | estrutura do SELECT divergente do retorno                        |
| `get_storage_tiering_slo`                         | `column r.operation does not exist`                              |
| `deliverability_alert_selftest`                   | `malformed array literal`                                        |
| `evaluate_blame_alerts`                           | relação `_blame_sample` inexistente                              |
| `evaluate_maintenance_alerts`                     | relação `maintenance_routine_retirements` inexistente            |
| `alarm_admission_selftest`                        | relação `_adm` inexistente                                       |
| `collab_purge_notifications`                      | relação `_collab_purge_batch` inexistente                        |
| `purge_admission_reconcile_snapshots`             | relação `_anchor_ids` inexistente                                |
| `purge_dispatch_suppressions`                     | relação `_sup_anchor_ids` inexistente                            |

Observação: três funções (`apply_camera_setup`, `get_media_forget_audit`, `set_media_legal_hold`) têm consumidores reais nas edges `wizard-apply-camera-setup` e nas telas de retenção — **essas são as próximas em prioridade**, não os selftests.

## Rollback

`DROP FUNCTION` das versões novas e recriar as anteriores — a migration só faz `CREATE OR REPLACE` das duas funções, sem tocar dados.
---

## Segunda rodada: as funcoes que gravam em coluna inexistente

Depois do cofre, as tres funcoes **com consumidor real** tambem estavam quebradas. Cada uma escrevia em colunas que nao existem no banco — nomes de uma versao anterior das tabelas.

### `apply_camera_setup` (edge `wizard-apply-camera-setup`)

|              |                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| A funcao usa | `audit_logs (user_id, action, resource_type, resource_id, metadata)`                                                    |
| A tabela tem | `user_id, action, entity_type, entity_id, new_values, severity` (medido em producao: `GET /rest/v1/audit_logs?limit=1`) |
| Erro         | `column "resource_type" of relation "audit_logs" does not exist`                                                        |

Toda a funcao roda em uma unica transacao. O INSERT da auditoria e o ultimo comando antes do `RETURN`, entao o erro **desfazia zonas e regras tambem** — o wizard de camera nunca aplicou nada, nunca. Nao verificado: se a edge trata o erro e mostra mensagem ou se o usuario via um sucesso falso.

### `set_media_legal_hold` e `get_media_forget_audit`

|                 |                                                                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| As funcoes usam | `media_forget_audit (user_id, actor_id, asset_id, action, tier, success)`                                                                                      |
| A tabela tem    | `requested_by, executed_by, subject_user_id, reason, hot_deleted, warm_deleted, cold_deleted, legal_hold_skipped, errors, dry_run` (`20260717195647_...sql:1`) |
| Erro            | `column "user_id" of relation "media_forget_audit" does not exist`                                                                                             |

Como a tabela nao tem coluna de ativo nem de acao, o evento vai em `errors` (jsonb) com `event` e `asset_id`. Os contadores ficam em zero, que e o correto para legal hold (nada foi apagado).

`requested_by`/`executed_by` sao `NOT NULL` e `auth.uid()` pode ser nulo em contextos de service role — por isso o autor cai para o dono do ativo com `COALESCE`.

### Prova A/B (banco descartavel limpo)

| Passo                                                   | Resultado                                                                        |
| ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| INSERT com os nomes antigos em `audit_logs`             | ❌ `column "resource_type" … does not exist`                                     |
| INSERT com os nomes antigos em `media_forget_audit`     | ❌ `column "user_id" … does not exist`                                           |
| Migration `20261229161000` aplicada                     | ✅ `CREATE FUNCTION` / `REVOKE` / `GRANT`                                        |
| INSERT corrigido em `audit_logs`                        | ✅ `INSERT 0 1`; linha lida como `wizard.camera_setup.applied \| camera \| info` |
| `set_media_legal_hold(..., true, 'ordem judicial 123')` | ✅ `asset\_id \| t \| t`                                                         |
| Auditoria resultante                                    | ✅ `ordem judicial 123 \| legal_hold_set`                                        |
| `get_media_forget_audit(10,0,NULL)`                     | ✅ devolve 1 linha                                                               |
| `media_assets.legal_hold`                               | ✅ `t`                                                                           |
| Filtro por usuario no reader                            | ✅ 1 linha                                                                       |

### Restantes

19 funcoes com erro, todas de diagnostico/selftest — nenhuma chamada pela UI ou por edge. Ficam registradas na tabela acima para a proxima rodada.
