# `analyze-image`

Recebe `imageUrl`/`imageBase64` e devolve a descrição/análise e as detecções (inclui detecção de EPI quando o modelo responde com `ppe`).

## Contrato

- **Método:** `POST` (CORS tratado por `_shared/cors.ts`).
- **Autenticação:** Authorization (JWT do usuário); corpo: `{ imageUrl | imageBase64, prompt?, cameraId? }`.
- **Resposta:** `200` com JSON no sucesso; `400` para corpo inválido; `401/403` para credencial ausente ou sem permissão; `405` para método errado; `500` com mensagem genérica (o detalhe fica no log).

## Segredos

- `OPENAI_API_KEY | SILICONFLOW_API_KEY (ver `docs/estado/11-CREDENCIA-PRODUCAO`)`

## Desenvolvimento

```bash
deno check supabase/functions/analyze-image/index.ts
supabase functions serve analyze-image --env-file supabase/.env.local
```

Os utilitários compartilhados (CORS, validação, rate limit, logger, retry) ficam em `supabase/functions/_shared/`.
