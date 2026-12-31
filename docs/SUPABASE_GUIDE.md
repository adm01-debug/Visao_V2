# Guia do Supabase

## Tabelas

O banco tem **178 tabelas** em `public` (lista completa em `src/integrations/supabase/types.ts`).
As que a aplicação usa no dia a dia estão descritas em [DATABASE.md](DATABASE.md). Não existe
tabela de faces nem de resultados de análise: reconhecimento facial grava em
`registered_persons`/`face_embeddings`, e o histórico de detecções fica em `recognition_logs`,
`camera_events` e `zone_events`. Clipes ficam em `video_clips` e `stream_recordings`; preferências
em `profiles`/`user_filter_preferences`.

## Edge Functions

São 90 funções em `supabase/functions/`. O índice completo, com a proteção de cada uma lida de
`supabase/config.toml`, está em [EDGE_FUNCTIONS.md](EDGE_FUNCTIONS.md). Exemplos de uso:

```bash
# análise de imagem (a função faz a chamada ao provedor de IA do lado do servidor)
supabase functions invoke analyze-image --body '{"imageUrl": "..."}'

# detecção facial e comparação 1:1
supabase functions invoke detect-faces --body '{"imageBase64": "..."}'
supabase functions invoke compare-faces --body '{"face1": "...", "face2": "..."}'

# verificação de IP da allowlist
supabase functions invoke check-ip --body '{"ip": "203.0.113.10"}'
```

## RLS (Row Level Security)

Todas as tabelas de `public` têm RLS ligado. O papel vem da tabela `user_roles` através da função
`has_role`, nunca de um campo do perfil:

```sql
CREATE POLICY "own_rows_select" ON public.cameras
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "admin_only_update" ON public.cameras
  FOR UPDATE
  USING (auth.uid() = user_id AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (auth.uid() = user_id AND public.has_role(auth.uid(), 'admin'));
```

Função `SECURITY DEFINER` só com `SET search_path = public` e checagem de `has_role` dentro dela.

## Realtime

Habilitado nas tabelas de fila/queda: `alerts`, `camera_events`, `event_alerts`,
`stream_health_checks`.

```typescript
supabase
  .channel('alerts')
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alerts' }, (payload) =>
    handleNewAlert(payload.new)
  )
  .subscribe();
```

## Storage Buckets

Os 10 buckets, nenhum público, estão listados em [DATABASE.md](DATABASE.md#storage--buckets-10-nenhum-público).
Não existem `face-images` nem `exports`: foto de pessoa vai em `person-photos`, preview em
`camera-thumbnails`, exportação em `recordings`/`nvr-recordings`. URL de mídia sempre por
`resolve-media-url`.

## Migrations

```bash
# criar
supabase migration new add_column

# conferir antes de aplicar
supabase db diff --linked

# aplicar
supabase db push
```

O nome do arquivo de migration precisa de versão com **14 dígitos**
(`20261227143000_nome.sql`). Versão repetida ou de 8 dígitos faz o `db push` falhar com
`duplicate key (version)`. O mapa do que já está aplicado em produção está em
`docs/estado/17-MAPA-MIGRATIONS.md`.

**Não rodar** `supabase db reset` contra produção: ele recria o banco do zero. Em produção, DDL
passa por migration revisada e autorizada.

## Tipos TypeScript

```bash
npm run db:generate
```

Arquivo gerado: `src/integrations/supabase/types.ts`. É a fonte de verdade para nomes de tabela e
de coluna — consulte antes de escrever consulta nova.
