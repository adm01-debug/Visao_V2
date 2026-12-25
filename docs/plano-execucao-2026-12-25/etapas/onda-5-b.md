# Onda 5: Base: banco, publicação, testes (parte 2 de 4)

### E100 — Validar com schema o corpo das edges de equipamento

- **Rastreio:** N-151
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E098, E099, E101, E102
- **Objetivo de negócio:** Comando mal formado não chega à câmera nem ao gravador.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** camera-port-probe:147, camera-ptz-control:453, nvr-recording-download:650, nvr-recording-convert:201, onvif-autodiscover:219, ptz-backends-test:101, ptz-onvif-discover:142, ptz-presets-import:135 e rtsp-preview:80 leem o JSON com cast ou sem checagem de tipo. O padrão do repo é validateInput em `_shared/validation.ts`.
- **Escopo, fazer:**
  1. Criar um schema por edge em `_shared/equipmentSchemas.ts`, com uuid, porta de 1 a 65535 e limites de texto.
  2. Trocar o cast por validateInput mantendo os códigos de erro que o front já trata.
  3. Testar um corpo válido e um inválido por schema.
  4. Publicar as 9 edges.
- **Escopo, NÃO fazer:** Não mudar regras de negócio, transporte por relé nem nomes de campos.
- **Arquivos/objetos:** `supabase/functions/_shared/equipmentSchemas.ts` (novo), `supabase/functions/camera-port-probe/index.ts`, `supabase/functions/camera-ptz-control/index.ts`, `supabase/functions/nvr-recording-download/index.ts`, `supabase/functions/nvr-recording-convert/index.ts`, `supabase/functions/onvif-autodiscover/index.ts`, `supabase/functions/ptz-backends-test/index.ts`, `supabase/functions/ptz-onvif-discover/index.ts`, `supabase/functions/ptz-presets-import/index.ts`, `supabase/functions/rtsp-preview/index.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] grep -L "validateInput" nos 9 `index.ts` → 0 arquivos
  - [ ] `deno test supabase/functions/_shared/__tests__/equipmentSchemas_test.ts` → 0 falhas
  - [ ] deno check nas 9 edges → sem erro
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: POST em camera-ptz-control com `camera_id` que não é uuid, usuário operator → 400
  - [ ] Inventário atualizado: N-151 → parcial, fecha em E101
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR e republicar as 9 edges.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E101 — Validar com schema o corpo das edges de mídia, evidência e administração

- **Rastreio:** N-151
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E099, E100, E102, E103
- **Objetivo de negócio:** Pedido mal formado recebe erro claro em vez de falha interna.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** evidence-seal:75, evidence-share:162, forget-user-media:64, resolve-media-url:149, wizard-apply-camera-setup:57, agent-pair:51, alertmanager-silence:299, telegram-config:69, webhook-test:80 e monitoring-center-test-event:52 leem o corpo sem schema. As rotinas de cron ficam fora: o corpo delas vem do próprio banco.
- **Escopo, fazer:**
  1. Criar os schemas em `_shared/adminSchemas.ts`, um por edge.
  2. Trocar cast e checagem solta por validateInput, preservando os erros que as telas mostram.
  3. Testar um corpo válido e um inválido por schema.
  4. Publicar as 10 edges.
- **Escopo, NÃO fazer:** Não alterar a prova gravada pelo selo nem a ordem da purga de mídia.
- **Arquivos/objetos:** `supabase/functions/_shared/adminSchemas.ts` (novo), `supabase/functions/evidence-seal/index.ts`, `supabase/functions/evidence-share/index.ts`, `supabase/functions/forget-user-media/index.ts`, `supabase/functions/resolve-media-url/index.ts`, `supabase/functions/wizard-apply-camera-setup/index.ts`, `supabase/functions/agent-pair/index.ts`, `supabase/functions/alertmanager-silence/index.ts`, `supabase/functions/telegram-config/index.ts`, `supabase/functions/webhook-test/index.ts`, `supabase/functions/monitoring-center-test-event/index.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] grep -L "validateInput" nos 10 `index.ts` → 0 arquivos
  - [ ] `deno test supabase/functions/_shared/__tests__/adminSchemas_test.ts` → 0 falhas
  - [ ] `npx vitest run src/__tests__/components/telegramConfigServer.test.tsx` → 0 falhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: POST em evidence-seal com corpo vazio e usuário logado → 400 com o campo que falta
  - [ ] Inventário atualizado: N-151 → resolvido (E101)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR e republicar as 10 edges.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E102 — Declarar as 90 edges no `config.toml` com o acesso que vale em produção

- **Rastreio:** N-301
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E100, E101, E104, E106
- **Objetivo de negócio:** Republicar uma edge deixa de poder derrubar relatórios, agente ou Telegram.
- **Tipo:** infra · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `supabase/config.toml` tem 35 blocos para 90 pastas. As 55 sem bloco voltam a `verify_jwt` true no próximo envio pelo CLI. Entre elas estão csp-report, ingest-auth, telegram-bot, agent-ingest, device-connect e evidence-share, chamadas sem sessão de usuário.
- **Escopo, fazer:**
  1. Ler `verify_jwt` de cada função em GET /v1/projects/pmzxbffnbenkmzpnbehb/functions.
  2. Criar o bloco das 55 com o valor atual e um comentário de uma linha com o motivo quando for false.
  3. Criar `scripts/check-edge-config.mjs`: falha se pasta sem bloco ou bloco sem pasta.
  4. Ligar o gate em check:edge-config no `package.json`.
- **Escopo, NÃO fazer:** Não mudar nenhum valor de acesso nesta PR: só declarar o que já vale.
- **Arquivos/objetos:** `supabase/config.toml`, `scripts/check-edge-config.mjs` (novo), `package.json`, `scripts/README.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npm run check:edge-config` → sai 0
  - [ ] `grep -c "^\[functions\." supabase/config.toml` → igual ao número de pastas de edge
  - [ ] Diferenças entre `config.toml` e a API de gestão → 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: POST em csp-report sem sessão, após republicar → não 401
  - [ ] Inventário atualizado: N-301 → resolvido (E102)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; nada muda em produção até a próxima publicação.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E103 — Publicar as edges alteradas automaticamente após o merge

- **Rastreio:** N-297
- **Onda / ordem:** Onda 5 · depois de E098, E102 · paralelizável com E100, E101, E104, E105
- **Objetivo de negócio:** A correção de servidor vai ao ar junto com a tela, sem passo manual.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D30 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** Nenhum workflow roda supabase functions deploy; a publicação é na mão, pelo runbook. Precisa do segredo `SUPABASE_ACCESS_TOKEN` no GitHub, que hoje não existe (⚠ confirmar em Settings, Secrets).
- **Escopo, fazer:**
  1. Criar `deploy-edges.yml`: roda em push na main que toque supabase/functions, em ambiente com aprovação.
  2. Publicar só as pastas alteradas; se mudou `_shared`, as que importam o arquivo.
  3. Parar se a PR trouxer migration ainda não aplicada, com aviso.
  4. Com aprovação, cadastrar o segredo e testar com uma edge de baixo risco.
- **Escopo, NÃO fazer:** Não aplicar migration pelo workflow e não usar `pull_request_target`.
- **Arquivos/objetos:** `.github/workflows/deploy-edges.yml` (novo), `docs/runbooks/DeployEdgeFunctions.md`, `docs/agentes/github-ci.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D30 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Merge que só altera a edge health → execução do workflow publica 1 função
  - [ ] `npm run db:check:edge-version após o merge` → 0 atrasadas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: `updated_at` da edge alterada na API de gestão → posterior ao merge
  - [ ] Inventário atualizado: N-297 → resolvido (E103)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Desativar o workflow e voltar ao runbook manual.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E104 — Neutralizar a migration de agendamento que já foi superada

- **Rastreio:** OBS-BANCO-01
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E101, E102, E103, E107
- **Objetivo de negócio:** Ninguém derruba a frequência das rotinas por engano ao aplicar as migrations pendentes.
- **Tipo:** banco · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `20261203210000_espalha_crons_startup_timeout.sql` chama `cron.alter_job` por número (31, 32, 33...). `BANCO-ESTADO-REAL.md` §7 registra que ela não tem como ser aplicada (o job 36 não existe) e que o efeito já está em produção. A 20261211100000 desfez a parte que levou 8 rotinas de minuto para hora. Um db push rodaria o arquivo antigo.
- **Escopo, fazer:**
  1. Confirme em `schema_migrations` (só leitura) que a versão 20261203210000 não consta; se constar, pare e registre.
  2. Troque o corpo por um bloco sem efeito (RAISE NOTICE) dentro de BEGIN/COMMIT, com o motivo e a migration que a substitui.
  3. Mantenha o nome do arquivo e o bloco ROLLBACK (nada a desfazer).
  4. Rode npm run check:migrations e, com `PG_SCRATCH_URL` de um Postgres descartável, npm run check:migrations:scratch.
- **Escopo, NÃO fazer:** Não rodar nada em cron.job de produção e não apagar o arquivo, citado por outras migrations e por 2 scripts.
- **Arquivos/objetos:** `supabase/migrations/20261203210000_espalha_crons_startup_timeout.sql`, `supabase/migrations/20261211100000_restaura_cadencia_por_minuto_dos_crons.sql`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -cE "^SELECT cron.alter_job" supabase/migrations/20261203210000_espalha_crons_startup_timeout.sql` → 0
  - [ ] `npm run check:migrations` → sai 0
  - [ ] `PG_SCRATCH_URL`=`<descartável>` npm run check:migrations:scratch → 0 erro do repo
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: OBS-BANCO-01 → resolvido (E104)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit; nenhuma mudança chega ao banco.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E105 — Preparar um banco local descartável para os testes de tela

- **Rastreio:** OBS-12-01
- **Onda / ordem:** Onda 5 · depois de E104 · paralelizável com E101, E103, E107, E108
- **Objetivo de negócio:** Os testes automáticos passam a ter um banco próprio, sem criar usuário nem papel no banco dos clientes.
- **Tipo:** teste · **Risco:** R2 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** D11 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `.env`.test:4 já prevê http://localhost:54321, mas nada sobe esse banco. `tests/e2e/global-setup.ts` cria usuário (:285) e troca o papel dele em `user_roles` (:353-359) no projeto que estiver configurado. Em 02/12 isso era produção (12-SESSAO §5.5). As migrations já se aplicam do zero (`scripts/README.md:18`).
- **Escopo, fazer:**
  1. Escreva `scripts/e2e-banco-local.mjs`: sobe o Supabase local pela CLI (npx supabase, versão fixa), aplica as migrations e imprime as variáveis.
  2. Crie o mínimo de dado que as specs exigem com um seed só de teste, sem dado de cliente.
  3. Rode as 30 entradas de tests/e2e contra ele e anote o que passa, o que falha e por quê.
  4. Documente o comando em `scripts/README.md`.
- **Escopo, NÃO fazer:** Não mudar workflow nesta PR e não apontar o script para nenhum projeto da nuvem.
- **Arquivos/objetos:** `scripts/e2e-banco-local.mjs` (novo), `tests/e2e/global-setup.ts`, `.env.test`, `scripts/README.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D11 registrada em `decisoes.md`
  - [ ] `node scripts/e2e-banco-local.mjs` → sai 0 e mostra `VITE_SUPABASE_URL` com localhost
  - [ ] node `scripts/e2e-banco-local.mjs` com URL `*.supabase.co` no ambiente → sai diferente de 0
  - [ ] npx playwright test `tests/e2e/filters-lifecycle.spec.ts` contra o banco local → 0 falha
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: OBS-12-01 → parcial, fecha em E106
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Apagar o script e o seed de teste.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E106 — Trocar o CI dos testes de tela para o banco de teste

- **Rastreio:** OBS-12-01
- **Onda / ordem:** Onda 5 · depois de E105 · paralelizável com E103, E107, E108, E109
- **Objetivo de negócio:** Nenhuma rodada de teste escreve mais no banco de produção.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D11 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `.github/workflows/e2e-playwright.yml:106-130` usa o segredo `VITE_SUPABASE_URL` e, sem ele, o `.env`.production. O job também recebe a chave de serviço e roda em toda PR e push na main. `qa-console-full.yml:41` e `pr-test-suite.yml:370` usam segredos do mesmo tipo. Para qual projeto os segredos apontam: ⚠ confirmar.
- **Escopo, fazer:**
  1. No `e2e-playwright.yml`, suba o banco local antes do build e use as variáveis que o script imprime.
  2. Tire do job a chave de serviço de produção e a queda para `.env`.production; se a URL for `*.supabase.co`, o job falha.
  3. Aplique a mesma trava em `qa-console-full.yml` e no job de E2E do `pr-test-suite.yml`.
  4. Depois de 3 rodadas verdes, peça ao dono para tirar a conta de teste do banco de produção.
- **Escopo, NÃO fazer:** Não apagar conta nem segredo sem APROVADO e não desligar specs para ficar verde.
- **Arquivos/objetos:** `.github/workflows/e2e-playwright.yml`, `.github/workflows/qa-console-full.yml`, `.github/workflows/pr-test-suite.yml`, `tests/e2e/global-setup.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D11 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `grep -c "env.production" .github/workflows/e2e-playwright.yml` → 0
  - [ ] Log do job mostra `VITE_SUPABASE_URL` com localhost
  - [ ] Último acesso da conta de teste em auth.users de produção não muda depois de uma rodada (só leitura)
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: o último acesso da conta de teste em produção fica parado depois de 3 rodadas do CI
  - [ ] Inventário atualizado: OBS-12-01 → resolvido (E106)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter o commit dos 3 workflows.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E107 — Medir em produção quais telas de câmera e alarme já têm uso real

- **Rastreio:** N-023, N-024, N-025, N-026, N-049, N-095
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E105, E106, E108, E109
- **Objetivo de negócio:** Saber o que já é usado evita gastar esforço em tela que ninguém abriu.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A auditoria deixou 6 áreas como "runtime não verificado": NVRs, visualizações favoritas, agendamentos e máscaras, dispositivos por registro, tratamento de alertas e atestados. O código está ligado; falta contar linhas e datas. Banco não visto nesta sessão (⚠ confirmar acesso de leitura).
- **Escopo, fazer:**
  1. Rodar só SELECT: count(*) e max(`created_at`) de nvrs, `monitor_groups`, `camera_schedules`, `camera_schedule_runs`, `motion_masks`.
  2. Idem para `device_registrations`, `event_alert_treatments` e `timeline_attestations`.
  3. Classificar: linha criada por usuário real nos últimos 30 dias = em uso; zero = pronto sem uso.
  4. Gravar o quadro na auditoria-mestre, uma linha por item, com data e consulta usada.
- **Escopo, NÃO fazer:** Não inserir linha de teste em produção; não copiar dado pessoal para o documento.
- **Arquivos/objetos:** `docs/estado/10-PLANEJADO-VS-IMPLEMENTADO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] 8 consultas executadas → 8 pares contagem e data no documento
  - [ ] `git diff --stat` → só arquivos em docs/
  - [ ] Se `camera_schedules` > 0 e `camera_schedule_runs` = 0 → issue aberta sobre o executor
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-024, N-026, N-049, N-095 → resolvido (E107)
  - [ ] Inventário atualizado: N-023 → parcial, fecha em E151; N-025 → parcial, fecha em E149
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** git revert do commit do documento.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E108 — Confirmar o backup do banco e corrigir os guias de recuperação

- **Rastreio:** N-293, N-278
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E105, E106, E107, E110
- **Objetivo de negócio:** O dono sabe quanto perderia em uma falha e o que de fato está guardado.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `BACKUP_RECOVERY.md` só afirma que o plano Pro faz backup. `BACKUP.md` descreve `backup-db.sh`, cron e meta de 1 h que não existem, e exporta `face_encodings`, tabela inexistente. ⚠ Plano, frequência e retenção do projeto pmzxbffnbenkmzpnbehb nunca foram vistos.
- **Escopo, fazer:**
  1. Ler GET /v1/projects/pmzxbffnbenkmzpnbehb/database/backups ou o painel: plano, último backup, retenção, PITR.
  2. Contar objetos por bucket: o backup do banco não inclui arquivos.
  3. Reescrever `BACKUP.md` com o que existe e transformar `BACKUP_RECOVERY.md` em link para ele.
  4. Se não houver backup automático → levar já à decisão D20; se houver → seguir para E109.
- **Escopo, NÃO fazer:** Não gerar cópia do banco nem guardar arquivo de backup no repositório.
- **Arquivos/objetos:** `docs/BACKUP.md`, `docs/BACKUP_RECOVERY.md`, `docs/estado/11-CREDENCIAIS-PRODUCAO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Leitura de backups → data do último e retenção anotadas em `docs/BACKUP.md`
  - [ ] `grep -nE "backup-db\.sh|face_encodings|configService" docs/BACKUP.md` → 0 linhas
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-293 → resolvido (E108)
  - [ ] Inventário atualizado: N-278 → parcial, fecha em E109
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E109 — Restaurar um backup em projeto descartável e medir o tempo

- **Rastreio:** N-278
- **Onda / ordem:** Onda 5 · depois de E108 · paralelizável com E106, E107, E110, E111
- **Objetivo de negócio:** A recuperação deixa de ser promessa: há um tempo medido e um passo a passo testado.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D20 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** Nunca houve teste de restauração. Precisa de um projeto temporário no Supabase ou de um Postgres local, com custo a aprovar. O esquema do zero já foi ensaiado: 463 de 467 migrations, 0 erro do repositório (`scripts/README.md`, 18/12).
- **Escopo, fazer:**
  1. Com aprovação do custo, restaurar o último backup em ambiente isolado e cronometrar.
  2. Comparar contagem de tabelas, policies, funções e linhas com produção.
  3. Escrever `docs/runbooks/RestauracaoBanco.md` com os passos e o tempo.
  4. Apagar o ambiente e as cópias ao terminar.
- **Escopo, NÃO fazer:** Não restaurar por cima da produção e não deixar cópia com dado pessoal depois do teste.
- **Arquivos/objetos:** `docs/runbooks/RestauracaoBanco.md` (novo), `docs/runbooks/README.md`, `docs/BACKUP.md`
- **Checklist de conclusão:**
  - [ ] Resposta de D20 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Tabelas com RLS no ambiente restaurado → mesmo número de produção
  - [ ] Tempo total em minutos registrado no runbook → 1 valor
  - [ ] Ambiente temporário após o teste → não existe
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-278 → resolvido (E109)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Apagar o ambiente temporário.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E110 — Ler os avisos de segurança e desempenho do Supabase

- **Rastreio:** N-292
- **Onda / ordem:** Onda 5 · depois de E005 · paralelizável com E108, E109, E111, E112
- **Objetivo de negócio:** O dono recebe a lista real do que o próprio Supabase recomenda corrigir.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Nenhum script do repositório lê os advisors. 16-REPO-VS-PRODUCAO mediu 5 checagens de catálogo com zero achado (RLS, `search_path`, índices inválidos, gatilhos, constraints), mas não chaves estrangeiras sem índice nem os demais avisos.
- **Escopo, fazer:**
  1. Ler GET /v1/projects/pmzxbffnbenkmzpnbehb/advisors/security e /advisors/performance, ou o conector do Visão.
  2. Registrar só a contagem por tipo e nível em `docs/estado/BANCO-ESTADO-REAL.md`.
  3. Entregar a lista detalhada de segurança ao dono fora do repositório.
  4. Se houver ERROR → abrir uma etapa por tipo; se só WARN e INFO → registrar a escolha de cada tipo.
- **Escopo, NÃO fazer:** Não corrigir nada nesta etapa e não publicar o detalhe dos avisos de segurança.
- **Arquivos/objetos:** `docs/estado/BANCO-ESTADO-REAL.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Leitura dos dois advisors → contagem por nível registrada com data
  - [ ] Tipos com nível ERROR sem etapa associada → 0
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-292 → resolvido (E110)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Remover a seção do documento.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
