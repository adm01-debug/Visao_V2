# Lote E — Infra, deploy, operação, testes

HEAD auditado: `36b1dba` (branch `claude/friendly-rubin-7qnuma`). Somente leitura. `node_modules` **não instalado** nesta sessão:
nenhum `tsc`, `vitest`, `playwright`, `eslint` ou `vite build` foi executado — só scripts Node puros (citados com exit code).
Acesso externo: GitHub API (leitura, MCP FOREVER) funcionou; domínio Vercel bloqueado pelo proxy (`curl` → 403 do proxy) →
comportamento HTTP de produção = NÃO VERIFICADO.

## 1. Cabeçalho

Docs lidos por inteiro (59 arquivos, 6.236 linhas):

| Doc | Linhas | Doc | Linhas |
| --- | --- | --- | --- |
| docs/DEPLOY.md | 11 | docs/runbooks/VisaoTieringSloViolated.md | 66 |
| docs/DEPLOYMENT.md | 227 | docs/runbooks/VisaoTieringSuccessRatioLow.md | 67 |
| DEPLOYMENT.md (raiz) | 49 | docs/runbooks/camera-load-test.md | 123 |
| docs/DEPLOY_ADVANCED.md | 117 | docs/runbooks/vault-coverage.md | 99 |
| docs/DEPLOY_GUIDE.md | 354 | docs/AUTOMACAO_LOCAL.md | 435 |
| docs/DOCKER.md | 194 | docs/GITHUB_ACTIONS_BILLING.md | 89 |
| docs/DOCKER_GUIDE.md | 27 | docs/ENV_VARIABLES.md | 108 |
| docs/CI-CD.md | 215 | docs/ENVIRONMENT_SETUP.md | 84 |
| docs/MONITORING.md | 195 | docs/INSTALLATION.md | 73 |
| docs/MONITORING_GUIDE.md | 63 | docs/DEVELOPMENT.md | 99 |
| docs/SLO.md | 31 | docs/TESTING.md | 60 |
| docs/SCALING.md | 175 | docs/TESTING_GUIDE.md | 101 |
| docs/BACKUP.md | 182 | docs/COVERAGE_DASHBOARD.md | 123 |
| docs/BACKUP_RECOVERY.md | 86 | docs/SECURITY_REVIEW_CALENDAR.md | 42 |
| docs/RELEASE.md | 144 | docs/DEPENDENCY_AUDIT.md | 184 |
| docs/RELEASE_PROCESS.md | 39 | docs/BUILD_ERRORS_REPORT.md | 225 |
| docs/RELEASE-REGRESSION-CHECKLIST.md | 145 | docs/CODE_QUALITY_RULES.md | 291 |
| docs/prod-readiness.md | 66 | docs/CODING_STYLE.md | 104 |
| docs/runbooks/README.md | 26 | docs/CONTRIBUTING.md | 121 |
| docs/runbooks/AlertmanagerSilenceOps.md | 93 | docs/CONTRIBUTING_GUIDE.md | 68 |
| docs/runbooks/VisaoBlackboxProbeFailed.md | 60 | docs/JSDOC_GUIDE.md | 134 |
| docs/runbooks/VisaoBlackboxRegionalDivergence.md | 65 | docs/qa-checklist-template.md | 210 |
| docs/runbooks/VisaoDeployFreezeActive.md | 67 | docs/qa-runs/README.md | 28 |
| docs/runbooks/VisaoGlacierRestoreStuck.md | 60 | docs/agentes/deploy-infra.md | 84 |
| docs/runbooks/VisaoGlacierStuckAlertsSpike.md | 58 | docs/agentes/github-ci.md | 164 |
| docs/runbooks/VisaoMetricsExporterDown.md | 67 | docs/runbooks/VisaoTieringMetricsAbsent.md | 57 |
| docs/runbooks/VisaoSloFastBurn.md | 71 | docs/runbooks/VisaoTieringSloAtRisk.md | 56 |
| docs/runbooks/VisaoSloSlowBurn.md | 54 | | |

(`docs/qa-runs/*.md` = só o README; não existe nenhuma run preenchida.)

**Totais (deduplicados no lote): 174 itens — ✅ 56 · 🟨 72 · ❌ 29 · ⚪ 17.**
(O registro de 331 scripts do `AUTOMACAO_LOCAL.md` e os 27 alertas Prometheus foram verificados um a um por script, mas
contam como 1 item cada.)

### Achados que mudam decisão (fora do que os docs dizem)

- **O repositório está PÚBLICO**, não privado como afirmam `AGENTS.md` e `docs/agentes/github-ci.md:92`: a API
  `GET /repos/adm01-debug/Visao_V2/commits/36b1dba/status` devolve `"repository":{"private":false}`. Com `k8s/secrets.yaml`
  versionado e o histórico de PAT exposto citado no AGENTS, isso é risco de segredo — chame o dono.
- **O deploy do Vercel NÃO está falhando hoje**: o mesmo status do HEAD `36b1dba` = `Vercel: success — "Deployment has
  completed"` (2026-11-28T17:42Z). `docs/agentes/deploy-infra.md:20-24` e `AGENTS.md` estão desatualizados.
- **Lockfile parity passa**: `node scripts/check-lockfile-parity.mjs` → `✓ Lockfile parity OK — 145 dependências`, exit 0.
  `docs/agentes/github-ci.md:169-173` (e o AGENTS) dizem que falha — obsoleto.
- **Secrets do Actions (10 nomes, via API)**: `E2E_TEST_EMAIL`, `E2E_TEST_PASSWORD`, `MIGRATE_HELPER_ACCESS_KEY`,
  `RESEND_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`, `VERCEL_TOKEN`, `VITE_SUPABASE_PROJECT_ID`,
  `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`. **Não existem `SUPABASE_DB_URL` nem `PROMETHEUS_URL`** → o check
  obrigatório de banco e o gate de deploy-freeze passam sem medir nada (detalhe na tabela).

## 2. Itens não-✅

### Infra/Deploy

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Deploy automático para produção por GitHub Actions após merge / tag | CI-CD.md:26,73-96; DEPLOYMENT.md:186-190; DEPLOY_ADVANCED.md:93-100; RELEASE.md:92; RELEASE_PROCESS.md:27 | 🟨 | `deploy.yml:12-32` só `npm ci`, `type-check:strict`, `build`, `version.json`, summary; nenhum `vercel`/`amondnet` (grep `deploycmds=0` em deploy.yml/cd.yml). Publicação real vem da integração Vercel (status `success` em 36b1dba). `VERCEL_TOKEN` existe como secret e **nenhum workflow o usa** (`grep -rn VERCEL_TOKEN .github/workflows` → 0) | Ou assumir oficialmente "Vercel Git integration" e apagar deploy.yml/cd.yml, ou fazer o workflow publicar. Doc CI-CD.md:73-96 descreve YAML que não existe |
| `cd.yml` como CD | CI-CD.md:21-27 | 🟨 | `cd.yml:20-23` `npm install … \|\| true` + `npm run build \|\| true` com `continue-on-error` — verde com build quebrado | Remover ou tornar real |
| Rollback por workflow (`rollback.yml`) / `vercel rollback` / `kubectl rollout undo` | CI-CD.md:27; DEPLOY_ADVANCED.md:102-110; RELEASE.md:113-121 | 🟨 | `rollback.yml:15-17` faz checkout do ref e só escreve "Rolling back to" no summary | Rollback real (Vercel promote/rollback) ou remover o workflow |
| Preview por PR (`preview.yml` → Vercel Preview, `pr-xxx.visao.app`) | CI-CD.md:25,134 | 🟨 | `preview.yml:15-19` `npm run build \|\| true` + "✅ Preview ready" fixo. Preview real, se houver, vem da integração Vercel — NÃO VERIFICADO (MCP Vercel dá 403, `deploy-infra.md:17`) | Remover o workflow teatro; doc apontar para preview do Vercel |
| Ambientes dev/staging/prod com domínios `visao.app`, `staging.visao.app`, `app.visao.app`, `dev.visao.app` e branches `develop`/`staging` | DEPLOY_ADVANCED.md:3-9; CI-CD.md:128-134; RELEASE.md:123-129 | ❌ | `git ls-remote --heads origin staging develop` → 0 linhas; nenhum desses domínios em `vercel.json`, `netlify.toml`, `k8s/ingress.yaml` (ingress usa `vis-o.app`, `k8s/ingress.yaml:18,28`); único alias Vercel conhecido: `visao-v2-juca1.vercel.app` (`prod-readiness.md:51`) | Definir ambientes reais (Vercel preview/prod) ou apagar a tabela |
| Netlify | DEPLOYMENT.md:25-32; DEPLOYMENT.md(raiz):14-19 | 🟨 | `netlify.toml` existe (build `dist`, redirect SPA); nenhum workflow nem site comprovado | Escolher 1 alvo (deploy-infra.md:42) |
| AWS S3+CloudFront, Google Cloud Run, Azure Static Web Apps | DEPLOYMENT.md:66-112 | ❌ | Nenhum arquivo de config (`ls` raiz: só vercel/netlify/render/app.yaml/fly/heroku/Procfile/railway/cloudflare) | — (apagar do doc) |
| `docker run -p 3000:3000` / `npm run docker:run` | DEPLOYMENT.md(raiz):24-25; INSTALLATION.md:51-56; deploy-infra.md:58 | 🟨 | `package.json` `docker:run` = `docker run -p 3000:3000 visao`, mas a imagem é nginx na 80 (`Dockerfile:35,47`) → porta 3000 do container não escuta | Mapear `3000:80` |
| `npm run docker:push` / push para registry | DOCKER.md:182-190; deploy-infra.md:58 | 🟨 | `docker:push` = `docker push visao` (sem registry/namespace); nenhum workflow faz `docker push` (grep → 0) | Registry real + workflow, ou remover |
| `docker-compose.dev.yml` (dev com HMR, Storybook, testes) | DOCKER.md:35-64,110; DOCKER_GUIDE.md:5-6; DEVELOPMENT.md:68-69 | 🟨 | `docker-compose.dev.yml:7,24,36` usa `target: development`, mas o `Dockerfile` só tem `builder` e `production` (`Dockerfile:7,35`) → build falha; `Dockerfile.dev` não existe; sem serviço MediaMTX; usa `VITE_SUPABASE_ANON_KEY` legado (`:17`) | Stage `development` ou apontar para outra imagem |
| `docker-compose.prod.yml` com MediaMTX e 443 | DOCKER.md:66-90,113; DOCKER_GUIDE.md:9-12 | 🟨 | Arquivo real tem só `app` na porta 80 (`docker-compose.prod.yml:1-9`); sem MediaMTX, sem TLS | Alinhar doc ou arquivo |
| `docker-compose up` "inclui Nginx" | DEPLOYMENT.md:52-53 | 🟨 | `docker-compose.yml:133-146` serviço `nginx-proxy` comentado; sobe `redis` (`:113-128`) sem nenhum consumidor no código | Remover Redis ou usá-lo |
| Volumes `/app/recordings`, `/app/logs`, `/app/models` | DOCKER.md:172-178 | ❌ | Nenhum compose monta esses caminhos; imagem final é nginx (`Dockerfile:35-41`), sem `/app` | — |
| Kubernetes (`kubectl apply -f k8s/`, 3 réplicas) | DEPLOYMENT.md(raiz):28-32; DEPLOY_ADVANCED.md:69-87 | 🟨 | Manifests existem (`k8s/deployment.yaml:10` replicas 3), mas imagem `vis-o:latest` (`k8s/deployment.yaml:30`) nunca é construída/publicada (`docker:build` gera `visao`); `k8s-deploy.yml:29-40` só build `\|\| true` + echo | Imagem publicada + cluster real, ou remover k8s/ |
| Autoscaling HPA (CPU 70% / memória 80%) | SCALING.md:20-26; MONITORING_GUIDE.md:44 | 🟨 | `k8s/hpa.yaml:13-27` declara, mas nada aplica k8s | Idem k8s |
| Alvos Fly/Heroku/Procfile/Railway/Render/App Engine/Cloudflare | deploy-infra.md:26-42 | 🟨 | Doc correto em "zero automatizados". Defeitos extras: `app.yaml` tem handler `/.*` **antes** de `/assets` → assets devolveriam `index.html`; `heroku.yml`/`Procfile`/`railway.json` usam `vite preview`; `cloudflare.json` é o 9º alvo e não está na tabela do doc ("Oito alvos") | Consolidar em 1 alvo |
| `supabase db push` aplica o schema | DEPLOYMENT.md:120-127; DEPLOY_GUIDE.md:31-44; INSTALLATION.md:45-46 | 🟨 | `supabase/config.toml:1` já aponta `pmzxbffnbenkmzpnbehb` (corrigido); mas `_FATOS_RUNTIME.md:13-19`: `schema_migrations` tem 3 linhas para 361 arquivos — schema vivo não veio do pipeline | Reconciliar histórico de migrations (lote de banco) |
| Buckets de storage criados e em uso | DEPLOYMENT.md:129-135; DEPLOY_GUIDE.md:121-138 | 🟨 | Buckets `clips`, `face-photos`, `snapshots`, `analysis-results`, `recordings` declarados em migrations (grep); bucket `faces` = 0 ocorrências **e não existe em `storage.buckets`** (10 buckets, medido em 2026-12-02); runtime: 0 de 10 buckets com objetos (BRIEF / `_FATOS_RUNTIME.md`). Os 10 estão cobertos pela purga de exclusão de conta desde 2026-12-02 | Fluxo de upload real ponta a ponta |
| Edge `analyze-frame` e `process-alert` | DEPLOYMENT.md:140-141 | ❌ | `ls supabase/functions` → não existem | — (doc obsoleto) |
| Secrets de edge `LOVABLE_API_KEY`, `WHATSAPP_*`, `MAPBOX_ACCESS_TOKEN` configurados | DEPLOY_GUIDE.md:88-104,273-282 | 🟨 | Lidos no código (`analyze-image`, `send-alert-notification` usa `WHATSAPP`); valores em produção NÃO VERIFICADO (sem MCP do banco/edge do VISÃO) | Confirmar no painel Supabase |
| Notificações e-mail/WhatsApp/Telegram entregues ("primeiro alerta gerado e notificado") | DEPLOY_GUIDE.md:224-267,349; DEPLOYMENT.md checklist | 🟨 | `docs/estado/06-INTEGRACOES.md:99-100`: 7.184 escalonamentos 100% `telegram_not_configured`; 52 `maintenance_dispatch_runs` 100% `no_channels_configured`. Há secret `RESEND_API_KEY` no **GitHub Actions** (criado 2026-11-11), não prova secret na edge | Configurar `TELEGRAM_BOT_TOKEN`/`RESEND_API_KEY` como secret de edge e provar 1 envio |
| Endpoint `/health` (e `/health/live`, `/health/ready`) com JSON de serviços | DEPLOYMENT.md:168-174; MONITORING.md:9-32; MONITORING_GUIDE.md:47-53 | 🟨 | Produção é Vercel e `vercel.json:5` reescreve `/(.*)` → `/index.html` (sem `/health`); `/health` só no nginx (`docker/nginx.conf:48`, texto) e na edge `health` (0 chamadores em src, `edge_callers.txt:34`); `/health/live` e `/health/ready` = 0 ocorrências em docker/, k8s/, nginx; probes k8s usam `/health` (`k8s/deployment.yaml:52,60`). JSON com `redis`/`mediamtx`/`version` não existe | Apontar monitoramento para a edge `health` e corrigir docs |
| Headers de segurança (X-Frame-Options, HSTS, CSP) em produção | DEPLOYMENT.md:156-164 | 🟨 | Só em `nginx.conf:24-32` e `docker/nginx.conf:15-18` (não usados no Vercel); `vercel.json` sem `headers`; `public/_headers` é formato Netlify/Cloudflare (ignorado pelo Vercel); `index.html:6-11` tem CSP via `<meta>` (frame-ancestors/XFO não funcionam em meta). Runtime NÃO VERIFICADO (proxy 403) | `headers` no `vercel.json` |
| `nginx.conf` da raiz (proxy `/api`, `/ws`) | DEPLOY_ADVANCED.md:51-67 | 🟨 | `nginx.conf:53-54` `proxy_pass http://backend:3000` — não existe serviço `backend`; CSP com `supabase.atomicabr.com.br` (`nginx.conf:32`); Dockerfile usa `docker/nginx.conf`, não este (`Dockerfile:38`) | Arquivo órfão: apagar |
| Checklist de segurança produção: logs centralizados, monitoramento de erros (Sentry), backup automático | DEPLOYMENT.md:146-154 | ❌ | Sentry: `grep -ic sentry package.json` → 0, sem import em src; logs centralizados: nenhum coletor configurado; backup: ver Dados | — |
| Secrets GitHub documentados (`SUPABASE_ANON_KEY`, `DEPLOY_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `CODECOV_TOKEN`, `SUPABASE_SERVICE_KEY`, `MAPBOX_TOKEN`) | CI-CD.md:100-109; DEPLOYMENT.md:192-198; ENVIRONMENT_SETUP.md:66-74 | ❌ | Lista real de secrets (API, 10 nomes) não contém nenhum deles; Codecov: `grep -rli codecov .github/workflows` → 0 | Atualizar doc para os 10 reais |
| Repositório privado | AGENTS.md (Fluxo Git); github-ci.md:92 | 🟨 | API: `"private":false` no objeto `repository` do status de 36b1dba | Dono decide visibilidade; auditar segredos versionados |
| Vercel: `installCommand --legacy-peer-deps`, env `VITE_MAPBOX_TOKEN` | DEPLOY_ADVANCED.md:13-30 | ⚪ | `vercel.json:1-6` sem installCommand; `VITE_MAPBOX_TOKEN` = 0 em src (token vem da edge `get-mapbox-token`) | Doc obsoleto |
| Vercel "deploy falhando inclusive na main" | deploy-infra.md:20-24 | ⚪ | Status Vercel do HEAD 36b1dba = `success` | Corrigir deploy-infra.md e AGENTS |
| Imagem final "~30MB" com stage `deps --only=production` | DOCKER.md:130-148 | ⚪ | Exemplo genérico; Dockerfile real é diferente (`npm ci --ignore-scripts --only=production=false`, `Dockerfile:16`) | — |
| Migrations `00001/00002/00003` executadas em ordem pelo SQL Editor; lista de 16 tabelas | DEPLOY_GUIDE.md:46-68,323-337 | ⚪ | Os 3 arquivos existem, mas há 363 migrations; o fluxo oficial é `banco.md` | Doc histórico |
| Câmeras demo / exemplos RTSP `rtsp://admin:senha@…` | DEPLOY_GUIDE.md:153-201 | ⚪ | Exemplos manuais; conflitam com o gate `check:no-plain-rtsp` e com a regra de credencial só via vault | Doc histórico |
| Clone de `adm01-debug/vis-o` | INSTALLATION.md:14; DEVELOPMENT.md:15; DEPLOYMENT.md:222; GITHUB_ACTIONS_BILLING.md:31 | ⚪ | Repo atual é `adm01-debug/Visao_V2` | Doc obsoleto |

### CI/CD

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| ESLint como gate no CI ("Lint zero-warnings", `lint.yml`, PR = Lint + Testes) | CI-CD.md:15-16,58-59,193; DEPLOY_ADVANCED.md:97; DEPLOYMENT.md:189; GITHUB_ACTIONS_BILLING.md:60 | 🟨 | `ci.yml:76-77` step comentado; `lint.yml:34-36` `continue-on-error: true`; `test.yml:28-29` idem | Ligar lint como gate (débito de ~67 arquivos) |
| Bundle budget 600 KB/200 KB gz por chunk, 2 MB/700 KB total | CI-CD.md:195,207 | 🟨 | Gate existe (`ci.yml:89-90`), mas `scripts/check-bundle-size.mjs:18-23` = 2200 KB / 600 KB gz / 10 MB / 3000 KB gz | Doc ou orçamento |
| `.husky/pre-push` roda os 4 gates (type-check, lint, build, bundle) | CI-CD.md:203 | 🟨 | `.husky/pre-push:15-21` só `type-check:strict` + `lint:ci` não bloqueante | Corrigir doc |
| Hook pre-commit: `lint:ci` não bloqueia | github-ci.md:186 | 🟨 | `.husky/pre-commit:13,42-43` `set -e` + `npm run --silent lint:ci` sem `\|\|` → **bloqueia** (contradiz também `ci.yml`, que desligou o ESLint) | Alinhar hook e doc |
| Três configs de lint-staged | github-ci.md:192-194 | ⚪ | Só existe `lint-staged.config.js` (`ls .lintstagedrc .lintstagedrc.json` → não existem); ESLint: `.eslintrc.cjs` + `eslint.config.js` (os dois existem) | Corrigir doc |
| Branch protection: review obrigatório, checks `ci`/`lint`/`test`, up-to-date | CI-CD.md:113-124; CONTRIBUTING.md:68-72 ("aguarde 1+ aprovação") | ❌ | API `GET …/branches/main/protection`: `strict:false`, contexts só `Unit (ubuntu-latest)` e `Guardrails de banco…`, sem `required_pull_request_reviews` | — (github-ci.md:99-106 está correto) |
| Check obrigatório "Guardrails de banco" mede RLS/SECURITY DEFINER | github-ci.md:113-128 | 🟨 | Secret `SUPABASE_DB_URL` **não existe** (lista de secrets via API) → `pr-test-suite.yml:297-316` emite warning e passa; as 7 suítes `tests/rls/*.sql` nunca rodam em CI | Criar `SUPABASE_DB_URL` (chame o dono: credencial de produção) |
| Gate de deploy-freeze por SLO bloqueia pipeline ("Pipeline falha no job slo/deploy-freeze") | runbooks/VisaoDeployFreezeActive.md:5-9; github-ci.md:144 | 🟨 | `PROMETHEUS_URL` ausente → `scripts/ci/check-deploy-freeze.mjs:41-44` sai 0 (`prometheus_not_configured_skip`) em qualquer modo; job não está entre os required checks | Prometheus real + secret, ou declarar o gate inativo |
| `e2e.yml` com Cypress em PR | CI-CD.md:18 | ⚪ | Arquivo não existe; substituído por `e2e-playwright.yml` (comentário `e2e-playwright.yml:6`) | Corrigir doc |
| Cypress como suíte E2E (`cypress:open/run`, `npm run e2e`, `test:e2e`) | DEVELOPMENT.md:51-52; TESTING_GUIDE.md:28-36; INSTALLATION.md:66; CONTRIBUTING.md:96-97 | 🟨 | Scripts e `cypress/e2e/*.cy.ts` existem, mas **nenhum workflow roda Cypress** (`grep -rln cypress .github/workflows` → 0) | Remover Cypress ou ligá-lo |
| Matriz Node 18/20 × ubuntu/macos | CI-CD.md:150-157 | ❌ | Matrizes reais: `pr-test-suite.yml:88` ubuntu/windows; `pr-verify.yml:23` Node 22/24 | Corrigir doc |
| Notificações Slack `#dev`/`#releases`, e-mail de segurança | CI-CD.md:161-167 | 🟨 | `grep -rli slack .github/workflows` → 0; alternativa real: `ci-failure-alert.yml:41-79` abre issue `ci-failure` | Corrigir doc |
| Release por tag `v*` (GitHub Release + deploy prod) e SemVer (`npm version`, tag, CHANGELOG) | DEPLOYMENT.md:190; RELEASE.md:3-92,131-140; RELEASE_PROCESS.md:3-28 | 🟨 | `git ls-remote --tags origin` → 0 tags; `release.yml:17-20` `build \|\| true` + gh-release `continue-on-error`; `semantic-release.yml:20-23` não roda semantic-release (só build `\|\| true`); `CHANGELOG.md:3` usa cabeçalho por data, não versão; `package.json` version `2.2.0` | Processo de release inexistente na prática |
| "Merge e tag criados automaticamente" | RELEASE_PROCESS.md:24-25 | ❌ | 0 tags no remoto; nenhum workflow cria tag | — |
| Lighthouse CI, Chromatic/Storybook deploy, visual regression, a11y, performance, size, e2e-coverage, feature-flags, stress, blue-green, canary, k8s, terraform, docker-security, security-scan, dependency-audit | DEPLOY_ADVANCED.md:117; GITHUB_ACTIONS_BILLING.md:63-70; AUTOMACAO_LOCAL.md:390-433; github-ci.md:133-135 | 🟨 | Todos só fazem `npm install … \|\| true` + `npm run build \|\| true` (+`continue-on-error`) e/ou `echo` no summary: ver `lighthouse.yml:20-25`, `terraform.yml:9-11`, `docker-security.yml:24-31` (só `grep USER`), `security-scan.yml`/`dependency-audit.yml` (`npm audit --audit-level=none \|\| true`), `stress-test.yml:27-37`. Exceção real: `a11y-axe.yml` roda axe via Playwright | Apagar ou tornar reais (doc github-ci.md já diz "24 não protegem nada") |
| `audit:deadcode:check:strict` usado no workflow semanal | DEPENDENCY_AUDIT.md:72-74 | 🟨 | `knip.yml:72-73` chama `check-deadcode-baseline.mjs` sem `--strict` e com `continue-on-error`; `ci.yml:61-62` usa a versão warning-only | Opcional; doc dizer "warning-only" |
| Alerta de queda de cobertura falha o job | COVERAGE_DASHBOARD.md:77-91 | 🟨 | Existe, mas `coverage.yml:49` default `COVERAGE_FAIL_ON_DROP='0'` → só avisa (o doc diz isso) | Ligar var `COVERAGE_FAIL_ON_DROP=1` se o dono quiser |
| "43 workflows" | AGENTS.md; github-ci.md:131; AUTOMACAO_LOCAL.md:390; prod-readiness.md:27 (46) | 🟨 | `ls .github/workflows \| wc -l` → 45 (inclui `automation-local.yml`, `contexto.yml`, `inventario-estado-semanal.yml`) | Atualizar contagem |
| GitHub Actions bloqueado por billing | GITHUB_ACTIONS_BILLING.md:1-16 | ⚪ | Repo hoje público (Actions ilimitado) e runs com sucesso relatados em `prod-readiness.md:46-48` | Doc histórico |
| ESLint incompatível com TS / TS fixado em 6.0.2 | CODE_QUALITY_RULES.md:282-291; ci.yml:73-75 | 🟨 | `package.json:486` `"typescript": "6.0.3"`; doc diz "regras de lint permanecem ativas", mas CI desligou ESLint por incompatibilidade — os dois não podem ser verdade | Rodar `npm run lint:ci` (não possível aqui: sem node_modules) e corrigir um dos dois |
| `act push` / `gh run` | CI-CD.md:171-182 | ⚪ | Ferramentas externas, não do repo | — |

### Observabilidade

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Prometheus + Alertmanager + Grafana + Blackbox provisionados ("provisionamento automático") | observability/README.md:1-3; MONITORING_GUIDE.md:26-36; MONITORING.md:131-142; todos os runbooks | 🟨 | Só YAML/JSON versionados; nenhum container em `docker-compose*.yml` nem `k8s/` (`grep -rlE "prom/prometheus\|grafana/grafana\|prom/alertmanager\|blackbox"` → só `observability/blackbox/prometheus-scrape.yml`); secret `PROMETHEUS_URL` inexistente; `docs/estado/06-INTEGRACOES.md:125` | Hospedar o stack (custo → dono) ou declarar como não operado |
| Job de scrape `visao-metrics` do exporter | runbooks/VisaoMetricsExporterDown.md:24-28,55; VisaoTieringMetricsAbsent.md:25-28 | 🟨 | `job_name: visao-metrics` = 0 no repo; o README manda criar `job_name: visao-tiering` (`observability/README.md:25`), mas as regras exigem `job="visao-metrics"` (`visao-tiering.rules.yml:76,87`) → provisionando como documentado, `VisaoMetricsExporterAbsent` dispara para sempre e `Down` nunca | Trocar o nome no README ou nas regras |
| Inibição multi-burn-rate (fast suprime medium/slow) | runbooks/VisaoSloFastBurn.md:7-17 | 🟨 | Inibição casa `burn_rate_window` (`observability/alertmanager/visao-routing.yml:124-125`), regras emitem `burn_window` (`visao-slo.rules.yml:30,47,63,82,98,114,151,167`) → nunca inibe; on-call é paginado 3× | Renomear label |
| Roteamento critical→PagerDuty / warning→Telegram Ops | runbooks/README.md:26; observability/README.md:38-42 | 🟨 | Duas configs divergentes: `prometheus/alertmanager.yml` (ops-chat/pager) e `alertmanager/visao-routing.yml` (warnings → `slack-warnings`, `:51`); receivers `slack-storage`/`slack-backend` nunca recebem (único `team:` emitido = `sre`, `visao-deploy-freeze.recording.yml:58`); Telegram sem token em prod (06-INTEGRACOES.md:99) | Escolher 1 config |
| `runbook_url` dos alertas | runbooks/README.md:3 | 🟨 | URLs falsas: `https://github.com/visao/repo/...` (`visao-slo.rules.yml:33`), `https://docs.internal/...` (`visao-tiering.rules.yml:17,48`), `https://github.com/visao/docs/...` (`visao-deploy-freeze.recording.yml:66`) | Apontar para `adm01-debug/Visao_V2/blob/main/docs/runbooks/` |
| SLO `app_availability` mede o front de produção | runbooks/VisaoSloFastBurn.md:4; VisaoBlackboxRegionalDivergence.md:26-51 | 🟨 | Regras/targets medem `attentive-cam.lovable.app` (Lovable antigo): `visao-slo.recording.yml:34-52`, `prometheus-scrape.yml:15,34`. Produção é Vercel | Trocar target |
| Runbooks com host antigo | VisaoSloFastBurn.md:41-46; VisaoBlackboxRegionalDivergence.md:26-37,51 | 🟨 | Usam `fsisdfdwlbfeadwfqpir.supabase.co` (projeto Lovable antigo, AGENTS "nunca use") e `attentive-cam.lovable.app` | Trocar por `pmzxbffnbenkmzpnbehb` / domínio Vercel |
| Blackbox multi-região (us-east-1, eu-west-1, sa-east-1) com hosts `blackbox-$pop` | VisaoBlackboxRegionalDivergence.md:3-4,30-37 | 🟨 | Jobs declarados (`prometheus-scrape.yml:7,26,45`), nenhum exporter/host existe no repo | Infra externa |
| Silences via edge `alertmanager-silence` | runbooks/AlertmanagerSilenceOps.md:11-67 | 🟨 | Edge e guard-rails reais (`alertmanager-silence/index.ts:30-33` 5 min–24 h e 12 matchers, `:36-44,234` rate 20/min, `:79` match-everything, `:102` remove `instance`, `:366` comment_required, `:180` audit); UI `src/components/admin/AlertmanagerSilencesCard.tsx:46` alcançável. Mas sem Alertmanager e sem `ALERTMANAGER_URL` comprovado; `alertmanager_silences_audit` vazia em prod (`_FATOS_RUNTIME.md:67`) | Alertmanager real |
| Postmortem em `docs/postmortems/`, RCA em `reports/incidents/` | VisaoSloFastBurn.md:69; ProbeFailed.md:60; RegionalDivergence.md:64; GlacierRestoreStuck.md:60; TieringSloViolated.md:64; MetricsExporterDown.md:67 | ❌ | `ls docs/postmortems reports/incidents` → não existem | Criar template |
| Runbook Glacier: tabela `glacier_restores` e re-submissão via `resolve-media-url` | VisaoGlacierRestoreStuck.md:33-48 | 🟨 | `glacier_restores` = 0 migrations (`UPDATE` falha); o body do curl (`media_asset_id`, `force_restore`, `tier:"expedited"`) não é o que a edge lê (`resolve-media-url/index.ts:147` `asset_id`, `restore_tier: 'Bulk'\|'Expedited'`) | Corrigir runbook |
| Storage tiering operante (cards `/operations`, runs, Glacier stuck) | VisaoTieringSloViolated.md:9; VisaoGlacierRestoreStuck.md:8; VisaoTieringSuccessRatioLow.md:8; VisaoGlacierStuckAlertsSpike.md | 🟨 | Cards `StorageTieringSloCard`/`GlacierRestoreMonitorCard` alcançáveis (reachable.txt), funções `get_storage_tiering_slo`/`get_glacier_restore_status` existem; mas `media_assets`, `storage_tiering_runs`, `glacier_stuck_alerts` **vazias** em prod (`_FATOS_RUNTIME.md:66-84`); edges `promote-hot-to-warm`, `archive-warm-to-cold`, `storage-tiering-orchestrator`, `glacier-stuck-monitor` com 0 chamadores em src (só cron) | Feature dormente: provar 1 ciclo hot→warm |
| Comandos do runbook AtRisk (`eligible_for_promotion_at`, job `storage-tiering-orchestrator`, `warmup`) | VisaoTieringSloAtRisk.md:19-45 | 🟨 | Coluna `eligible_for_promotion_at` = 0 migrations; job vivo chama-se `storage-tiering-orchestrator-15min` (`docs/estado/04-DADOS.md:139`) → subquery do `cron.alter_job` retorna NULL; `warmup` = 0 em `promote-hot-to-warm/index.ts` | Corrigir runbook |
| Circuit breaker pausando cron `storage-tiering-orchestrator` / `orchestrate-tiering` | VisaoTieringSloViolated.md:41-48; VisaoSloFastBurn.md:57 | 🟨 | Nomes não batem com o job vivo (`…-15min`); `orchestrate-tiering` = 0 no repo; o job vivo não está versionado (04-DADOS.md:126-141) | Versionar o cron e corrigir nomes |
| Watchdog de cobertura do cofre alerta no Telegram (cron 15 min) | runbooks/vault-coverage.md:79-99 | 🟨 | Edge `vault-coverage-watchdog` real (`index.ts:30-32,45,122`); job vivo `vault-coverage-watchdog` não versionado (04-DADOS.md:140); Telegram não configurado (06-INTEGRACOES.md:99); `camera_credentials` vazia em prod (`_FATOS_RUNTIME.md:69`) → nada a cobrir | Telegram + versionar cron |
| SLOs de produto: Dashboard P95<2s, alerta detecção→notificação P95<5s, HLS first frame P90<3s, sucesso de notificação >99% | SLO.md:7-19 | 🟨 | Só existem metas `slo:target:{app,metrics,tiering,latency_seconds}` (recording rules); nenhuma regra/medição para latência de alerta, first frame HLS ou taxa de notificação; notificação real = 0% (06-INTEGRACOES.md:99-100) | Instrumentar |
| Sentry Performance / Better Stack / Datadog APM / OpenTelemetry / Vercel Analytics | SLO.md:25-26; MONITORING.md:144-180; MONITORING_GUIDE.md:20-24; DEPLOY_ADVANCED.md:114-117 | ❌ | `grep -ic sentry package.json` → 0; `grep -rliE "opentelemetry\|datadog\|betterstack"` em src/package.json → 0; `@vercel/analytics` → 0 | — |
| Alertas CPU/RAM/disco/error rate/latência (Slack, e-mail, PagerDuty) | MONITORING.md:36-45,111-127; MONITORING_GUIDE.md:38-45 | ❌ | Nenhum dos 27 alertas em `observability/prometheus/` é de CPU/memória/disco/error rate (lista via `grep alert:`) | — |
| Core Web Vitals (LCP, FID, CLS) | MONITORING_GUIDE.md:5-9 | 🟨 | CLS: `src/hooks/useRouteCLS.ts`, `src/lib/perfMetrics.ts` (alcançável), `src/pages/CLSReportPage.tsx`; LCP/FID/INP: só `perfMetrics.ts` menciona; FID foi descontinuado pela web-vitals | NÃO VERIFICADO se LCP é persistido |
| Logs JSON estruturados com retenção 30 dias | MONITORING_GUIDE.md:55-59; MONITORING.md:82-107 | 🟨 | `src/lib/logger.ts` existe; retenção de 30 dias = sem configuração no repo | NÃO VERIFICADO |
| Uptime monitoring (app 1 min, API 30 s, DB, MediaMTX) | MONITORING.md:184-191 | 🟨 | Só intervalos no `prometheus-scrape.yml` não implantado | Idem stack |
| `amtool silence add`, `supabase functions logs` | VisaoSloFastBurn.md:60; vários | ⚪ | Ferramentas externas | — |

### Dados/Banco (backup e DR)

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Backup automatizado por cron (`backup-db.sh`, `backup-recordings.sh`, `backup-config.sh`) | BACKUP.md:104-134 | ❌ | `ls scripts \| grep -i backup` → 0; caminhos `/opt/visao`, `/var/visao` não existem no projeto | Decisão do dono: confiar no PITR/backup gerenciado do Supabase (plano NÃO VERIFICADO) |
| Backup de gravações (rsync/S3/rclone) | BACKUP.md:46-63; BACKUP_RECOVERY.md:25-39 | ❌ | Sem script/config; gravações vivem em storage Supabase/R2 (tiering), sem cópia de segurança declarada | — |
| Retenção alertas 90 d / contínuo 30 d / clips 180 d | BACKUP.md:65-71 | 🟨 | Job vivo `daily-retention-cleanup` existe mas **não está no repo** (04-DADOS.md:131); 45 migrations mencionam `retention`; valores 90/30/180 NÃO VERIFICADOS | Versionar o job |
| Export de face encodings (`face_encodings`) e configurações (`configService.exportAll`) | BACKUP.md:75-101 | ❌ | `face_encodings` = 0 migrations (tabela real `face_embeddings`, vazia em prod); `exportAll` = 0 em src | — |
| RTO < 4 h / RPO < 1 h; teste mensal de restore | BACKUP.md:138-154; BACKUP_RECOVERY.md:55-78 | ❌ | Nenhum registro de teste de restore, nenhum script de DR | Dono: definir e testar 1 restore |
| Monitoramento de backups (falhou / atrasado > 24 h) | BACKUP.md:158-166 | ❌ | Nenhum alerta/edge sobre backup | — |
| Backup criptografado (gpg) | BACKUP.md:170-178 | ❌ | Inexistente | — |
| Segredos em Vault/K8s secrets/AWS SM; contato `ops@vis-o.app` | BACKUP_RECOVERY.md:41-53,80-82 | ⚪ | Genérico; segredos reais em secrets do Supabase/GitHub | — |
| Supabase faz backup automático no plano Pro | BACKUP_RECOVERY.md:9-11 | 🟨 | NÃO VERIFICADO: plano do projeto `pmzxbffnbenkmzpnbehb` não acessível nesta sessão | Confirmar no painel |

### Testes

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Cobertura mínima 80/75(70)/80/80; críticos ≥80%, hooks ≥70% | TESTING.md:55-60; TESTING_GUIDE.md:68-75; COVERAGE_DASHBOARD.md:45-49; CODING_STYLE.md:79 | ❌ | `vitest.config.ts:24-56` sem `thresholds`; `coverage-baseline.json`: statements **7,92%**, branches 6,36%, functions 5,15%, lines 8,71%. Gate real é só de regressão (`pr-test-suite.yml:136-138` `coverage:check`) | Meta realista ou plano de cobertura |
| Estrutura `tests/unit`, `tests/integration`, `tests/e2e` (Cypress), `tests/performance` | TESTING_GUIDE.md:5-11 | ❌ | `ls tests` → `e2e` (Playwright), `load`, `rls` | Corrigir doc |
| MSW `@/mocks/server` com `rest.get` | TESTING_GUIDE.md:90-100 | ❌ | `src/mocks/server.ts` não existe; `msw ^3.0.5` (`package.json:477`) não tem a API `rest` (v1) | Corrigir doc |
| Dashboard `/coverage` com dados em produção | COVERAGE_DASHBOARD.md:3,18,94-102 | 🟨 | Rota real `src/App.tsx:783-791` (admin), página alcançável e com banner de queda (`CoveragePage.tsx:164`); mas lê `/coverage-report.json`, que não é versionado nem gerado pelo `npm run build` do Vercel (`ls public/coverage-report.json` → não existe) → vazio em prod; `VITE_COVERAGE_HTML_ARTIFACTS_URL` não está no `.env.example` | Gerar o JSON no build ou buscar do artifact |
| Suítes Playwright mobile-nav no CI | RELEASE-REGRESSION-CHECKLIST.md:104-121; qa-checklist-template.md:98-110,178-187 | 🟨 | Specs existem (7 arquivos em `tests/e2e/`); `ci.yml:97-103,128-129` roda runtime/class/smoke como gate, mas overlap e visual com `continue-on-error` (`ci.yml:108-116`); `qa:visual-snapshots`, `test:mobile-drawer`, `test:mobile-nav-content-overlap` não estão em nenhum workflow (grep → 0). Execução NÃO VERIFICADA (sem node_modules) | — |
| Teste de carga de prévias (k6/Node) com gate de SLO e job Nightly | runbooks/camera-load-test.md:15-23,52-53,102-114 | 🟨 | `tests/load/k6-camera-previews.js` e `scripts/run-camera-load-test.mjs` existem; os 2 relatórios em `tests/load/reports/` são **dry-run** (`"dryRun": true`) contra o host antigo `fsisdfdwlbfeadwfqpir`; nenhum workflow chama k6/runner (grep → 0); `stress-test.yml` só builda | Rodar 1 `smoke` real em ambiente de laboratório |
| `cleanup_expired_preview_sessions()` | camera-load-test.md:98-100 | ❌ | 0 ocorrências em migrations | Criar ou corrigir runbook |
| Tabela `load_test_runs`, `--profile-db`, cenário `chaos` | camera-load-test.md:116-123 | ❌ | 0 ocorrências (planejado como "próximas iterações") | — |
| Suíte pgTAP de RLS executada trimestralmente | SECURITY_REVIEW_CALENDAR.md:16-23 | 🟨 | 7 suítes SQL em `tests/rls/` ligadas por `db:check:*` (ex. `scripts/check-delete-account-lgpd.mjs:3`), mas só rodam com `SUPABASE_DB_URL` (ausente) | Secret + agenda |
| Simulação OWASP Top 10 (OWASP ZAP) | SECURITY_REVIEW_CALENDAR.md:21 | ❌ | `grep -rli "zap\|owasp" .github/workflows scripts` → só um falso positivo (`simulate-wave182-episode-queue.mjs`) | — |
| Revisões de segurança mensal/trimestral/semestral com datas (2026-06-01, 06-15, 09-10) | SECURITY_REVIEW_CALENDAR.md:5-40 | 🟨 | Dependabot configurado (`.github/dependabot.yml`), mas nenhum registro de execução das revisões; datas já passaram | NÃO VERIFICADO fora do repo |
| Runs de QA manual versionadas (`docs/qa-runs/QA-YYYY-MM-DD-*.md`) e checklist de regressão pré-release | qa-checklist-template.md:1-4; qa-runs/README.md:24-28; RELEASE-REGRESSION-CHECKLIST.md:1-13 | 🟨 | `docs/qa-runs/` só tem `README.md` e `assets/README.md`; histórico vazio | Processo nunca executado |
| Ambiente "Preview Lovable" e `preview:reset` | RELEASE-REGRESSION-CHECKLIST.md:5; qa-checklist-template.md:24 | ⚪ | Script existe (`scripts/reset-preview-qa.sh`), mas o alvo é o preview Lovable (produção migrou para Vercel/Supabase oficial) | Atualizar |
| Login Google OAuth | RELEASE-REGRESSION-CHECKLIST.md:96 | 🟨 | Vem de `src/integrations/lovable/index.ts:14` (alcançável, reachable.txt:583) — wrapper Lovable após migração de 2026-07-31; funcionamento NÃO VERIFICADO | Lote de Auth |

### Outros (qualidade de código / processo / automação)

| Item planejado | Fonte (doc:linha) | Status | Evidência | O que falta |
| --- | --- | --- | --- | --- |
| Tabela de config: `exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature`, `noUnusedLocals` = `true` | CODE_QUALITY_RULES.md:233-243 | 🟨 | Contradiz o próprio doc (§8, :257-267) e `tsconfig.strict.json:12,17` (`noUnusedLocals: false`; as outras duas desligadas) | Corrigir §6 |
| `key={index}` proibido | CODING_STYLE.md:24 | 🟨 | `grep -rnE 'key=\{(index\|i\|idx)\}' src --include=*.tsx` → 144 | — |
| Componente ≤ ~300 linhas | CODING_STYLE.md:28 | 🟨 | 69 arquivos `.tsx` em `src/components` + `src/pages` com > 300 linhas | — |
| Sem `any` | CODING_STYLE.md:11 | 🟨 | 7 ocorrências `as any`/`: any` fora de testes | — |
| Cores hardcoded proibidas | CODING_STYLE.md:35-36 | 🟨 | Regra existe (`eslint-rules/no-hardcoded-colors.js`, `eslint.config.js:83`) mas ESLint não roda no CI; 5 ocorrências de `bg-*-NNN`/`text-white` | Ligar lint |
| `eslint-disable` sempre com justificativa | CODE_QUALITY_RULES.md:79-89 | 🟨 | 27 `eslint-disable-next-line <regra>` sem justificativa (grep do próprio doc, :222) | — |
| JSDoc obrigatório em todos os hooks/componentes/utils | JSDOC_GUIDE.md:11-130 | 🟨 | 59 de 154 `src/hooks/use*.ts` sem nenhum bloco `/**` | — |
| Scripts manuais registrados no inventário de automação | AUTOMACAO_LOCAL.md:42-378 | 🟨 | Os 331 caminhos existem e todas as alegações "package.json:scripts"/workflow são verdadeiras (verificação automática: 0 ausentes, 0 alegações falsas); mas **122 registros "Sem chamador literal"** = scripts órfãos | Limpeza (já citada no AGENTS: ~37% órfãos) |
| Timer noturno 04:30 (`repo-maintenance.service`) | AUTOMACAO_LOCAL.md:29-31 | 🟨 | Fora do repositório; o próprio doc diz que não comprova; `doctor --static` → `"ciActive":false,"hooks":"not_installed"` | NÃO VERIFICADO |
| `npm run env:check` e `npm run db:test` | ENVIRONMENT_SETUP.md:76-83 | ❌ | Não existem em `package.json` (verificação automática dos 42 `npm run` citados no lote: só esses 2 faltam) | Equivalente real: `check:env-contract` |
| Variáveis `VITE_MEDIAMTX_URL`, `VITE_HLS_PATH` | ENV_VARIABLES.md:21-26; DOCKER.md:163-168 | ❌ | 0 usos em src; `scripts/check-env-contract.mjs:113` trata `VITE_MEDIAMTX_URL` como legado; ainda passado em `Dockerfile:24,29` e `docker-compose.yml:70` (morto) | Remover do Dockerfile/compose |
| `VITE_SUPABASE_ANON_KEY` | ENV_VARIABLES.md:9-17,97; DEPLOYMENT.md:62; DEPLOY_GUIDE.md:288; INSTALLATION.md:31; DOCKER.md:166; ENVIRONMENT_SETUP.md:9,18 | ⚪ | Substituída por `VITE_SUPABASE_PUBLISHABLE_KEY` (3 arquivos em src; contrato bane a legada, `check-env-contract.mjs:43`); ainda em `docker-compose.dev.yml:17` | Corrigir docs e compose dev |
| `VITE_TELEGRAM_BOT_TOKEN`, `VITE_RESEND_API_KEY`, `VITE_OPENAI_API_KEY` | ENV_VARIABLES.md:30-36,69-71; INSTALLATION.md:32 | ❌ | 0 usos (correto: seriam segredos no bundle público, `deploy-infra.md:46`) | **Não implementar**; apagar dos docs |
| `VITE_MAPBOX_TOKEN` | ENV_VARIABLES.md:36; ENVIRONMENT_SETUP.md:10,19; INSTALLATION.md:33 | ❌ | 0 usos; token servido pela edge `get-mapbox-token` | Apagar do doc |
| Flags `VITE_ENABLE_PWA`, `VITE_ENABLE_FACE_RECOGNITION`, `VITE_DEBUG`, `VITE_LOG_LEVEL`, `VITE_APP_ENV` | ENV_VARIABLES.md:40-56,73-79; DEPLOYMENT.md:63 | ❌ | 0 usos em src cada | — |
| Node 18+/20+ como pré-requisito | DEPLOYMENT.md:7; DEPLOY_GUIDE.md:18; INSTALLATION.md:5; DEVELOPMENT.md:7 | 🟨 | CI e Dockerfile usam Node 22 (`Dockerfile:7`, workflows `node-version: '22'`), `.nvmrc` 20.10.0, `app.yaml` nodejs20 | Unificar |
| `BUILD_ERRORS_REPORT` (2 erros bloqueando build) | BUILD_ERRORS_REPORT.md:1-225 | ⚪ | Resolvido/histórico: `src/lib/__tests__/circuit-breaker.test.ts` não existe; `tsconfig.node.json:10` tem `composite: true` | Arquivar |
| Fluxo de branch `feature/*`, `release/*`, `hotfix/*`, fork | RELEASE.md:26-111; CONTRIBUTING.md:7-23; CONTRIBUTING_GUIDE.md:5-19; CODING_STYLE.md:88-90 | ⚪ | Substituído pela convenção `claude/<tipo>-<slug>-<AAMMDD-HHMM>` do AGENTS.md | — |
| Relatório prod-readiness (E2E pendurado, item 5 TODO/FIXME, item 6 RLS) | prod-readiness.md:40-66 | ⚪ | Snapshot de 2026-11-14 (77a6f052); concorrência ci/test já corrigida (`test.yml:11` `ci-tests-`, `ci.yml` `ci-build-`); itens 5/6 seguem NÃO VERIFICADOS | Histórico |

## 3. Itens ✅ (compacto)

1. Vercel publica `main` via integração — status `Vercel: success` em 36b1dba (API).
2. `vercel.json` build `npm run build` → `dist` + rewrite SPA — `vercel.json:1-6`.
3. `Dockerfile` multi-stage → nginx:80 com HEALTHCHECK — `Dockerfile:7,35-54`.
4. `docker/nginx.conf` com `/health`, cache imutável, `/version.json` no-store — `docker/nginx.conf:21-51`.
5. `npm run docker:build` existe — `package.json` (`docker build -t visao .`).
6. `docker-compose.yml` stack app+MediaMTX — `docker-compose.yml:63-108`.
7. `supabase/config.toml` aponta para o projeto oficial — `config.toml:1` `pmzxbffnbenkmzpnbehb`.
8. Migrations `00001/00002/00003` existem — `ls supabase/migrations | grep ^0000`.
9. Edges do DEPLOY_GUIDE existem e têm chamador alcançável: `analyze-image`(3), `detect-faces`(2), `generate-face-encoding`(1), `send-alert-notification`(3), `get-mapbox-token`(1) — `edge_callers.txt`.
10. Contrato de env cobrado no `prebuild` — `node scripts/check-env-contract.mjs` exit 0; `package.json` prebuild.
11. `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY` consumidas — 6 e 3 arquivos em src.
12. `VITE_ENABLE_ANALYTICS`, `VITE_API_URL`, `VITE_COVERAGE_HTML_ARTIFACTS_URL` lidas em src — grep (2/3/2 arquivos).
13. `.env.example` existe (cópia para `.env.local`) — `ls`.
14. Gate `type-check:strict` no CI, deploy.yml e hooks — `ci.yml:52-53`, `deploy.yml:25`, `.husky/pre-push:16`.
15. Gate `build` (com `check:mobile-nav:auto` etc.) no CI — `ci.yml:84-85`; `package.json` build.
16. Gate `check:bundle-size` no CI — `ci.yml:89-90`.
17. `check:migrations`, `format:check`, `check:csp`, `check:skeletons`, `check:page-content` no CI — `ci.yml:55-80`.
18. Lockfile parity antes do install — `ci.yml:37-38`; script exit 0 hoje.
19. Guard GA02 de AGENTS.md — `ci.yml:30`; `node scripts/ci/check-agents-md-integrity.mjs` exit 0.
20. Cache npm no CI — `ci.yml:40`.
21. commitlint no hook `commit-msg` — `.husky/commit-msg:4`.
22. `lint-staged` + `type-check:strict` no pre-commit — `.husky/pre-commit:37-40`.
23. Branch protection medida em github-ci.md confere com a API — contexts/strict/enforce_admins idênticos.
24. Checks obrigatórios vêm de `pr-test-suite.yml` com `if: draft == false` — `pr-test-suite.yml:80-81,287-289`.
25. `ci-failure-alert.yml` abre/fecha issue `ci-failure` — `ci-failure-alert.yml:34-90`.
26. `auto-merge.yml` não mergeia (como o doc diz) — `auto-merge.yml:11-12`.
27. Concorrência ci/test separada — `test.yml:11` `ci-tests-`.
28. `security.yml` `npm audit --audit-level=high` bloqueante — `security.yml:30`.
29. `a11y-axe.yml` roda axe real via Playwright — `a11y-axe.yml` (step "Axe-core em rotas críticas").
30. `knip.yml` semanal seg 06:00 + `update_baseline` — `knip.yml:10,13,76`.
31. Scripts de dependency audit (`audit:deadcode`, `:check`, `:check:strict`, `:baseline`, `audit:report`) e saídas em `reports/deadcode/` — `package.json`; `ls reports/deadcode`.
32. `lint-autofix.yml` para unused-imports — `lint-autofix.yml:64-67`.
33. `coverage.yml`: baseline via `dawidd6/action-download-artifact`, 2 artifacts 14 d, summary, comentário idempotente — `coverage.yml:26-79,169`.
34. `scripts/build-coverage-report.mjs` e `npm run coverage` — `package.json` (`vitest run --coverage && node scripts/build-coverage-report.mjs`).
35. Gate de regressão de cobertura `coverage:check` em PR — `pr-test-suite.yml:136-138`.
36. `src/components/__tests__`, `src/hooks/__tests__`, `src/test/setup.ts` — `ls`; `vitest.config.ts:13`.
37. Specs Playwright citadas (smoke-pages, mobile-drawer, mobile-nav-*, qa-visual-snapshots) existem — `find tests -name`.
38. Todos os `npm run` citados no lote existem, exceto 2 (40 de 42) — verificação automática contra `package.json`.
39. Storybook configurado (`.storybook/`, 16 stories, `storybook`/`build-storybook`) — `ls`; `package.json:31,77`.
40. Rotas do checklist de release (17) declaradas — `routes.txt` (todas OK, incl. `/operations`, `/notification-settings`).
41. 27 alertas Prometheus com runbook correspondente — `grep alert:` em `observability/` (todos os nomes do `runbooks/README.md` presentes).
42. Recording rules de SLO/deploy-freeze citadas nos runbooks existem — `grep record:` (`slo:error_budget_burned:*`, `visao:deploy_freeze:active`, etc.).
43. Dashboards Grafana `visao-slo`, `visao-tiering`, `visao-blackbox` versionados — `ls observability/grafana`.
44. Edge `metrics-prometheus` com Bearer, rate 30/min e heartbeat — `metrics-prometheus/index.ts:50,60,163`; `verify_jwt=false` em `config.toml:62-63`.
45. Dead-man's switch do exporter (pedido em TieringMetricsAbsent:56) já existe — `visao-tiering.rules.yml:76,87`.
46. `query_telemetry` alimentada pelo front (SLO.md:27) — `src/lib/errorReporter.ts:102` (alcançável); 24 linhas em prod (`_FATOS_RUNTIME.md:44`).
47. Funções SQL dos runbooks `get_storage_tiering_slo`, `get_glacier_restore_status`, `run_index_maintenance`, `get_slow_queries` — grep em migrations (2/2/2/3 arquivos).
48. Cofre: `camera_vault_coverage_alerts`, `envelope_encryption_stats()`, `camera_vault_audit` (878 linhas em prod) — migrations; `_FATOS_RUNTIME.md:34`.
49. Ações `backfill_envelope`/`rewrap_kek` e KEK `CAMERA_VAULT_KEK_V1` na edge do cofre — `camera-credentials-vault/index.ts:2,10,30,37,324`.
50. UI do cofre `EnvelopeEncryptionCard`, `VaultAuditTimeline` alcançáveis — `reachable.txt`.
51. `rtsp-preview` rate limit 30/min/usuário e `validate-rtsp-stream` com chamadores alcançáveis — `rtsp-preview/index.ts:9,25`; `edge_callers.txt:62,72`.
52. `delete-my-account` (LGPD) com UI alcançável — `src/components/security/AccountDeletionCard.tsx`; `edge_callers.txt`.
53. `audit_logs` existe — 29 migrations.
54. `@ts-ignore` proibido em src — 0 ocorrências.
55. `src/lib/logger.ts` e `src/lib/errorReporter.ts` existem e são alcançáveis — `reachable.txt:648`.
56. Dispatcher de automação: 9 aliases `automation:*`, `automation.config.json`, 4 suítes, `automation-local.yml`, `graphify.local.json` — `package.json`; `node scripts/automation.mjs doctor --static` → `{"ok":true,"status":"healthy",…,"issues":[]}` exit 0.
