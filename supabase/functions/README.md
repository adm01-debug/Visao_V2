# Edge Functions — VISÃO

82 funções em `supabase/functions/`, cada uma com o próprio diretório e `index.ts`. Os utilitários
compartilhados (CORS, validação, rate limit, logger, retry, timeout) ficam em `_shared/` e **não** são
deployados como função.

## Como a autenticação funciona

Cada função declara `verify_jwt = true|false` em `supabase/config.toml`. Função sem seção no arquivo usa o
padrão da plataforma (`verify_jwt` ligado): a assinatura do JWT é conferida antes do código rodar. Isso
**não** distingue usuário de serviço — a chave anônima (`anon`) é um JWT válido e passa. Quem precisa de
"usuário logado de verdade" chama `auth.getUser()` dentro da função (ex.: `process-frame`, `admin-users`).

| Padrão de proteção                                                                                     | Onde aparece                                     |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `assertCronSecret` (`_shared/cronGuard.ts`) — cabeçalho `x-cron-secret` conferido contra `CRON_SECRET` | funções acionadas só por `pg_cron` e watchdogs   |
| JWT de usuário via `auth.getUser()` + papel/`organization_members`                                     | `process-frame`, `admin-users`, `public-api`     |
| `x-internal-secret` conferido contra a tabela `internal_cron_secrets`                                  | `frame-producer`                                 |
| Só `verify_jwt` da plataforma + rate limit por IP                                                      | `analyze-image`, `compare-faces`, `detect-faces` |

As funções que consomem IA (visão, reconhecimento facial) não checam usuário no código: a chave anônima
que o front carrega já é um JWT válido. O que segura o custo é o rate limit em `_shared/rateLimiter.ts`.

## Funções documentadas

`admin-users`, `analyze-image`, `compare-faces`, `cron-watchdog`, `detect-faces`, `frame-producer`,
`process-frame`, `public-api` — cada diretório tem `README.md` com contrato, segredos e como rodar local.
As demais estão descritas em `docs/estado/03-BACKEND-EDGE.md`.

## Desenvolvimento

```bash
deno check supabase/functions/<nome>/index.ts
supabase functions serve <nome> --env-file supabase/.env.local
```
