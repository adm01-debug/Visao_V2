# Onda 5: Base: banco, publicação, testes (parte 3 de 4)

### E111 — Trocar por testes reais os que só conferem uma cópia do código dentro do próprio teste

- **Rastreio:** N-403, N-402
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E108, E109, E110, E113
- **Objetivo de negócio:** O número de testes verdes passa a significar que o sistema foi conferido.
- **Tipo:** teste · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Não importam nada do app: `src/test/hooks/hooks.test.ts` (194 linhas), `insightface/__tests__/cache.test.ts` e `ttl-policy.test.ts` (copiam `_shared/insightface-cache.ts`) e `camerasRoutes.test.tsx` (copia rotas do `App.tsx`). `vitest.setup.ts` na raiz não é usado: o config aponta para `src/test/setup.ts`.
- **Escopo, fazer:**
  1. Apagar `hooks.test.ts` e `vitest.setup.ts`.
  2. Mover cache e TTL para teste Deno que importa `cacheKey` e `NAMESPACE_TTL` reais, e apagar as duas cópias.
  3. Fazer `camerasRoutes.test.tsx` ler os caminhos de `src/App.tsx`, para falhar se a rota real mudar.
  4. Em `variant-props.test.tsx:121`, trocar `expect(true).toBe(true)` por `expectTypeOf` ou só a checagem de tipo.
- **Escopo, NÃO fazer:** Não recriar hooks nem sistema de feature flags; N-255 cuida disso.
- **Arquivos/objetos:** `src/test/hooks/hooks.test.ts`, `src/lib/insightface/__tests__/cache.test.ts`, `src/lib/insightface/__tests__/ttl-policy.test.ts`, `src/__tests__/routing/camerasRoutes.test.tsx`, `src/components/ui/__tests__/variant-props.test.tsx`, `vitest.setup.ts`, `supabase/functions/_shared/__tests__/insightfaceCache_test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/__tests__/routing src/components/ui` → todos passam
  - [ ] `deno test --allow-all supabase/functions/_shared/__tests__/insightfaceCache_test.ts` → todos passam
  - [ ] `grep -rn "expect(true).toBe(true)" src` → 0 linhas
  - [ ] Renomear `/cameras/:id` no `App.tsx` localmente → o teste de rotas reprova
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-402 → resolvido (E111)
  - [ ] Inventário atualizado: N-403 → parcial, fecha em E112
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR; só testes.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E112 — Atualizar a base de cobertura e fixar um piso que reprove queda

- **Rastreio:** N-385, N-403
- **Onda / ordem:** Onda 5 · depois de E111 · paralelizável com E109, E110, E113, E114
- **Objetivo de negócio:** Os testes escritos em dezembro não podem ser apagados sem o CI acusar.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `coverage-baseline.json` é de 26/07: 7,92% de instruções e 8,71% de linhas. Desde então entraram dezenas de testes (304 arquivos hoje), então a base velha aceita perder quase tudo o que foi ganho. `check-coverage-baseline.mjs` já entende `floors`, mas o arquivo não tem. `test:ci`, `coverage:ci` e `vitest-flaky-retry.mjs:46` usam `--passWithNoTests`.
- **Escopo, fazer:**
  1. Rodar `npm run coverage:ci` na `main` limpa e gravar a base real com `npm run coverage:baseline`.
  2. Acrescentar `floors` com o valor medido menos 1 ponto em cada métrica.
  3. Tirar `--passWithNoTests` de `test:ci`, `coverage:ci` e `scripts/vitest-flaky-retry.mjs`.
- **Escopo, NÃO fazer:** Não perseguir 80%, não escrever testes aqui e não mexer em workflow: o limite de 5 instáveis já derruba o job acima dele.
- **Arquivos/objetos:** `coverage-baseline.json`, `package.json`, `scripts/vitest-flaky-retry.mjs`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npm run coverage:check` → código 0
  - [ ] `node -e "console.log(Object.keys(require('./coverage-baseline.json').floors).length)"` → 4
  - [ ] `COVERAGE_TOLERANCE_PP=0 npm run coverage:check` após subir um piso para 99 → código 1
  - [ ] `grep -rn passWithNoTests package.json scripts/vitest-flaky-retry.mjs` → 0 linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-403 → resolvido (E112)
  - [ ] Inventário atualizado: N-385 → parcial, fecha em E183
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Restaurar o `coverage-baseline.json` anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E113 — Medir se o E2E está estável na main e abrir correção só para o que falhar

- **Rastreio:** N-405
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E110, E111, E112, E115
- **Objetivo de negócio:** Saber se o vermelho do E2E é defeito do sistema ou instabilidade, antes de depender dele.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A auditoria deixou o run `E2E Playwright` do commit `36b1dba` como `queued`, sem veredito. O workflow roda em PR e na `main` em 2 partes (`e2e-playwright.yml`). Nesta revisão não houve acesso aos runs do GitHub: ⚠ confirmar. `docs/agentes/github-ci.md` já registra que a conta E2E é compartilhada e que o login oscila com 522.
- **Escopo, fazer:**
  1. Listar os 20 últimos runs de `e2e-playwright.yml` na `main` e classificar cada falha: teste, ambiente ou defeito.
  2. Se 18 ou mais verdes: marcar N-405 como ✅ com os links e fechar.
  3. Se menos: registrar as specs que mais falham, com mensagem e link, e abrir uma tarefa por causa.
- **Escopo, NÃO fazer:** Não desligar spec, não subir número de tentativas e não reescrever a senha da conta E2E.
- **Arquivos/objetos:** `.github/workflows/e2e-playwright.yml`, `docs/estado/10-PLANEJADO-VS-IMPLEMENTADO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Tabela com 20 runs (número, data, conclusão, causa) na PR
  - [ ] Linha N-405 atualizada com a contagem e a data da medição
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-405 → resolvido (E113)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a edição do documento.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E114 — Apagar os workflows de qualidade que ficam verdes sem medir nada

- **Rastreio:** N-351, N-233
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E111, E112, E116, E117
- **Objetivo de negócio:** O verde do GitHub passa a significar algo, e cada merge gasta 8 builds a menos.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** accessibility, bundle-size, chromatic, e2e-coverage, feature-flags, performance, size e visual-regression têm corpo idêntico: install e build com || true e echo completed. `stress-test.yml` só builda e `docker-security.yml` só procura a palavra USER. `a11y-axe.yml` roda o axe sem login e com continue-on-error; a mesma spec já roda no `e2e-playwright.yml`. ⚠ confirmar que lá ela não é pulada.
- **Escopo, fazer:**
  1. Apagar os 8 arquivos idênticos (`chromatic.yml` pode já ter saído), `stress-test.yml` e `docker-security.yml`.
  2. Abrir a última execução do E2E Playwright na main: se as 5 rotas do axe rodaram, apagar `a11y-axe.yml`; se foram puladas, manter o arquivo e registrar a causa.
  3. Tirar os nomes de `.github/README.md`, `docs/AUTOMACAO_LOCAL.md` e `docs/agentes/github-ci.md`.
  4. Conferir na proteção da main que nenhum deles é check exigido.
- **Escopo, NÃO fazer:** Não tocar em `semantic-release.yml` nem `release.yml`: a PR 713, de outro agente, mexe neles.
- **Arquivos/objetos:** `.github/workflows/accessibility.yml`, `.github/workflows/bundle-size.yml`, `.github/workflows/chromatic.yml`, `.github/workflows/e2e-coverage.yml`, `.github/workflows/feature-flags.yml`, `.github/workflows/performance.yml`, `.github/workflows/size.yml`, `.github/workflows/visual-regression.yml`, `.github/workflows/stress-test.yml`, `.github/workflows/docker-security.yml`, `.github/README.md`, `docs/AUTOMACAO_LOCAL.md`, `.github/workflows/a11y-axe.yml`, `.github/workflows/e2e-playwright.yml`, `docs/agentes/github-ci.md`
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `ls .github/workflows | wc -l` → 9 a 11 a menos que antes
  - [ ] `node scripts/automation.mjs doctor --static` → "issues":[]
  - [ ] `gh api repos/adm01-debug/Visao_V2/branches/main/protection/required_status_checks` → contexts sem nenhum dos nomes apagados
  - [ ] Log do E2E Playwright com as 5 rotas do axe em status passed, ou `a11y-axe.yml` mantido com a causa anotada
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-233 → resolvido (E114)
  - [ ] Inventário atualizado: N-351 → parcial, fecha em E116
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR devolve os arquivos.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E115 — Decidir com medição quais suítes de tela passam a travar o merge

- **Rastreio:** N-352
- **Onda / ordem:** Onda 5 · depois de E114 · paralelizável com E111, E113, E116, E119
- **Objetivo de negócio:** Quebra de acessibilidade e de menu no celular deixa de passar em silêncio.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `a11y-axe.yml:29` e `ci.yml:113,119` (sobreposição e regressão visual do menu móvel) têm continue-on-error. mobile-nav-visual depende de imagens de referência, e não há pasta de snapshots em tests/e2e (ls deu vazio), então não compara nada. Os artefatos só sobem em if: failure().
- **Escopo, fazer:**
  1. Se E114 já apagou `a11y-axe.yml`, medir a spec do axe no `e2e-playwright.yml`.
  2. Ler o resultado real do passo nas últimas 10 execuções da main de cada suíte e anotar taxa de falha.
  3. Suíte com 10 de 10 verdes: tirar continue-on-error.
  4. Suíte que falha sempre pelo mesmo motivo: corrigir a causa se couber na etapa; se não, registrar issue com a causa e manter como aviso nomeado "(só avisa)".
  5. mobile-nav-visual sem referência: remover o passo e o script, ou versionar as referências geradas no runner Linux.
- **Escopo, NÃO fazer:** Não afrouxar asserção nem aumentar limiar para obter verde.
- **Arquivos/objetos:** `.github/workflows/a11y-axe.yml`, `.github/workflows/ci.yml`, `tests/e2e/a11y-axe-critical-routes.spec.ts`, `tests/e2e/mobile-nav-overlap.spec.ts`, `tests/e2e/mobile-nav-visual.spec.ts`, `package.json`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `grep -n "continue-on-error" .github/workflows/a11y-axe.yml .github/workflows/ci.yml` → só em passo cujo nome tem "(só avisa)"
  - [ ] descrição da PR traz tabela suíte × resultado das 10 execuções → 3 linhas
  - [ ] `gh pr checks <PR>` → axe e build com pass
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-352 → parcial, fecha em E130
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E116 — Apagar os workflows que fingem publicar, voltar versão ou aprovar PR

- **Rastreio:** N-307, N-339, N-351, OBS-E-02
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E114, E115, E117, E118
- **Objetivo de negócio:** Numa queda, ninguém clica em "Rollback" achando que voltou a versão.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `cd.yml` ignora falha de build; `deploy.yml` builda e escreve "Deploy completed" sem publicar; `rollback.yml` só escreve "Rolling back to"; preview, blue-green, canary-deploy, terraform e auto-merge só escrevem resumo. Quem publica é a integração da Vercel. `ci.yml` já roda tipos e build.
- **Escopo, fazer:**
  1. Apagar cd, deploy, rollback, preview, blue-green, canary-deploy, terraform e auto-merge.
  2. Atualizar `AGENTS.md` (seções Fluxo Git e Vercel) e `docs/agentes/deploy-infra.md` seção 1.
  3. Pôr em `docs/agentes/deploy-infra.md` o passo real: promover o deploy anterior na Vercel ou reverter a PR.
  4. Avaliar se `VERCEL_TOKEN` ainda tem uso; grep nos workflows deu 0, então pedir ao dono para revogar.
- **Escopo, NÃO fazer:** Não apagar o secret por conta própria nem criar outro workflow de publicação.
- **Arquivos/objetos:** `.github/workflows/cd.yml`, `.github/workflows/deploy.yml`, `.github/workflows/rollback.yml`, `.github/workflows/preview.yml`, `.github/workflows/blue-green.yml`, `.github/workflows/canary-deploy.yml`, `.github/workflows/terraform.yml`, `.github/workflows/auto-merge.yml`, `AGENTS.md`, `docs/agentes/deploy-infra.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `ls dos 8 arquivos` → nenhum existe
  - [ ] `grep -rln "Deploy completed\|Rolling back to" .github/workflows` → 0 arquivos
  - [ ] `node scripts/ci/check-agents-md-integrity.mjs` → exit 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: o merge desta PR gera deploy READY na Vercel, provando que a publicação não dependia dos workflows
  - [ ] Inventário atualizado: N-307, N-339, N-351 → resolvido (E116)
  - [ ] Inventário atualizado: OBS-E-02 → parcial, fecha em E180
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E117 — Religar o ESLint como trava única e apagar as cópias que não bloqueiam

- **Rastreio:** N-350
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E114, E116, E119, E120
- **Objetivo de negócio:** Erro de código que o lint já detecta volta a ser barrado antes de publicar.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `ci.yml:76-80` desligou o ESLint alegando TypeScript 7, mas o repo usa 6.0.3 e typescript-eslint 8.76 aceita até 6.0 (package-lock). `lint.yml:35`, `test.yml:29` e `pr-verify.yml:78` rodam com continue-on-error. O pre-commit já bloqueia com lint:ci, e o commit 16f7d2905 tinha zerado os erros. ⚠ confirmar a contagem atual.
- **Escopo, fazer:**
  1. Rodar npm ci `--ignore-scripts` && npm run lint:ci e guardar a contagem.
  2. Se der 0, tirar continue-on-error de `lint.yml`; se der mais, corrigir o que lint:fix resolve e o resto, até 0, antes de ligar.
  3. Remover o passo de lint de `test.yml` e `pr-verify.yml` e o bloco comentado de `ci.yml`.
  4. No pre-push, tirar o || echo; corrigir os comentários dos hooks e de `lint.yml`.
- **Escopo, NÃO fazer:** Não desligar regra nem usar eslint-disable em lote para zerar.
- **Arquivos/objetos:** `.github/workflows/lint.yml`, `.github/workflows/ci.yml`, `.github/workflows/test.yml`, `.github/workflows/pr-verify.yml`, `.husky/pre-push`, `.husky/pre-commit`, `eslint.config.js`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `npm run lint:ci` → exit 0
  - [ ] `grep -n "continue-on-error" .github/workflows/lint.yml .github/workflows/test.yml .github/workflows/pr-verify.yml` → 0 linhas
  - [ ] commit temporário com console.log em src → check "ESLint (`--max-warnings=0`)" falha; removido → passa
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-350 → parcial, fecha em E130
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E118 — Consertar três verificações locais que aprovam ou reprovam errado

- **Rastreio:** N-356, N-362
- **Onda / ordem:** Onda 5 · depois de E117 · paralelizável com E114, E116, E119, E120
- **Objetivo de negócio:** Verificação verde passa a ser verdadeira e a vermelha passa a indicar problema real.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** validate:fortress-shinobi reprova hoje com 13 falhas falsas: `simulate-mediamtxpath-scenarios.mjs:309,313` procura nomes entre aspas duplas e o arquivo usa aspas simples. check-page-content roda sem `--strict`, embora as 67 páginas passem nele. `validate-skeletons.mjs` trata falha do ESLint como "skipped".
- **Escopo, fazer:**
  1. No simulador, aceitar aspas simples ou duplas nas duas buscas.
  2. Em `package.json`, check:page-content passa a chamar o script com `--strict`.
  3. Em `validate-skeletons.mjs`, sair com erro se o ESLint falhar; pular só quando o pacote não existir.
  4. Rodar validate:fortress-shinobi e loadtest:cameras:dry e anotar o resultado na PR.
- **Escopo, NÃO fazer:** Não alterar `_shared/mediamtxPath.ts`: as proteções estão lá, o erro é do simulador.
- **Arquivos/objetos:** `scripts/simulate-mediamtxpath-scenarios.mjs`, `scripts/check-page-content.mjs`, `scripts/validate-skeletons.mjs`, `package.json`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npm run validate:fortress-shinobi` → exit 0
  - [ ] `npm run check:page-content` → exit 0 com "67/67" ou total atual
  - [ ] cor fixa proibida posta num arquivo de skeleton → npm run check:skeletons -- `--skip-build` sai diferente de 0; removida → 0
  - [ ] `npm run loadtest:cameras:dry` → exit 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-356, N-362 → resolvido (E118)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E119 — Publicar a versão atual da API pública e provar que as rotas novas respondem

- **Rastreio:** N-439
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E116, E117, E118, E120
- **Objetivo de negócio:** Integrador que segue a documentação para de receber erro em rota que já está pronta.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `public-api/index.ts` tem rotas de 07/12 a 12/12 (escrita de câmeras, zonas, pessoas, reconhecimento e chave `vsk_`), mas nenhum workflow publica edges e a auditoria registrou 403 ao tentar. `config.toml:124-126` pede `verify_jwt=false`; a versão no ar respondia 401 do gateway em `/v1/health`, sinal de versão antiga. ⚠ confirmar se já foi publicada depois.
- **Escopo, fazer:**
  1. Medir antes: `GET /functions/v1/public-api/v1/health` sem cabeçalho. Se 200 e `POST /v1/recognition/compare` sem chave der 401 em JSON da API, fechar como publicado.
  2. Senão, com a aprovação do dono, publicar pelo conector do Supabase do Visão ou `supabase functions deploy public-api --project-ref pmzxbffnbenkmzpnbehb`.
  3. Repetir as medições e anotar data e versão na linha N-439 da auditoria.
- **Escopo, NÃO fazer:** Não publicar outras funções, não gravar token em arquivo e não criar chave de integrador real para o teste.
- **Arquivos/objetos:** `supabase/functions/public-api/index.ts`, `supabase/config.toml`, `docs/estado/10-PLANEJADO-VS-IMPLEMENTADO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `GET .../public-api/v1/health` sem cabeçalho → 200 com `"status":"ok"`
  - [ ] `POST .../public-api/v1/recognition/compare` sem chave → 401 com corpo JSON da própria API
  - [ ] Lista de funções do projeto → `public-api` com data de atualização de hoje
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: `/v1/health` da API pública responde 200 sem login
  - [ ] Inventário atualizado: N-439 → resolvido (E119)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Publicar de novo o commit anterior da função.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E120 — Preparar a remoção das 108 tabelas mensais vazias

- **Rastreio:** N-277
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E117, E118, E119, E122
- **Objetivo de negócio:** O banco fica menor e as rotinas param de cuidar de algo que não existe.
- **Tipo:** banco · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D09 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** BANCO-ESTADO-REAL 2.1 mediu 108 tabelas `plate_detections_m*` e `recognition_logs_m*` sem ligação com a principal e com 0 linhas estimadas. O job diário foi desligado em 20261211240000, mas drain-default-partitions-daily e partition-backlog-sampler seguem agendados. As principais têm 100 e 250 linhas.
- **Escopo, fazer:**
  1. Medir com count(*) exato as linhas de cada tabela solta e quem as referencia.
  2. Escrever migration que apaga só as vazias e sem `pg_inherits`, com guarda que aborta se achar linha.
  3. Incluir o cancelamento dos 2 jobs e o ROLLBACK.
  4. Ajustar os 4 scripts `scripts/check-partition-*.mjs` para sair 0 quando não houver particionamento.
- **Escopo, NÃO fazer:** Não aplicar em produção, não tocar em `plate_detections` nem em `recognition_logs`.
- **Arquivos/objetos:** `supabase/migrations/<timestamp>_remove_particoes_soltas.sql` (nova), `scripts/check-partition-coverage.mjs`, `scripts/check-partition-drain.mjs`, `scripts/check-partition-quarantine.mjs`, `scripts/check-partition-backlog-trend.mjs`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D09 registrada em `decisoes.md`
  - [ ] `npm run check:migrations` → sai 0
  - [ ] No Postgres descartável com 1 linha numa tabela mensal → a migration aborta
  - [ ] Relatório de count(*) anexado à PR → 108 linhas de resultado
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-277 → parcial, fecha em E121
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Fechar a PR sem mesclar.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E121 — Remover em produção as tabelas mensais vazias

- **Rastreio:** N-277
- **Onda / ordem:** Onda 5 · depois de E108, E120 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Some a estrutura morta que confunde alertas e tipos do sistema.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D09 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** Apaga tabela em produção: exige decisão A na D09 e backup confirmado em E108. A migration vem pronta de E120.
- **Escopo, fazer:**
  1. Repetir o count(*) no dia; se alguma tiver linha, parar.
  2. Com aprovação, mesclar e aplicar em transação.
  3. Conferir as contagens de `plate_detections` e `recognition_logs` antes e depois.
  4. Registrar em BANCO-ESTADO-REAL seção 2.
- **Escopo, NÃO fazer:** Não usar CASCADE e não apagar tabela com qualquer linha.
- **Arquivos/objetos:** `docs/estado/BANCO-ESTADO-REAL.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D09 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Estado anterior registrado (definição atual ou contagem de linhas) antes de aplicar
  - [ ] `select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relname ~ '_m20[0-9]{2}_[0-9]{2}$'` → 0
  - [ ] `select count(*) from cron.job where jobname in ('drain-default-partitions-daily','partition-backlog-sampler')` → 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: Página de placas e de reconhecimento abrem com o mesmo número de registros
  - [ ] Inventário atualizado: N-277 → resolvido (E121)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Recriar as tabelas vazias pelo bloco ROLLBACK da migration.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
