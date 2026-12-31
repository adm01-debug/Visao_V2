# Database Schema - VISÃO

Fonte de verdade das colunas: `src/integrations/supabase/types.ts` (gerado do banco de
produção). Tabelas e buckets medidos: `docs/estado/BANCO-ESTADO-REAL.md`. O banco tem **178
tabelas**; abaixo estão as que o app usa no dia a dia.

## Tabelas principais

### cameras

| Coluna principal                                                       | Descrição                                                |
| ---------------------------------------------------------------------- | -------------------------------------------------------- |
| `id`                                                                   | PK                                                       |
| `name`, `location`, `nvr_id`                                           | identificação e vínculo com o NVR                        |
| `stream_url`, `substream_url`, `stream_protocol`, `substream_protocol` | URLs guardadas no cofre — a tela nunca recebe a URL crua |
| `stream_status`, `status`, `last_activity`                             | saúde reportada pelo monitor                             |
| `thumbnail`                                                            | preview (bucket `camera-thumbnails`)                     |
| `ptz_capable`, `channel_number`                                        | capacidades do equipamento                               |
| `latitude`, `longitude`                                                | posição no mapa                                          |
| `user_id`, `version`, `created_at`, `updated_at`                       | dono, controle otimista e auditoria                      |

### alerts

`id`, `camera_id`, `camera_name`, `type`, `severity` (low/medium/high/critical), `message`,
`thumbnail`, **`is_read`** (é assim que se marca lido — não existe `acknowledged`),
`escalation_level`, `last_escalated_at`, `is_test`, `timestamp`, `created_at`, `user_id`.

### registered_persons

Cadastro de pessoas reconhecidas (a tabela antiga `people` não existe).
Colunas: `id`, `name`, `role`, `department`, `list_type`, `is_active`, `photo_url`,
`face_encoding`, `encoding_version`, `encoding_migrated_at`, `notes`, `biometric_consent_at`,
`biometric_consent_revoked_at`, `biometric_consent_term_version`, `user_id`, `created_at`,
`updated_at`.

### zones

`id`, `camera_id`, `name`, `points` (jsonb com o polígono), `type`, `color`, `is_active`,
`user_id`, `created_at`, `updated_at`. Eventos em zona ficam em `zone_events`.

### rules

`id`, `name`, `description`, `category`, `conditions` (jsonb), `actions` (jsonb), `cameras`,
`zone_id`, `schedule`, `schedule_cron`, `schedule_tz`, `severity`, **`is_active`** (não existe
`enabled`), `user_id`, `created_at`, `updated_at`. Execuções em `rule_executions` e log em
`rule_action_log`.

### plate_detections

`id`, `camera_id`, `camera_name`, **`plate`** (a coluna se chama `plate`), `confidence`,
`image_url`, `direction`, `status`, `vehicle_type`, `timestamp`, `created_at`, `user_id`.
As tabelas mensais `plate_detections_mAAAA_MM` existem soltas, sem partição ligada —
ver `docs/estado/BANCO-ESTADO-REAL.md` seção 2.

### notification_configs

`id`, `name`, `channels`, `email_recipients`, `phone_recipients`, `webhook_urls`,
`cooldown_minutes`, `severity_filter`, `schedule_enabled`, `schedule_days`,
`schedule_start_time`, `schedule_end_time`, `enabled`, `user_id`, `created_at`, `updated_at`.
Entregas de webhook: `webhook_deliveries`.

### media_assets

Metadados de toda mídia no storage: `id`, `bucket`, `object_key`, `type`, `mime_type`,
`size_bytes`, `camera_id`, `captured_at`, `checksum_sha256`, `legal_hold`, `retention_class`,
`storage_class`, `storage_tier`, **`restore_status`**, `restore_requested_at`,
`restore_expires_at`, `restore_available_until`, `promoted_at`, `archived_at`, `metadata`,
`user_id`, `created_at`, `updated_at`.

## Storage — buckets (10, nenhum público)

`avatars`, `camera-clips`, `camera-continuous`, `camera-snapshots`, `camera-thumbnails`,
`heatmap-snapshots`, `nvr-recordings`, `person-photos`, `recordings`, `site-plans`.

Não existem `face-images`, `exports` nem `faces`. Toda URL de mídia passa por
`resolve-media-url` (link assinado).

## Row Level Security

Todas as tabelas de `public` têm RLS ligado. Toda tabela nasce com `GRANT` + `RLS` + policy na
mesma migration. O papel vem de `user_roles`, nunca de um campo no perfil:

```sql
-- leitura só para o dono
CREATE POLICY "cameras_select_own" ON public.cameras
  FOR SELECT USING (auth.uid() = user_id);

-- escrita só para admin
CREATE POLICY "cameras_insert_admin" ON public.cameras
  FOR INSERT
  WITH CHECK (auth.uid() = user_id AND public.has_role(auth.uid(), 'admin'));
```

## Índices (os que já existem e importam)

`cameras(status)`, `alerts(camera_id, created_at)`, `alerts(user_id, is_read)`,
`registered_persons(name)`, `plate_detections(plate, created_at)`,
`media_assets(bucket, object_key)`.

## Regras de operação

- Migration nova: arquivo com versão de **14 dígitos** em `supabase/migrations/`.
- Não criar tabela só para bater com documentação antiga: a tabela entra junto com a
  funcionalidade que a usa (hook + UI) e com RLS e GRANT.
- Antes de escrever SQL novo, conferir nos tipos gerados
  (`src/integrations/supabase/types.ts`) que a coluna existe.

---

_Atualizado em 27/12/2026, conferido contra `types.ts` e `docs/estado/BANCO-ESTADO-REAL.md`._
