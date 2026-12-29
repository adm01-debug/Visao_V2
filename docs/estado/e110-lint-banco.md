# E110 — Funções do banco: 22 com erro no lint, e o cofre de credenciais nunca funcionou

**Data da medição:** 29/12/2026. Comando: `supabase db lint --linked --project-ref pmzxbffnbenkmzpnbehb --level warning`.

## Números

| Nível | Ocorrências |
|---|---|
| `error` | 22 (em 22 funções) |
| `warning` | 105 |
| Funções verificadas | 69 |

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

| Passo | Resultado |
|---|---|
| Chamar `set_camera_credentials` com o corpo **original** | ❌ `function pgp_sym_encrypt(text, text) does not exist` (contexto: linha 8) |
| Aplicar `20261229160000_cofre_pgcrypto_no_search_path.sql` | ✅ `CREATE FUNCTION` / `REVOKE` / `GRANT` sem erro |
| Chamar `set_camera_credentials` corrigida | ✅ devolve o id `35de8765-…` |
| `get_camera_stream_url` com a chave certa | ✅ devolve `rtsp://admin:segredo123@10.0.0.9/stream` |
| `cameras.stream_url` após a gravação | ✅ `rtsp://10.0.0.9/stream` (senha removida) |
| `camera_credentials.encrypted_password` | ✅ 76 bytes, **sem texto claro**; `sanitized_url` sem senha |
| `get_camera_stream_url` com chave errada | ✅ `key mismatch` |

## As outras 20 funções com erro

Não foram mexidas nesta etapa — cada uma precisa do seu próprio diagnóstico. O que o lint aponta:

| Função | Erro |
|---|---|
| `check_relay_reliability_and_alert` | `type "alert_severity" does not exist` |
| `run_index_maintenance` | erro de sintaxe |
| `acknowledgement_decay_selftest` | `cadência inválida …: 0` |
| `apply_camera_setup` | `column "resource_type" of relation "audit_logs" does not exist` |
| `drain_default_partitions` | `cannot commit while a subtransaction is active` |
| `get_bgwriter_stats` | `column "checkpoints_timed" does not exist` |
| `cron_watchdog_ack_metrics` | `function round(double precision, integer) does not exist` |
| `detect_stale_ingest_publishers` | referência ambígua a `severity` |
| `get_maintenance_progress` | `column p.max_dead_tuples does not exist` |
| `get_media_forget_audit` / `set_media_legal_hold` | coluna `user_id` inexistente em `media_forget_audit` |
| `get_missing_updated_at_triggers` | estrutura do SELECT divergente do retorno |
| `get_storage_tiering_slo` | `column r.operation does not exist` |
| `deliverability_alert_selftest` | `malformed array literal` |
| `evaluate_blame_alerts` | relação `_blame_sample` inexistente |
| `evaluate_maintenance_alerts` | relação `maintenance_routine_retirements` inexistente |
| `alarm_admission_selftest` | relação `_adm` inexistente |
| `collab_purge_notifications` | relação `_collab_purge_batch` inexistente |
| `purge_admission_reconcile_snapshots` | relação `_anchor_ids` inexistente |
| `purge_dispatch_suppressions` | relação `_sup_anchor_ids` inexistente |

Observação: três funções (`apply_camera_setup`, `get_media_forget_audit`, `set_media_legal_hold`) têm consumidores reais nas edges `wizard-apply-camera-setup` e nas telas de retenção — **essas são as próximas em prioridade**, não os selftests.

## Rollback

`DROP FUNCTION` das versões novas e recriar as anteriores — a migration só faz `CREATE OR REPLACE` das duas funções, sem tocar dados.