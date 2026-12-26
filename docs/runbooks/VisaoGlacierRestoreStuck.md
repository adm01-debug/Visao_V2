# Runbook — VisaoGlacierRestoreStuck

**Severidade:** 🔴 critical • **Fonte:** `visao_glacier_restore_stuck_total > 0` por 5 min

## Sintomas

- Alerta com contagem de restaurações Glacier pendentes há **>12h**.
- Card `GlacierRestoreMonitorCard` em `/operations` destaca linhas em vermelho.
- Usuários reportam vídeos frios indisponíveis para playback.

## Diagnóstico

1. Listar restaurações travadas (tabela `media_assets`, coluna `restore_status`):

```sql
select id, bucket, object_key, storage_tier, restore_status,
       restore_requested_at, restore_expires_at
from public.media_assets
where restore_status = 'in_progress'
  and restore_requested_at < now() - interval '12 hours'
order by restore_requested_at asc;
```

2. Confirmar status real no AWS S3:

```bash
aws s3api head-object --bucket "$COLD_BUCKET" --key "<object-key>" \
  --query '{Restore:Restore,StorageClass:StorageClass}'
```

3. Verificar quota da conta AWS (Glacier tem limites de expedited retrievals).

## Mitigação

- **Job existe na AWS mas nosso registro está travado:** marcar a linha do asset como disponível:

```sql
update public.media_assets
set restore_status = 'available', restore_expires_at = now() + interval '7 days'
where id = '<uuid>';

-- não existe tabela de restores: o estado mora em media_assets
update public.media_assets
set restore_status = 'available',
    restore_expires_at = now() + interval '48 hours'
where id = '<asset-id>';
```

- **Job nunca foi aceito:** pedir a restauração de novo pela edge `resolve-media-url`. O corpo
  aceita só `asset_id` e `restore_tier` (`Bulk` ou `Expedited`, com maiúscula):

```bash
curl -sS -X POST "$SUPABASE_URL/functions/v1/resolve-media-url" \
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"asset_id":"<uuid>","restore_tier":"Expedited"}'
```

- **Bucket lifecycle bloqueando restore:** revisar policy de lifecycle no bucket cold.

## Escalonamento

- > 10 travadas por >2h → Sev1 + comunicar clientes afetados.
- Suspeita de perda em Glacier Deep Archive → abrir ticket AWS Enterprise Support imediatamente.

## Pós-incidente

- Se recorrente, ajustar SLA de restauração exposto ao cliente e considerar tier `Standard` em vez de `Bulk`.
- Registrar em `docs/postmortems/` seguindo o [`MODELO.md`](../postmortems/MODELO.md).
