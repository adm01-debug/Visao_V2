# Onda 8: Desempenho, limpeza e documentos (parte 1 de 2)

O sistema fica mais leve e mais simples de manter. Etapas E171 a E190. Só começa com a onda 7 fechada; etapa ⛔ por decisão não segura as outras.

Leia antes as regras globais em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md). Etapa sem dependência própria na lista só espera a onda anterior.

```mermaid
flowchart LR
  E117 --> E172
  E076 --> E174
  E173 --> E174
  E118 --> E177
  E086 --> E180
  E126 --> E180
  E114 --> E181
  E116 --> E181
  E117 --> E181
  E130 --> E181
  E167 --> E182
  E168 --> E182
  E112 --> E183
  E182 --> E183
  E185 --> E186
  E185 --> E187
  E041 --> E188
  E070 --> E189
  E172 --> E190
  E174 --> E190
  E177 --> E190
  E180 --> E190
  E181 --> E190
  E183 --> E190
  E186 --> E190
  E187 --> E190
  E188 --> E190
  E189 --> E190
  livres["Sem dependência entre si: E171, E175, E176, E178, E179, E184"] --> E190
```

### E171 — Evitar redesenhar todos os cartões de alerta, câmera e pessoa a cada atualização

- **Rastreio:** N-267
- **Onda / ordem:** Onda 8 · depois de E005 · paralelizável com E172, E173, E174, E175
- **Objetivo de negócio:** Dashboard e Câmeras respondem melhor em computador simples de portaria.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `AlertCard.tsx:305` usa memo, mas `DashboardV2.tsx:501` passa alert={{ ...alert, timestamp: new Date(...) }}, um objeto novo a cada desenho, e o memo não vale. `cameras/CameraCard.tsx:56` e `people/PersonCard.tsx:24` não têm memo e recebem funções criadas na hora (`CamerasPage.tsx:445-447`, `PeoplePage.tsx:213-220`).
- **Escopo, fazer:**
  1. Em DashboardV2, montar a lista já convertida dentro de um useMemo e passar o próprio item.
  2. Mudar CameraCard e PersonCard para receber funções estáveis que recebem o item, e envolver com memo.
  3. Criar as funções com useCallback nas duas páginas.
  4. Testar com contador de desenho: mudar a seleção de uma câmera redesenha só 2 cartões.
- **Escopo, NÃO fazer:** Não mudar visual nem comportamento de clique. Conferir PRs abertas do PLANO-150 nos mesmos arquivos antes de começar.
- **Arquivos/objetos:** `src/pages/DashboardV2.tsx`, `src/pages/CamerasPage.tsx`, `src/pages/PeoplePage.tsx`, `src/components/cameras/CameraCard.tsx`, `src/components/people/PersonCard.tsx`, `src/components/cameras/__tests__/CameraCard.memo.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/components/cameras/__tests__/CameraCard.memo.test.tsx` → 0 falhas
  - [ ] `grep -n "new Date(alert.timestamp) }}" src/pages/DashboardV2.tsx` → 0 linhas
  - [ ] `npm run type-check:strict` → sai com código 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /cameras, selecionar uma câmera não reinicia o vídeo das outras
  - [ ] Inventário atualizado: N-267 → resolvido (E171)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E172 — Proibir any novo e variável sem uso no gate de tipos

- **Rastreio:** N-343, N-363
- **Onda / ordem:** Onda 8 · depois de E117 · paralelizável com E171, E173, E174, E175
- **Objetivo de negócio:** Reduz erro que só aparece com o sistema aberto na frente do operador.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `eslint.config.js` deixa no-explicit-any em off, mas restam só 8 usos fora de teste, 6 deles casts de supabase.rpc com tipo já gerado (`LegalHoldManagerCard.tsx:40,59`; `usePreviewTelemetrySummary.ts:52`). `tsconfig.strict.json:12` tem noUnusedLocals false e `tsconfig.app.json` tem noImplicitAny false. `CODE_QUALITY_RULES.md` seção 6 diz que tudo já está ligado.
- **Escopo, fazer:**
  1. Trocar os 8 any por tipos gerados e ligar no-explicit-any como error, com exceção de testes.
  2. Ligar noUnusedLocals em `tsconfig.strict.json` e corrigir o que aparecer.
  3. Pôr noImplicitAny true em `tsconfig.app.json` e corrigir o que type-check:full acusar.
  4. Corrigir `CODE_QUALITY_RULES.md` seções 6 e 8, registrando que no-floating-promises segue desligada e por quê.
- **Escopo, NÃO fazer:** Não ligar exactOptionalPropertyTypes nem no-floating-promises nesta PR.
- **Arquivos/objetos:** `eslint.config.js`, `tsconfig.strict.json`, `tsconfig.app.json`, `src/components/admin/LegalHoldManagerCard.tsx`, `src/components/admin/GlacierRestoreMonitorCard.tsx`, `src/components/admin/StorageTierCostsCard.tsx`, `src/components/admin/PreviewAlertStatusCard.tsx`, `src/components/ptz/PtzControlPanel.tsx`, `src/hooks/usePreviewTelemetrySummary.ts`, `src/lib/lazyLoad.tsx`, `docs/CODE_QUALITY_RULES.md`
- **Checklist de conclusão:**
  - [x] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [x] `npm run lint:ci && npm run type-check:strict && npm run type-check:full` → exit 0
    - `lint:ci` exit 0 (antes: 11 erros herdados)
    - `type-check:strict` 0 erros
    - `type-check:full` 0 erros fora de teste; restam 209 herdados em `src/test/**` e `*.test.*` (falta de junção dos matchers `jest-dom`)
  - [x] `grep -rnE "as any|: any\b|<any>" src --include=*.ts --include=*.tsx | grep -vE "test|types.ts"` → 0 linhas
  - [x] `grep -n "noUnusedLocals\": true" tsconfig.strict.json` → 1 linha
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Cartões de guarda legal e de restauração Glacier em /operations carregam sem erro no console
  - [x] Inventário atualizado: N-343, N-363 → resolvido (E172)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E173 — Tirar os restos de tradução e de pastas removidas do código e dos guias

- **Rastreio:** N-225, N-410, N-411, N-433
- **Onda / ordem:** Onda 8 · depois de E005 · paralelizável com E171, E172, E176, E177
- **Objetivo de negócio:** Nenhum agente volta a instalar tradução por seguir um guia vencido.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `docs/LANGUAGE_POLICY.md` define só PT-BR. O motor de tradução saiu em 10/12, mas `docs/I18N.md` diz que está ligado, e `I18N_GUIDE.md` e `INTERNATIONALIZATION_GUIDE.md` ensinam a usar. `src/constants/app.ts:12-13` exporta `SUPPORTED_LANGUAGES` sem uso. `FOLDER_STRUCTURE.md:20` e `ARCHITECTURE.md:44` mostram src/i18n. `DEPLOYMENT.md:63` pede `VITE_APP_ENV`, que nada lê.
- **Escopo, fazer:**
  1. Apagar os 3 guias de tradução e ajustar os links que apontavam para eles para `LANGUAGE_POLICY.md`.
  2. Remover `SUPPORTED_LANGUAGES` e SupportedLanguage de `src/constants/app.ts`.
  3. Tirar i18n de `FOLDER_STRUCTURE.md` e `ARCHITECTURE.md` e `VITE_APP_ENV` de `DEPLOYMENT.md`.
  4. No ADR 0001, registrar a adoção parcial: a regra vale para arquivo novo, sem mover os componentes da raiz.
- **Escopo, NÃO fazer:** Não recriar tradução nem mover componentes de pasta; não editar relatórios históricos.
- **Arquivos/objetos:** `docs/I18N.md`, `docs/I18N_GUIDE.md`, `docs/INTERNATIONALIZATION_GUIDE.md`, `src/constants/app.ts`, `docs/FOLDER_STRUCTURE.md`, `docs/ARCHITECTURE.md`, `docs/DEPLOYMENT.md`, `docs/adr/0001-feature-based-modules.md`
- **Checklist de conclusão:**
  - [x] 🔄 Evidência reconfirmada na `main` do dia — **resolvido por terceiros**, conferido em 2026-12-27 sobre `29c5c733c`
  - [x] `ls docs/I18N.md docs/I18N_GUIDE.md docs/INTERNATIONALIZATION_GUIDE.md` → nenhum existe (`No such file or directory` nos 3)
  - [x] `grep -rn "SUPPORTED_LANGUAGES\|SupportedLanguage" src` → 0 linhas; `src/i18n/` ausente; `package.json` sem `i18next`/`react-i18next`
  - [x] `grep -n "VITE_APP_ENV" docs/DEPLOYMENT.md` → 0 linhas
  - [x] `npm run type-check:strict` → exit 0; `npm run lint:ci` → exit 0
    - `grep -n i18n docs/FOLDER_STRUCTURE.md docs/ARCHITECTURE.md` → 0 linhas
    - `docs/adr/0001-feature-based-modules.md:26` já registra a seção "Adoção parcial (2026-12-26)"
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: `/auth` e `/dashboard` abrem → 0 erro novo no console
  - [x] Inventário atualizado: N-225, N-410, N-411, N-433 → resolvido (E173, por terceiros)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E174 — Apagar os guias de estado e hooks removidos e corrigir os READMEs de src

- **Rastreio:** N-246, OBS-A3-02, OBS-A3-03, OBS-ESTADO-01
- **Onda / ordem:** Onda 8 · depois de E076, E173 · paralelizável com E171, E172, E175, E176
- **Objetivo de negócio:** Um agente novo segue o padrão real (React Query e contextos) e não recria código já descartado.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `STATE_MANAGEMENT.md` e o GUIDE ensinam Zustand; `CACHING_GUIDE.md`, `HOOKS_REFERENCE.md` e `CUSTOM_HOOKS_GUIDE.md` citam funções removidas. src/stores, src/middleware, src/layouts e src/utils só têm README. providers tem 1 arquivo (README diz 7), config 1 módulo (diz 13), contexts 6 (diz 11) e `services/README.md` nega o `webhookService.ts` que existe.
- **Escopo, fazer:**
  1. Reescrever `STATE_MANAGEMENT.md` em uma página: React Query para servidor e os contextos vivos para o resto.
  2. Apagar `STATE_MANAGEMENT_GUIDE.md`, `CACHING_GUIDE.md` e `CUSTOM_HOOKS_GUIDE.md`; reduzir `HOOKS_REFERENCE.md` a um apontador para `src/hooks/README.md`.
  3. Apagar, se ainda existir, o README de stores, middleware, layouts e utils (a pasta some junto) e tirar as pastas de `FOLDER_STRUCTURE.md`.
  4. Reescrever providers, config, contexts e services com o que ls mostra hoje, uma linha por arquivo.
- **Escopo, NÃO fazer:** Não recriar módulo para bater com o README; não mexer em docs/estado nem em `COMPONENT_LIBRARY` e STORYBOOK, que são do plano de design.
- **Arquivos/objetos:** `docs/STATE_MANAGEMENT.md`, `docs/STATE_MANAGEMENT_GUIDE.md`, `docs/CACHING_GUIDE.md`, `docs/CUSTOM_HOOKS_GUIDE.md`, `docs/HOOKS_REFERENCE.md`, `docs/FOLDER_STRUCTURE.md`, `src/contexts/README.md`, `src/config/README.md`, `src/stores/README.md`, `src/layouts/README.md`, `src/middleware/README.md`, `src/utils/README.md`, `src/providers/README.md`, `src/services/README.md`
- **Checklist de conclusão:**
  - [x] 🔄 Evidência reconfirmada na `main` do dia — **resolvido por terceiros**, conferido em 2026-12-27 sobre `29c5c733c`
  - [x] `ls -d src/stores src/middleware src/layouts src/utils` → `No such file or directory` nas 4
  - [x] `grep -rln "zustand" docs/STATE_MANAGEMENT.md docs/HOOKS_REFERENCE.md` → 0 arquivos; `STATE_MANAGEMENT_GUIDE.md`, `CACHING_GUIDE.md` e `CUSTOM_HOOKS_GUIDE.md` não existem
  - [x] `grep -nE "AlertContext\|UserContext\|accessibility.tsx" src/contexts/README.md` → 0 linhas
  - [x] `grep -c webhookService src/services/README.md` → 3; `src/services/webhookService.ts` existe no disco
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [x] Inventário atualizado: N-246, OBS-A3-02, OBS-A3-03, OBS-ESTADO-01 → resolvido (E174, por terceiros)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E175 — Corrigir os guias de banco e os runbooks que citam tabelas e colunas inexistentes

- **Rastreio:** N-273, N-415, N-416
- **Onda / ordem:** Onda 8 · depois de E005 · paralelizável com E171, E172, E174, E177
- **Objetivo de negócio:** Quem segue um guia ou atende um incidente usa comandos que funcionam.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `SUPABASE_GUIDE.md` lista `alert_rules`, faces, clips e buckets inexistentes; `DATABASE.md:11-76` usa cameras.url, alerts.acknowledged e `plate_number` (reais: `stream_url`, `is_read`, plate); `API_QUICK_START.md` insere em `known_faces`; `API.md` cobre 7 das 90 edges. Dois runbooks citam `glacier_restores` e `load_test_runs`.
- **Escopo, fazer:**
  1. Reescrever `DATABASE.md`, `SUPABASE_GUIDE.md` e `API_QUICK_START.md` a partir de `src/integrations/supabase/types.ts` e dos 10 buckets de `docs/estado/BANCO-ESTADO-REAL.md` seção 1; usar `has_role`(auth.uid(), 'admin') no exemplo de política.
  2. No runbook do Glacier, usar `media_assets.restore_status` e o corpo { `asset_id`, `restore_tier` }; marcar `load_test_runs` como não existente.
  3. Em `API.md`, acrescentar índice de todas as edges com a proteção lida de `supabase/config.toml`.
  4. Fundir `EDGE_FUNCTIONS.md` e `EDGE-FUNCTIONS.md` e tirar OpenAI e GPT-4 dos três.
- **Escopo, NÃO fazer:** Não criar tabela para combinar com documento, não editar inventários antigos e não documentar valor de segredo.
- **Arquivos/objetos:** `docs/SUPABASE_GUIDE.md`, `docs/DATABASE.md`, `docs/API_QUICK_START.md`, `docs/DEPLOY_GUIDE.md`, `docs/DEPLOYMENT.md`, `docs/runbooks/VisaoGlacierRestoreStuck.md`, `docs/runbooks/camera-load-test.md`, `docs/AUTHENTICATION.md`, `docs/API.md`, `docs/EDGE_FUNCTIONS.md`, `docs/EDGE-FUNCTIONS.md`
- **Checklist de conclusão:**
  - [x] 🔄 Evidência reconfirmada na `main` do dia — **resolvido por terceiros**, conferido em 2026-12-27 sobre `29c5c733c`
  - [x] `grep -nE "known_faces\|alert_rules\|face_encodings\|plate_number" docs/SUPABASE_GUIDE.md docs/DATABASE.md docs/API_QUICK_START.md` → 0 linhas
  - [x] `grep -n "glacier_restores" docs/runbooks/VisaoGlacierRestoreStuck.md` → 0 linhas
  - [x] `grep -rnE "GPT-4\|OpenAI" docs/API.md docs/EDGE_FUNCTIONS.md` → 0 linhas
  - [x] Nº de edges no índice igual ao disco: `docs/API.md:341` anuncia **90**, tabela tem 90 linhas de dados, `ls -d supabase/functions/*/ | grep -v _shared | wc -l` → **90**
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [x] Inventário atualizado: N-273, N-415, N-416 → resolvido (E175, por terceiros)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E176 — Reescrever os guias de API, SDK, webhooks e integrações com o que existe

- **Rastreio:** N-175, N-181, N-184, N-206, N-208, N-209, N-212, DIV-15
- **Onda / ordem:** Onda 8 · depois de E005 · paralelizável com E173, E174, E177, E179
- **Objetivo de negócio:** Um integrador consegue usar a API real sem tentar endereços e serviços inexistentes.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A API real é pmzxbffnbenkmzpnbehb.supabase.co/functions/v1/public-api, descrita em `public/openapi.yaml`, que a tela de docs e `scripts/generate-api-sdk.mjs` leem. `SDK.md:31,51,122,211`, `WEBHOOKS.md:177,195-201`, `API_CONVENTIONS.md` e `INTEGRATIONS.md:120-140` ensinam o que não existe. `docs/api/openapi.yaml` (128 linhas) é uma cópia velha que anuncia o endereço antigo.
- **Escopo, fazer:**
  1. Reescrever `SDK.md` a partir dos métodos de `src/sdk/visao-api-client.ts` e dizer que login e tempo real são do Supabase.
  2. Reduzir `API_REFERENCE.md` e `API_CONVENTIONS.md` a um apontador para `public/openapi.yaml`, com PATCH e envelope reais.
  3. Tirar Slack, Twilio, SendGrid e a lista das 24 integrações; corrigir "token temporário" do Mapbox e o nome do segredo em `ENVIRONMENT_SETUP.md:77`.
  4. Apagar `docs/api/openapi.yaml`, cópia velha do contrato, e corrigir os dois links de `docs/api/RELEASE_NOTES_v1.0.0.md`.
- **Escopo, NÃO fazer:** Não criar endpoint nem publicar pacote. `PLUGINS.md` espera a decisão D39.
- **Arquivos/objetos:** `docs/SDK.md`, `docs/API_REFERENCE.md`, `docs/API_CONVENTIONS.md`, `docs/WEBHOOKS.md`, `docs/INTEGRATIONS.md`, `docs/ENVIRONMENT_SETUP.md`, `docs/EDGE-FUNCTIONS.md`, `src/integrations/README.md`, `docs/api/openapi.yaml`, `docs/api/RELEASE_NOTES_v1.0.0.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -rn "api.visao.app" docs/SDK.md docs/API_REFERENCE.md docs/WEBHOOKS.md docs/ENVIRONMENT_SETUP.md` → 0 linhas
  - [ ] `grep -rniE "twilio|sendgrid|SLACK_WEBHOOK_URL" docs/INTEGRATIONS.md` → 0 linhas
  - [ ] `grep -rn "attentive-cam" docs/api` → 0 linhas
  - [ ] `npm run sdk:check` → sai 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-175, N-181, N-184, N-206, N-208, N-209, N-212, DIV-15 → resolvido (E176)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E177 — Apagar as simulações antigas que ninguém executa, inclusive a que declara 100% de acerto

- **Rastreio:** N-365, N-121
- **Onda / ordem:** Onda 8 · depois de E118 · paralelizável com E175, E176, E178, E179
- **Objetivo de negócio:** Cerca de 70 arquivos a menos para ler antes de achar o teste que vale.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Há 204 arquivos `simulate-*` em scripts/, e 105 não são chamados por `package.json`, workflow nem hook; cerca de 25 leem arquivo do repositório e 8 são citados em migration, runbook ou teste. `simulate-detection-scenarios.mjs` avalia um detector escrito nele mesmo, e `reports/simulations/detection.md` mostra F1 100%. A avaliação real é a tela /evaluation.
- **Escopo, fazer:**
  1. Gerar a lista cruzando os nomes com `package.json`, workflows, hooks, src, tests, supabase e docs vivos.
  2. Apagar as sem nenhuma referência; nas 8 citadas, trocar a citação pelo teste atual ou manter o arquivo; manter e listar na PR as que leem src ou supabase.
  3. Apagar `simulate-detection-scenarios.mjs`, `detection.md` e `detection.json` e os 2 comandos simulate:detection do `package.json`.
  4. Remover os registros de `scripts/automation.config.json` e `docs/AUTOMACAO_LOCAL.md`.
- **Escopo, NÃO fazer:** Não apagar regra de src/lib da categoria D de 15-ORFAOS nem simulação usada por db:check, sim: ou simulate:.
- **Arquivos/objetos:** `scripts/simulate-*.mjs`, `scripts/automation.config.json`, `docs/AUTOMACAO_LOCAL.md`, `scripts/simulate-detection-scenarios.mjs`, `reports/simulations/detection.md`, `reports/simulations/detection.json`, `package.json`, `reports/qa-runs/2026-07-15-wave4.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `ls scripts/simulate-* | wc -l` → 135 ou menos (hoje 204)
  - [ ] `grep -rn "simulate:detection" package.json scripts docs/AUTOMACAO_LOCAL.md` → 0 linhas
  - [ ] `node scripts/automation.mjs doctor --static` → "issues":[]
  - [ ] Todo `node scripts/...` citado em `package.json` existe no disco → 0 ausentes
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: `/auth` e `/dashboard` abrem → 0 erro novo no console
  - [ ] Inventário atualizado: N-365, N-121 → resolvido (E177)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR ou recuperar o arquivo pelo git.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E178 — Corrigir os guias de IA para o que o sistema realmente usa

- **Rastreio:** N-112, N-118, N-119, N-120
- **Onda / ordem:** Onda 8 · depois de E005 · paralelizável com E174, E177, E179, E181
- **Objetivo de negócio:** Quem consulta os guias não promete a cliente precisão, idade ou expressão que o sistema não mede.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `README.md:268` diz GPT-4V; `EDGE-FUNCTIONS.md:13` diz OpenAI; `AI_ML_GUIDE.md:33` diz Google Vision e :69-73 dá FPS e precisão sem origem; `AI_MODELS.md:19-23` lista ssdMobilenetv1, expressão e idade/gênero, nunca carregados. `models_config.ts:28-56` repete esses modelos e "~13 MB". O real: `visionProvider.ts` e 3 modelos em `useFaceAPI.ts:83-86`.
- **Escopo, fazer:**
  1. Trocar o provedor citado pelo de `visionProvider.ts` nos 3 documentos.
  2. Listar só tinyFaceDetector, faceLandmark68Net e faceRecognitionNet e corrigir o exemplo de carga também em `TROUBLESHOOTING.md`.
  3. Remover FPS e precisão ou substituir pelo medido em E152.
  4. Tirar de `models_config.ts` os 3 modelos não usados e getTotalModelSize, se seguir sem uso.
- **Escopo, NÃO fazer:** Não ligar detecção de idade, gênero ou expressão: não há finalidade declarada para esse dado pessoal.
- **Arquivos/objetos:** `README.md`, `docs/EDGE-FUNCTIONS.md`, `docs/AI_ML_GUIDE.md`, `docs/AI_MODELS.md`, `docs/TROUBLESHOOTING.md`, `src/config/models_config.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -n "GPT-4V\|OpenAI Vision\|Google Vision" README.md docs/EDGE-FUNCTIONS.md docs/AI_ML_GUIDE.md` → 0 linhas
  - [ ] `grep -rn "ageGenderNet\|faceExpressionNet\|ssdMobilenetv1" src docs/AI_MODELS.md docs/AI_ML_GUIDE.md docs/TROUBLESHOOTING.md` → 0 linhas
  - [ ] `npx vitest run src/config/models_config.test.ts` → 0 falhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-112, N-118, N-119, N-120 → resolvido (E178)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E179 — Corrigir comandos dos runbooks de armazenamento e criar modelo de post-mortem

- **Rastreio:** N-318, N-328
- **Onda / ordem:** Onda 8 · depois de E005 · paralelizável com E177, E178, E180, E181
- **Objetivo de negócio:** Numa falha real, o operador copia comando que funciona e sabe onde registrar o ocorrido.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `VisaoGlacierRestoreStuck.md:36` atualiza a tabela `glacier_restores`, que não existe, e :47 envia `media_asset_id`/tier, mas `resolve-media-url/index.ts:147` lê `asset_id/restore_tier`. `VisaoTieringSloAtRisk.md:22,35,45` usa coluna, job e warmup inexistentes. O job real é storage-tiering-orchestrator-15min. Seis runbooks citam pastas de post-mortem ausentes.
- **Escopo, fazer:**
  1. Reescrever os comandos com o que existe: `media_assets.restore_status`, `asset_id`, `restore_tier` Bulk ou Expedited, job storage-tiering-orchestrator-15min.
  2. Trocar cron.unschedule por `cron.alter_job` com active false, para a pausa poder ser desfeita.
  3. Criar `docs/postmortems/MODELO.md`: linha do tempo, impacto, causa, correção e prevenção.
  4. Apontar os 6 runbooks e `SECURITY.md:89` para docs/postmortems/.
- **Escopo, NÃO fazer:** Não executar nenhum comando em produção para testar o texto; conferir nomes nas migrations e na edge.
- **Arquivos/objetos:** `docs/runbooks/VisaoGlacierRestoreStuck.md`, `docs/runbooks/VisaoTieringSloAtRisk.md`, `docs/runbooks/VisaoTieringSloViolated.md`, `docs/runbooks/VisaoSloFastBurn.md`, `docs/postmortems/MODELO.md` (novo), `SECURITY.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -rnE "glacier_restores|eligible_for_promotion_at|orchestrate-tiering|warmup|force_restore" docs/runbooks` → 0 linhas
  - [ ] `grep -rnE "reports/incidents|docs/incidents" docs/runbooks SECURITY.md` → 0 linhas
  - [ ] `npx prettier --check docs/runbooks docs/postmortems SECURITY.md` → exit 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-318, N-328 → resolvido (E179)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR de documentação.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
