# Onda 2: Acesso, segurança e privacidade (parte 2 de 3)

### E036 — Aplicar o limite por usuário em produção e publicar as edges

- **Rastreio:** N-149
- **Onda / ordem:** Onda 2 · depois de E035 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Um uso exagerado passa a ser barrado mesmo com várias instâncias.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Depende da migration de E035. As edges funcionam sem ela, por causa da volta ao modo em memória, então a ordem segura é banco primeiro e edges depois.
- **Escopo, fazer:**
  1. Com aprovação, mesclar e aplicar a migration.
  2. Publicar as 6 edges de IA, send-alert-notification e send-telegram.
  3. Fazer 11 chamadas seguidas com um usuário de teste.
  4. Registrar os limites reais em `docs/API.md`.
- **Escopo, NÃO fazer:** Não testar com imagem de pessoa real e não baixar os limites atuais.
- **Arquivos/objetos:** `docs/API.md`, `docs/estado/BANCO-ESTADO-REAL.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Estado anterior registrado (definição atual ou contagem de linhas) antes de aplicar
  - [ ] `select to_regclass('public.rate_limit_hits')` → não nulo
  - [ ] `select has_table_privilege('authenticated', 'public.rate_limit_hits', 'select')` → false
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: 11ª chamada em 1 minuto a analyze-image pelo mesmo usuário → 429 com Retry-After
  - [ ] Inventário atualizado: N-149 → parcial, fecha em E041
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Apagar a função `consume_rate_limit`; as edges voltam ao modo em memória.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E037 — Buscar no servidor os destinatários dos avisos enviados pela tela

- **Rastreio:** N-160
- **Onda / ordem:** Onda 2 · depois de E033 · paralelizável com E034, E035, E038, E040
- **Objetivo de negócio:** Os avisos só saem para contatos cadastrados e o botão de teste funciona.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** send-alert-notification lê canais e destinatários do corpo e não identifica o usuário. O teste em `useNotificationConfig.ts:132` manda emailRecipients fora de recipients e o de `useNotifications.ts:233` não manda alertId, cameraName nem timestamp, exigidos em `_shared/validation.ts:131-170`. Chamadas internas usam a chave de serviço.
- **Escopo, fazer:**
  1. Se vier a chave de serviço, manter o contrato atual.
  2. Se vier usuário, ignorar recipients e telegram do corpo e ler `notification_configs` e a configuração do Telegram dele.
  3. Aplicar a mesma regra em send-telegram, exceto o teste de token do próprio usuário.
  4. Corrigir os dois botões de teste e `usePlateDetections.ts:111-123` para o contrato do schema.
- **Escopo, NÃO fazer:** Não mudar chamadas internas (regras, saúde de câmera, webhook) e não criar canal novo.
- **Arquivos/objetos:** `supabase/functions/send-alert-notification/index.ts`, `supabase/functions/send-telegram/index.ts`, `src/components/notification-settings/useNotificationConfig.ts`, `src/hooks/useNotifications.ts`, `src/hooks/usePlateDetections.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `deno test supabase/functions/_shared/__tests__/alertNotificationChannels_test.ts` → 0 falhas
  - [ ] `npx vitest run src/hooks/__tests__/usePlateDetections.test.tsx` → 0 falhas
  - [ ] `grep -n "emailRecipients" src/components/notification-settings/useNotificationConfig.ts` → 0 linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Teste de e-mail pela tela → resposta 200 com results.email preenchido, sem 400 de validação
  - [ ] Inventário atualizado: N-160 → resolvido (E037)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR e republicar as duas edges.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E038 — Fazer as permissões finas valerem em alertas e PTZ

- **Rastreio:** N-166
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E035, E037, E039, E040
- **Objetivo de negócio:** Conceder ou negar uma permissão a uma pessoa passa a mudar o que ela consegue fazer.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `capabilities.ts` define 21 permissões e UserManagementPage permite concedê-las. Na tela só cameras.manage é respeitada (`CamerasPage.tsx:316,329`). `camera-ptz-control/index.ts:463-466` decide por papel, então uma concessão cameras.ptz.control não tem efeito. A RPC `has_capability` existe (20260727201301:154).
- **Escopo, fazer:**
  1. Em AlertsPage, usar alerts.acknowledge no tratamento em lote.
  2. Em camera-ptz-control, trocar a checagem de papel por `has_capability`(user.id, cameras.ptz.control) com a chave de serviço.
  3. Testar viewer com concessão, operator com negação e operator comum.
- **Escopo, NÃO fazer:** Não mudar policies do banco nem o catálogo de permissões; os botões de apagar gravação ficam para a etapa E050.
- **Arquivos/objetos:** `src/pages/AlertsPage.tsx`, `supabase/functions/camera-ptz-control/index.ts`
- **Checklist de conclusão:**
  - [x] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [x] `grep -c "RequireCapability" src/pages/AlertsPage.tsx` → 1 ou mais
  - [x] `grep -n "has_capability" supabase/functions/camera-ptz-control/index.ts` → 1 linha
  - [x] `npx vitest run src/__tests__/components/requireCapability.test.tsx` → 0 falhas
  - [x] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [x] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [x] Em produção: Operator com negação de cameras.ptz.control chama camera-ptz-control → 403; sem negação → não 403
  - [x] Inventário atualizado: N-166 → resolvido (E038)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR e republicar camera-ptz-control.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E039 — Mascarar segredo e dado pessoal em todo registro das edges

- **Rastreio:** N-152
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E038, E041, E042, E043
- **Objetivo de negócio:** Placa, e-mail e telefone deixam de ficar nos registros do servidor.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `_shared/logger.ts:33-57` serializa os dados sem filtro. `analyze-license-plate/index.ts:120` registra a placa e `send-telegram/index.ts:58` o chatId. `_shared/maskSecrets.ts` mascara senha e token, mas não dado pessoal. 32 `index.ts` usam console direto, só 4 deles com máscara.
- **Escopo, fazer:**
  1. Criar maskPii em `maskSecrets.ts` para email, phone, plate, chatId, `full_name` e cpf.
  2. Aplicar maskSecrets e maskPii dentro de Logger.log.
  3. Trocar `console.*` por createLogger nos `index.ts` que ainda usam console.
  4. Cobrir com teste em `_shared/__tests__/maskSecrets_test.ts`.
- **Escopo, NÃO fazer:** Não mudar o que é gravado em `audit_logs` nem o nível dos registros.
- **Arquivos/objetos:** `supabase/functions/_shared/logger.ts`, `supabase/functions/_shared/maskSecrets.ts`, `supabase/functions/_shared/__tests__/maskSecrets_test.ts`, `supabase/functions/analyze-license-plate/index.ts`, `supabase/functions/send-telegram/index.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `deno test supabase/functions/_shared/__tests__/maskSecrets_test.ts` → 0 falhas, com casos de placa, e-mail e telefone
  - [ ] `grep -rlE "console\.(log|error|warn)\(" supabase/functions/*/index.ts | wc -l` → 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Registro da edge analyze-license-plate após uma leitura → campo plate mascarado
  - [ ] Inventário atualizado: N-152 → resolvido (E039)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR e republicar as edges tocadas.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E040 — Deixar só os endereços atuais na lista de origens aceitas pelas edges

- **Rastreio:** OBS-10-05
- **Onda / ordem:** Onda 2 · depois de E006 · paralelizável com E037, E038, E041, E042
- **Objetivo de negócio:** As funções do servidor respondem ao site que o cliente usa hoje, e não a ambientes que já foram abandonados.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `supabase/functions/_shared/cors.ts:4-5` aceita visao-v2-promo-brindes-2027 e visao-v2-kappa na Vercel; as linhas 6-7 e 20-21 ainda aceitam endereços do Lovable, que o projeto deixou em 31/07. 43 edges importam o arquivo, e nenhum workflow publica edge. O endereço oficial de hoje e se visao-v2.vercel.app também é usado: ⚠ confirmar (N-302).
- **Escopo, fazer:**
  1. Com o endereço oficial confirmado na N-302, ajuste `ALLOWED_ORIGINS` para ele, os apelidos em uso e localhost.
  2. Remova as duas origens fixas e as duas expressões do Lovable; mantenha a das prévias `visao-v2-*.vercel.app`.
  3. Crie teste Deno com 4 casos: produção, prévia da Vercel, localhost e origem desconhecida (devolve a de produção).
  4. Liste as edges que importam `_shared/cors.ts` e publique cada uma; anote a lista na PR.
- **Escopo, NÃO fazer:** Não abrir a lista para qualquer origem e não mexer no login Google nesta PR (N-146).
- **Arquivos/objetos:** `supabase/functions/_shared/cors.ts`, `supabase/functions/_shared/__tests__/cors_test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -c lovable supabase/functions/_shared/cors.ts` → 0
  - [ ] `deno test supabase/functions/_shared/__tests__/cors_test.ts` → 4 passed
  - [ ] OPTIONS em /functions/v1/health com Origin de produção → access-control-allow-origin igual à origem enviada
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: no site publicado, abrir uma tela que chama edge (ex.: /settings, exportar configuração) sem erro de CORS no console
  - [ ] Inventário atualizado: OBS-10-05 → resolvido (E040)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit e publicar de novo as mesmas edges.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E041 — Ler a configuração real do login no Supabase Auth

- **Rastreio:** N-129, N-145, N-147, N-149
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E038, E039, E040, E043
- **Objetivo de negócio:** O dono passa a saber quais travas de senha, sessão e tentativas valem de verdade.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `supabase/config.toml` não tem seção [auth] e em 02/12 a API de gestão devolveu 403 em /config/auth (`docs/SECURITY_BEST_PRACTICES.md`). Os documentos dizem 15 min e 1 h de sessão. ⚠ Nada disso foi visto em produção.
- **Escopo, fazer:**
  1. Tentar GET /v1/projects/pmzxbffnbenkmzpnbehb/config/auth; se 403, ler no painel, em Authentication.
  2. Anotar: mínimo de senha, classes exigidas, senha vazada, confirmação de e-mail, validade do token, rotação do refresh, limites de tentativa.
  3. Registrar a tabela datada em `docs/estado/11-CREDENCIAIS-PRODUCAO.md`.
  4. Se tudo já bater com a regra do front → fechar E042; se não → levar a lista à decisão D14.
- **Escopo, NÃO fazer:** Não alterar nenhum valor e não registrar segredo de provedor ou de SMTP.
- **Arquivos/objetos:** `docs/estado/11-CREDENCIAIS-PRODUCAO.md`
- **Checklist de conclusão:**
  - [x] 🔄 Evidência reconfirmada na `main` do dia — a seção 5.3 já existia (medida em 26/12); completada em 27/12 pela API de gestão
  - [x] Leitura de `GET /v1/projects/pmzxbffnbenkmzpnbehb/config/auth` → **7 valores** anotados com data na seção 5.4 de `docs/estado/11-CREDENCIAIS-PRODUCAO.md` (o token em `~/.supabase/access-token` passou a existir)
  - [x] `grep -n "password_min_length" docs/estado/11-CREDENCIAIS-PRODUCAO.md` → **1 linha** com valor (`6`)
  - [x] Resultado registrado: **fechar a E041**. Confirmado o que a medição indireta suspeitava — servidor aceita 6 caracteres sem classe, cadastro aberto, sem captcha; `jwt_exp` 1 h e rotação de refresh **corretos**. As divergências vão para a **E042**.
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-149 → resolvido (E041)
  - [ ] Inventário atualizado: N-129 → parcial, fecha em E042; N-145 → parcial, fecha em E042; N-147 → parcial, fecha em E188
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Remover a tabela do documento.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

- **Resultado (2026-12-27):** ✅ medido na fonte oficial pela Management API. Tabela na seção 5.4 do documento.

### E042 — Aplicar no Supabase Auth a política de senha, sessão e tentativas

- **Rastreio:** N-129, N-145, N-147
- **Onda / ordem:** Onda 2 · depois de E041 · paralelizável com E039, E040, E043, E044
- **Objetivo de negócio:** Senha fraca passa a ser recusada também por fora da tela.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D14 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** A regra existe só no navegador (`src/lib/passwordPolicy.ts`: mínimo 8 e 3 de 5 requisitos). O servidor aceita o que estiver configurado no projeto pmzxbffnbenkmzpnbehb. Os valores atuais saem da etapa E041.
- **Escopo, fazer:**
  1. Com aprovação, ajustar no painel ou por PATCH /config/auth: mínimo 8, senha vazada ligada se o plano permitir, confirmação de e-mail e validade escolhidas.
  2. Reler a configuração e comparar com a decisão.
  3. Atualizar o valor único em `docs/AUTHENTICATION.md`, seção 11.
- **Escopo, NÃO fazer:** Não exigir troca de senha de quem já usa o sistema e não mexer em provedores externos.
- **Arquivos/objetos:** `docs/AUTHENTICATION.md`, `docs/estado/11-CREDENCIAIS-PRODUCAO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D14 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] GET /config/auth ou painel → `password_min_length` maior ou igual a 8
  - [ ] Cadastro de teste com senha de 6 caracteres direto na API de Auth → 422
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: POST /auth/v1/signup com senha de 6 caracteres → recusado
  - [ ] Inventário atualizado: N-129, N-145 → resolvido (E042)
  - [ ] Inventário atualizado: N-147 → parcial, fecha em E188
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Voltar aos valores anotados em E041.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E043 — Cobrir com teste a sessão, a rota protegida e a tela de erro que envolvem o app

- **Rastreio:** N-369, N-375
- **Onda / ordem:** Onda 2 · depois de E005 · paralelizável com E041, E042, E044, E045
- **Objetivo de negócio:** Uma mudança que libere página sem login ou deixe a tela branca passa a reprovar antes de ir ao ar.
- **Tipo:** teste · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `AuthContext.tsx`, `ProtectedRoute.tsx` e `ErrorBoundary.tsx` envolvem todas as páginas e nenhum teste os importa de verdade: os arquivos que citam `AuthContext` usam `vi.mock`. `src/contexts/__tests__` só cobre o tema daltônico. `useUserRole` já tem teste. Também sem teste: `NotificationContext.tsx` (195 linhas).
- **Escopo, fazer:**
  1. `AuthContext`: sessão inicial, evento de login e de saída, `signOut("idle")` marca `idleExpiredAt`, `useAuth` fora do provedor lança erro.
  2. `ProtectedRoute`: sem usuário vai a `/auth`, papel insuficiente vai a `/acesso-negado`, papel carregando mostra esqueleto e não o conteúdo.
  3. `ErrorBoundary`: filho que lança mostra "Algo deu errado", chama `errorReporter` e "Tentar novamente" remonta.
  4. `NotificationContext`: contador de não lidos sobe com alerta novo e zera com `resetUnreadAlerts`.
- **Escopo, NÃO fazer:** Não testar `previewAuthStorage.ts` (gerado pelo Lovable) nem mudar comportamento; defeito achado vira PR própria.
- **Arquivos/objetos:** `src/contexts/__tests__/AuthContext.test.tsx` (novo), `src/contexts/__tests__/NotificationContext.test.tsx` (novo), `src/components/__tests__/ProtectedRoute.test.tsx` (novo), `src/components/__tests__/ErrorBoundary.test.tsx` (novo)
- **Checklist de conclusão:**
  - [x] `npx vitest run src/contexts src/components/__tests__/ProtectedRoute.test.tsx src/components/__tests__/ErrorBoundary.test.tsx` → **5 arquivos / 31 testes passando**
  - [x] `grep -c "vi.mock('@/contexts/AuthContext'" src/contexts/__tests__/AuthContext.test.tsx` → **0**
  - [x] Comentar o bloco do `minRole` em `ProtectedRoute.tsx` localmente → **reprova** (`papel insuficiente redireciona para /acesso-negado` falha; arquivo restaurado em seguida)
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-375 → resolvido (E043)
  - [ ] Inventário atualizado: N-369 → parcial, fecha em E134
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR; só arquivos de teste.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

- **Resultado (2026-12-27):** ✅ **resolvido por terceiros** — os 4 arquivos de teste já existiam na `main` e cobrem os 15 casos do escopo, com prova de mutação.
