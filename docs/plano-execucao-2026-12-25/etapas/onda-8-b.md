# Onda 8: Desempenho, limpeza e documentos (parte 2 de 2)

### E180 — Reduzir os guias de publicação e instalação ao caminho real

- **Rastreio:** N-303, N-305, N-314, OBS-E-02, OBS-E-05
- **Onda / ordem:** Onda 8 · depois de E086, E126 · paralelizável com E177, E179, E181, E183
- **Objetivo de negócio:** Um dev novo instala e entende a publicação lendo um guia só, sem domínio nem comando falso.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Seis guias se contradizem: `DEPLOYMENT.md` (raiz), `docs/DEPLOYMENT.md`, `DEPLOY.md`, `DEPLOY_ADVANCED.md`, `DEPLOY_GUIDE.md` e `DOCKER.md`. Prometem staging.visao.app, volumes em /app, deploy por tag e Node 18+ (o real é 22). `README.md:160`, `CONTRIBUTING.md:65,80`, `INSTALLATION.md:5,14` e `GETTING_STARTED.md:21` usam Node ou repositório antigos.
- **Escopo, fazer:**
  1. Deixar `docs/DEPLOYMENT.md` como guia único: merge na main publica pela Vercel, previews por PR, e como voltar versão pelo painel ou vercel rollback.
  2. Trocar `DEPLOYMENT.md` (raiz), `DEPLOY.md` e `DEPLOY_ADVANCED.md` por um link para o guia único.
  3. Em `DOCKER.md`, manter só o que os compose fazem; apagar a tabela de volumes e a seção de registry.
  4. Trocar Node 18+/20+ por 22 e vis-o por `Visao_V2` nos guias vivos.
- **Escopo, NÃO fazer:** Não editar relatórios e planos históricos que citam vis-o; não descrever ambiente de staging.
- **Arquivos/objetos:** `docs/DEPLOYMENT.md`, `DEPLOYMENT.md`, `docs/DEPLOY.md`, `docs/DEPLOY_ADVANCED.md`, `docs/DEPLOY_GUIDE.md`, `docs/DOCKER.md`, `docs/DOCKER_GUIDE.md`, `README.md`, `CONTRIBUTING.md`, `docs/INSTALLATION.md`, `docs/DEVELOPMENT.md`, `docs/GETTING_STARTED.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -rnE "visao\.app|staging\." DEPLOYMENT.md docs/DEPLOY*.md docs/DOCKER*.md` → 0 linhas
  - [ ] `grep -rnE "Node(\.js)? ?(18|20)" README.md CONTRIBUTING.md docs/INSTALLATION.md docs/DEVELOPMENT.md docs/DEPLOY*.md` → 0 linhas
  - [ ] `grep -n "vercel rollback" docs/DEPLOYMENT.md` → 1 ou mais linhas
  - [ ] `grep -rn "adm01-debug/vis-o" README.md CONTRIBUTING.md docs/INSTALLATION.md docs/GETTING_STARTED.md docs/DEPLOYMENT.md` → 0 linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-305, N-314, OBS-E-02, OBS-E-05 → resolvido (E180)
  - [ ] Inventário atualizado: N-303 → parcial, fecha em E181
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR de documentação.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E181 — Reescrever o guia de CI com checks, segredos e avisos reais

- **Rastreio:** N-303, N-342, N-345, N-348, N-349, N-357, N-360, N-361
- **Onda / ordem:** Onda 8 · depois de E114, E116, E117, E130 · paralelizável com E179, E180, E182, E183
- **Objetivo de negócio:** Quem abre PR sabe o que trava o merge e quais segredos existem.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `docs/CI-CD.md` descreve `e2e.yml` com Cypress, YAML de deploy inexistente, 6 secrets errados, domínios visao.app, Slack e pre-push com 4 gates. `docs/ENVIRONMENT_SETUP.md:70-87` repete secrets errados e cita env:check e db:test. `.github/README.md` fala em 34 workflows e template Documentation.
- **Escopo, fazer:**
  1. Reescrever `CI-CD.md` em tabelas: workflows que travam, os que só avisam, checks obrigatórios, os 10 secrets pelo nome e issue ci-failure como aviso.
  2. Em `ENVIRONMENT_SETUP.md`, usar check:env-contract e apagar db:test e a lista de secrets, com link para `CI-CD.md`.
  3. Corrigir `docs/CONTRIBUTING.md` seção 6 (revisão não é exigida) e `.github/README.md` (lista real, 2 templates de issue).
  4. Em `DEPENDENCY_AUDIT.md`, dizer que `knip.yml` roda só como aviso.
- **Escopo, NÃO fazer:** Não escrever valor de secret nem prefixo de chave: só nomes.
- **Arquivos/objetos:** `docs/CI-CD.md`, `docs/ENVIRONMENT_SETUP.md`, `docs/CONTRIBUTING.md`, `.github/README.md`, `docs/DEPENDENCY_AUDIT.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -nE "Slack|visao\.app|CODECOV|VERCEL_ORG_ID|e2e\.yml" docs/CI-CD.md` → 0 linhas
  - [ ] `grep -nE "env:check|db:test" docs/ENVIRONMENT_SETUP.md` → 0 linhas
  - [ ] todo arquivo `.yml` citado em `docs/CI-CD.md` existe em .github/workflows → 0 ausentes
  - [ ] `grep -c "Documentation" .github/README.md` → 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-303, N-342, N-345, N-348, N-349, N-357, N-360, N-361 → resolvido (E181)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR de documentação.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E182 — Remover o Cypress, que nunca roda e aponta para porta e login errados

- **Rastreio:** N-391, N-381
- **Onda / ordem:** Onda 8 · depois de E167, E168 · paralelizável com E179, E181, E184, E185
- **Objetivo de negócio:** Um só E2E de verdade, instalação mais leve e fim da falsa impressão de 21 testes.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** 21 specs em `cypress/e2e` sem nenhum workflow que as chame. `cypress.config.ts:5` usa a porta 5173 e o Vite serve na 8080; `support/commands.ts:11` visita `/login`, que é só redirecionamento, e procura `data-testid` que não existe. `package.json` ainda liga `test:e2e`, `e2e`, `e2e:ci` e `e2e:headed` ao Cypress. O E2E real é o Playwright.
- **Escopo, fazer:**
  1. Apagar `cypress/`, `cypress.config.ts` e a dependência `cypress`, regenerando `package-lock.json` e `bun.lock`.
  2. Apontar `test:e2e` para `playwright test` e remover `e2e`, `e2e:ci`, `e2e:headed` e `cypress*`.
  3. Tirar o Cypress de `knip.json`, `.github/labeler.yml`, `.github/dependabot.yml`, `docs/DEVELOPMENT.md` e `docs/TESTING_GUIDE.md`.
- **Escopo, NÃO fazer:** Não criar as fixtures nem a cobertura do Cypress (N-381) e não mexer nos workflows do Playwright.
- **Arquivos/objetos:** `cypress.config.ts`, `cypress/support/commands.ts`, `package.json`, `package-lock.json`, `bun.lock`, `knip.json`, `.github/labeler.yml`, `.github/dependabot.yml`, `docs/DEVELOPMENT.md`, `docs/TESTING_GUIDE.md`
- **Checklist de conclusão:**
  - [x] 🔄 Evidência reconfirmada na `main` do dia sobre `29c5c733c`: 26 arquivos do Cypress versionados e nenhum workflow chamando
  - [x] `git ls-files | grep -ci cypress` → 0
  - [x] `node scripts/check-lockfile-parity.mjs` → `✓ Lockfile parity OK — 117 dependências verificadas` (os 10 desvios pré-existentes sumiram na regeração do `bun.lock`)
  - [x] `npm run test:e2e -- --list` → `Total: 2610 tests in 29 files` de `tests/e2e`
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: `/auth` e `/dashboard` abrem → 0 erro novo no console
  - [x] Inventário atualizado: N-391, N-381 → resolvido (E182)
    - **Não houve perda de cobertura**: os 21 specs do Cypress procuravam 30 `data-testid` que **não existem em `src/`** (nenhum dos 8 amostrados existe) — nunca passaram. As mesmas rotas já são cobertas pelo Playwright (`/alerts` 12×, `/cameras` 12×, `/zones` 8×, `/recordings` 8×, `/settings` 10×, `/people` 9×, `/face-recognition` 3×, `/reports` 1×, `/analytics` 14×, `/dashboard` 25×).
    - `npm run lint:ci` → exit 0; `npm run type-check:strict` → exit 0
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; pasta e dependência voltam do histórico.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E183 — Corrigir os guias de teste que mandam usar metas, ferramentas e comandos inexistentes

- **Rastreio:** N-385, N-388, N-389, N-390
- **Onda / ordem:** Onda 8 · depois de E112, E182 · paralelizável com E180, E181, E184, E185
- **Objetivo de negócio:** Quem for testar segue um guia que funciona na primeira tentativa.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `docs/TESTING.md:57-60` promete 80/75/80/80% de cobertura. `TESTING_GUIDE.md:94` ensina `rest` do `msw`, que não é usado e não tem mais essa função. `VISUAL_BASELINE_CONVENTION.md:87` cita `UPDATE_VISUAL_BASELINES=1`, que nada lê. `runbooks/camera-load-test.md:100` manda rodar `cleanup_expired_preview_sessions()`, ausente das migrations, e lista melhorias nunca feitas.
- **Escopo, fazer:**
  1. Em `TESTING.md` e `TESTING_GUIDE.md`, descrever a trava real (`coverage-baseline.json` com pisos), Vitest, Playwright, Deno e `tests/rls`.
  2. Remover a seção de `msw` e o "modo automático" das imagens de referência.
  3. No runbook de carga, trocar a função inexistente pela limpeza que existe (conferir nas migrations de `preview_sessions`) e apagar "Próximas iterações".
- **Escopo, NÃO fazer:** Não criar a função no banco, a tabela `load_test_runs`, `--profile-db` nem o cenário `chaos`.
- **Arquivos/objetos:** `docs/TESTING.md`, `docs/TESTING_GUIDE.md`, `docs/VISUAL_BASELINE_CONVENTION.md`, `docs/runbooks/camera-load-test.md`
- **Checklist de conclusão:**
  - [ ] `grep -rnE "UPDATE_VISUAL_BASELINES|load_test_runs|cleanup_expired_preview_sessions" docs --include=*.md --exclude-dir=estado` → 0 linhas
  - [ ] `grep -n "msw" docs/TESTING_GUIDE.md` → 0 linhas
  - [ ] Cada `npm run X` citado nos 4 arquivos existe em `package.json`
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-385, N-388, N-389, N-390 → resolvido (E183)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E184 — Regerar o inventário das edges e achar por que a rotina semanal parou

- **Rastreio:** DIV-04
- **Onda / ordem:** Onda 8 · depois de E005 · paralelizável com E182, E183, E185, E186
- **Objetivo de negócio:** O mapa das funções do servidor mostra as 90 que existem, e não as 74 de novembro.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `inventario/estado/edges.json` é de 25/11: 74 edges, ainda com migrate-helper. Rodando o gerador num clone da main de hoje saem 90, 17 sem chamador no repo. `inventario-estado-semanal.yml` roda toda segunda e abre PR em automation/inventario-estado, mas `edges.json` não muda na main desde 28/11 (PR #226). Motivo: ⚠ confirmar nas execuções.
- **Escopo, fazer:**
  1. Rode npm run inventario e npm run inventario:test e confira o diff (só gerado).
  2. Leia as últimas 4 execuções do workflow e a branch automation/inventario-estado; escreva a causa na PR.
  3. Se a causa for erro de script, corrija aqui; se for workflow, permissão ou segredo, descreva e chame o dono.
- **Escopo, NÃO fazer:** Não editar os JSON à mão e não apagar edge só porque aparece sem chamador (cron, webhook e agente contam).
- **Arquivos/objetos:** `inventario/estado/edges.json`, `inventario/estado/rotas.json`, `scripts/inventario/gerar-repo.mjs`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `node -p "require('./inventario/estado/edges.json').total"` → igual ao número de pastas com `index.ts` em supabase/functions
  - [ ] `grep -c migrate-helper inventario/estado/edges.json` → 0
  - [ ] `npm run inventario:rotas:check` → sai 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: DIV-04 → resolvido (E184)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E185 — Separar a tabela de rotas do `App.tsx` por área

- **Rastreio:** N-264
- **Onda / ordem:** Onda 8 · depois de E005 · paralelizável com E182, E183, E184, E188
- **Objetivo de negócio:** Mudar o acesso de uma tela deixa de exigir mexer num arquivo de 55 KB que todos editam.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D03 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `src/App.tsx` tem 55.895 bytes, com provedores, 76 importações lazy e cerca de 90 rotas no mesmo arquivo. Scripts leem as rotas direto dele: `scripts/inventario/gerar-rotas.mjs:223`, `scripts/check-mobile-nav.mjs:301` e `scripts/check-maintenance-console.mjs:150`. Não existe pasta src/routes.
- **Escopo, fazer:**
  1. Antes, salvar a saída de npm run inventario:rotas para comparar.
  2. Mover as rotas para src/routes/ em 4 arquivos (públicas, operação, análise, administração), mantendo caminho, papel mínimo e título.
  3. Ensinar os 3 scripts a ler `App.tsx` e src/routes.
  4. Comparar o inventário antes e depois: mesmas rotas, mesmos papéis.
- **Escopo, NÃO fazer:** Não renomear rota, não mudar minRole e não trocar de biblioteca. Nenhuma tela muda.
- **Arquivos/objetos:** `src/App.tsx`, `src/routes/publicas.tsx` (novo), `src/routes/operacao.tsx` (novo), `src/routes/analise.tsx` (novo), `src/routes/administracao.tsx` (novo), `scripts/inventario/gerar-rotas.mjs`, `scripts/check-mobile-nav.mjs`, `scripts/check-maintenance-console.mjs`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D03 registrada em `decisoes.md`
  - [ ] `git diff de inventario/estado/rotas.json` → sem mudança em caminho, sessão ou papel
  - [ ] `wc -c src/App.tsx` → menos de 20000
  - [ ] `npm run check:mobile-nav` → sai com código 0
  - [ ] `npx playwright test smoke-pages.spec.ts` → 0 falhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: /dashboard, /users e /precos abrem; um usuário sem papel de admin em /users cai em /acesso-negado
  - [ ] Inventário atualizado: N-264 → parcial, fecha em E187
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E186 — Dividir o cadastro de câmera (73 KB) por passo, com teste antes

- **Rastreio:** N-264
- **Onda / ordem:** Onda 8 · depois de E185 · paralelizável com E183, E184, E187, E188
- **Objetivo de negócio:** Corrigir o cadastro de câmera deixa de arriscar os outros passos da mesma janela.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** D03 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `src/components/cameras/AddCameraDialog.tsx` tem 73.639 bytes num só componente: modelos por marca (311-405), teste de conexão (428-531), descoberta automática (561-747), sondagem de portas (747) e PTZ (826). Não há teste do arquivo. O PLANO-150 cita o mesmo arquivo em várias etapas.
- **Escopo, fazer:**
  1. Escrever antes 5 testes do que existe: aplicar modelo, testar conexão, descobrir, sondar portas e salvar pelo cofre.
  2. Extrair um hook por operação: useCameraConnectionTest, useCameraAutoDiscover e useCameraPtzDiscover.
  3. Extrair um componente por bloco de formulário, mantendo o mesmo useForm.
  4. Rodar os 5 testes sem alterá-los.
- **Escopo, NÃO fazer:** Não mudar campo, texto, ordem dos passos nem chamadas às funções. Credencial continua só pelo cofre.
- **Arquivos/objetos:** `src/components/cameras/AddCameraDialog.tsx`, `src/components/cameras/addCameraSchema.ts`, `src/components/cameras/add-camera/*` (novos), `src/components/cameras/__tests__/AddCameraDialog.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D03 registrada em `decisoes.md`
  - [ ] `npx vitest run src/components/cameras/__tests__/AddCameraDialog.test.tsx` → 0 falhas antes e depois
  - [ ] `wc -c src/components/cameras/AddCameraDialog.tsx` → menos de 25000
  - [ ] `npm run check:no-plain-rtsp` → sai com código 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /cameras?novo=1, os passos abrem na mesma ordem e o teste de conexão responde
  - [ ] Inventário atualizado: N-264 → parcial, fecha em E187
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E187 — Dividir a página do NVR (58 KB) em lista, mosaico e downloads

- **Rastreio:** N-264
- **Onda / ordem:** Onda 8 · depois de E185 · paralelizável com E184, E186, E188, E189
- **Objetivo de negócio:** Mexer no download de gravações do NVR não arrisca a tela de canais ao vivo.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** D03 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `src/pages/NvrDetailPage.tsx` tem 58.641 bytes e um único componente da linha 96 ao fim, com abas lista (816) e mosaico (912). docs/estado/16 a aponta como a maior página sem teste próprio (1.397 linhas). O PLANO-150 cita o arquivo mais de 20 vezes.
- **Escopo, fazer:**
  1. Escrever antes 4 testes do que existe: carregar canais, alternar lista e mosaico, abrir canal e pedir download.
  2. Extrair consultas e ações para um hook useNvrDetail.
  3. Extrair NvrChannelList, NvrMosaic e o bloco de downloads para src/components/nvr-detail.
  4. Rodar os 4 testes sem alterá-los.
- **Escopo, NÃO fazer:** Não mudar consultas, textos nem visual. Só começar quando as PRs do PLANO-150 neste arquivo estiverem fechadas.
- **Arquivos/objetos:** `src/pages/NvrDetailPage.tsx`, `src/hooks/useNvrDetail.ts` (novo), `src/components/nvr-detail/*` (novos), `src/pages/__tests__/NvrDetailPage.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Resposta de D03 registrada em `decisoes.md`
  - [ ] `npx vitest run src/pages/__tests__/NvrDetailPage.test.tsx` → 0 falhas antes e depois
  - [ ] `wc -c src/pages/NvrDetailPage.tsx` → menos de 20000
  - [ ] `npm run type-check:strict` → sai com código 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: /nvrs/`<id>` abre, alterna lista e mosaico, e "Abrir canal" leva à câmera
  - [ ] Inventário atualizado: N-264 → resolvido (E187)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E188 — Juntar os guias de segurança em um só, fiel ao código, com contato e calendário reais

- **Rastreio:** N-132, N-155, N-147, N-127, N-150, N-153, N-169, N-137
- **Onda / ordem:** Onda 8 · depois de E041 · paralelizável com E185, E186, E187, E189
- **Objetivo de negócio:** Quem consulta a segurança do produto lê o que existe, e não promessas.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D27 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `SECURITY.md` (docs), `SECURITY_GUIDE.md` e `SECURITY_BEST_PRACTICES.md` citam arquivos e regras que não existem; `AUTHENTICATION.md` anuncia login GitHub. O `SECURITY.md` da raiz pede e-mail a um domínio antigo e traz chave PGP que é um marcador; `security.txt` aponta outro endereço. O calendário tem datas vencidas. `src/lib/sanitization.ts` tem 0 importadores.
- **Escopo, fazer:**
  1. Reescrever `docs/SECURITY.md` só com itens que tenham arquivo:linha e trocar os outros dois guias por um link para ele.
  2. `AUTHENTICATION.md`: tirar GitHub, usar `user_roles` com `has_role` e o valor de sessão medido.
  3. Usar o e-mail decidido em `SECURITY.md` (raiz) e `security.txt`, remover a chave PGP e apontar Policy para o `SECURITY.md` do repositório.
  4. Reescrever o calendário com comandos reais (npm audit, db:check:all, avisos do Supabase, ZAP passivo no próprio site) e uma tabela de execuções com data e contagem.
  5. Apagar `src/lib/sanitization.ts` e corrigir os READMEs de src/lib e src/providers.
- **Escopo, NÃO fazer:** Não descrever lacunas abertas nem achados de varredura no repositório; não apagar outros módulos de src/lib.
- **Arquivos/objetos:** `docs/SECURITY.md`, `docs/SECURITY_GUIDE.md`, `docs/SECURITY_BEST_PRACTICES.md`, `docs/AUTHENTICATION.md`, `src/lib/sanitization.ts`, `src/lib/README.md`, `src/providers/README.md`, `SECURITY.md`, `public/.well-known/security.txt`, `docs/security/pgp-public-key.asc`, `docs/SECURITY_REVIEW_CALENDAR.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D27 registrada em `decisoes.md`
  - [ ] `grep -rnE "lib/(xss|validation|encryption|rateLimiter)\.ts" docs/SECURITY*.md` → 0 linhas
  - [ ] `grep -n "GitHub" docs/AUTHENTICATION.md` → 0 linhas
  - [ ] `grep -rniE "pgp|security@visao" SECURITY.md public/.well-known docs/SECURITY_REVIEW_CALENDAR.md` → 0 linhas
  - [ ] `ls src/lib/sanitization.ts` → não existe
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: GET `/.well-known/security.txt` no site de produção → 200 com o e-mail decidido
  - [ ] Inventário atualizado: N-132, N-155, N-147, N-127, N-150, N-153, N-169, N-137 → resolvido (E188)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E189 — Reescrever os guias de monitoramento com o que existe de verdade

- **Rastreio:** N-316, N-317, N-321, N-332
- **Onda / ordem:** Onda 8 · depois de E070 · paralelizável com E185, E186, E187, E188
- **Objetivo de negócio:** A equipe para de contar com alertas de Slack, Sentry e memória que nunca existiram.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D01 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `docs/MONITORING.md` lista /health/live, CPU, RAM e Datadog; `docs/MONITORING_GUIDE.md` diz "Alertas Configurados" para memória e CPU e retenção de 30 dias; `docs/SLO.md` cita Sentry e Better Stack. Nada disso existe no código. O real: edge health, `query_telemetry`, `web_vitals_events` e issue de CI.
- **Escopo, fazer:**
  1. Fundir os dois guias em `docs/MONITORING.md` com 4 fontes reais e o caminho de cada uma.
  2. Transformar `MONITORING_GUIDE.md` em um link de uma linha para o guia único.
  3. Em `SLO.md`, marcar cada meta como medida (com a consulta) ou não medida.
  4. Na checklist de `docs/DEPLOYMENT.md`, trocar logs centralizados e Sentry pelos painéis de log do Supabase e da Vercel; retenção: ⚠ confirmar no plano.
- **Escopo, NÃO fazer:** Não prometer ferramenta futura nem citar plano pago como se estivesse contratado.
- **Arquivos/objetos:** `docs/MONITORING.md`, `docs/MONITORING_GUIDE.md`, `docs/SLO.md`, `docs/DEPLOYMENT.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D01 registrada em `decisoes.md`
  - [ ] `grep -rniE "sentry|datadog|better stack|opentelemetry" docs/MONITORING.md docs/MONITORING_GUIDE.md docs/SLO.md` → 0 linhas
  - [ ] `grep -nE "/health/(live|ready)" docs/MONITORING*.md` → 0 linhas
  - [ ] `npx prettier --check docs/MONITORING.md docs/MONITORING_GUIDE.md docs/SLO.md docs/DEPLOYMENT.md` → exit 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-316, N-317, N-321, N-332 → resolvido (E189)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR de documentação.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E190 — Verificar a onda 8 no sistema em produção

- **Rastreio:** IDs das etapas E171 a E189 (62 itens, ver a matriz)
- **Onda / ordem:** Onda 8 · depois de E171 a E189 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O sistema fica mais leve e mais simples de manter.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a onda 8. O texto "Em produção" de cada etapa é o que precisa ser visto funcionando, junto, na mesma versão do site.
- **Escopo, fazer:**
  1. Confirmar que a publicação de produção contém o merge de todas as etapas concluídas da onda (sha da Vercel e versão das edges).
  2. Repetir o item "Em produção" de: E171, E172, E185, E186, E187, E188.
  3. Para cada falha, reabrir a etapa de origem com a evidência; etapa sem decisão do dono fica ⛔ com o número da decisão.
- **Escopo, NÃO fazer:** Não corrigir nada aqui e não gravar dado de teste em produção além do que cada etapa já autoriza.
- **Arquivos/objetos:** `docs/plano-execucao-2026-12-25/plano_200_etapas.csv`
- **Checklist de conclusão:**
  - [ ] Tabela com 6 linhas (uma por etapa da lista) → cada uma com "ok" e evidência, ou ⛔ e motivo
  - [ ] `gh run list --branch main --limit 5` → 0 falhas nos dois checks obrigatórios
  - [ ] Coluna status do CSV preenchida para todas as etapas da onda → 0 vazias
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Não há o que desfazer: só leitura.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
