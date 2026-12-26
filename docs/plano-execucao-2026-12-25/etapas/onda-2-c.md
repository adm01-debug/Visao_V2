# Onda 2: Acesso, segurança e privacidade (parte 3 de 3)

### E044 — Provar em E2E que um visualizador não abre as páginas de administrador

- **Rastreio:** N-398
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E042, E043, E045, E046
- **Objetivo de negócio:** Quem só pode ver câmeras não chega às telas de administração por um erro de rota.
- **Tipo:** teste · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Os E2E rodam com a conta elevada a admin (`e2e-playwright.yml`, `E2E_ALLOW_ADMIN_ROLE`), então nenhum cenário vê um papel menor. O papel vem de `GET /rest/v1/user_roles` (`useUserRole.ts:52-53`) e `src/App.tsx` tem 26 rotas com `minRole` (7 admin, 16 manager, 3 operator). `test:e2e` do `package.json` ainda é `cypress run`.
- **Escopo, fazer:**
  1. Criar spec que intercepta com `page.route` a leitura de `user_roles` e devolve `viewer`; repetir com `operator`.
  2. Descobrir as rotas com `minRole` lendo `src/App.tsx`, no mesmo estilo de `helpers/discoverAuthRoutes.ts`, para não manter lista à mão.
  3. Afirmar que toda rota acima do papel simulado termina em `/acesso-negado` e que `/dashboard` abre.
- **Escopo, NÃO fazer:** Não criar usuário novo, não alterar `user_roles` em produção e não tratar este teste como prova da RLS do banco.
- **Arquivos/objetos:** `tests/e2e/rbac-papeis.spec.ts` (novo), `tests/e2e/helpers/discoverAuthRoutes.ts`
- **Checklist de conclusão:**
  - [x] 🔄 Reconferido em 27/12/2026: `rbac-papeis.spec.ts` e `helpers/rotasComMinRole.ts` já estão na `main`
  - [x] `npx playwright test rbac-papeis --project=chromium --list` → 52 casos em 1 arquivo, nenhum pulado fora do skip por `E2E_TEST_*`
  - [ ] Execução real com `E2E_TEST_EMAIL`/`E2E_TEST_PASSWORD` → NÃO VERIFICADO: as credenciais de teste não estão nesta sessão; o spec é auto-skip sem elas
  - [x] `getRotasComMinRole()` devolve 26 rotas e `grep -c 'minRole=' src/App.tsx` devolve 26 — contagem igual
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-398 → resolvido (E044)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR; só arquivos de teste.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E045 — Fazer auditoria de dependências, CodeQL e revisão de dependências reprovarem de verdade

- **Rastreio:** N-351, N-353, N-352
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E043, E044, E046, E047
- **Objetivo de negócio:** Biblioteca com falha grave é barrada na PR, e não descoberta depois de publicada.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `security.yml` roda npm audit `--audit-level=high`, mas só em push na main e no domingo. `dependency-audit.yml`, `security-scan.yml` e o job de `test.yml` usam || true e nunca reprovam. `codeql.yml` tem continue-on-error nos três passos e `dependency-review.yml` no único. O repositório é público, então as duas verificações do GitHub são gratuitas.
- **Escopo, fazer:**
  1. Rodar npm audit `--audit-level=high` na main; se houver achado, corrigir por override em PR própria antes.
  2. Em `security.yml`, acrescentar `pull_request` para main e nomear o job "Auditoria de dependências (high+)".
  3. Tirar continue-on-error de `codeql.yml` e `dependency-review.yml`, remover o autobuild, rodar CodeQL também em PR e definir fail-on-severity: high.
  4. Apagar `dependency-audit.yml`, `security-scan.yml` e o job security de `test.yml`; atualizar `.github/README.md`.
- **Escopo, NÃO fazer:** Não baixar o nível para critical, não usar npm audit fix `--force` e não descrever alerta de segurança em PR, issue ou documento.
- **Arquivos/objetos:** `.github/workflows/security.yml`, `.github/workflows/dependency-audit.yml`, `.github/workflows/security-scan.yml`, `.github/workflows/test.yml`, `.github/README.md`, `.github/workflows/codeql.yml`, `.github/workflows/dependency-review.yml`
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `npm audit --audit-level=high` → exit 0
  - [ ] `grep -rnE "audit-level=none|continue-on-error" .github/workflows/{security,codeql,dependency-review}.yml` → 0 linhas
  - [ ] `gh pr checks <PR>` → auditoria, analyze e dependency-review com pass
  - [ ] `gh api repos/adm01-debug/Visao_V2/code-scanning/analyses --jq ".[0].created_at"` → data de hoje
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-351 → parcial, fecha em E116; N-353 → parcial, fecha em E130; N-352 → parcial, fecha em E130
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E046 — Confirmar a troca do token de gestão e das chaves citadas no plano antigo

- **Rastreio:** N-156
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E043, E044, E045, E047
- **Objetivo de negócio:** Credencial antiga deixa de valer se alguém a tiver guardado.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `docs/MIGRATION_PLAN.md:17` e :41-49 pedem para revogar o token pessoal de gestão e marcam "Aguardando humano"; o critério final marca como feito. ⚠ Só o painel do Supabase mostra a data de criação e o último uso.
- **Escopo, fazer:**
  1. Abrir a lista de Access Tokens da conta e anotar nome, criação e último uso, sem copiar valor.
  2. Se o token citado ainda existir → com aprovação, revogar, gerar outro e atualizar só o CLI e o conector.
  3. Se já não existir → registrar a data e fechar.
  4. Conferir em API Keys se as chaves legadas do projeto seguem ativas e anotar.
- **Escopo, NÃO fazer:** Não trocar a chave pública do site junto e não escrever nenhum trecho de token em arquivo.
- **Arquivos/objetos:** `docs/MIGRATION_PLAN.md`, `docs/estado/11-CREDENCIAIS-PRODUCAO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Lista de Access Tokens → o token citado no plano não aparece
  - [ ] `grep -n "Aguardando humano" docs/MIGRATION_PLAN.md` → 0 linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: Conector do Supabase do Visão responde a uma leitura simples com o token novo
  - [ ] Inventário atualizado: N-156 → resolvido (E046)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Token revogado não volta; gerar outro e atualizar o conector.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E047 — Deixar um só provedor de IA recebendo imagens e tirar o caminho Lovable

- **Rastreio:** N-118, N-172
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E045, E046, E048, E049
- **Objetivo de negócio:** As imagens das câmeras passam a ir só para a empresa escolhida e registrada.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D19 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `supabase/functions/_shared/visionProvider.ts:80-104` usa SiliconFlow e, sem essa chave, cai no gateway Lovable. Sete funções dependem dele (analyze-image, detect-faces, compare-faces, generate-face-encoding, analyze-license-plate, detect-behavior, process-frame). `docs/LGPD-TRANSFERENCIA-EXTERNA.md` §4 deixa a escolha para o dono.
- **Escopo, fazer:**
  1. Remover o ramo Lovable, as constantes `BASE_LOVABLE` e `MODELO_LOVABLE` e o tipo lovable; atualizar `visionProvider_test.ts`.
  2. Tirar `LOVABLE_API_KEY` de `.env.example` e dos comentários e testes de src que a usam como exemplo.
  3. Registrar no doc LGPD a empresa, a finalidade, o país e a data do contrato informados pelo dono.
  4. Publicar as 7 funções no projeto pmzxbffnbenkmzpnbehb e chamar uma por uma sem imagem.
- **Escopo, NÃO fazer:** Não publicar se `SILICONFLOW_API_KEY` não estiver em produção: a IA pararia. Não mexer nas 5 funções InsightFace.
- **Arquivos/objetos:** `supabase/functions/_shared/visionProvider.ts`, `supabase/functions/_shared/__tests__/visionProvider_test.ts`, `src/lib/edgeErrorReason.ts`, `.env.example`, `docs/LGPD-TRANSFERENCIA-EXTERNA.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D19 registrada em `decisoes.md`
  - [ ] `grep -rn "lovable.dev" supabase/functions --include=*.ts` → 0 linhas
  - [ ] `deno test --allow-all supabase/functions/_shared/__tests__/visionProvider_test.ts` → 0 falhas
  - [ ] `npx vitest run src/lib/__tests__/edgeErrorReason.test.ts` → 0 falhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Chamada autenticada a detect-faces com imagem de teste responde 200 e o log da função cita só siliconflow
  - [ ] Inventário atualizado: N-172 → resolvido (E047)
  - [ ] Inventário atualizado: N-118 → parcial, fecha em E178
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit e republicar as 7 funções.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E048 — Configurar o Google direto no Supabase, sem passar pela Lovable

- **Rastreio:** N-146
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E044, E045, E047, E050
- **Objetivo de negócio:** O login com Google deixa de depender da conta antiga da Lovable.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D08 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** O botão chama @lovable.dev/cloud-auth-js (`src/integrations/lovable/index.ts:3-22`). Não se sabe se funciona com o projeto pmzxbffnbenkmzpnbehb (⚠ confirmar). O caminho direto exige um cliente OAuth no Google Cloud e o provedor ligado no Supabase Auth.
- **Escopo, fazer:**
  1. Clicar em Google em /auth no site de produção e registrar se conclui o login.
  2. Com a opção A, criar o cliente OAuth no Google Cloud com o retorno https://pmzxbffnbenkmzpnbehb.supabase.co/auth/v1/callback.
  3. Ligar o provedor Google no painel do Supabase e cadastrar o domínio do site nas URLs de retorno.
  4. Com a opção B, não configurar nada e seguir para E049.
- **Escopo, NÃO fazer:** Não gravar client secret em arquivo, PR ou variável VITE_.
- **Arquivos/objetos:** `docs/estado/11-CREDENCIAIS-PRODUCAO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D08 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `GET https://pmzxbffnbenkmzpnbehb.supabase.co/auth/v1/settings` → external.google = true (opção A)
  - [ ] Registro do teste atual do botão → "conclui" ou "falha", com data
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: `GET /auth/v1/authorize?provider=google` → redireciona para accounts.google.com
  - [ ] Inventário atualizado: N-146 → parcial, fecha em E049
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Desligar o provedor Google no painel.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E049 — Trocar o botão do Google para o login nativo e remover o pacote da Lovable

- **Rastreio:** N-146
- **Onda / ordem:** Onda 2 · depois de E048 · paralelizável com E045, E046, E047, E050
- **Objetivo de negócio:** Desligar a Lovable não derruba mais ninguém.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D08 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `OAuthButtons.tsx:45` usa lovable.auth.signInWithOAuth. É o único uso de src/integrations/lovable e da dependência @lovable.dev/cloud-auth-js (`package.json:359`). O botão aparece em `AuthForms.tsx:100` e :217.
- **Escopo, fazer:**
  1. Opção A: usar supabase.auth.signInWithOAuth com provider google e redirectTo da própria origem.
  2. Opção B: remover OAuthButtons e os dois usos em `AuthForms.tsx`.
  3. Apagar src/integrations/lovable e a dependência do `package.json`, com o lockfile atualizado.
  4. Ajustar o mock em `src/__tests__/components/magicLink.test.tsx`.
- **Escopo, NÃO fazer:** Não remover lovable-tagger nem `previewAuthStorage.ts` nesta PR.
- **Arquivos/objetos:** `src/components/OAuthButtons.tsx`, `src/pages/auth/AuthForms.tsx`, `src/integrations/lovable/index.ts`, `package.json`, `package-lock.json`, `src/__tests__/components/magicLink.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D08 registrada em `decisoes.md`
  - [ ] `grep -rn "cloud-auth-js" src package.json` → 0 linhas
  - [ ] `npm run check:lockfile-parity` → sai 0
  - [ ] `npx vitest run src/__tests__/components/magicLink.test.tsx` → 0 falhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /auth, o botão Google abre accounts.google.com e volta logado (opção A) ou não aparece (opção B)
  - [ ] Inventário atualizado: N-146 → resolvido (E049)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E050 — Mostrar o botão de apagar gravação só a quem tem a permissão

- **Rastreio:** OBS-13-01
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E046, E047, E048, E049
- **Objetivo de negócio:** Gravação é prova: só o papel escolhido pelo dono consegue apagá-la pela tela.
- **Tipo:** código-front · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D36 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `src/lib/permissions/capabilities.ts:69` define recordings.delete, que hoje só o papel admin tem (:120-150). `RecordingsPage.tsx` mostra os botões de apagar (:389, :589, :664, :731) sem consultar a permissão, e a rota /recordings (`App.tsx:455`) não exige papel. O piso por papel também vive no SQL (20260727201301). `CamerasPage.tsx:316` já usa RequireCapability.
- **Escopo, fazer:**
  1. Com o papel decidido, inclua recordings.delete no piso dele em `capabilities.ts` e no teste do arquivo (se for só admin, o piso não muda).
  2. Embrulhe os botões de apagar da RecordingsPage em RequireCapability capability="recordings.delete", como em `CamerasPage.tsx:316`.
  3. Se o piso mudar, prepare migration com a função de piso igual ao front e bloco ROLLBACK; aplicar só com APROVADO.
  4. Teste: sem a permissão os botões não aparecem; com ela, o fluxo de confirmar e apagar segue igual.
- **Escopo, NÃO fazer:** Não apagar gravação real para testar e não mudar as policies de `video_clips` nesta PR.
- **Arquivos/objetos:** `src/pages/RecordingsPage.tsx`, `src/lib/permissions/capabilities.ts`, `src/components/permissions/RequireCapability.tsx`, `src/pages/__tests__/RecordingsPage.permissao.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D36 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `npx vitest run src/pages/__tests__/RecordingsPage.permissao.test.tsx` → 2 casos ou mais, 0 falha
  - [ ] `npx vitest run src/lib/permissions` → 0 falha
  - [ ] `grep -c "recordings.delete" src/pages/RecordingsPage.tsx` → 1 ou mais
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: um usuário operador abre /recordings e não vê o botão de apagar; o papel escolhido vê
  - [ ] Inventário atualizado: OBS-13-01 → resolvido (E050)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit; se houve migration, aplicar o bloco ROLLBACK dela.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E051 — Verificar a onda 2 no sistema em produção

- **Rastreio:** IDs das etapas E028 a E050 (25 itens, ver a matriz)
- **Onda / ordem:** Onda 2 · depois de E028 a E050 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Só entra e só vê quem deve, com regra escrita e prova.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a onda 2. O texto "Em produção" de cada etapa é o que precisa ser visto funcionando, junto, na mesma versão do site.
- **Escopo, fazer:**
  1. Confirmar que a publicação de produção contém o merge de todas as etapas concluídas da onda (sha da Vercel e versão das edges).
  2. Repetir o item "Em produção" de: E028, E029, E031, E032, E033, E034, E036, E037, E038, E039, E040, E042, E046, E047, E048, E049, E050.
  3. Para cada falha, reabrir a etapa de origem com a evidência; etapa sem decisão do dono fica ⛔ com o número da decisão.
- **Escopo, NÃO fazer:** Não corrigir nada aqui e não gravar dado de teste em produção além do que cada etapa já autoriza.
- **Arquivos/objetos:** `docs/plano-execucao-2026-12-25/plano_200_etapas.csv`
- **Checklist de conclusão:**
  - [ ] Tabela com 17 linhas (uma por etapa da lista) → cada uma com "ok" e evidência, ou ⛔ e motivo
  - [ ] `gh run list --branch main --limit 5` → 0 falhas nos dois checks obrigatórios
  - [ ] Coluna status do CSV preenchida para todas as etapas da onda → 0 vazias
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Não há o que desfazer: só leitura.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
