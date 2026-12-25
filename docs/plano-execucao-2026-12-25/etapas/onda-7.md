# Onda 7: Funcionalidades que faltam

O que foi prometido, tem uso e foi aprovado passa a existir. Etapas E162 a E170. Só começa com a onda 6 fechada; etapa ⛔ por decisão não segura as outras.

Leia antes as regras globais em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md). Etapa sem dependência própria na lista só espera a onda anterior.

```mermaid
flowchart LR
  E065 --> E162
  E155 --> E164
  E163 --> E164
  E129 --> E165
  E059 --> E166
  E113 --> E167
  E167 --> E168
  E114 --> E169
  E162 --> E170
  E164 --> E170
  E165 --> E170
  E166 --> E170
  E168 --> E170
  E169 --> E170
```

### E162 — Registrar travamento e fechamento inesperado da tela

- **Rastreio:** N-320
- **Onda / ordem:** Onda 7 · depois de E065 · paralelizável com E163, E165, E166, E167
- **Objetivo de negócio:** Tela de vigilância que congela de madrugada deixa rastro com hora e página.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Nenhum código observa travamento (grep longtask e CrashDetection em src: 0). `src/lib/perfMetrics.ts` já tem PerformanceObserver, armazenamento local e envio para perf-metrics-sink, que aceita os tipos web-vital, chunk e feature. `errorReporter.ts` cobre só exceção.
- **Escopo, fazer:**
  1. Em `perfMetrics.ts`, observar longtask e registrar feature `main_thread_freeze` quando passar de 2 s, no máximo 1 por minuto.
  2. Gravar batimento em sessionStorage a cada 10 s e marcar saída limpa em pagehide.
  3. Na abertura, se o batimento anterior não teve saída limpa, registrar feature `session_crash` com rota e idade do batimento.
  4. Testar limite por minuto, saída limpa e saída sem marca.
- **Escopo, NÃO fazer:** Não enviar e-mail, id de câmera nem conteúdo da tela em detail: só rota e duração.
- **Arquivos/objetos:** `src/lib/perfMetrics.ts`, `src/lib/sessionHeartbeat.ts` (novo), `src/lib/sessionHeartbeat.test.ts` (novo), `src/main.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/lib/sessionHeartbeat.test.ts src/lib/perfMetrics.test.ts` → todos passam
  - [ ] no console, laço de 3 s bloqueando a página → 1 item `main_thread_freeze` em window ou localStorage de métricas
  - [ ] `npm run check:bundle-size após o build` → exit 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: `web_vitals_events` recebe `main_thread_freeze` depois de um bloqueio provocado de 3 s em sessão de teste
  - [ ] Inventário atualizado: N-320 → resolvido (E162)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E163 — Preparar o atestado para dizer se quem leu foi pessoa, sensor, modelo ou IA

- **Rastreio:** N-093
- **Onda / ordem:** Onda 7 · depois de E005 · paralelizável com E162, E165, E166, E167
- **Objetivo de negócio:** O documento entregue como prova passa a dizer de onde veio cada leitura.
- **Tipo:** banco · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `readingProvenance.ts` classifica a origem (human, sensor, model, llm, unknown) e a tela mostra o selo em `FaceEventTimeline.tsx`, mas nem timeline-attest nem `timeline_attestations` recebem isso (grep em supabase/: 0). O documento é selado e um gatilho SQL recalcula o veredito.
- **Escopo, fazer:**
  1. Acrescentar ao documento um resumo de procedência em `src/lib/faces/timelineAttestation.ts` e no espelho `_shared`, com nova versão de esquema.
  2. Documento antigo, sem o campo, continua conferindo como íntegro.
  3. Migration: coluna `provenance_summary` jsonb nula e o gatilho derivando o valor do documento.
  4. Mostrar a origem em TimelineAttestationCard e na conferência. PR aberta sem aplicar a migration.
- **Escopo, NÃO fazer:** Não reescrever atestado já emitido; não aceitar procedência ausente como sensor.
- **Arquivos/objetos:** `src/lib/faces/timelineAttestation.ts`, `supabase/functions/_shared/timelineAttestation.ts`, `supabase/functions/timeline-attest/index.ts`, `supabase/migrations/<data>_procedencia_no_atestado.sql` (novo), `src/components/faces/TimelineAttestationCard.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/lib/faces` → passa com documento v1 e v2
  - [ ] `npm run check:migrations` → OK
  - [ ] grep -c "provenance" em `src/lib/faces/timelineAttestation.ts` e no espelho `_shared` → mesmo número, maior que 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-093 → parcial, fecha em E164
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Fechar a PR; nada aplicado em produção.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E164 — Aplicar a procedência do atestado em produção e emitir um de prova

- **Rastreio:** N-093
- **Onda / ordem:** Onda 7 · depois de E155, E163 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Atestados novos saem com a origem declarada e os antigos continuam válidos.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A PR de E163 traz a migration da coluna `provenance_summary` e a versão nova de timeline-attest. A tabela é só de inclusão e guarda prova jurídica (`docs/agentes/regras-dominio.md`, seção 3). Ordem obrigatória: banco primeiro, edge depois.
- **Escopo, fazer:**
  1. Conferir atestados existentes: select count(*) e guardar 1 `root_hash` para teste.
  2. Com o aprovo do dono, mergear, aplicar a migration conforme `docs/agentes/banco.md` e publicar timeline-attest.
  3. Emitir 1 atestado de pessoa de teste e conferir em /conferencia-atestado.
  4. Conferir de novo o atestado antigo, se houver.
- **Escopo, NÃO fazer:** Não apagar nem alterar linha de `timeline_attestations`, nem para teste.
- **Arquivos/objetos:** `supabase/migrations/<data>_procedencia_no_atestado.sql` (novo), `supabase/functions/timeline-attest/index.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Estado anterior registrado (definição atual ou contagem de linhas) antes de aplicar
  - [ ] `npm run db:check:timeline-attestation` → passa
  - [ ] `select provenance_summary is not null from timeline_attestations order by issued_at desc limit 1` → true
  - [ ] Conferir atestado antigo → íntegro e registrado
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: em /conferencia-atestado, o atestado novo mostra a origem da leitura
  - [ ] Inventário atualizado: N-093 → resolvido (E164)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Republicar a edge anterior; a coluna nula pode ficar sem efeito.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E165 — Publicar contagem e falso positivo de reconhecimento no exportador de métricas

- **Rastreio:** N-104
- **Onda / ordem:** Onda 7 · depois de E129 · paralelizável com E162, E163, E166, E167
- **Objetivo de negócio:** O acompanhamento técnico mostra se o reconhecimento facial está errando mais.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `docs/ANALYTICS_GUIDE.md:35-44` lista `recognition_count`, `recognition_latency`, `match_confidence` e `false_positive_rate`. `supabase/functions/metrics-prometheus/index.ts` só publica tiering e glacier. `recognition_logs` tem recognized e confidence; `detection_reviews` tem verdict. Não há latência gravada por reconhecimento no banco.
- **Escopo, fazer:**
  1. Acrescentar bloco com `visao_recognition_total`{recognized} e `visao_match_confidence_avg` das últimas 24 h, por contagem no banco.
  2. Acrescentar `visao_false_positive_ratio` a partir de `detection_reviews`, sem publicar quando não houver revisão.
  3. Corrigir a tabela do guia com os nomes reais e tirar a latência, que hoje só existe na tela de métricas do pipeline.
  4. Publicar a função no projeto pmzxbffnbenkmzpnbehb.
- **Escopo, NÃO fazer:** Não criar tabela nova nem publicar nome de pessoa ou câmera como rótulo.
- **Arquivos/objetos:** `supabase/functions/metrics-prometheus/index.ts`, `docs/ANALYTICS_GUIDE.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] GET metrics-prometheus com o token de métricas → 200 com a linha `visao_recognition_total`
  - [ ] GET sem token → 401
  - [ ] `deno check supabase/functions/metrics-prometheus/index.ts` → sem erro
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: o valor de `visao_recognition_total` bate com o count(*) de `recognition_logs` nas últimas 24 h
  - [ ] Inventário atualizado: N-104 → resolvido (E165)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit e publicar a função de novo.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E166 — Medir o tempo entre o alerta e o aviso entregue

- **Rastreio:** N-319, N-330
- **Onda / ordem:** Onda 7 · depois de E059 · paralelizável com E163, E165, E167, E168
- **Objetivo de negócio:** Saber se o aviso de intrusão chega nos 5 segundos prometidos em `docs/SLO.md`.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `docs/SLO.md` promete aviso em até 5 s (P95), e nada mede. send-alert-notification recebe notification.timestamp e os resultados por canal, mas só registra em log (`index.ts:494-512`). `query_telemetry` já existe, aceita operation livre, `duration_ms` inteiro e metadata, e o `service_role` escreve nela.
- **Escopo, fazer:**
  1. Após envio real, gravar em `query_telemetry` operation `alert_delivery` e `duration_ms` igual a agora menos o horário do alerta.
  2. Em metadata, guardar canal, sucesso, espera antes da edge e tempo de envio por canal.
  3. Não gravar em resposta de cache nem em modo de teste; falha na telemetria não muda a resposta.
  4. Pôr em `docs/SLO.md` a consulta de P50 e P95 dos últimos 7 dias, teste Deno para os três casos, e publicar a edge.
- **Escopo, NÃO fazer:** Não guardar e-mail, telefone, `chat_id` nem texto do alerta em metadata.
- **Arquivos/objetos:** `supabase/functions/send-alert-notification/index.ts`, `supabase/functions/send-alert-notification/latencia.ts` (novo), `supabase/functions/send-alert-notification/latencia.test.ts` (novo), `docs/SLO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `deno test supabase/functions/send-alert-notification/latencia.test.ts` → 0 falhas
  - [ ] `select count(*) from query_telemetry where operation='alert_delivery' após 1 alerta de teste` → 1
  - [ ] `grep -n "alert_delivery" docs/SLO.md` → 1 ou mais linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: um alerta que passa por regra gera linha `alert_delivery` com `duration_ms` maior que 0
  - [ ] Inventário atualizado: N-319, N-330 → resolvido (E166)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Republicar a versão anterior da edge; as linhas podem ficar.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E167 — Criar E2E de câmeras, zonas e configuração de stream sem gravar em produção

- **Rastreio:** N-382, N-391, N-392
- **Onda / ordem:** Onda 7 · depois de E113 · paralelizável com E163, E165, E166, E169
- **Objetivo de negócio:** Cadastrar câmera e desenhar zona, as tarefas centrais, passam a ser conferidas a cada mudança.
- **Tipo:** teste · **Risco:** R0 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O Playwright cobre menu, layout, login e filtros; nenhum cenário cria, edita ou exclui câmera ou zona, e `/stream-settings` não aparece em nenhuma spec. As specs do Cypress que descreviam isso nunca rodaram. Atenção: o E2E do CI usa o projeto Supabase de produção, então toda escrita precisa ser interceptada.
- **Escopo, fazer:**
  1. Criar um ajudante que intercepta com `page.route` as escritas em `cameras`, `zones` e nas funções, responde como o banco e reprova qualquer escrita não prevista.
  2. Câmeras: adicionar com URL inválida e válida, filtrar por status, excluir com confirmação.
  3. Zonas: criar polígono válido, recusar polígono que se cruza, excluir.
  4. `/stream-settings`: escolher câmera, URL vazia mostra erro, salvar chama o cofre e não a tabela.
- **Escopo, NÃO fazer:** Não gravar em produção, não depender de câmera real e não copiar os seletores `data-testid` do Cypress.
- **Arquivos/objetos:** `tests/e2e/helpers/escritaInterceptada.ts` (novo), `tests/e2e/cameras-crud.spec.ts` (novo), `tests/e2e/zonas-crud.spec.ts` (novo), `tests/e2e/stream-settings.spec.ts` (novo)
- **Checklist de conclusão:**
  - [ ] `npx playwright test cameras-crud zonas-crud stream-settings --project=chromium` → todos passam, 0 pulados
  - [ ] Escrita fora da lista do ajudante → o teste reprova com a URL
  - [ ] Contagem de `cameras` e `zones` da conta E2E antes e depois → igual
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-382 → parcial, fecha em E168; N-391 → parcial, fecha em E182; N-392 → parcial, fecha em E168
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR; só testes.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E168 — Criar E2E de alertas, regras e análise de reconhecimento sem gravar em produção

- **Rastreio:** N-382, N-391, N-392, N-372
- **Onda / ordem:** Onda 7 · depois de E167 · paralelizável com E163, E165, E166, E169
- **Objetivo de negócio:** Tratar alerta em lote e ligar regra deixam de quebrar sem ninguém perceber.
- **Tipo:** teste · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `AlertsPage.tsx` (524 linhas), `AutomationRulesPage.tsx` e `RecognitionAnalyticsPage.tsx` não têm teste próprio nem E2E funcional; `/recognition-analytics` não aparece em nenhuma spec. Em `AlertsPage.tsx:155-175`, a ação em lote percorre os itens um a um e para no primeiro erro, deixando a seleção pela metade.
- **Escopo, fazer:**
  1. Alertas: filtrar por severidade, marcar 3 como lidos, excluir 2; com a 2ª exclusão recusada, a tela mostra erro e não anuncia sucesso.
  2. Regras: criar a partir de modelo, desligar e excluir, conferindo o corpo enviado.
  3. Análise de reconhecimento: trocar o período muda a consulta; resposta vazia mostra estado vazio, não zero inventado.
- **Escopo, NÃO fazer:** Não disparar notificação real, não mudar a lógica das páginas e não gravar em `alerts` ou `rules` de produção.
- **Arquivos/objetos:** `tests/e2e/alertas-lote.spec.ts` (novo), `tests/e2e/regras-crud.spec.ts` (novo), `tests/e2e/recognition-analytics.spec.ts` (novo)
- **Checklist de conclusão:**
  - [ ] `npx playwright test alertas-lote regras-crud recognition-analytics --project=chromium` → todos passam, 0 pulados
  - [ ] Cenário com a 2ª exclusão recusada → 0 avisos com "alertas excluídos"
  - [ ] Contagem de `alerts` e `rules` da conta E2E antes e depois → igual
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-382, N-392, N-372 → resolvido (E168)
  - [ ] Inventário atualizado: N-391 → parcial, fecha em E182
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR; só testes.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E169 — Adotar um único esquema de versão e validar o título das PRs

- **Rastreio:** N-341, N-347, OBS-E-04
- **Onda / ordem:** Onda 7 · depois de E114 · paralelizável com E165, E166, E167, E168
- **Objetivo de negócio:** Dá para dizer ao cliente qual versão está no ar e o que mudou nela.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D21 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `package.json` diz 2.2.0, o CHANGELOG usa datas e não havia tag no remoto na auditoria. `RELEASE.md` e `RELEASE_PROCESS.md` descrevem tag automática que não existe. A PR 713, aberta por outro agente, mexe em `semantic-release.yml` e `release.yml`. O merge é squash, então o título da PR vira o commit, e só o commit local é validado.
- **Escopo, fazer:**
  1. Ler a PR 713 até o fim; se for mergeada, partir do que ela deixou, sem refazer.
  2. Aplicar o esquema escolhido em `package.json`, `CHANGELOG.md` e no fluxo de tag.
  3. Validar o título da PR com o `commitlint.config.js` do repo num job curto.
  4. Reescrever `RELEASE_PROCESS.md` em uma página, transformar `RELEASE.md` em link e trocar "Preview Lovable" pelo preview da Vercel no checklist de regressão.
- **Escopo, NÃO fazer:** Não editar os dois workflows enquanto a PR 713 estiver aberta nem criar tag retroativa.
- **Arquivos/objetos:** `package.json`, `CHANGELOG.md`, `docs/RELEASE_PROCESS.md`, `docs/RELEASE.md`, `docs/RELEASE-REGRESSION-CHECKLIST.md`, `.github/workflows/semantic-release.yml`, `.github/workflows/release.yml`, `.github/workflows/pr-title.yml` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D21 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] PR com título "Teste" → check de título falha; "fix(x): teste" → passa
  - [ ] `git ls-remote --tags origin` → 1 ou mais tags no esquema escolhido
  - [ ] `grep -n "Lovable" docs/RELEASE-REGRESSION-CHECKLIST.md` → 0 linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-341, N-347, OBS-E-04 → resolvido (E169)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR; apagar a tag criada só com aval do dono.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E170 — Verificar a onda 7 no sistema em produção

- **Rastreio:** IDs das etapas E162 a E169 (12 itens, ver a matriz)
- **Onda / ordem:** Onda 7 · depois de E162 a E169 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O que foi prometido, tem uso e foi aprovado passa a existir.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a onda 7. O texto "Em produção" de cada etapa é o que precisa ser visto funcionando, junto, na mesma versão do site.
- **Escopo, fazer:**
  1. Confirmar que a publicação de produção contém o merge de todas as etapas concluídas da onda (sha da Vercel e versão das edges).
  2. Repetir o item "Em produção" de: E162, E164, E165, E166.
  3. Para cada falha, reabrir a etapa de origem com a evidência; etapa sem decisão do dono fica ⛔ com o número da decisão.
- **Escopo, NÃO fazer:** Não corrigir nada aqui e não gravar dado de teste em produção além do que cada etapa já autoriza.
- **Arquivos/objetos:** `docs/plano-execucao-2026-12-25/plano_200_etapas.csv`
- **Checklist de conclusão:**
  - [ ] Tabela com 4 linhas (uma por etapa da lista) → cada uma com "ok" e evidência, ou ⛔ e motivo
  - [ ] `gh run list --branch main --limit 5` → 0 falhas nos dois checks obrigatórios
  - [ ] Coluna status do CSV preenchida para todas as etapas da onda → 0 vazias
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Não há o que desfazer: só leitura.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
