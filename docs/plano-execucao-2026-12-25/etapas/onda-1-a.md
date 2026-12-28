# Onda 1: Promessas e dados falsos na tela, e guias dos agentes (parte 1 de 2)

O que a tela, a página pública e os guias dizem passa a ser verdade. Etapas E006 a E027. Só começa com a preparação fechada; etapa ⛔ por decisão não segura as outras.

Leia antes as regras globais em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md). Etapa sem dependência própria na lista só espera a onda anterior.

```mermaid
flowchart LR
  E013 --> E014
  E014 --> E027
  livres["Sem dependência entre si: E006, E007, E008, E009, E010, E011, E012, E015, E016, E017, E018, E019, E020, E021, E022, E023, E024, E025, E026"] --> E027
```

### E006 — Abrir o endereço de produção sem o login da Vercel

- **Rastreio:** N-302
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E008, E009, E010, E011
- **Objetivo de negócio:** Funcionário e cliente abrem o sistema com o login do próprio Visão, sem conta na Vercel.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D06 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** Medido em 25/12: o projeto visao-v2 no time promo-brindes-2027 publicou a main (READY), mas os endereços .vercel.app exigem login da Vercel. O sistema já tem autenticação própria. `supabase/functions/_shared/cors.ts:4-5` lista visao-v2-promo-brindes-2027 e visao-v2-kappa; ⚠ confirmar qual é o de produção.
- **Escopo, fazer:**
  1. Medir com curl -sI cada endereço listado em Domains do projeto e anotar status e destino do redirecionamento.
  2. Com a resposta do dono, ajustar Deployment Protection do projeto para não cobrir a produção e continuar cobrindo previews.
  3. Repetir o curl e abrir /auth em janela anônima.
  4. Registrar em `docs/agentes/deploy-infra.md` o endereço oficial e a proteção escolhida.
- **Escopo, NÃO fazer:** Não remover a proteção dos previews de PR nem mexer em variável de ambiente do projeto.
- **Arquivos/objetos:** `docs/agentes/deploy-infra.md`, Painel da Vercel: Project Settings, Deployment Protection ⚠ confirmar
- **Checklist de conclusão:**
  - [ ] Resposta de D06 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `curl -sI https://<endereço de produção>/` → HTTP 200 sem redirecionar para vercel.com
  - [ ] `curl -sI https://<um preview de PR>/` → 401 ou redirecionamento para o login da Vercel
  - [ ] `grep -n "Endereço oficial" docs/agentes/deploy-infra.md` → 1 linha
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: em janela anônima, o endereço de produção mostra a tela de login do Visão
  - [ ] Inventário atualizado: N-302 → parcial, fecha em E007
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Religar a proteção no mesmo menu da Vercel.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E007 — Corrigir os guias que todo agente lê antes de executar este plano

- **Rastreio:** N-302, N-314, OBS-E-01, DIV-01, DIV-03, DIV-06, DIV-11, DIV-14, DIV-16, N-414
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E008, E009, E010, E011
- **Objetivo de negócio:** Agente para de recusar "deploy confirmado" e de evitar trabalho por causa de texto antigo.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `deploy-infra.md:20-24` diz que a Vercel falha na main (hoje READY) e fala em 8 alvos. `github-ci.md` diz repositório privado (é público), 43 workflows (são 48), paridade falhando (passa) e fila antiga de PRs. `banco.md:22` cita 14 crons no host morto e :29 diz que falta conector. `mapa-repo.md:24-27,59` traz contagens e Node antigos. `regras-dominio.md` cita edges que não existem.
- **Escopo, fazer:**
  1. `deploy-infra.md`: time promo-brindes-2027, projeto visao-v2, publicação READY na main, porta 8080, 9 arquivos de plataforma e login da Vercel nos endereços .vercel.app.
  2. `github-ci.md`: público, paridade OK, só `lint-staged.config.js`, pre-commit barra o lint e pre-push não; apagar a fila datada de PRs.
  3. `banco.md`: crons fechados (0 de 70 em 02/12) e conector como em `AGENTS.md`; `regras-dominio.md`: edges reais evidence-seal, evidence-share e timeline-attest e tabela `monitoring_center_accounts`.
  4. `mapa-repo.md` e `AGENTS.md`: trocar contagem fixa pelo número de hoje, com data e o comando que refaz; Node 22.
  5. Reduzir `docs/HOOKS.md` a um apontador para `src/hooks/README.md` e trocar a linha 475 de `FUNCIONALIDADES_COMPLETAS.md` por aviso de documento histórico.
- **Escopo, NÃO fazer:** Não reescrever as regras do dono em `AGENTS.md`, não encurtar arquivo em 50% (o gate de integridade reprova) e não decidir o modelo de acesso (N-158).
- **Arquivos/objetos:** `AGENTS.md`, `docs/agentes/deploy-infra.md`, `docs/agentes/github-ci.md`, `docs/agentes/banco.md`, `docs/agentes/regras-dominio.md`, `docs/agentes/mapa-repo.md`, `docs/HOOKS.md`, `FUNCIONALIDADES_COMPLETAS.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `node scripts/ci/check-agents-md-integrity.mjs` → exit 0
  - [ ] `grep -rnE "está falhando|privado, branch|43 arquivos|20\.10\.0|83 páginas|363 \.sql|335 arquivos" AGENTS.md docs/agentes` → 0 linhas
  - [ ] `grep -nE "evidence-custody|evidence-dossier|evidence-exports" docs/agentes/regras-dominio.md` → 0 linhas
  - [ ] `grep -n "95-100%" FUNCIONALIDADES_COMPLETAS.md` → 0 linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-302, OBS-E-01, DIV-01, DIV-03, DIV-06, DIV-11, DIV-14, DIV-16, N-414 → resolvido (E007)
  - [ ] Inventário atualizado: N-314 → parcial, fecha em E180
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR de documentação.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E008 — Fazer o teste de canal dizer se o aviso realmente saiu

- **Rastreio:** N-053, N-372
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E006, E007, E009, E010
- **Objetivo de negócio:** Quem testa um canal em Notificações passa a saber na hora se o aviso chegou ou por que não chegou.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Em /notification-settings o teste manda emailRecipients e phoneRecipients soltos (`useNotificationConfig.ts:129-145`), mas a edge só lê recipients.{emails,phones,webhookUrls} (`_shared/validation.ts:157`). O canal falha com "No API key or recipients", a edge responde 200 com success:false e a tela mostra "enviada".
- **Escopo, fazer:**
  1. Em testNotification, enviar recipients: { emails, phones, webhookUrls } no formato de sendAlertNotificationSchema.
  2. Ler data.success e data.results[canal]; sucesso só com success true, senão mostrar o motivo devolvido pela edge.
  3. Traduzir os motivos conhecidos: chave do canal ausente, sem destinatário, URL recusada.
  4. Criar teste do hook com 4 respostas simuladas: entregue, recusado com HTTP 200, erro HTTP e canal sem destinatário.
- **Escopo, NÃO fazer:** Não mudar a edge send-alert-notification nem os outros chamadores.
- **Arquivos/objetos:** `src/components/notification-settings/useNotificationConfig.ts`, `src/components/notification-settings/__tests__/useNotificationConfig.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/components/notification-settings` → passam os casos sucesso, HTTP 200 com `success:false`, erro HTTP e canal sem destinatário
  - [ ] `grep -nE "emailRecipients|phoneRecipients" src/components/notification-settings/useNotificationConfig.ts` → 0 linhas
  - [ ] `npm run type-check:strict` → sai 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /notification-settings, testar e-mail sem chave configurada mostra erro com o motivo, nunca "enviada"
  - [ ] Inventário atualizado: N-053 → parcial, fecha em E059; N-372 → parcial, fecha em E168
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert do commit da PR; a Vercel republica o front anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E009 — Tirar os falsos sucessos de teste e de reinício de stream

- **Rastreio:** N-040, N-041, N-367, N-372
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E007, E008, E010, E011
- **Objetivo de negócio:** O operador só vê "funcionou" quando algo foi de fato testado.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `StreamSettingsPage.tsx:120-135` devolve sucesso para qualquer rtsp:// e para .m3u8 com fetch no-cors. `StreamConfigPanel.tsx` mostra "Configuração salva" antes de salvar. `useStreamHealth.ts:94` grava em `stream_restart_events` e diz "Restart solicitado", mas nenhuma edge ou função executa o reinício.
- **Escopo, fazer:**
  1. Trocar o retorno booleano do teste por três estados: conectado, falhou e não verificado, com texto próprio no painel.
  2. rtsp://: chamar validate-rtsp-stream com { `rtsp_url` } (contrato em `validate-rtsp-stream/index.ts:29-43`) e mostrar o resultado devolvido; .m3u8: fetch com cors, status 200 e corpo com #EXTM3U.
  3. StreamConfigPanel: remover o toast próprio; quem salva (handleSaveConfig) já avisa. Na página, passar autoRefresh: false ao useMediaMTX, que hoje consulta o servidor a cada 5 s à toa.
  4. Em StreamHealthPage e CameraStatusPage, desabilitar o botão Restart com a dica "reinício automático ainda não disponível".
  5. Criar os testes de useMediaMTX (listar, erro, URLs) e da ação de testar da página.
- **Escopo, NÃO fazer:** Não criar o executor do reinício aqui (etapa E146) nem mexer no layout.
- **Arquivos/objetos:** `src/pages/StreamSettingsPage.tsx`, `src/components/StreamConfigPanel.tsx`, `src/pages/StreamHealthPage.tsx`, `src/pages/CameraStatusPage.tsx`, `src/pages/__tests__/StreamSettingsPage.test.tsx` (novo), `src/hooks/useMediaMTX.ts`, `src/hooks/__tests__/useMediaMTX.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -n "no-cors" src/pages/StreamSettingsPage.tsx` → 0 linhas
  - [ ] `npx vitest run src/hooks/__tests__/useMediaMTX.test.tsx src/pages/__tests__/StreamSettingsPage.test.tsx` → passam os casos rtsp recusado, m3u8 404 e m3u8 válido
  - [ ] Teste com relógio falso de 30 s na página → 0 chamadas repetidas a `mediamtx-proxy`
  - [ ] `npm run type-check:strict` → sai 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /stream-settings, testar rtsp://10.0.0.1/x termina em erro, não em sucesso
  - [ ] Inventário atualizado: N-040 → parcial, fecha em E145; N-041 → parcial, fecha em E146; N-367 → parcial, fecha em E155; N-372 → parcial, fecha em E168
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert do commit da PR; a Vercel republica o front anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E010 — Mostrar a confiança medida, o erro real e o histórico completo na detecção de EPI

- **Rastreio:** N-072, N-073, N-367
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E008, E009, E011, E012
- **Objetivo de negócio:** Ninguém é acusado de estar sem EPI com base em número inventado.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `usePPEVisionAI.ts:39` troca confiança ausente por 0,8 e o catch (:44) devolve lista vazia calado. `usePPEDetection.ts:266` grava como confiança o limite configurado, não a leitura. O mesmo arquivo tem textos com letras trocadas que chegam à tela (:245, :427, :498, :538), e a leitura com `ppe_zones`!inner exclui violação sem zona. Não há teste.
- **Escopo, fazer:**
  1. Sem número na resposta, devolver confiança 0 e status unknown; no catch, repassar o motivo por onError uma vez por ciclo.
  2. Gravar em `ppe_violations` a menor confiança entre os itens missing e ignorar item abaixo do limite da câmera.
  3. Trocar `ppe_zones`!inner por junção opcional, mostrando "Sem zona", e regravar os textos corrompidos em UTF-8.
  4. Criar testes: sem confiança, erro da edge, violação abaixo do limite, câmera desabilitada e violação com e sem zona.
- **Escopo, NÃO fazer:** Não voltar à heurística por COCO-SSD, não alterar analyze-image e não mudar a regra dos 50% de itens.
- **Arquivos/objetos:** `src/hooks/ppe/usePPEVisionAI.ts`, `src/hooks/usePPEDetection.ts`, `src/hooks/ppe/__tests__/usePPEVisionAI.test.ts` (novo), `src/hooks/__tests__/usePPEDetection.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -n "|| 0.8" src/hooks/ppe/usePPEVisionAI.ts` → 0 linhas
  - [ ] `npx vitest run src/hooks/ppe src/hooks/__tests__/usePPEDetection.test.tsx` → todos passam
  - [ ] `grep -c "Ã[^O]" src/hooks/usePPEDetection.ts` → 0
  - [ ] `npm run type-check:strict` → sai 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /ppe, sem chave de IA, iniciar a detecção mostra o motivo da falha e não cria violação; o histórico inclui violação sem zona
  - [ ] Inventário atualizado: N-073 → resolvido (E010)
  - [ ] Inventário atualizado: N-072 → parcial, fecha em E158; N-367 → parcial, fecha em E155
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert do commit da PR; a Vercel republica o front anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E011 — Fazer painel e cadastro usarem o campo do vídeo que o navegador toca

- **Rastreio:** N-012
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E009, E010, E012, E013
- **Objetivo de negócio:** Câmera com vídeo publicado aparece ao vivo no painel e o endereço digitado não some calado.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O painel monta streamUrl com `cameras.stream_url` (`dashboard/types.ts:29`), que é RTSP e não toca no navegador; as demais telas usam `substream_url` (HLS). E o AddCameraDialog (:883-884) marca `substream_enabled`, mas descarta a URL de substream digitada, sem avisar.
- **Escopo, fazer:**
  1. Em mapDbCameraToUI, usar `substream_url` só quando começar com http(s); senão deixar streamUrl vazio.
  2. Remover `src/components/dashboard/types.ts` da lista `ALLOW_FILES` de `scripts/check-no-plain-rtsp.mjs`.
  3. No cadastro, gravar `substream_url` quando for http(s) sem usuário e senha; para rtsp:// avisar que ele não será salvo.
  4. Testar mapDbCameraToUI com rtsp, https e nulo.
- **Escopo, NÃO fazer:** Não ler nem devolver `cameras.stream_url` ao navegador; não gravar URL com senha.
- **Arquivos/objetos:** `src/components/dashboard/types.ts`, `src/components/cameras/AddCameraDialog.tsx`, `scripts/check-no-plain-rtsp.mjs`, `src/components/dashboard/__tests__/mapDbCameraToUI.test.ts` (novo)
- **Checklist de conclusão:**
  - [x] 🔄 Evidência reconfirmada (2026-12-27: os 4 itens do escopo já estavam na `main`) na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [x] `npm run check:no-plain-rtsp` → OK com a exceção removida
  - [x] `npx vitest run src/components/dashboard` → passa com os 3 casos
  - [x] `grep -n "stream_url" src/components/dashboard/types.ts` → só `substream_url`
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Câmera com `substream_url` HLS toca no /dashboard; câmera só com RTSP mostra o espaço "sem vídeo"
  - [x] Inventário atualizado: N-012 → parcial, fecha em E150
- **Fechada como "resolvido por terceiros" em 2026-12-27:** os 4 itens do escopo já estavam na `main` — `types.ts:31-32` só expõe `substream_url` http(s), `dashboard/types.ts` não está mais em `ALLOW_FILES`, `AddCameraDialog.tsx:878-895` grava o substream só quando é tocável e avisa quando não é, e `mapDbCameraToUI.test.ts` cobre os 4 casos (11/11 verdes).
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert do commit da PR; a Vercel republica o front anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E012 — Fazer Configurações salvar sem duplicar e avisar quando o banco recusa

- **Rastreio:** N-062, N-054
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E010, E011, E013, E014
- **Objetivo de negócio:** O que o usuário configura fica salvo e volta igual na próxima visita.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `useSettingsData.ts:176` e :191 fazem upsert sem id nem onConflict em `notification_configs` e `face_recognition_configs`: cada "Salvar" cria outra linha. O erro do banco é ignorado e o toast diz sucesso. Com 2 linhas globais, a leitura facial (:109, maybeSingle) falha e a tela volta ao padrão.
- **Escopo, fazer:**
  1. Guardar o id lido em loadSettings; ao salvar, update pelo id quando existir, insert só quando não existir.
  2. Na leitura, filtrar por `user_id`, ordenar por `updated_at` desc e limit(1); em notificações excluir a linha name = Telegram.
  3. Checar error das duas gravações e mostrar erro nomeando a parte que falhou.
  4. Testar: 1ª gravação insere, 2ª atualiza, erro do banco não vira sucesso.
- **Escopo, NÃO fazer:** Não apagar linhas duplicadas de produção (é dado do usuário) nem criar índice único aqui.
- **Arquivos/objetos:** `src/components/settings/useSettingsData.ts`, `src/components/settings/__tests__/useSettingsData.test.tsx` (novo)
- **Checklist de conclusão:**
  - [x] `npx vitest run src/components/settings/__tests__/useSettingsData.test.tsx` → 3/3 passam
  - [x] Sem duplicacao: continua usando `.upsert()` **com o `id` lido antes** (vira UPDATE). O requisito real — "2 salvamentos, 1 linha" — esta coberto pelo teste, nao pela contagem literal de upsert
  - [x] `npx tsc --noEmit -p tsconfig.app.json` em `useSettingsData.ts` → 0 erros
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Salvar 2 vezes em /settings: select count(*) de `face_recognition_configs` com `camera_id` nulo do usuário não aumenta
  - [x] Inventário atualizado: N-062 → parcial, fecha em E156; N-054 → parcial, fecha em E054
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert do commit da PR; a Vercel republica o front anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E013 — Parar de dar nota a colaboradores sem medição em Metas e Alertas

- **Rastreio:** N-108
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E010, E011, E012, E015
- **Objetivo de negócio:** Ninguém é avaliado por número inventado: a tela diz "Sem medição" enquanto não houver dado real.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Em `src/pages/goals-alerts/goalsTypes.ts:107` generateKPIs fixa current = 0 para cada pessoa ativa de `registered_persons`. Metas "quanto maior, melhor" viram críticas e as "quanto menor, melhor" viram cumpridas, com nota por nome. `GoalsAlertsPage.tsx:84-124` soma isso em Score Médio, Alertas Críticos e dois gráficos.
- **Escopo, fazer:**
  1. Em `goalsTypes.ts`, trocar current por null, criar o status `sem_medicao` e devolver overallScore null quando nenhuma meta tem valor.
  2. Em `GoalsAlertsPage.tsx`, mostrar "Sem medição" nos 4 cartões e estado vazio nos 2 gráficos quando não houver nota.
  3. Em `CollaboratorKPICard.tsx`, trocar nota, barra e cor por "Sem medição"; manter alvo e unidade de cada meta.
  4. Criar teste que prova: sem valor não há nota, status crítico nem status cumprido.
- **Escopo, NÃO fazer:** Não esconder a tela nem mexer na gravação das metas (useKpiGoals). Não estimar valor a partir de outra tabela.
- **Arquivos/objetos:** `src/pages/goals-alerts/goalsTypes.ts`, `src/pages/GoalsAlertsPage.tsx`, `src/pages/goals-alerts/CollaboratorKPICard.tsx`, `src/pages/goals-alerts/__tests__/goalsTypes.test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/pages/goals-alerts` → 0 falhas
  - [ ] `grep -n "const current = 0" src/pages/goals-alerts/goalsTypes.ts` → 0 linhas
  - [ ] `npm run type-check:strict` → sai com código 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /goals-alerts, com pessoas ativas cadastradas, nenhum cartão mostra nota numérica e aparece "Sem medição"
  - [ ] Inventário atualizado: N-108 → parcial, fecha em E123
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit; não há mudança de banco.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E014 — Tirar Produtividade e Metas do menu até existir medição real

- **Rastreio:** N-108
- **Onda / ordem:** Onda 1 · depois de E013 · paralelizável com E011, E012, E015, E016
- **Objetivo de negócio:** O gestor não abre telas vazias achando que o sistema mede a equipe.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D07 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `ProductivityDashboardPage.tsx:68-72` devolve sempre lista vazia e o gráfico por hora (linha 177) também, porque a tabela `activity_logs` não existe. /goals-alerts depende da mesma fonte. As duas entradas estão em `src/components/sidebar/config/categories.ts:287-310`. As rotas ficam em `App.tsx:761` e 805.
- **Escopo, fazer:**
  1. Remover os itens productivity e goals-alerts de `categories.ts`.
  2. Tirar os dois caminhos de `src/lib/routePrefetch.ts` para não baixar tela escondida.
  3. Manter as rotas, para quem tem o link salvo ver o aviso de "sem medição".
  4. Rodar npm run inventario:rotas e versionar o resultado.
- **Escopo, NÃO fazer:** Não apagar páginas, hooks nem a migration `kpi_goals`. Não esconder Jornada nem Fluxo.
- **Arquivos/objetos:** `src/components/sidebar/config/categories.ts`, `src/lib/routePrefetch.ts`, `inventario/estado/rotas.json`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D07 registrada em `decisoes.md`
  - [ ] `grep -n "/productivity\|/goals-alerts" src/components/sidebar/config/categories.ts` → 0 linhas
  - [ ] `npm run check:mobile-nav` → sai com código 0
  - [ ] `npm run type-check:strict` → sai com código 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: o menu lateral não mostra "Produtividade" nem "Metas & KPIs"; abrir /goals-alerts pelo endereço ainda carrega
  - [ ] Inventário atualizado: N-108 → parcial, fecha em E123
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit: as entradas voltam ao menu.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E015 — Fazer o mapa de câmeras pedir o token do Mapbox com o método aceito

- **Rastreio:** N-212
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E013, E014, E016, E017
- **Objetivo de negócio:** O mapa do Dashboard passa a carregar em vez de mostrar erro de token.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/hooks/useMapboxToken.ts:12` chama supabase.functions.invoke sem method, que envia POST. A função `get-mapbox-token/index.ts:16-21` só aceita GET e responde 405. Outras telas já passam method GET (`SettingsBackupCard.tsx:75`). O segredo `MAPBOX_PUBLIC_TOKEN` em produção ⚠ confirmar: estava ausente em 02/12 (docs/estado/11).
- **Escopo, fazer:**
  1. Passar { method: 'GET' } no invoke de `useMapboxToken.ts`.
  2. Criar teste do hook que falha se o método não for GET e que cobre token presente e erro.
  3. Depois do deploy, conferir o segredo: supabase secrets list `--project-ref` pmzxbffnbenkmzpnbehb | grep MAPBOX.
  4. Se o segredo faltar, registrar na PR que falta o dono criar a conta e o token público no Mapbox.
- **Escopo, NÃO fazer:** Não aceitar POST na função nem pôr o token em variável `VITE_`. Não mexer no desenho do mapa.
- **Arquivos/objetos:** `src/hooks/useMapboxToken.ts`, `src/hooks/__tests__/useMapboxToken.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__/useMapboxToken.test.tsx` → 0 falhas
  - [ ] `grep -n "method: 'GET'" src/hooks/useMapboxToken.ts` → 1 linha
  - [ ] `npm run type-check:strict` → sai com código 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: na aba Rede de /dashboard com o mapa ligado, GET get-mapbox-token responde 200 com token, ou 500 "Mapbox token not configured", nunca 405
  - [ ] Inventário atualizado: N-212 → parcial, fecha em E176
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E016 — Parar de desenhar ponto no centro do mapa de calor quando não há coordenada

- **Rastreio:** N-109
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E014, E015, E017, E018
- **Objetivo de negócio:** O mapa de calor só mostra calor onde houve movimento registrado.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/hooks/useHeatmap.tsx:244-252`: registro sem lista de pontos vira um ponto no meio da imagem com a intensidade média, um foco que não existiu. Na mesma função, erro de consulta é descartado (const { data } = await query) e a tela fica igual a "sem movimento". O comentário das linhas 268-272 diz que a tabela não tem escritor, mas já há migration.
- **Escopo, fazer:**
  1. Ignorar registros sem metadata.points em vez de criar o ponto central.
  2. Guardar o erro da consulta num campo novo do hook e mostrar aviso em `HeatmapVisualization.tsx`.
  3. Atualizar o comentário sobre o escritor da tabela, citando a migration 20261212120000.
  4. Criar teste: registro sem pontos gera zero pontos; erro de consulta aparece como erro.
- **Escopo, NÃO fazer:** Não aplicar a migration aqui nem mudar cores, grade ou layout do mapa.
- **Arquivos/objetos:** `src/hooks/useHeatmap.tsx`, `src/components/HeatmapVisualization.tsx`, `src/hooks/__tests__/useHeatmap.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/hooks/__tests__/useHeatmap.test.tsx` → 0 falhas
  - [ ] `grep -n "x: width / 2" src/hooks/useHeatmap.tsx` → 0 linhas
  - [ ] `npm run type-check:strict` → sai com código 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /heatmap, câmera sem registro no período mostra "sem dados", sem mancha no centro
  - [ ] Inventário atualizado: N-109 → parcial, fecha em E066
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
