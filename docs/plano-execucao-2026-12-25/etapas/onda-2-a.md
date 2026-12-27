# Onda 2: Acesso, segurança e privacidade (parte 1 de 3)

Só entra e só vê quem deve, com regra escrita e prova. Etapas E028 a E051. Só começa com a onda 1 fechada; etapa ⛔ por decisão não segura as outras.

Leia antes as regras globais em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md). Etapa sem dependência própria na lista só espera a onda anterior.

```mermaid
flowchart LR
  E028 --> E029
  E030 --> E031
  E033 --> E034
  E022 --> E035
  E034 --> E035
  E035 --> E036
  E033 --> E037
  E006 --> E040
  E041 --> E042
  E005 --> E047
  E048 --> E049
  E029 --> E051
  E031 --> E051
  E036 --> E051
  E037 --> E051
  E040 --> E051
  E042 --> E051
  E047 --> E051
  E049 --> E051
  livres["Sem dependência entre si: E032, E038, E039, E043, E044, E045, E046, E050"] --> E051
```

### E028 — Mostrar os fatores de 2FA reais e permitir um segundo dispositivo

- **Rastreio:** N-165, N-130
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E030, E032, E033, E034
- **Objetivo de negócio:** O usuário sabe se está protegido e não perde a conta se perder o celular.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `SecurityMFAPanel.tsx` começa sempre em "O MFA não está ativado" porque nunca chama listFactors. Não há como remover fator nem cadastrar outro. `Auth.tsx:122-128` desafia só o primeiro fator (totp[0]). O Supabase Auth não oferece códigos de recuperação; o caminho é um segundo aplicativo (⚠ confirmar na doc atual).
- **Escopo, fazer:**
  1. Carregar supabase.auth.mfa.listFactors() ao abrir e listar cada fator verificado com nome e data.
  2. Permitir cadastrar mais de um fator, pedindo um nome (friendlyName), e remover com confirmação.
  3. No login, tentar o código contra cada fator TOTP verificado.
  4. Limpar fator não verificado deixado por cadastro interrompido.
- **Escopo, NÃO fazer:** Não tornar o 2FA obrigatório aqui e não criar tabela própria de códigos.
- **Arquivos/objetos:** `src/components/security/SecurityMFAPanel.tsx`, `src/pages/Auth.tsx`, `src/components/security/__tests__/SecurityMFAPanel.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/components/security/__tests__/SecurityMFAPanel.test.tsx` → 0 falhas, com caso "já ativo" e caso "dois fatores"
  - [ ] `grep -n "listFactors" src/components/security/SecurityMFAPanel.tsx` → 1 ou mais linhas
  - [ ] `npm run type-check:strict` → 0 erros
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Usuário com 2FA ativo abre /security → a tela lista o fator em vez de dizer que não está ativado
  - [ ] Inventário atualizado: N-130 → resolvido (E028)
  - [ ] Inventário atualizado: N-165 → parcial, fecha em E029
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; fatores cadastrados continuam no Supabase Auth.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E029 — Exigir o segundo fator de administradores na tela e na edge de usuários

- **Rastreio:** N-165
- **Onda / ordem:** Onda 2 · depois de E028 · paralelizável com E030, E032, E033, E034
- **Objetivo de negócio:** Uma senha de administrador vazada deixa de bastar para mexer em usuários.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D26 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `ProtectedRoute.tsx:17-45` confere sessão e papel, não o nível AAL2. `admin-users/index.ts:57-70` confere `has_role` admin e nada mais. O desafio só aparece na tela de login (`Auth.tsx:61-75`) e só para quem ativou.
- **Escopo, fazer:**
  1. Em ProtectedRoute, se o papel for admin e o nível não for aal2, levar ao desafio ou ao cadastro do fator.
  2. Em admin-users, ler o claim aal com getClaims e responder 403 `mfa_required` quando não for aal2.
  3. Mostrar em UserManagementPage a mensagem certa para `mfa_required`.
  4. Respeitar a data de início escolhida na decisão D26.
- **Escopo, NÃO fazer:** Não exigir de operador e visualizador e não bloquear /security, onde o fator é cadastrado.
- **Arquivos/objetos:** `src/components/ProtectedRoute.tsx`, `supabase/functions/admin-users/index.ts`, `src/pages/UserManagementPage.tsx`, `src/components/__tests__/ProtectedRoute.mfa.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D26 registrada em `decisoes.md`
  - [ ] `npx vitest run src/components/__tests__/ProtectedRoute.mfa.test.tsx` → 0 falhas, com admin aal1, admin aal2 e operador
  - [ ] `deno check supabase/functions/admin-users/index.ts` → sem erro
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Admin com sessão sem segundo fator chama admin-users → 403 `mfa_required`; com segundo fator → 200
  - [ ] Inventário atualizado: N-165 → resolvido (E029)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR e republicar admin-users.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E030 — Preparar aviso aos administradores quando alguém muda de papel

- **Rastreio:** N-154
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E028, E029, E032, E033
- **Objetivo de negócio:** Uma promoção indevida a administrador é percebida na hora.
- **Tipo:** banco · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `audit_role_changes()` (20260405200047:12) grava `role_assigned`, `role_updated` e `role_removed` em `audit_logs` e para aí. Já existe molde de alerta para todos os admins em 20260723152212:36 (INSERT em alerts com SELECT de `user_roles`). Login incomum depende dos registros do Supabase Auth e fica fora.
- **Escopo, fazer:**
  1. Escrever migration que recria `audit_role_changes` mantendo a auditoria e inserindo 1 alerta por admin quando o papel novo ou antigo for admin ou manager.
  2. Usar severidade high, tipo `role_changed` e texto sem e-mail.
  3. Incluir `search_path`, BEGIN/COMMIT e bloco ROLLBACK com o corpo atual.
  4. Ensaiar em Postgres descartável e deixar a PR aberta.
- **Escopo, NÃO fazer:** Não aplicar em produção e não gravar e-mail ou nome na mensagem do alerta.
- **Arquivos/objetos:** `supabase/migrations/<timestamp>_alerta_mudanca_de_papel.sql` (nova), `supabase/migrations/20260405200047_03f0d3b4-c12d-422d-93f5-fe3c9cbed6ee.sql`
- **Checklist de conclusão:**
  - [ ] `npm run check:migrations` → sai 0
  - [ ] No Postgres descartável, UPDATE de papel para admin → 1 linha em `audit_logs` e 1 alerta por admin
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-154 → parcial, fecha em E031
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Fechar a PR sem mesclar.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E031 — Aplicar em produção o aviso de mudança de papel

- **Rastreio:** N-154
- **Onda / ordem:** Onda 2 · depois de E030 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O aviso passa a chegar pelos canais já usados para alertas.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A função roda dentro da gravação de `user_roles`: um erro nela impediria trocar papéis. Por isso o ensaio em transação antes de aplicar. A migration vem de E030.
- **Escopo, fazer:**
  1. Ensaiar em produção com BEGIN, UPDATE de um papel de teste e ROLLBACK.
  2. Com aprovação, mesclar e aplicar a migration.
  3. Trocar o papel de um usuário de teste e conferir o alerta.
  4. Desfazer a troca.
- **Escopo, NÃO fazer:** Não usar conta de pessoa real no teste.
- **Arquivos/objetos:** `docs/estado/BANCO-ESTADO-REAL.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Estado anterior registrado (definição atual ou contagem de linhas) antes de aplicar
  - [ ] `select count(*) from alerts where type = 'role_changed'` → maior ou igual a 1 após o teste
  - [ ] `select prosrc like '%role_changed%' from pg_proc where proname = 'audit_role_changes'` → true
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: Trocar papel de um usuário de teste → alerta visível em /alerts para o admin
  - [ ] Inventário atualizado: N-154 → resolvido (E031)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reaplicar o corpo anterior da função, no bloco ROLLBACK da migration.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E032 — Tirar o script embutido do `index.html` e fechar a CSP de scripts

- **Rastreio:** N-143
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E029, E030, E033, E034
- **Objetivo de negócio:** O navegador do cliente só executa código publicado por nós.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `vercel.json:17` e a meta em `index.html:7` mantêm unsafe-inline em script-src. O único script embutido é o do modo daltônico, em `index.html:61-70`. unsafe-eval já não está na política.
- **Escopo, fazer:**
  1. Mover o trecho para `public/colorblind-boot.js` e carregá-lo com script src antes do main.
  2. Remover unsafe-inline só de script-src em `vercel.json`, `index.html`, `docker/nginx.conf` e `public/_headers`.
  3. Rodar o build e procurar scripts embutidos no `dist/index.html`.
  4. Conferir o console no site após o deploy.
- **Escopo, NÃO fazer:** Não mexer em style-src nem na lista de hosts permitidos.
- **Arquivos/objetos:** `index.html`, `vercel.json`, `docker/nginx.conf`, `public/_headers`, `public/colorblind-boot.js` (novo)
- **Checklist de conclusão:**
  - [x] 🔄 Evidência reconfirmada na `main` do dia; fechado como **resolvido por terceiros** — `public/colorblind-boot.js` já existe (391 bytes) e é carregado antes do `main.tsx`
  - [x] `npm run build && grep -cE "<script>" dist/index.html` → **0** (só `type="module"` e `src="/colorblind-boot.js"`)
  - [x] `npm run check:csp` → `{"ok": true}`, 1031 arquivos, 19 na allowlist, 0 violações
  - [x] `grep -n "script-src [^;]*unsafe-inline" vercel.json index.html docker/nginx.conf public/_headers` → **0 linhas**
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: curl -sI no site de produção → script-src sem unsafe-inline, e a página carrega sem violação no console
  - [x] Inventário atualizado: N-143 → ✅ resolvido (E032) em `10-PLANEJADO-VS-IMPLEMENTADO.md` e na matriz
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E033 — Unificar a conferência de login usada pelas edges

- **Rastreio:** N-148, N-296, N-160
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E028, E029, E030, E032
- **Objetivo de negócio:** Só quem tem permissão real altera as transmissões, com uma única regra de login nas edges.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A N-148 descreve o helper `_shared/auth.ts` e o seu único usuário, mediamtx-proxy, hoje coberto pela checagem da plataforma. `_shared/replicate.ts:185-201` já confere com getClaims. O cadastro de papéis fica em `user_roles`.
- **Escopo, fazer:**
  1. Reescrever requireAuth com auth.getClaims e mover verifyJwt de `replicate.ts` para `auth.ts`, reexportando.
  2. Em mediamtx-proxy, para add e remove, consultar `user_roles` e exigir admin ou manager.
  3. Remover isAdmin e hasRole de `auth.ts`, substituídos pela consulta a `user_roles`.
  4. Testar token inválido, usuário sem papel e manager.
- **Escopo, NÃO fazer:** Não mudar as ações list e get nem a sanitização de nomes.
- **Arquivos/objetos:** `supabase/functions/_shared/auth.ts`, `supabase/functions/_shared/replicate.ts`, `supabase/functions/mediamtx-proxy/index.ts`, `supabase/functions/_shared/__tests__/auth_test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -n "atob" supabase/functions/_shared/auth.ts` → 0 linhas
  - [ ] `deno test supabase/functions/_shared/__tests__/auth_test.ts` → 0 falhas
  - [ ] `deno check supabase/functions/mediamtx-proxy/index.ts` → sem erro
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: POST em mediamtx-proxy com action add por usuário operator → 403; list pelo mesmo usuário → não 403
  - [ ] Inventário atualizado: N-148, N-296 → resolvido (E033)
  - [ ] Inventário atualizado: N-160 → parcial, fecha em E037
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR e republicar mediamtx-proxy e as edges insightface.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E034 — Exigir usuário logado nas edges de análise de imagem

- **Rastreio:** N-160
- **Onda / ordem:** Onda 2 · depois de E033 · paralelizável com E030, E032, E037, E038
- **Objetivo de negócio:** A conta de IA paga só é gasta por usuário do sistema.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A N-160 lista 6 edges de análise de imagem que só dependem da checagem padrão da plataforma. As `insightface-*` já conferem o usuário com verifyJwt. `public-api/index.ts:222` chama compare-faces com a chave de serviço. get-mapbox-token fica pública por desenho (N-159). ⚠ confirmar o `verify_jwt` publicado de cada uma.
- **Escopo, fazer:**
  1. Criar exigirUsuarioOuServico em `_shared/auth.ts`: aceita usuário válido ou a chave de serviço.
  2. Aplicar nas 6 edges, logo após o OPTIONS, respondendo 401.
  3. Conferir que os chamadores do front usam functions.invoke com sessão.
  4. Publicar as 6 edges, junto com as que o dono indicar fora do repositório.
- **Escopo, NÃO fazer:** Não trocar modelo, prompt ou formato de resposta e não mexer nas edges insightface.
- **Arquivos/objetos:** `supabase/functions/_shared/auth.ts`, `supabase/functions/analyze-image/index.ts`, `supabase/functions/analyze-license-plate/index.ts`, `supabase/functions/compare-faces/index.ts`, `supabase/functions/detect-behavior/index.ts`, `supabase/functions/detect-faces/index.ts`, `supabase/functions/generate-face-encoding/index.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -rl "exigirUsuarioOuServico" supabase/functions --include=index.ts | wc -l` → 6 ou mais
  - [ ] `deno check` nas 6 edges → sem erro
  - [ ] `npx vitest run src/hooks/__tests__/useContinuousAnalysis.test.tsx` → 0 falhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: POST em analyze-image só com a chave pública → 401; com sessão de usuário → não 401
  - [ ] Inventário atualizado: N-160 → parcial, fecha em E037
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR e republicar as edges.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E035 — Preparar o limite de uso por usuário guardado no banco

- **Rastreio:** N-149
- **Onda / ordem:** Onda 2 · depois de E022, E034 · paralelizável com E030, E032, E037, E038
- **Objetivo de negócio:** O gasto com IA fica limitado por pessoa, e não por instância do servidor.
- **Tipo:** banco · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `_shared/rateLimiter.ts:11` conta em um Map na memória da instância e usa o IP como chave. 36 edges usam. O contador zera a cada instância nova, então os limites de 10, 20 e 60 por minuto não são firmes. Os guias prometem outros valores.
- **Escopo, fazer:**
  1. Escrever migration com tabela `rate_limit_hits` (RLS, sem GRANT a authenticated), função `consume_rate_limit` e limpeza diária.
  2. Adicionar checkRateLimitPersistente: chave por usuário, com volta ao modo em memória se a função não existir.
  3. Usar nas 6 edges de IA e nos 2 envios de aviso.
  4. Medir a latência extra em Postgres descartável e deixar a PR aberta.
- **Escopo, NÃO fazer:** Não aplicar em produção e não trocar o limitador das demais edges.
- **Arquivos/objetos:** `supabase/functions/_shared/rateLimiter.ts`, `supabase/migrations/<timestamp>_rate_limit_persistente.sql` (nova), `supabase/functions/_shared/__tests__/rateLimiter_test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npm run check:migrations` → sai 0
  - [ ] No Postgres descartável, 11 chamadas de `consume_rate_limit` com limite 10 → a 11ª devolve false
  - [ ] deno test do rateLimiter com a função ausente → cai no modo em memória
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-149 → parcial, fecha em E041
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Fechar a PR sem mesclar.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
