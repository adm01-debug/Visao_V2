# Onda 5: Base: banco, publicação, testes (parte 1 de 4)

Mudança passa a ser testada e publicada de um jeito que dá para confiar. Etapas E089 a E131. Só começa com a onda 4 fechada; etapa ⛔ por decisão não segura as outras.

Leia antes as regras globais em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md). Etapa sem dependência própria na lista só espera a onda anterior.

```mermaid
flowchart LR
  E091 --> E092
  E093 --> E094
  E094 --> E095
  E095 --> E096
  E098 --> E103
  E102 --> E103
  E104 --> E105
  E105 --> E106
  E108 --> E109
  E111 --> E112
  E114 --> E115
  E117 --> E118
  E108 --> E121
  E120 --> E121
  E003 --> E123
  E013 --> E123
  E104 --> E124
  E099 --> E125
  E124 --> E125
  E086 --> E126
  E006 --> E127
  E128 --> E129
  E045 --> E130
  E117 --> E130
  E092 --> E131
  E096 --> E131
  E103 --> E131
  E106 --> E131
  E109 --> E131
  E112 --> E131
  E115 --> E131
  E118 --> E131
  E121 --> E131
  E123 --> E131
  E125 --> E131
  E126 --> E131
  E127 --> E131
  E129 --> E131
  E130 --> E131
  livres["Sem dependência entre si: E089, E090, E097, E100, E101, E107, E110, E113, E116, E119, E122"] --> E131
```

### E089 — Gerar os tipos a partir da produção e tirar os contornos "as any" do código

- **Rastreio:** N-291, N-431
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E091, E092, E094, E100
- **Objetivo de negócio:** Erro de nome de coluna aparece na hora de programar, e não na tela do cliente.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `generate-types.sh` usa `--local`. `gen-types-from-db.mjs` já lê a produção, mas não está no `package.json`. `types.ts` não tem `api_keys` nem `web_vitals_events` e tem 2 tabelas `m2027_02` inexistentes (:6184, :7464). 17 arquivos usam "as any" ou "as never" para RPCs que já estão nos tipos, como `GlacierRestoreMonitorCard.tsx:46`.
- **Escopo, fazer:**
  1. Apontar db:generate para `gen-types-from-db.mjs` `--write`, apagar `generate-types.sh` e fazer o script remover blocos de tabelas que não existem mais.
  2. Rodar e revisar o diff de `types.ts`.
  3. Trocar os casts por chamadas tipadas nos arquivos em que a RPC ou a tabela já está nos tipos, inclusive as 6 supabase.rpc as any.
  4. Tipar o preset em `PtzControlPanel.tsx:350` e registrar os avisos do service worker de `main.tsx:21,48` só em desenvolvimento.
- **Escopo, NÃO fazer:** Não editar `types.ts` à mão e não mudar comportamento das telas.
- **Arquivos/objetos:** `package.json`, `scripts/gen-types-from-db.mjs`, `scripts/generate-types.sh`, `src/integrations/supabase/types.ts`, `src/components/admin/GlacierRestoreMonitorCard.tsx`, `src/components/admin/LegalHoldManagerCard.tsx`, `src/components/admin/PreviewAlertStatusCard.tsx`, `src/components/admin/StorageTierCostsCard.tsx`, `src/hooks/usePreviewTelemetrySummary.ts`, `src/hooks/useDetectionReviews.ts`, `src/hooks/useModelThresholds.ts`, `src/components/ptz/PtzControlPanel.tsx`, `src/main.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -c "m2027_02: {" src/integrations/supabase/types.ts` → 0
  - [ ] `grep -rnE "supabase(\.rpc)? as any" src` → 0 linhas
  - [ ] `grep -n ": any" src/components/ptz/PtzControlPanel.tsx` → 0 linhas
  - [ ] `npm run type-check:strict` → sai 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: os cartões de guarda legal, custos e restauração do painel de administração abrem sem erro no console
  - [ ] Inventário atualizado: N-291, N-431 → resolvido (E089)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E090 — Trocar os números de acessibilidade declarados por um teste que os mede

- **Rastreio:** N-233, N-234
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E091, E092, E094, E100
- **Objetivo de negócio:** Uma cor nova ilegível é barrada antes de chegar ao operador.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `docs/ACCESSIBILITY.md:11-13` e 52-58 declaram WCAG AA completo e contraste 7:1 sem medição, e citam npm run test:a11y, que não existe. `src/lib/accessibility.ts:94-124` calcula contraste e não é usado. Os 6 temas estão em `src/index.css`. O PLANO-150 (E041, E043, E046) corrige as cores; falta a trava.
- **Escopo, fazer:**
  1. Criar teste que lê os tokens de cada tema em `index.css` e calcula os pares texto/fundo com getContrastRatio.
  2. Falhar abaixo de 4,5:1, com lista fechada das reprovações de hoje, cada uma com a etapa do PLANO-150 que a corrige.
  3. Criar o script test:a11y apontando para `a11y-axe-critical-routes.spec.ts`.
  4. Trocar as tabelas dos dois guias pelos números medidos e apagar "Completo" onde não há prova.
- **Escopo, NÃO fazer:** Não mudar nenhuma cor aqui. Não apagar `lib/accessibility.ts`, que passa a ter uso no teste; retirar só trapFocus e anúncio se ficarem sem uso.
- **Arquivos/objetos:** `src/__tests__/lib/contrasteDosTemas.test.ts` (novo), `src/lib/accessibility.ts`, `src/index.css`, `package.json`, `docs/ACCESSIBILITY.md`, `docs/ACCESSIBILITY_GUIDE.md`, `docs/THEMING.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/__tests__/lib/contrasteDosTemas.test.ts` → 0 falhas
  - [ ] baixar `--muted-foreground` para o valor de `--background` em cópia local → o teste falha
  - [ ] `node -p "require('./package.json').scripts['test:a11y']"` → comando do Playwright
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-234 → resolvido (E090)
  - [ ] Inventário atualizado: N-233 → parcial, fecha em E114
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E091 — Baixar a biblioteca de rosto só quando a detecção for ligada

- **Rastreio:** N-263
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E089, E090, E093, E094
- **Objetivo de negócio:** Quem só olha o Dashboard deixa de baixar cerca de 460 KB que não usa.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/hooks/useFaceAPI.ts:13` importa `face-api.js` de forma fixa, então abrir a tela de rosto puxa o pacote vendor-ml (2,56 MB, 464 KB comprimido). `src/lib/routePrefetch.ts:67` pré-carrega /face-recognition a partir do Dashboard e das Câmeras, levando o pacote junto. `useMLModels.ts:12-32` já carrega o TensorFlow sob demanda.
- **Escopo, fazer:**
  1. Trocar o import fixo por import('`face-api.js`') dentro de loadModels, com a instância guardada uma vez.
  2. Usar import type para os tipos e fazer detectFaces devolver [] enquanto a biblioteca não carregou.
  3. Ajustar `useFaceAPI.test.tsx` ao carregamento sob demanda.
  4. Medir antes e depois com npm run build:analyze e anotar na PR.
- **Escopo, NÃO fazer:** Não trocar de biblioteca nem mexer nos limites de detecção.
- **Arquivos/objetos:** `src/hooks/useFaceAPI.ts`, `src/hooks/__tests__/useFaceAPI.test.tsx`
- **Checklist de conclusão:**
  - [x] 🔄 Reconferido em 27/12/2026: import fixo em `useFaceAPI.ts:13` e `/face-recognition` no prefetch do Dashboard e das Câmeras seguiam vivos
  - [x] `npx vitest run src/hooks/__tests__/useFaceAPI.test.tsx` → 9/9 (o `src/lib/__tests__` inteiro: 50 arquivos, 510/510)
  - [x] `grep -n "import \* as faceapi" src/hooks/useFaceAPI.ts` → 0 linhas
  - [x] `npm run build` → exit 0; `src/pages/FaceRecognitionPage.tsx` no manifest não lista vendor-ml em `imports`. **Ressalva honesta:** o estado ANTES (medido com `git stash`) também já não listava — a `main` já entrega o vendor-ml por `dynamicImports`. O que esta etapa mudou de fato foi o próprio chunk `useFaceAPI` passar a pedir `face-api.js` sob demanda, e `/face-recognition` sair do prefetch do Dashboard, das Câmeras e do idle
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Abrir /dashboard e esperar 10 s: a aba Rede não mostra vendor-ml; em /face-recognition, ele aparece ao carregar os modelos
  - [ ] Inventário atualizado: N-263 → parcial, fecha em E192
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E092 — Definir limite realista de peso e velocidade e fazer o CI barrar piora

- **Rastreio:** N-263, N-272
- **Onda / ordem:** Onda 5 · depois de E091 · paralelizável com E089, E090, E093, E094
- **Objetivo de negócio:** O site para de ficar mais pesado sem ninguém perceber.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D13 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `.github/workflows/lighthouse.yml` mede de verdade desde 14/12, mas com `LIGHTHOUSE_ENFORCE` false só relata. `lighthouse-budgets.json` pede 350 KB de script e 1.200 KB no total; a primeira medição deu 3.997 KB e 4.285 KB (local). `check-bundle-size.mjs` permite 3.000 KB gz e o último relatório tem 2.124 KB.
- **Escopo, fazer:**
  1. Ler os 5 últimos relatórios do Lighthouse da main e anotar a mediana de script, total, LCP e TBT.
  2. Pôr em `lighthouse-budgets.json` a mediana mais 10% e descer totalJsGz de `check-bundle-size.mjs` para o valor atual mais 10%.
  3. Virar `LIGHTHOUSE_ENFORCE` para true e ajustar `check-lighthouse-budget.test.mjs`.
  4. Escrever no próprio arquivo a data da medição e a regra: o limite só desce.
- **Escopo, NÃO fazer:** Não usar os números do WSL como base. Não ligar a trava se a variação entre execuções passar de 15%: nesse caso travar só tamanhos.
- **Arquivos/objetos:** `.github/workflows/lighthouse.yml`, `lighthouse-budgets.json`, `scripts/check-bundle-size.mjs`, `scripts/check-lighthouse-budget.mjs`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D13 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `grep -n "LIGHTHOUSE_ENFORCE: 'true'" .github/workflows/lighthouse.yml` → 1 linha
  - [ ] `node --test scripts/check-lighthouse-budget.test.mjs` → 0 falhas
  - [ ] PR de teste com 500 KB extras no pacote inicial → job Lighthouse CI reprovado
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-263 → parcial, fecha em E192; N-272 → parcial, fecha em E192
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Voltar `LIGHTHOUSE_ENFORCE` para false.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E093 — Travar o envio em massa de migrations e as versões repetidas

- **Rastreio:** N-280
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E091, E092, E100, E101
- **Objetivo de negócio:** Ninguém consegue reaplicar centenas de mudanças antigas em produção por engano.
- **Tipo:** infra · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `package.json:52-53` expõe db:migrate e db:push como supabase db push, e `DeployEdgeFunctions.md` diz que o envio é recusado por histórico divergente. Há 3 versões repetidas: 20251219 (5 arquivos), 20261206000000 e 20261210160000. O lint não acusa repetição.
- **Escopo, fazer:**
  1. Trocar db:push e db:migrate por um script que explica o fluxo de `docs/agentes/banco.md` e sai 1.
  2. Adicionar ao lint a regra R8: versão repetida reprova para arquivos a partir de 20261225.
  3. Registrar no script as 3 repetições antigas como exceção, a resolver em E094.
  4. Tirar supabase db push de `DEPLOYMENT.md` e `SUPABASE_GUIDE.md`.
- **Escopo, NÃO fazer:** Não renomear migrations nesta etapa.
- **Arquivos/objetos:** `package.json`, `scripts/lint-migrations.mjs`, `scripts/db-push-bloqueado.mjs` (novo), `docs/DEPLOYMENT.md`, `docs/SUPABASE_GUIDE.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npm run db:push` → sai 1 com a mensagem do fluxo certo
  - [ ] `npm run check:migrations` → sai 0 na main; com arquivo de versão repetida → sai 1
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-280 → parcial, fecha em E095
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E094 — Montar o mapa de migrations já valendo em produção

- **Rastreio:** N-280
- **Onda / ordem:** Onda 5 · depois de E093 · paralelizável com E090, E091, E092, E097
- **Objetivo de negócio:** Dá para saber o que falta aplicar sem procurar objeto por objeto.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Produção tinha 52 registros em `schema_migrations` para 470 arquivos (16-REPO-VS-PRODUCAO). BANCO-ESTADO-REAL seção 7 já mostrou que comparar só a versão não serve: é preciso conferir por objeto. Quatro versões remotas não tinham arquivo local, segundo o runbook (⚠ reconferir).
- **Escopo, fazer:**
  1. Criar `scripts/mapa-migrations.mjs`, só leitura: extrai tabelas, funções, policies e jobs de cada arquivo e consulta o catálogo.
  2. Classificar cada arquivo em aplicado, parcial, ausente ou substituído.
  3. Definir a versão nova dos arquivos com versão repetida.
  4. Gravar o resultado em `docs/estado/17-MAPA-MIGRATIONS.md`, com a lista de repair proposta.
- **Escopo, NÃO fazer:** Só SELECT no banco; não gravar em `schema_migrations`.
- **Arquivos/objetos:** `scripts/mapa-migrations.mjs` (novo), `docs/estado/17-MAPA-MIGRATIONS.md` (novo)
- **Checklist de conclusão:**
  - [x] `node scripts/mapa-migrations.mjs --json` → total **473** = `ls supabase/migrations | wc -l` **473**
  - [x] Linhas sem classificação no mapa → **0**
  - [x] Resultado registrado: **seguir para a E095** com os 301 aplicados + 1 substituído = **302 arquivos seguros para repair**
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-280 → parcial, fecha em E095
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Apagar o script e o documento.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

- **Resultado (2026-12-27):** ✅ `scripts/mapa-migrations.mjs` + `docs/estado/17-MAPA-MIGRATIONS.md`.
  - `aplicado=301`, `parcial=42`, `sem-objeto=114`, `ausente=15`, `substituido=1` (total 473).
  - **3 versões repetidas:** `20251219` (5 arquivos), `20261206000000` (2) e `20261210160000` (2).
  - **Ausências reais, que NÃO entram no repair:** `kpi_goals` (20261218100000) e `rate_limit_hits` +
    `consume_rate_limit` + `limpar_rate_limit_expirados` (20261226180000) **não existem** em produção —
    confirmado por `to_regclass`. E os jobs `webhook-retry-tick`, `tick-timelapse-capture-mark` e
    `ensure-future-partitions-daily` **não estão agendados** (70 jobs ativos, nenhum deles).
  - **Falsos negativos que eu eliminei no caminho:** `to`/`for`/`public` nao sao nome de policy; `storage.objects`
    perdia o schema; `cron.unschedule`/`cron.alter_job` nao criam job; `cron.schedule` dentro de comentario nao conta.

### E095 — Registrar em produção as migrations que já estão valendo

- **Rastreio:** N-280
- **Onda / ordem:** Onda 5 · depois de E094 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O histórico do banco passa a bater com o repositório.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** supabase migration repair só mexe em `schema_migrations`, não executa SQL. A lista sai de `docs/estado/17-MAPA-MIGRATIONS.md`. Os arquivos classificados como ausente não entram: cada um precisa de decisão própria.
- **Escopo, fazer:**
  1. Exportar `schema_migrations` antes de começar.
  2. Com aprovação, marcar como applied só os arquivos classificados como aplicado ou substituído.
  3. Renomear no repositório os arquivos de versão repetida, conforme o mapa.
  4. Rodar supabase db push `--dry-run` e registrar o que sobra.
- **Escopo, NÃO fazer:** Não rodar db push de verdade e não marcar arquivo parcial ou ausente.
- **Arquivos/objetos:** `docs/estado/17-MAPA-MIGRATIONS.md` (novo), `docs/runbooks/DeployEdgeFunctions.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Estado anterior registrado (definição atual ou contagem de linhas) antes de aplicar
  - [ ] `select count(*) from supabase_migrations.schema_migrations` → igual ao total de aplicados e substituídos do mapa
  - [ ] `supabase db push --dry-run` → lista só os arquivos ausentes e parciais do mapa
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: Contagem de tabelas em public antes e depois → igual
  - [ ] Inventário atualizado: N-280 → resolvido (E095)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Restaurar `schema_migrations` a partir da exportação.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E096 — Alinhar o banco recriado do zero com a produção

- **Rastreio:** N-287, N-275
- **Onda / ordem:** Onda 5 · depois de E095 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Um banco novo, de recuperação ou teste, nasce igual ao de verdade.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Recriar pelas migrations dá 204 tabelas; produção tem 185 (16-REPO-VS-PRODUCAO). Sobram, entre outras, 9 tabelas nunca usadas. Faltam as extensões `pg_trgm` e fuzzystrmatch, só citadas em comentário. Em produção esta migration não muda nada.
- **Escopo, fazer:**
  1. Conferir em `pg_extension` o schema das duas extensões e declarar CREATE EXTENSION IF NOT EXISTS igual.
  2. Apagar com IF EXISTS as 9 tabelas e 7 views nunca usadas listadas em 16-REPO-VS-PRODUCAO.
  3. Rodar npm run check:migrations:scratch e comparar com produção.
  4. Com aprovação, aplicar e registrar como sem efeito.
- **Escopo, NÃO fazer:** Não recriar `notification_history` e afins e não editar migrations antigas.
- **Arquivos/objetos:** `supabase/migrations/<timestamp>_alinha_replay_com_producao.sql` (nova), `docs/estado/16-REPO-VS-PRODUCAO-2026-12-18.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Estado anterior registrado (definição atual ou contagem de linhas) antes de aplicar
  - [ ] npm run check:migrations:scratch com `PG_SCRATCH_URL` → 0 erro do repositório
  - [ ] `to_regclass` das 9 tabelas no banco recriado → todas nulas
  - [ ] `select count(*) from pg_extension where extname in ('pg_trgm','fuzzystrmatch')` → 2 no banco recriado
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: Número de tabelas em public em produção antes e depois → igual
  - [ ] Inventário atualizado: N-287, N-275 → resolvido (E096)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Migration de volta com o bloco ROLLBACK; em produção não há efeito a desfazer.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E097 — Remover dados fictícios e scripts avulsos que apontam para a produção

- **Rastreio:** N-288
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E092, E094, E100, E101
- **Objetivo de negócio:** Ninguém volta a encher o sistema de câmeras e pessoas inventadas.
- **Tipo:** limpeza · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Os seeds temáticos apagam e inserem dados fictícios e citam o projeto oficial. `fix_journey_rls.sql` é um script avulso que nada chama (`docs/estado/04-DADOS.md:237`) e não deve ser executado. `seed.sql` usa cameras.url, coluna que não existe. As regras têm 3 fontes: a migration 20260808150000, `seed-automation-rules.sql` e `seed-rules.mjs`.
- **Escopo, fazer:**
  1. Apagar os 6 seeds, `fix_journey_rls.sql` e `check_notification_configs.sql`.
  2. Apagar `scripts/seed-rules.mjs`, `scripts/seed.sh` e suas entradas em `scripts/automation.config.json`.
  3. Remover db:seed e db:studio do `package.json`.
  4. Registrar em `docs/estado/04-DADOS.md` que a fonte das regras é a migration.
- **Escopo, NÃO fazer:** Não apagar `scripts/seed-e2e-user.mjs` e `seed-healing-ci-user.mjs`, usados nos testes; não mexer no banco.
- **Arquivos/objetos:** `supabase/seed.sql`, `supabase/seed_gestao.sql`, `supabase/seed_intelligence.sql`, `supabase/seed_ppe.sql`, `supabase/seed_behavior.sql`, `supabase/seed-automation-rules.sql`, `supabase/fix_journey_rls.sql`, `supabase/check_notification_configs.sql`, `scripts/seed-rules.mjs`, `scripts/seed.sh`, `scripts/automation.config.json`, `package.json`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `ls supabase/*.sql` → nenhum arquivo
  - [ ] `grep -nE "db:(seed|studio)" package.json` → 0 linhas
  - [ ] `npm run type-check:strict` → 0 erros
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: `/auth` e `/dashboard` abrem → 0 erro novo no console
  - [ ] Inventário atualizado: N-288 → resolvido (E097)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Restaurar os arquivos pelo git.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E098 — Mostrar quais edges em produção estão atrás do repositório

- **Rastreio:** N-297
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E092, E094, E100, E101
- **Objetivo de negócio:** Correção mesclada deixa de ficar parada sem ninguém perceber.
- **Tipo:** infra · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `check-edge-deployed.mjs` só diz se a edge existe. `DeployEdgeFunctions.md` conta que correções já ficaram na main sem ir ao ar. A API de gestão devolve `updated_at` e `verify_jwt` de cada função (GET /v1/projects/{ref}/functions).
- **Escopo, fazer:**
  1. Criar `scripts/check-edge-version.mjs`: compara `updated_at` com o último commit da pasta da edge e dos `_shared` que ela importa.
  2. Comparar `verify_jwt` publicado com `supabase/config.toml`.
  3. Sair 1 se houver atrasada, 2 se não der para medir.
  4. Rodar, anexar a lista e publicar as atrasadas.
- **Escopo, NÃO fazer:** Não publicar automaticamente e não imprimir o token de acesso.
- **Arquivos/objetos:** `scripts/check-edge-version.mjs` (novo), `package.json`, `scripts/README.md`, `docs/runbooks/DeployEdgeFunctions.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npm run db:check:edge-version -- --json` → total igual ao número de pastas de supabase/functions sem `_shared`
  - [ ] Sem `SUPABASE_ACCESS_TOKEN` → sai 2 com mensagem
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: Após publicar as atrasadas, npm run db:check:edge-version → 0 atrasadas
  - [ ] Inventário atualizado: N-297 → parcial, fecha em E103
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Remover o script e a entrada do `package.json`.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E099 — Criar o comando que roda as provas de permissão do banco num Postgres descartável

- **Rastreio:** N-383
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E094, E100, E101, E103
- **Objetivo de negócio:** Regra de acesso, LGPD e agendamento de câmera podem ser testadas sem encostar em produção.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Há 9 suítes SQL em `tests/rls` (exclusão de conta, permissões, agendamentos, cron, backup), mas os scripts exigem `SUPABASE_DB_URL` e o job `db-guardrails` pula tudo sem ela (`pr-test-suite.yml:297-318`). `check-migrations-from-scratch.mjs` já monta um banco do zero com todas as migrations, porém só mede a aplicação e descarta o resultado.
- **Escopo, fazer:**
  1. Extrair de `check-migrations-from-scratch.mjs` a montagem do banco para um módulo comum.
  2. Criar `scripts/test-rls-scratch.mjs`: monta o banco, semeia um usuário e uma câmera de teste, roda cada `tests/rls/*.sql` e derruba o banco no fim.
  3. Suíte que exija `pg_cron` real ou pgTAP fica numa lista explícita de "não executada", com motivo impresso.
  4. Registrar `test:rls:scratch` no `package.json` e no `scripts/README.md`.
- **Escopo, NÃO fazer:** Não aceitar host `*.supabase.co` como alvo, não alterar migrations e não ligar no CI aqui.
- **Arquivos/objetos:** `scripts/check-migrations-from-scratch.mjs`, `scripts/test-rls-scratch.mjs` (novo), `package.json`, `scripts/README.md`, `tests/rls/cameras.sql`, `tests/rls/delete-account-lgpd.sql`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `PG_SCRATCH_URL=postgres://postgres@127.0.0.1:5432/postgres npm run test:rls:scratch` → código 0 e resumo com 9 suítes
  - [ ] Mesmo comando com host `x.supabase.co` → recusa com código diferente de 0
  - [ ] Trocar um `REVOKE` por `GRANT` em cópia local de migration → a suíte de permissões reprova
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-383 → parcial, fecha em E125
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR; nada roda em produção.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
