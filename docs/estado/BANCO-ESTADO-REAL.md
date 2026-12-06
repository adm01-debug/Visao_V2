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
