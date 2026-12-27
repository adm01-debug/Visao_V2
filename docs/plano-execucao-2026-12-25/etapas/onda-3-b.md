# Onda 3: Avisos e rotinas que deveriam rodar (parte 2 de 2)

### E062 — Agendar o envio do relatório mensal no dia 1

- **Rastreio:** N-105
- **Onda / ordem:** Onda 3 · depois de E059, E061 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O relatório do mês chega sozinho, sem ninguém lembrar de gerar.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O diário é agendado em `20261208200000_report_email_daily.sql` com `edge_function_url` e `edge_function_cron_headers`, sem segredo no comando. O mensal ainda não existe. O envio depende de `RESEND_API_KEY` e `REPORT_EMAIL_TO` em produção (N-056) ⚠ confirmar.
- **Escopo, fazer:**
  1. Criar migration com cron.schedule('send-report-email-monthly','0 11 1 * *', ...) copiando o padrão do diário e enviando {"periodo":"mensal"}.
  2. Incluir unschedule antes do schedule e o bloco ROLLBACK.
  3. Rodar npm run check:migrations e abrir a PR.
  4. Após aprovação e merge, aplicar no projeto pmzxbffnbenkmzpnbehb.
- **Escopo, NÃO fazer:** Não alterar o agendamento diário. Não aplicar antes de a função publicada aceitar o período mensal.
- **Arquivos/objetos:** `supabase/migrations/<data>_report_email_monthly.sql` (novo), `supabase/migrations/20261208200000_report_email_daily.sql`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Estado anterior registrado (definição atual ou contagem de linhas) antes de aplicar
  - [ ] `npm run check:migrations` → sai com código 0
  - [ ] `select schedule from cron.job where jobname='send-report-email-monthly'` → 0 11 1 * *
  - [ ] `select count(*) from cron.job where jobname='send-report-email-daily'` → 1
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: no dia 1, às 8h de Brasília, `net._http_response` registra 200 para a chamada mensal, ou 503 citando o segredo que falta
  - [ ] Inventário atualizado: N-105 → resolvido (E062)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** SELECT cron.unschedule('send-report-email-monthly');.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E063 — Padronizar a guarda e a lista das edges de rotina

- **Rastreio:** OBS-G-01
- **Onda / ordem:** Onda 3 · depois de E004 · paralelizável com E058, E059, E061, E065
- **Objetivo de negócio:** Rotinas internas só rodam quando o próprio sistema chama.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `_shared/cronGuard.ts` é a guarda das edges de rotina, e `edge_function_cron_extra_headers` é a lista no banco que entrega o cabeçalho. A N-159 e a N-282 contam o histórico. process-automation-rules é chamada pelo banco (20261203190000:258) e por replay-rule-execution. O detalhe que falta padronizar está com o dono.
- **Escopo, fazer:**
  1. Padronizar as respostas de assertCronSecret: 401 para segredo errado e 503 próprio para configuração ausente.
  2. Usar em process-automation-rules a mesma guarda das outras edges de rotina, aceitando também a chave de serviço.
  3. Escrever migration nova que recria `edge_function_cron_extra_headers` com os 18 nomes atuais mais process-automation-rules.
  4. Deixar a PR aberta com a ordem escrita: migration primeiro, edges depois.
- **Escopo, NÃO fazer:** Não mesclar nem publicar aqui; não editar a migration 20261224120000.
- **Arquivos/objetos:** `supabase/functions/_shared/cronGuard.ts`, `supabase/functions/process-automation-rules/index.ts`, `supabase/migrations/<timestamp>_cron_secret_motor_de_regras.sql` (nova)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npm run check:cron-secret-parity` → sai 0
  - [ ] `npm run check:migrations` → sai 0
  - [ ] `deno check supabase/functions/process-automation-rules/index.ts` → sem erro
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: OBS-G-01 → parcial, fecha em E064
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Fechar a PR sem mesclar.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E064 — Aplicar a lista de segredos no banco e só depois publicar as edges de rotina

- **Rastreio:** OBS-G-01, DIV-21
- **Onda / ordem:** Onda 3 · depois de E003, E063 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Vigias de câmera, avisos e regras seguem rodando com a chamada protegida.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A PR 688 (24/12) pôs assertCronSecret em `camera-health-monitor/index.ts:139` e `rtsp-revalidate-scheduler/index.ts:53`, e a migration 20261224120000 manda o agendador entregar o cabeçalho. Fora de ordem, as rotinas param com 401, como em 10/12. O segredo vive em dois lugares, edges e banco. ⚠ confirmar o que já está no ar e se os dois valores são iguais.
- **Escopo, fazer:**
  1. Rodar npm run check:cron-secret-parity e npm run check:migrations na main e conferir que o segredo existe nos dois lados, sem imprimir o valor.
  2. Com aprovação, aplicar primeiro a migration 20261224120000 e a preparada na etapa anterior, em transação.
  3. Publicar camera-health-monitor, rtsp-revalidate-scheduler, process-automation-rules e as demais que usam assertCronSecret.
  4. Observar `net._http_response` por 30 minutos.
- **Escopo, NÃO fazer:** Não publicar as edges antes da migration e não trocar o valor do segredo nesta etapa.
- **Arquivos/objetos:** `supabase/migrations/20261224120000_cron_secret_camera_health_e_rtsp.sql`, `docs/runbooks/DeployEdgeFunctions.md`, `supabase/functions/camera-health-monitor/index.ts`, `supabase/functions/rtsp-revalidate-scheduler/index.ts`, `scripts/check-cron-secret-parity.mjs`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Estado anterior registrado (definição atual ou contagem de linhas) antes de aplicar
  - [ ] `npm run check:cron-secret-parity` → sai 0
  - [ ] `select edge_function_cron_extra_headers('process-automation-rules') ? 'x-cron-secret'` → true
  - [ ] `select count(*) from net._http_response where status_code = 401 and created > now() - interval '30 minutes'` → 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: os disparos agendados das edges publicadas respondem 200 por 30 minutos, e um POST sem o segredo responde 401
  - [ ] Inventário atualizado: OBS-G-01, DIV-21 → resolvido (E064)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reaplicar a função anterior e republicar as edges da versão antiga.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E065 — Provar que as métricas de velocidade da tela chegam ao banco

- **Rastreio:** N-331
- **Onda / ordem:** Onda 3 · depois de E005 · paralelizável com E061, E063, E067, E068
- **Objetivo de negócio:** Decidir melhorias de desempenho com número de usuário real, e não só de laboratório.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `.env`.production aponta `VITE_PERF_METRICS_ENDPOINT` para a edge perf-metrics-sink, que grava em `web_vitals_events` (migration 20261214140000, value NOT NULL) e responde 202 mesmo quando o INSERT falha. Edges não são publicadas pelo merge. ⚠ confirmar edge publicada, migration aplicada e variável no build da Vercel.
- **Escopo, fazer:**
  1. Enviar POST de teste com {"kind":"web-vital","name":"LCP","value":1234} e guardar o status.
  2. Consultar contagem por name e percentil 75 dos últimos 7 dias em `web_vitals_events`.
  3. Se a edge der 404, publicar perf-metrics-sink; se a tabela não existir, abrir a aplicação da migration como etapa do dono; se houver linhas, fechar.
  4. Registrar resultado e percentil 75 de LCP, INP e CLS em `docs/SLO.md`.
- **Escopo, NÃO fazer:** Não tomar o 202 como prova: só a linha no banco conta.
- **Arquivos/objetos:** `supabase/functions/perf-metrics-sink/index.ts`, `docs/SLO.md`
- **Checklist de conclusão:**
  - [x] 🔄 Evidência reconfirmada na `main` do dia
  - [x] POST em /functions/v1/perf-metrics-sink → **HTTP 202** `{"ok":true}` e a linha foi gravada (`id 447264`, `value 1234`)
  - [x] `select count(*) from web_vitals_events where received_at > now() - interval '7 days'` → **329.957**
  - [x] `grep -n "p75" docs/SLO.md` → **4 linhas** (tabela + referência de FCP/TTFB): LCP 760 ms, INP 112 ms, CLS 0,0
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Em produção: `web_vitals_events` tem linhas novas com kind web-vital no dia da verificação
  - [ ] Inventário atualizado: N-331 → resolvido (E065)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Apagar só a linha de teste pelo id; republicar a edge anterior se foi trocada.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

- **Resultado (2026-12-27):** ✅ caminho completo provado (navegador → edge → banco). Números em `docs/SLO.md`.

### E066 — Aplicar em produção a rotina que alimenta o mapa de calor

- **Rastreio:** N-109
- **Onda / ordem:** Onda 3 · depois de E016 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O mapa de calor passa a guardar histórico em vez de voltar sempre vazio.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A migration `20261212120000_heatmap_snapshots_produtor.sql` cria `build_heatmap_snapshots`, `purge_heatmap_snapshots`, um autoteste e duas rotinas (7 * * * * e 23 4 * * *). Segundo a auditoria não está aplicada ⚠ confirmar no banco. A tela lê `heatmap_snapshots` em `useHeatmap.tsx:220`. A fonte é `zone_events`.
- **Escopo, fazer:**
  1. Conferir antes: select jobname from cron.job where jobname like '%heatmap%'; se já houver 2 linhas, só registrar e fechar.
  2. Com aprovação do dono, aplicar o arquivo no projeto pmzxbffnbenkmzpnbehb pelo fluxo de `docs/agentes/banco.md`.
  3. Rodar select `public.heatmap_snapshot_selftest()` e guardar a saída na PR.
  4. Depois da primeira hora cheia, contar as linhas e atualizar a nota da N-109 no documento de estado.
- **Escopo, NÃO fazer:** Não apagar a tabela `heatmap_snapshots` nem criar dado de exemplo. Se não houver `zone_events` na hora, zero linhas é resultado válido.
- **Arquivos/objetos:** `supabase/migrations/20261212120000_heatmap_snapshots_produtor.sql`, `scripts/check-heatmap-snapshots.mjs`, `docs/estado/10-PLANEJADO-VS-IMPLEMENTADO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Estado anterior registrado (definição atual ou contagem de linhas) antes de aplicar
  - [ ] `select count(*) from cron.job where jobname in ('build-heatmap-snapshots','purge-heatmap-snapshots')` → 2
  - [ ] `npm run db:check:heatmap-snapshots` → sai com código 0
  - [ ] select max(status) from `cron.job_run_details` da rotina na última hora → succeeded
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: em /heatmap, câmera com eventos de zona nas últimas 24 h mostra manchas do histórico gravado
  - [ ] Inventário atualizado: N-109 → resolvido (E066)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Rodar o bloco ROLLBACK do fim do arquivo (linhas 421 a 428); a tabela fica.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E067 — Rodar no CI todos os testes das edges, não só os de uma pasta

- **Rastreio:** N-374
- **Onda / ordem:** Onda 3 · depois de E005 · paralelizável com E059, E061, E065, E070
- **Objetivo de negócio:** Erro em regra de alarme, zona, retenção ou câmera é barrado antes de publicar a função.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `pr-test-suite.yml:77` só executa `supabase/functions/_shared/__tests__/`. Outros 13 arquivos ficam fora, entre eles `process-automation-rules/engine.test.ts` (27 casos), `zoneMatcher.test.ts` (37), `replay-rule-execution/validation_test.ts` (18) e `validate-rtsp-stream/criticalAlert.test.ts` (11). Nenhum deles roda em lugar algum.
- **Escopo, fazer:**
  1. Rodar localmente `deno test --allow-all supabase/functions/` com a mesma versão do CI e listar o que falha hoje.
  2. Corrigir os testes quebrados por falta de execução; defeito real de código vira PR própria antes desta.
  3. Trocar o caminho da linha 77 por `supabase/functions/` e renomear o passo para "Testes Deno das edges".
- **Escopo, NÃO fazer:** Não dar segredos de produção ao passo, não usar `continue-on-error` e não trocar a versão do Deno nesta PR.
- **Arquivos/objetos:** `.github/workflows/pr-test-suite.yml`, `supabase/functions/process-automation-rules/engine.test.ts`, `supabase/functions/_shared/zoneMatcher.test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `deno test --allow-all supabase/functions/` → 0 falhas, com os 32 arquivos de teste listados
  - [ ] `grep -n "deno test" .github/workflows/pr-test-suite.yml` → termina em `supabase/functions/`
  - [ ] Quebrar de propósito uma asserção de `engine.test.ts` numa branch → o job reprova
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-374 → parcial, fecha em E137
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Voltar o caminho da linha 77.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E068 — Fazer o envio de alertas reportar falha de WhatsApp e de canal sem entrega, com teste

- **Rastreio:** N-374
- **Onda / ordem:** Onda 3 · depois de E067 · paralelizável com E059, E063, E065, E070
- **Objetivo de negócio:** Um alerta crítico que não chegou a ninguém deixa de ser registrado como entregue.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `send-alert-notification/index.ts:244-256` chama a API do WhatsApp e grava `success: true` sem olhar o status HTTP. O resumo final usa `every` sobre os resultados (`:494`): se só vier `push`, que não tem envio aqui, a lista fica vazia e o total sai como sucesso. O webhook já tem veredito testado em `_shared/webhookOutcome.ts`; os outros canais, não.
- **Escopo, fazer:**
  1. Extrair para `_shared/alertChannels.ts` a montagem e o veredito de e-mail, Telegram e WhatsApp, com `fetch` injetável.
  2. WhatsApp: contar entregues e recusados por telefone e só dar sucesso com ao menos um 2xx.
  3. Canal sem implementação devolve `success:false` com motivo; lista vazia nunca vira sucesso.
  4. Escrever testes Deno: 200, 400, 500, tempo esgotado, sem credencial e canal `push`.
- **Escopo, NÃO fazer:** Não mudar assinatura de webhook, fila de reenvio nem o modo de teste; não disparar mensagem real no teste.
- **Arquivos/objetos:** `supabase/functions/send-alert-notification/index.ts`, `supabase/functions/_shared/alertChannels.ts` (novo), `supabase/functions/_shared/__tests__/alertChannels_test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `deno test --allow-all supabase/functions/_shared/__tests__/alertChannels_test.ts` → todos passam
  - [ ] `deno check supabase/functions/send-alert-notification/index.ts` → sem erro
  - [ ] Caso `channels:["push"]` → corpo com `success:false`
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Após publicar a edge, chamada autenticada com `channels:["push"]` responde `success:false`. ⚠ confirmar em produção
  - [ ] Inventário atualizado: N-374 → parcial, fecha em E137
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Republicar a versão anterior da edge a partir do commit pai.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E069 — Fazer câmera desarmada deixar de disparar avisos

- **Rastreio:** N-025
- **Onda / ordem:** Onda 3 · depois de E054 · paralelizável com E056, E059, E065, E070
- **Objetivo de negócio:** Armar e desarmar, à mão ou por horário, passa a mudar o que o usuário recebe.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D23 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** Agendamentos, botões e regras gravam `arm_disarm_states`, mas nenhuma edge nem função do banco lê essa tabela para decidir aviso (grep em supabase/). Quem agenda "desarmar às 8h" continua recebendo tudo.
- **Escopo, fazer:**
  1. Criar `_shared/estadoDeArme.ts`: devolve disarmed só se houver linha da câmera com state disarmed; sem linha, vale armada.
  2. No motor de regras, pular notify e record com outcome skipped e motivo "Câmera desarmada".
  3. Aplicar a mesma regra em push-notify, mantendo o envio de severidade critical.
  4. Explicar o efeito em 1 frase na página de Agendamentos.
- **Escopo, NÃO fazer:** Não apagar nem deixar de criar alertas; não tratar ausência de linha como desarmada.
- **Arquivos/objetos:** `supabase/functions/_shared/estadoDeArme.ts` (novo), `supabase/functions/_shared/__tests__/estadoDeArme_test.ts` (novo), `supabase/functions/process-automation-rules/index.ts`, `supabase/functions/push-notify/index.ts`, `src/pages/SchedulesPage.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D23 registrada em `decisoes.md`
  - [ ] `deno test --allow-all supabase/functions/_shared/__tests__/estadoDeArme_test.ts` → casos sem linha, armada, desarmada e critical passam
  - [ ] `grep -rln "estadoDeArme" supabase/functions --include=index.ts` → 2 arquivos
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Câmera desarmada com regra de aviso: `rule_action_log` grava skipped com 'Câmera desarmada'
  - [ ] Inventário atualizado: N-025 → parcial, fecha em E149
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert e novo deploy da versão anterior de process-automation-rules e push-notify.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E070 — Avisar por issue quando o site ou o banco ficarem fora do ar

- **Rastreio:** N-322
- **Onda / ordem:** Onda 3 · depois de E006 · paralelizável com E065, E067, E068, E069
- **Objetivo de negócio:** Queda do sistema de segurança vira aviso em até 30 minutos, sem custo mensal.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D01 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** Hoje nada externo consulta o sistema. A edge pública health responde 200 ou 503 com timeout próprio de 3 s (`supabase/functions/health/index.ts`), e `ci-failure-alert.yml` já abre e fecha issue sozinho com `GITHUB_TOKEN`. observability/ é só arquivo, sem Prometheus hospedado.
- **Escopo, fazer:**
  1. Criar `uptime.yml` com agendamento a cada 15 min: GET na edge health e no endereço oficial, 3 tentativas com 20 s de espera.
  2. Se as 3 falharem, abrir ou comentar issue com label uptime, citando URL, status e horário; ao normalizar, comentar e fechar.
  3. Pôr a lógica em script próprio com teste para os estados caiu, continua fora e voltou.
  4. Rodar por `workflow_dispatch` com URL inválida para provar a abertura e depois com a URL certa para provar o fechamento.
- **Escopo, NÃO fazer:** Não usar service role nem JWT: só a edge pública e a página inicial.
- **Arquivos/objetos:** `.github/workflows/uptime.yml` (novo), `scripts/ci/check-uptime.mjs` (novo), `scripts/ci/check-uptime.test.mjs` (novo), `scripts/automation.config.json`, `docs/agentes/github-ci.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D01 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `node --test scripts/ci/check-uptime.test.mjs` → todos passam
  - [ ] `workflow_dispatch` com URL inválida → 1 issue aberta com label uptime
  - [ ] `workflow_dispatch` com a URL certa → a mesma issue fechada
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: gh run list `--workflow` `uptime.yml` mostra execuções agendadas com success nas últimas 24 h
  - [ ] Inventário atualizado: N-322 → resolvido (E070)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Desativar o workflow na aba Actions ou reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E071 — Verificar a onda 3 no sistema em produção

- **Rastreio:** IDs das etapas E052 a E070 (20 itens, ver a matriz)
- **Onda / ordem:** Onda 3 · depois de E052 a E070 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O alerta certo chega na hora, e a rotina que falha deixa rastro.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a onda 3. O texto "Em produção" de cada etapa é o que precisa ser visto funcionando, junto, na mesma versão do site.
- **Escopo, fazer:**
  1. Confirmar que a publicação de produção contém o merge de todas as etapas concluídas da onda (sha da Vercel e versão das edges).
  2. Repetir o item "Em produção" de: E052, E053, E054, E055, E056, E057, E058, E059, E060, E061, E062, E064, E065, E066, E068, E069, E070.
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
