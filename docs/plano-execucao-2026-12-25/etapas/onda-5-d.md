# Onda 5: Base: banco, publicação, testes (parte 4 de 4)

### E122 — Escrever a regra de separação de dados escolhida e cobrá-la no lint

- **Rastreio:** N-158
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E119, E120, E124, E125
- **Objetivo de negócio:** Tabela nova nasce com dono definido, e a equipe vê o que deveria ver.
- **Tipo:** infra · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D28 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `regras-dominio.md` seção 1 exige `organization_id` em tudo e diz que o check:migrations cobra. `scripts/lint-migrations.mjs` não olha organização. Em `types.ts` só 13 tabelas têm a coluna; cameras é visível só para quem cadastrou, depois que 20261127103000 retirou a leitura geral (⚠ confirmar em `pg_policies`).
- **Escopo, fazer:**
  1. Reescrever a seção 1 com o modelo decidido e a lista de tabelas que seguem cada caso.
  2. Adicionar regra R9 ao lint: tabela nova em public precisa de `user_id` ou `organization_id` e de policy que use a coluna.
  3. Criar exceção escrita (lint-ignore R9 com motivo) para tabela interna.
  4. Se a decisão for A, listar em anexo as tabelas a migrar, como próxima etapa R3.
- **Escopo, NÃO fazer:** Não alterar policy nem coluna em produção nesta etapa.
- **Arquivos/objetos:** `docs/agentes/regras-dominio.md`, `scripts/lint-migrations.mjs`
- **Checklist de conclusão:**
  - [ ] Resposta de D28 registrada em `decisoes.md`
  - [ ] `npm run check:migrations` → sai 0 na main
  - [ ] Migration de teste com tabela sem `user_id` nem `organization_id` → check:migrations sai 1
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-158 → resolvido (E122)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E123 — Aplicar a tabela de metas para o gestor parar de perder o que configura

- **Rastreio:** N-108, OBS-16-01
- **Onda / ordem:** Onda 5 · depois de E003, E013 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** A meta que o gestor ajusta continua lá no dia seguinte.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D07 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `src/hooks/useKpiGoals.ts:50` lê e grava `public.kpi_goals` desde a PR 666 (24/12). Em 18/12 a tabela não existia em produção e constava como pendente de aprovação do dono (docs/estado/16, linha 28). Sem ela, /goals-alerts mostra o aviso vermelho de que as metas não são salvas (`GoalsAlertsPage.tsx:173-187`). A migration já foi testada num Postgres descartável.
- **Escopo, fazer:**
  1. Só seguir se a conferência das migrations de dezembro provou que a tabela falta; se existe, fechar a etapa com essa prova.
  2. Rodar npm run check:migrations e reler o arquivo 20261218100000 (tabela, RLS, GRANT, gatilho e bloco ROLLBACK).
  3. Com a aprovação, aplicar só esse arquivo no projeto pmzxbffnbenkmzpnbehb pelo fluxo de `docs/agentes/banco.md` §3.
  4. Registrar a versão em `schema_migrations` e a prova em `docs/estado/BANCO-ESTADO-REAL.md`.
- **Escopo, NÃO fazer:** Só executar se o dono escolher manter as metas (decisão). Não alterar o SQL revisado, não aplicar outra migration junto, não criar meta de exemplo.
- **Arquivos/objetos:** `supabase/migrations/20261218100000_kpi_goals_metas_de_produtividade.sql`, `docs/estado/16-REPO-VS-PRODUCAO-2026-12-18.md`, `src/hooks/useKpiGoals.ts`, `docs/estado/BANCO-ESTADO-REAL.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D07 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Estado anterior registrado (definição atual ou contagem de linhas) antes de aplicar
  - [ ] `select to_regclass('public.kpi_goals')` → não nulo
  - [ ] `select relrowsecurity from pg_class where oid='public.kpi_goals'::regclass` → true
  - [ ] `select count(*) from pg_policies where tablename='kpi_goals'` → 4
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: em /goals-alerts, mudar um alvo, salvar e recarregar mantém o valor, e o aviso vermelho some
  - [ ] Inventário atualizado: N-108, OBS-16-01 → resolvido (E123)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** DROP TABLE `public.kpi_goals`; (só apaga metas salvas depois da aplicação).
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E124 — Aplicar todas as migrations num banco temporário a cada PR

- **Rastreio:** N-358, OBS-16-03
- **Onda / ordem:** Onda 5 · depois de E104 · paralelizável com E120, E122, E126, E127
- **Objetivo de negócio:** Migration que quebra um ambiente novo é barrada na PR, sem usar senha de produção.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D10 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `scripts/check-migrations-from-scratch.mjs` aplica supabase/migrations num Postgres descartável (npm run check:migrations:scratch). Em 18/12 deu 463 de 467, com 0 erro do repositório e 4 limites do ambiente (`scripts/README.md:18`). Nenhum workflow o chama, e sem `PG_SCRATCH_URL` ele sai 0 sem medir. O script apaga o banco ao final, o que impede reaproveitar para outros gates.
- **Escopo, fazer:**
  1. Em `pr-test-suite.yml`, criar o job "Migrations do zero" com serviço postgres 17, psql e `PG_SCRATCH_URL` local, com senha descartável.
  2. Rodar só quando a PR tocar supabase/migrations, scripts de banco ou o workflow, e falhar se o script disser que pulou por falta de ambiente.
  3. Dar ao script a opção `--manter-banco`, que imprime a URL do banco criado.
  4. Provar na PR com uma migration quebrada de propósito (job vermelho) e depois desfazer (job verde).
- **Escopo, NÃO fazer:** Não criar `SUPABASE_DB_URL` nem usar segredo ou endereço de produção no job; não torná-lo obrigatório sem o dono decidir.
- **Arquivos/objetos:** `.github/workflows/pr-test-suite.yml`, `scripts/check-migrations-from-scratch.mjs`, `scripts/README.md`, `docs/agentes/banco.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D10 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Job "Migrations do zero" numa PR que toca migration → log com 0 erro do repositório
  - [ ] Migration com SQL inválido em commit temporário → job falha
  - [ ] `grep -c "manter-banco" scripts/check-migrations-from-scratch.mjs` → 1 ou mais
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: OBS-16-03 → resolvido (E124)
  - [ ] Inventário atualizado: N-358 → parcial, fecha em E125
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR; o banco é descartável.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E125 — Rodar os gates e as provas de permissão do banco sobre o banco temporário

- **Rastreio:** N-358, N-383
- **Onda / ordem:** Onda 5 · depois de E099, E124 · paralelizável com E120, E122, E127, E129
- **Objetivo de negócio:** O check obrigatório de banco passa a medir as permissões em vez de só emitir aviso.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** G · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D10 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** O check obrigatório de banco passa com aviso porque o secret não existe (`pr-test-suite.yml:297-316`). db:check:all encadeia 74 gates que leem `SUPABASE_DB_URL`, e parte exige dado, cron ou Vault reais. RLS, SECURITY DEFINER, grants e LGPD podem ser medidos só com o esquema, assim como as 9 suítes de npm run test:rls:scratch.
- **Escopo, fazer:**
  1. Rodar localmente cada db:check:* contra o banco temporário e classificar: passa, falha real, exige dado de produção.
  2. Criar db:check:schema com os que valem só com esquema e chamá-lo no job db-guardrails, junto com npm run test:rls:scratch, sem continue-on-error.
  3. Falha real de permissão: corrigir por migration em PR própria antes de ligar.
  4. Mostrar no resumo do job quantos gates e suítes rodaram e quais ainda dependem de produção; atualizar `docs/agentes/github-ci.md` §2.
- **Escopo, NÃO fazer:** Não marcar gate como aprovado sem execução nem publicar detalhe de permissão falha na PR.
- **Arquivos/objetos:** `.github/workflows/pr-test-suite.yml`, `package.json`, `docs/agentes/github-ci.md`, `docs/agentes/banco.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D10 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `npm run db:check:schema` com o banco temporário → exit 0
  - [ ] Log do check obrigatório → "gates executados: N", N maior que 0, e 9 suítes de RLS
  - [ ] Migration temporária com tabela sem RLS → check "Guardrails de banco (SECURITY DEFINER + RLS)" falha
  - [ ] `node scripts/ci/check-agents-md-integrity.mjs` → exit 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-358, N-383 → resolvido (E125)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR volta ao aviso atual.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E126 — Fazer o Docker subir na porta certa e com as variáveis de vídeo que o app lê

- **Rastreio:** N-309, N-310, N-031
- **Onda / ordem:** Onda 5 · depois de E086 · paralelizável com E124, E127, E128, E129
- **Objetivo de negócio:** Quem quiser rodar o Visão em servidor próprio consegue com um comando.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D02 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** A imagem é nginx sem root na 8080 (Dockerfile:37,49), mas docker:run usa 3000:3000 (`package.json:61`), `docker-compose.prod.yml:6` usa 80:80 e o healthcheck de `docker-compose.yml:31` bate na 80. `docker-compose.dev.yml` pede o estágio development, que não existe. Dockerfile:25,30 e `docker-compose.yml:19` passam `VITE_MEDIAMTX_URL`, que nenhum código lê (`useMediaMTX.ts:75-77` usa outras três). O redis não tem consumidor.
- **Escopo, fazer:**
  1. docker:run vira 3000:8080, prod vira 80:8080 e o healthcheck vai para http://127.0.0.1:8080/health; remover docker:push, que não tem registry.
  2. No dev, trocar build por image node:22-alpine com npm ci no comando, nos 3 serviços.
  3. Trocar `VITE_MEDIAMTX_URL` por `VITE_MEDIAMTX_HLS_URL`, `_WEBRTC_URL` e `_RTSP_URL` no Dockerfile e no compose, e fazer `check-env-contract.mjs` acusar `VITE_MEDIAMTX_*` fora do contrato.
  4. Remover o serviço redis, o volume redis-data e o bloco nginx-proxy comentado.
- **Escopo, NÃO fazer:** Não mexer no serviço mediamtx, nas portas de vídeo nem no usuário do contêiner.
- **Arquivos/objetos:** `package.json`, `docker-compose.yml`, `docker-compose.prod.yml`, `docker-compose.dev.yml`, `docs/agentes/deploy-infra.md`, Dockerfile, `scripts/check-env-contract.mjs`, `scripts/simulate-env-contract-scenarios.mjs`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D02 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `npm run docker:build` e `docker run -d -p 3000:8080 visao`; `curl -s -o /dev/null -w "%{http_code}" localhost:3000/health` → 200
  - [ ] `docker compose -f docker-compose.dev.yml config` → exit 0 e sem "target: development"
  - [ ] `grep -rnE "VITE_MEDIAMTX_URL|redis" Dockerfile docker-compose*.yml` → 0 linhas
  - [ ] `npm run check:env-contract` → OK
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-309, N-310, N-031 → resolvido (E126)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; produção é Vercel e não usa esses arquivos.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E127 — Gravar um único endereço oficial nos arquivos públicos e nas sondas

- **Rastreio:** N-326
- **Onda / ordem:** Onda 5 · depois de E006 · paralelizável com E125, E126, E128, E129
- **Objetivo de negócio:** Contato de segurança, documentação da API e monitoramento apontam para o site que existe.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D06 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** O commit a6cbe7f92 (25/12) trocou o alvo Lovable por visao-v2-kappa.vercel.app em `public/.well-known/security.txt:4-6`, `public/openapi.yaml:10`, `observability/blackbox/prometheus-scrape.yml:15,34,53`, `visao-slo.recording.yml` e no runbook regional. O projeto está no time promo-brindes-2027; ⚠ confirmar se kappa ainda responde por ele.
- **Escopo, fazer:**
  1. Pegar o endereço oficial registrado na etapa E006.
  2. Se for kappa, fechar a etapa com a evidência do curl; se não, trocar nos arquivos listados.
  3. Conferir que o endereço está em `supabase/functions/_shared/cors.ts`; se faltar, incluir e republicar as edges que importam o arquivo.
- **Escopo, NÃO fazer:** Não remover hosts antigos do CORS antes de o novo responder em produção.
- **Arquivos/objetos:** `public/.well-known/security.txt`, `public/openapi.yaml`, `observability/blackbox/prometheus-scrape.yml`, `observability/prometheus/visao-slo.recording.yml`, `docs/runbooks/VisaoBlackboxRegionalDivergence.md`, `supabase/functions/_shared/cors.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D06 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `grep -rhoE "visao-v2-[a-z0-9-]+\.vercel\.app" public observability docs/runbooks | sort -u` → 1 endereço, o oficial
  - [ ] `npm run check:csp` → exit 0
  - [ ] `curl -s https://<oficial>/.well-known/security.txt` → linha Canonical com o próprio endereço
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: `security.txt` publicado traz Canonical igual ao endereço aberto no navegador
  - [ ] Inventário atualizado: N-326 → resolvido (E127)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; se republicou edge, republicar a versão anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E128 — Remover a trava de deploy por SLO que nunca mede nada

- **Rastreio:** N-359
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E122, E124, E126, E127
- **Objetivo de negócio:** Ninguém confia numa trava de publicação que fica verde em qualquer situação.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D01 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `deploy-freeze-check.yml` roda em toda PR e push. Sem `PROMETHEUS_URL` (não está entre os 10 secrets), `scripts/ci/check-deploy-freeze.mjs:37-44` sai 0 antes de consultar. Não é check obrigatório, e quem publica é a Vercel, que não espera por ele.
- **Escopo, fazer:**
  1. Apagar `deploy-freeze-check.yml` e `scripts/ci/check-deploy-freeze.mjs`, com o registro em `scripts/automation.config.json` e `docs/AUTOMACAO_LOCAL.md`.
  2. No topo do runbook `VisaoDeployFreezeActive.md` e de `observability/README.md`, escrever que o stack Prometheus não está em operação e desde quando.
  3. Tirar a linha de deploy-freeze da tabela de `docs/agentes/github-ci.md`.
- **Escopo, NÃO fazer:** Não apagar regras e dashboards de observability/: ficam como ponto de partida se o dono hospedar o stack.
- **Arquivos/objetos:** `.github/workflows/deploy-freeze-check.yml`, `scripts/ci/check-deploy-freeze.mjs`, `scripts/automation.config.json`, `docs/runbooks/VisaoDeployFreezeActive.md`, `observability/README.md`, `docs/agentes/github-ci.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D01 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `ls .github/workflows/deploy-freeze-check.yml` → não existe
  - [ ] `node scripts/automation.mjs doctor --static` → "ok":true e "issues":[]
  - [ ] grep -c "não está em operação" `observability/README.md` → 1 ou mais
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-359 → resolvido (E128)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR devolve o workflow e o script.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E129 — Alinhar job, rotas e links dos alertas do Prometheus

- **Rastreio:** N-323, N-324, N-325
- **Onda / ordem:** Onda 5 · depois de E128 · paralelizável com E125, E126, E127, E130
- **Objetivo de negócio:** Quem subir o monitoramento não recebe alerta falso no primeiro minuto nem link quebrado.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D01 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `observability/README.md` manda criar o job visao-tiering, mas `visao-tiering.rules.yml:76,87` exige visao-metrics. `visao-routing.yml` tem sub-rotas team=storage, team=backend e severity=info sem emissor. 14 links vão para github.com/visao ou docs.internal, mais 2 no dashboard. O README nega o label region, que `prometheus-scrape.yml:17` emite.
- **Escopo, fazer:**
  1. No README, trocar o job para visao-metrics, listar os 4 arquivos de regra e corrigir a frase sobre region.
  2. Remover as rotas team=storage, team=backend e severity=info e os 2 receivers sem uso.
  3. Trocar todos os links por https:`//github.com/adm01-debug/Visao_V2/blob/main/docs/runbooks/<arquivo>.md`.
  4. Padronizar a chave em `runbook_url` nas regras de tiering e validar com promtool e amtool em container.
- **Escopo, NÃO fazer:** Não criar regra nova nem mudar limite de alerta.
- **Arquivos/objetos:** `observability/README.md`, `observability/alertmanager/visao-routing.yml`, `observability/prometheus/visao-tiering.rules.yml`, `observability/prometheus/visao-slo.rules.yml`, `observability/prometheus/visao-deploy-freeze.recording.yml`, `observability/grafana/visao-slo-dashboard.json`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D01 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `grep -rnE "github.com/visao|docs.internal" observability` → 0 linhas
  - [ ] promtool check rules `observability/prometheus/*.yml` → SUCCESS em todos
  - [ ] amtool check-config `observability/alertmanager/visao-routing.yml` → SUCCESS
  - [ ] cada `runbook_url` aponta para arquivo existente em docs/runbooks → 0 ausentes
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-323, N-324, N-325 → resolvido (E129)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; nada disso está em execução.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E130 — Exigir lint, auditoria e suíte completa para mergear na main

- **Rastreio:** N-350, N-352, N-353
- **Onda / ordem:** Onda 5 · depois de E045, E117 · paralelizável com E124, E126, E127, E129
- **Objetivo de negócio:** Nenhuma mudança com teste de tela, lint ou dependência quebrada chega à produção.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D15 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** Medido em 25/12: a main exige só "Unit (ubuntu-latest)" e "Guardrails de banco (SECURITY DEFINER + RLS)", com strict false e regra valendo para admin. O job "Suíte completa aprovada" de `pr-test-suite.yml` já reúne tipos, testes, E2E e banco, mas não é exigido: E2E vermelho não impede o merge.
- **Escopo, fazer:**
  1. Conferir na aba de checks que os 3 nomes aparecem em toda PR, inclusive do Dependabot, nas últimas 10.
  2. Com o aval do dono, incluir "Suíte completa aprovada", "ESLint (`--max-warnings=0`)" e "Auditoria de dependências (high+)".
  3. Manter os 2 atuais, strict false e `enforce_admins`.
  4. Registrar a lista nova, com data, em `docs/agentes/github-ci.md` seção 2.
- **Escopo, NÃO fazer:** Não exigir check com filtro de caminho nem revisão humana: travaria PR para sempre.
- **Arquivos/objetos:** `docs/agentes/github-ci.md`, Configuração do GitHub: Branch protection da main ⚠ confirmar
- **Checklist de conclusão:**
  - [ ] Resposta de D15 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `gh api repos/adm01-debug/Visao_V2/branches/main/protection/required_status_checks --jq ".contexts|length"` → 5
  - [ ] PR de teste com E2E quebrado → botão de merge bloqueado
  - [ ] PR do Dependabot aberta → os 5 checks reportam resultado
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-350, N-352, N-353 → resolvido (E130)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Voltar a lista de contexts aos 2 nomes atuais pela mesma API.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E131 — Verificar a onda 5 no sistema em produção

- **Rastreio:** IDs das etapas E089 a E130 (53 itens, ver a matriz)
- **Onda / ordem:** Onda 5 · depois de E089 a E130 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Mudança passa a ser testada e publicada de um jeito que dá para confiar.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a onda 5. O texto "Em produção" de cada etapa é o que precisa ser visto funcionando, junto, na mesma versão do site.
- **Escopo, fazer:**
  1. Confirmar que a publicação de produção contém o merge de todas as etapas concluídas da onda (sha da Vercel e versão das edges).
  2. Repetir o item "Em produção" de: E089, E091, E095, E096, E098, E100, E101, E102, E103, E106, E116, E119, E121, E123, E127.
  3. Para cada falha, reabrir a etapa de origem com a evidência; etapa sem decisão do dono fica ⛔ com o número da decisão.
- **Escopo, NÃO fazer:** Não corrigir nada aqui e não gravar dado de teste em produção além do que cada etapa já autoriza.
- **Arquivos/objetos:** `docs/plano-execucao-2026-12-25/plano_200_etapas.csv`
- **Checklist de conclusão:**
  - [ ] Tabela com 15 linhas (uma por etapa da lista) → cada uma com "ok" e evidência, ou ⛔ e motivo
  - [ ] `gh run list --branch main --limit 5` → 0 falhas nos dois checks obrigatórios
  - [ ] Coluna status do CSV preenchida para todas as etapas da onda → 0 vazias
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Não há o que desfazer: só leitura.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
