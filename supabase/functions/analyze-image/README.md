# `analyze-image`

Recebe `imageUrl`/`imageBase64` e devolve a descrição/análise e as detecções (inclui detecção de EPI quando o modelo responde com `ppe`).

## Contrato

- **Método:** `POST` (CORS tratado por `_shared/cors.ts`).
- **Autenticação:** sem checagem própria no código; vale a verificação de JWT da plataforma
  (`verify_jwt` padrão, sem seção em `supabase/config.toml`). A chave anônima é um JWT válido, então
  quem a tiver chama a função — a proteção efetiva é o rate limit por IP (`_shared/rateLimiter.ts`).
- **Corpo:** `{ imageUrl | imageBase64, prompt?, cameraId? }`.
- **Resposta:** `200` com JSON no sucesso; `400` para corpo inválido ou validação; `429` para rate
  limit excedido; `500` com mensagem genérica (o detalhe fica no log).

## Segredos

- `OPENAI_API_KEY` / `SILICONFLOW_API_KEY` (ver `docs/estado/11-CREDENCIA-PRODUCAO.md`)

## Desenvolvimento

```bash
deno check supabase/functions/analyze-image/index.ts
supabase functions serve analyze-image --env-file supabase/.env.local
```

Os utilitários compartilhados (CORS, validação, rate limit, logger, retry) ficam em `supabase/functions/_shared/`.
