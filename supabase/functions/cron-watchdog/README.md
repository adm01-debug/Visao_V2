# `cron-watchdog`

Roda agendado: verifica se os trabalhos periódicos estão em atraso e dispara alerta. Protegido por `CRON_SECRET`.

## Contrato

- **Método:** `POST` (CORS tratado por `_shared/cors.ts`).
- **Autenticação:** `x-cron-secret` (ou `Authorization: Bearer <CRON_SECRET>`).
- **Resposta:** `200` com JSON no sucesso; `400` para corpo inválido; `401/403` para credencial ausente ou sem permissão; `405` para método errado; `500` com mensagem genérica (o detalhe fica no log).

## Segredos

- `CRON_SECRET`
- `TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID (envio do alerta)`

## Desenvolvimento

```bash
deno check supabase/functions/cron-watchdog/index.ts
supabase functions serve cron-watchdog --env-file supabase/.env.local
```

Os utilitários compartilhados (CORS, validação, rate limit, logger, retry) ficam em `supabase/functions/_shared/`.
