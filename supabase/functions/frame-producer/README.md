# `frame-producer`

Agenda e empurra quadros das câmeras para o processamento, respeitando a cadência por câmera.

## Contrato

- **Método:** `POST` (CORS tratado por `_shared/cors.ts`).
- **Autenticação:** `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>` ou `x-internal-secret` (segredo cadastrado em `internal_cron_secrets` com `name = frame_producer`). Sem os dois, responde `401 unauthorized`.
- **Resposta:** `200` com JSON no sucesso; `400` para corpo inválido; `401/403` para credencial ausente ou sem permissão; `405` para método errado; `500` com mensagem genérica (o detalhe fica no log).

## Segredos

- Nenhum segredo próprio (usa `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` injetados pelo runtime).

## Desenvolvimento

```bash
deno check supabase/functions/frame-producer/index.ts
supabase functions serve frame-producer --env-file supabase/.env.local
```

Os utilitários compartilhados (CORS, validação, rate limit, logger, retry) ficam em `supabase/functions/_shared/`.
