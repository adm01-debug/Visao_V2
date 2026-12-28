# 🚦 CI/CD — o que trava o merge, o que só avisa

Este é o guia único de integração contínua. Ele descreve **só** o que existe em
`.github/workflows/`. Qualquer nome de workflow, secret ou check citado aqui foi
conferido nos arquivos.

## Checks obrigatórios

A proteção da branch `main` (`strict: false`, admins incluídos) exige exatamente
dois status checks, ambos do workflow **PR Test Suite** (`.github/workflows/pr-test-suite.yml`):

| Check (nome exato)                             | Job             | O que roda                                                                              |
| ---------------------------------------------- | --------------- | --------------------------------------------------------------------------------------- |
| `Unit (ubuntu-latest)`                         | `unit-tests`    | Vitest em matriz de OS                                                                  |
| `Guardrails de banco (SECURITY DEFINER + RLS)` | `db-guardrails` | Lint de migration: `SECURITY DEFINER` com `search_path`, GRANT e RLS na mesma migration |

Sem esses dois verdes nenhuma PR entra — nem com auto-merge ligado. Os demais
jobs do PR Test Suite (`Tipagem & formatação`, `E2E (ubuntu-latest)`,
`suite-gate`) **não** bloqueiam o merge.

## Workflows que rodam em PR

| Workflow                           | Arquivo                                            | Bloqueia merge?                                                                                                 |
| ---------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| PR Test Suite                      | `pr-test-suite.yml`                                | **Sim** (2 jobs, acima)                                                                                         |
| CI                                 | `ci.yml`                                           | Não — mas é o que pega erro caro (type-check strict, lint de migration, paridade de lockfile, segredos de cron) |
| Lint                               | `lint.yml`                                         | Não                                                                                                             |
| PR Verify Stack & Build            | `pr-verify.yml`                                    | Não                                                                                                             |
| E2E Playwright                     | `e2e-playwright.yml`                               | Não                                                                                                             |
| Accessibility / a11y-axe           | `accessibility.yml`, `a11y-axe.yml`                | Não                                                                                                             |
| Bundle size                        | `bundle-size.yml`                                  | Não                                                                                                             |
| Lighthouse                         | `lighthouse.yml`                                   | Não                                                                                                             |
| CodeQL / Security                  | `codeql.yml`, `security.yml`, `security-scan.yml`  | Não                                                                                                             |
| Dependency review / audit          | `dependency-review.yml`, `dependency-audit.yml`    | Não                                                                                                             |
| Docker security                    | `docker-security.yml`                              | Não                                                                                                             |
| Visual regression / Chromatic      | `visual-regression.yml`, `chromatic.yml`           | Não                                                                                                             |
| Coverage                           | `coverage.yml`, `e2e-coverage.yml`                 | Não                                                                                                             |
| Knip (dead code)                   | `knip.yml`                                         | **Não** — roda em modo aviso, só publica resumo                                                                 |
| Labeler / Stale / automation-local | `labeler.yml`, `stale.yml`, `automation-local.yml` | Não                                                                                                             |
| Auto Merge                         | `auto-merge.yml`                                   | Não — só publica resumo, não faz merge                                                                          |
| Lint autofix                       | `lint-autofix.yml`                                 | Não                                                                                                             |
| Preview                            | `preview.yml`                                      | Não                                                                                                             |
| Feature flags                      | `feature-flags.yml`                                | Não                                                                                                             |

## Workflows que rodam em `main` ou por agenda

| Workflow                                                                           | Quando              | Para quê                                                                                         |
| ---------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------ |
| `ci.yml`                                                                           | push em `main` e PR | gates de qualidade descritos acima                                                               |
| `cd.yml`, `deploy.yml`                                                             | `main` / manual     | **não publicam na Vercel** — o deploy real vem da integração Git da Vercel (ver `DEPLOYMENT.md`) |
| `deploy-freeze-check.yml`                                                          | PR / manual         | aplica a janela de congelamento de deploy                                                        |
| `rollback.yml`                                                                     | manual              | volta uma versão                                                                                 |
| `release.yml`, `semantic-release.yml`                                              | tag / `main`        | release e changelog                                                                              |
| `graphify-diario.yml`, `inventario-estado-semanal.yml`, `verifica-r1-producao.yml` | agenda              | mapa de código, inventário, verificação de produção                                              |
| `contexto.yml`, `sync-bot-lockfiles.yml`                                           | PR                  | contexto para agentes e sincronização de lockfiles de PRs de bot                                 |
| `stress-test.yml`, `performance.yml`, `qa-console-full.yml`                        | manual / agenda     | testes pesados, fora do caminho da PR                                                            |
| `k8s-deploy.yml`, `terraform.yml`, `blue-green.yml`, `canary-deploy.yml`           | manual              | alternativas de infra **não usadas** em produção                                                 |

## Aviso de falha no CI

`ci-failure-alert.yml` abre **uma issue** quando o CI de `main` falha, comenta na
issue aberta nas falhas seguintes e fecha automaticamente quando o CI volta a
passar. Nenhum workflow notifica por chat, e-mail ou outro canal.

## Aviso de dead code

`knip.yml` roda em **modo aviso** (`--no-exit-code`): publica o resumo no Job
Summary, mas nunca reprova a PR. Detalhes em `DEPENDENCY_AUDIT.md`.

## Secrets

Só nomes — nenhum valor ou prefixo de chave em documentação.

| Secret                                | Onde é usado                                |
| ------------------------------------- | ------------------------------------------- |
| `SUPABASE_URL`                        | workflows que consultam o projeto           |
| `SUPABASE_SERVICE_ROLE_KEY`           | seed, verificação de produção, automações   |
| `SUPABASE_DB_URL`                     | guardrails/lint de migration contra o banco |
| `SUPABASE_ACCESS_TOKEN`               | Supabase CLI (migrations, edge functions)   |
| `VITE_SUPABASE_URL`                   | build/E2E com variáveis do app              |
| `VITE_SUPABASE_PUBLISHABLE_KEY`       | build/E2E                                   |
| `VITE_SUPABASE_PROJECT_ID`            | build                                       |
| `E2E_TEST_EMAIL`, `E2E_TEST_PASSWORD` | usuário de teste do Playwright              |
| `HEALING_CI_PASSWORD`                 | usuário de teste do fluxo de healing        |
| `PROMETHEUS_URL`, `PROMETHEUS_TOKEN`  | verificação de produção                     |

Segredos **de runtime** (Supabase Edge Functions) são outros e não passam pelo
GitHub — a lista de nomes está em `docs/ENVIRONMENT_SETUP.md` e nas próprias
funções (`Deno.env.get`).

## Rodar os gates localmente antes da PR

```bash
npm run type-check:strict       # mesmo TypeScript do CI
npm run check:migrations        # guardrails de banco (SECURITY DEFINER + RLS)
npm run check:cron-secret-parity
npm run lint
npm run test
npm run build
```

## Quando o CI falha

1. Abra o resumo do run (`gh run view <id> --log-failed`).
2. Se for o CI de `main`, a issue automática já existe — comente nela.
3. Corrija em branch nova com `fix:`; não force-push em `main`.

---

_Última atualização: dezembro de 2026 (etapa E181 do plano de 200 etapas)._
