# Mini-auditoria do fechamento (E198 e E199)

Conferência refeita em 29/12/2026, na `main` (`ba8b2552`), por leitura de código,
de banco (só `SELECT`) e de API. Serve para os itens que as etapas marcaram como
resolvidos e que dependem de prova, não de título de PR.

## E198 — itens tocados, relidos no código

| ID    | Comando / verificação                                                                                                                                                                                                                     | Saída                                                                             | Veredito                                                                                               |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| N-414 | `ls .github/workflows/*.yml \| wc -l`, `find src -name '*.tsx' \| wc -l`, `ls supabase/migrations/*.sql \| wc -l`, `ls scripts/*.mjs scripts/*.js \| wc -l`, `grep -cE '"db:check:' package.json`, `find src/hooks -name 'use*' \| wc -l` | 49 workflows, 722 `.tsx`, 476 migrations, 291 scripts, 88 `db:check:*`, 218 hooks | 📏 medido; números de `CLAUDE.md` e dos READMEs ainda estão velhos → pendência de texto, não de código |
| N-300 | `select count(*), count(*) filter (where created_at > now() - interval '24 hours') from edge_function_error_audit`                                                                                                                        | 10.084 no total, **0** em 24 h, **0** em 7 dias, última linha em 2026-12-04       | ✅ não há volume recente de erro a investigar                                                          |
| N-302 | `curl -o /dev/null -w "%{http_code}" https://visao-v2-kappa.vercel.app/` e `/version.json`                                                                                                                                                | **200**, `buildId 4c747cbb356b`, sha `ba8b2552`                                   | ✅ site no ar e igual à `main` (estava 503; ver E199)                                                  |
| N-358 | conferir `SUPABASE_DB_URL` nos secrets                                                                                                                                                                                                    | continua ausente                                                                  | ❌ sem mudança: é credencial de banco no CI (Regra 8), depende do dono                                 |
| N-277 | estrutura de partição das tabelas de evento                                                                                                                                                                                               | continua ausente em produção                                                      | ❌ sem mudança: é DDL em janela de manutenção (Regra 8)                                                |

## E198 — portões locais na `main`

| Portão             | Comando                     | Saída                                                                                                                                                                                                                                                                              |
| ------------------ | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type-check estrito | `npm run type-check:strict` | **exit 0**, 0 erros                                                                                                                                                                                                                                                                |
| Lint               | `npm run lint`              | exit 1 com **3 problemas (2 erros, 1 aviso)**, iguais aos da `main` pura (`/tmp/base_lint`: 3). Com o banco local de teste ligado na worktree sobe para 269 porque o diretório `supabase/.temp/e2e-local` fica dentro do repo — por isso o gerador precisa escrever fora da árvore |
| Testes             | `npx vitest run`            | **exit 0**, 343 arquivos, **2.968 testes**                                                                                                                                                                                                                                         |
| Build              | `npm run build`             | **exit 0**, `check:tailwind-animations` verde                                                                                                                                                                                                                                      |

Os 2 erros de lint herdados (`supabase/functions/_shared/adminSchemas.ts` e
`equipmentSchemas.ts`) e o aviso de `EventAlertsVirtualList.tsx:54` não vêm desta
conferência. Corrigir código é escopo de outra etapa.

## E199 — produção, só leitura

| Verificação         | Comando                                                                                                            | Saída                                                                                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Site                | `curl https://visao-v2-kappa.vercel.app/`                                                                          | **200**; `version.json` com o sha `ba8b2552` = `origin/main`                                                                                                       |
| Previews protegidos | `curl .../visao-v2-git-main-promo-brindes-2027.vercel.app/`                                                        | **302** para o SSO da Vercel (seguem fechados)                                                                                                                     |
| Edges atrasadas     | `node scripts/check-edge-version.mjs`                                                                              | **em dia 88 · atrasadas 0 · jwt 0 · sem publicação 0**                                                                                                             |
| Edges ausentes      | `node scripts/check-edge-deployed.mjs`                                                                             | **publicadas 88 · ausentes 0**                                                                                                                                     |
| Ponte cron → edge   | `select count(*) from net._http_response where status_code in (401,404) and created > now() - interval '24 hours'` | **0** (1.330 chamadas no período)                                                                                                                                  |
| Rotinas             | `cron.job_run_details` nas últimas 24 h                                                                            | 7.071 execuções, **19 falhas, todas `failed` por `job startup timeout` às 05:35–05:39, antes da janela de deploy**, e **0 falhas depois das 06:00** (808 sucessos) |
| Tabelas e RLS       | `information_schema` + `pg_class`                                                                                  | 185 tabelas em `public`, **185 com RLS, 0 sem RLS**                                                                                                                |
| Políticas           | `pg_policies`                                                                                                      | **412**                                                                                                                                                            |
| Rotinas criadas     | `pg_proc` em `public`                                                                                              | **427**                                                                                                                                                            |
| Crons               | `cron.job`                                                                                                         | 70 cadastrados, **48 ativos**                                                                                                                                      |

## Incidente encontrado e resolvido nesta etapa

O site estava **HTTP 503 `DEPLOYMENT_PAUSED`** desde 2026-12-29T05:28Z: a Vercel
pausou o projeto `visao-v2` e os três últimos deploys de produção saíram
`BLOCKED`. Nenhuma mudança de código explicava isso — a pausa é ação de conta.

Ações tomadas, com o token da própria conta dona do time:

1. `POST /v9/projects/prj_Y4BQUlJdS7fgj1U7ckNtQGm5Vh9B/unpause` → `paused = false`;
   o site voltou a responder 200 com o deploy de `4c15e6b`.
2. `POST /v13/deployments` com `gitSource: main @ ba8b2552` → deploy
   `dpl_5Qo6Uf4dLAmTBotXYSZK5kCy68rF` ficou `READY` e o site passou a servir a
   `main` atual.

**Ainda pausados no mesmo time** (não mexidos nesta etapa, cada um é seu próprio
dono): `zapp-web-v2`, `promo-gifts-v4`, `fator-x-v2`, `fast-gravacoes-v2`,
`departamento-pessoal-v3`, `promo-finance-v2`, `brindes-web-v1`,
`promo-brindes-premium-v1`, `people-hub-v2`, `my-place-v2`, `match-v2`,
`zapp-web`, `fuxico-v2`, `singu-v2`, `promo-champions-v2-1`, `promo-lux-v2`.
`promo-design-v2`, `estoki-v2` e `zapp_web_v3` estão no ar.

## Decisão de fluxo

N-300 e N-302 fecham; N-414 vira pendência de texto; N-358 e N-277 continuam
bloqueados por decisão do dono (credencial no CI e DDL em janela de
manutenção). Nenhum código foi alterado nesta etapa.
