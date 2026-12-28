# 🔧 Configuração do GitHub

## Estrutura

```
.github/
├── workflows/        # 48 workflows de CI/CD
├── ISSUE_TEMPLATE/   # bug_report.md, feature_request.md, config.yml
├── CODEOWNERS
├── CONTRIBUTING.md
├── SECURITY.md
├── PULL_REQUEST_TEMPLATE.md
└── dependabot.yml
```

## Workflows (48 arquivos em `.github/workflows/`)

Quais travam o merge, quais só avisam e quais segredos existem:
**[`docs/CI-CD.md`](../docs/CI-CD.md)** — guia único.

### Bloqueiam o merge

- `pr-test-suite.yml` — jobs `Unit (ubuntu-latest)` e
  `Guardrails de banco (SECURITY DEFINER + RLS)`

### Qualidade

`ci.yml`, `lint.yml`, `test.yml`, `pr-verify.yml`, `coverage.yml`, `knip.yml`,
`size.yml`, `bundle-size.yml`, `chromatic.yml`, `visual-regression.yml`,
`a11y-axe.yml`, `accessibility.yml`, `lighthouse.yml`, `performance.yml`,
`stress-test.yml`, `qa-console-full.yml`, `e2e-playwright.yml`, `e2e-coverage.yml`

### Segurança

`codeql.yml`, `security.yml`, `security-scan.yml`, `dependency-audit.yml`,
`dependency-review.yml`, `docker-security.yml`

### Deploy e release

`cd.yml`, `deploy.yml`, `deploy-freeze-check.yml`, `preview.yml`, `release.yml`,
`semantic-release.yml`, `rollback.yml`, `blue-green.yml`, `canary-deploy.yml`,
`k8s-deploy.yml`, `terraform.yml` — o deploy real é a Vercel (`docs/DEPLOYMENT.md`)

### Automação e rotina

`ci-failure-alert.yml`, `auto-merge.yml`, `labeler.yml`, `stale.yml`,
`automation-local.yml`, `lint-autofix.yml`, `sync-bot-lockfiles.yml`,
`contexto.yml`, `graphify-diario.yml`, `inventario-estado-semanal.yml`,
`verifica-r1-producao.yml`, `feature-flags.yml`

## Templates

### Issues (2)

- `bug_report.md`
- `feature_request.md`

`config.yml` só configura o seletor de templates (links para Discussions).

### Pull Requests

- `PULL_REQUEST_TEMPLATE.md`

## Automações

- **Dependabot** — atualização automática de deps
- **Stale** — fechamento de issues inativas
- **Labeler** — labels automáticos
- **ci-failure-alert** — uma issue por falha de CI em `main`, fechada quando volta a passar

---

_Atualizado em dezembro de 2026 (etapa E181 do plano de 200 etapas)._
