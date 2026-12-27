# Onda 3: Avisos e rotinas que deveriam rodar (parte 1 de 2)

O alerta certo chega na hora, e a rotina que falha deixa rastro. Etapas E052 a E071. Só começa com a onda 2 fechada; etapa ⛔ por decisão não segura as outras.

Leia antes as regras globais em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md). Etapa sem dependência própria na lista só espera a onda anterior.

```mermaid
flowchart LR
  E053 --> E054
  E054 --> E055
  E055 --> E056
  E055 --> E057
  E008 --> E059
  E055 --> E059
  E058 --> E059
  E058 --> E060
  E059 --> E060
  E021 --> E061
  E059 --> E062
  E061 --> E062
  E004 --> E063
  E003 --> E064
  E063 --> E064
  E016 --> E066
  E067 --> E068
  E054 --> E069
  E006 --> E070
  E056 --> E071
  E057 --> E071
  E060 --> E071
  E062 --> E071
  E064 --> E071
  E066 --> E071
  E068 --> E071
  E069 --> E071
  E070 --> E071
  livres["Sem dependência entre si: E052, E065"] --> E071
```

### E052 — Fazer os avisos de alerta não fingirem sucesso nem reassinarem o canal sem parar

- **Rastreio:** N-367
- **Onda / ordem:** Onda 3 · depois de E005 · paralelizável com E053, E054, E055, E056
- **Objetivo de negócio:** O operador vê quando "marcar como lida" ou "excluir" falhou, e o aviso em tempo real não se perde.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `useNotifications.ts:141-197` ignora o `error` do Supabase: marcar, excluir e limpar mudam a tela mesmo se o banco recusar (o sino usa isso em `NotificationsPanel.tsx:111`). `useRealtimeAlertNotifications.ts:67` cria `severityFilter` novo a cada render, o que muda `showAlertToast` e refaz a assinatura do canal (`:234-264`). Nenhum dos dois tem teste próprio.
- **Escopo, fazer:**
  1. Checar `error` em `markAsRead`, `markAllAsRead`, `deleteNotification` e `clearAll`: em falha, manter a lista e mostrar aviso de erro.
  2. Mover o filtro padrão de severidade para constante fora do hook.
  3. Testar os dois hooks: recusa do banco, contador de não lidas, som só em alto e crítico, notificação do navegador só com permissão.
- **Escopo, NÃO fazer:** Não mexer em `useRealtimeAlerts` (já coberto) nem no envio pelo servidor.
- **Arquivos/objetos:** `src/hooks/useNotifications.ts`, `src/hooks/useRealtimeAlertNotifications.ts`, `src/hooks/__tests__/useNotifications.test.tsx` (novo), `src/hooks/__tests__/useRealtimeAlertNotifications.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/hooks/__tests__/useNotifications.test.tsx src/hooks/__tests__/useRealtimeAlertNotifications.test.tsx` → todos passam
  - [ ] Teste com `update` devolvendo erro → a notificação continua não lida
  - [ ] Teste com 3 renders seguidos → `supabase.channel` chamado 1 vez
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Marcar uma notificação como lida no sino e recarregar a página: ela continua lida
  - [ ] Inventário atualizado: N-367 → parcial, fecha em E155
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; nenhum dado muda.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E053 — Ligar a ação "gravar" das regras à edge de aviso que existe

- **Rastreio:** N-085, N-087, N-053, OBS-D-02, OBS-A2-02
- **Onda / ordem:** Onda 3 · depois de E005 · paralelizável com E052, E058, E061, E065
- **Objetivo de negócio:** Regra com ação "gravar" volta a avisar o dono com o link do trecho.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A ação "gravar" (`process-automation-rules/index.ts:233`) chama /functions/v1/notify-alert, que não existe em supabase/functions, e termina em falha HTTP. A ação "notify" do mesmo arquivo (:333) usa a edge certa, send-alert-notification, com corpo equivalente. Três documentos repetem o nome errado.
- **Escopo, fazer:**
  1. Trocar o endereço da linha 233 por send-alert-notification, com o nome da função numa constante de `engine.ts` usada pelas duas ações, e ler payload.results como a ação notify já faz.
  2. Trocar notifCache.get (:213) por getNotificationConfigCached e respeitar dentroDaJanela e o modo de teste também na ação record.
  3. Cobrir em `engine.test.ts` a URL chamada e a recusa por falta de canal.
  4. Corrigir notify-alert em `docs/WEBHOOKS.md:8`, `docs/INTEGRATIONS.md:4` e `src/integrations/README.md:14`.
  5. Publicar process-automation-rules no projeto pmzxbffnbenkmzpnbehb.
- **Escopo, NÃO fazer:** Não criar uma edge notify-alert; não inserir linha em `video_clips` sem arquivo.
- **Arquivos/objetos:** `supabase/functions/process-automation-rules/index.ts`, `supabase/functions/process-automation-rules/engine.test.ts`, `docs/WEBHOOKS.md`, `docs/INTEGRATIONS.md`, `src/integrations/README.md`, `supabase/functions/_shared/validation.ts`, `supabase/functions/process-automation-rules/engine.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -rn "notify-alert" supabase/functions src docs/WEBHOOKS.md docs/INTEGRATIONS.md` → 0 linhas
  - [ ] `deno test --allow-all supabase/functions/process-automation-rules` → 0 falhas
  - [ ] `deno check supabase/functions/process-automation-rules/index.ts` → sem erro
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Regra com ação gravar: select outcome, detail from `rule_action_log` where action='record' order by `created_at` desc limit 1 não traz HTTP 404
  - [ ] Inventário atualizado: OBS-D-02, OBS-A2-02 → resolvido (E053)
  - [ ] Inventário atualizado: N-085 → parcial, fecha em E151; N-087 → parcial, fecha em E151; N-053 → parcial, fecha em E059
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR e publicar a versão anterior de process-automation-rules.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E054 — Unificar a leitura das configurações de aviso nas 3 edges que notificam

- **Rastreio:** N-053, N-054
- **Onda / ordem:** Onda 3 · depois de E053 · paralelizável com E052, E065, E070
- **Objetivo de negócio:** Ligar o Telegram ou definir horário de silêncio passa a valer igual em todos os avisos.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A tela do Telegram cria uma 2ª linha em `notification_configs` (`telegram-config/index.ts:106`). `process-automation-rules/index.ts:546` lê com maybeSingle: com 2 linhas ligadas vira "Sem configuração" e nada sai. camera-health-monitor:75 e `criticalAlert.ts:96` pegam 1 linha qualquer e ignoram janela e cooldown.
- **Escopo, fazer:**
  1. Criar `_shared/notificationConfig.ts`: lê todas as linhas enabled do usuário e junta canais, destinatários, severidade e janela.
  2. Regra da junção: a linha principal define janela e cooldown; a linha Telegram só acrescenta o canal com o filtro dela.
  3. Usar o helper nas 3 edges e aplicar dentroDaJanela nas duas que não aplicam.
  4. Testes Deno: 0, 1 e 2 linhas, janela fora do horário e filtro de severidade.
- **Escopo, NÃO fazer:** Não silenciar alerta quando a configuração estiver incompleta; não mudar o esquema da tabela.
- **Arquivos/objetos:** `supabase/functions/_shared/notificationConfig.ts` (novo), `supabase/functions/_shared/__tests__/notificationConfig_test.ts` (novo), `supabase/functions/process-automation-rules/index.ts`, `supabase/functions/camera-health-monitor/index.ts`, `supabase/functions/validate-rtsp-stream/criticalAlert.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `deno test --allow-all supabase/functions/_shared/__tests__/notificationConfig_test.ts` → 5 casos passam
  - [ ] `grep -rn "dentroDaJanela" supabase/functions --include=index.ts --include=criticalAlert.ts` → aparece nas 3 edges
  - [ ] grep -n "maybeSingle" na leitura de `notification_configs` das 3 edges → 0 linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Usuário com 2 linhas ligadas: `rule_action_log` deixa de trazer 'Sem configuração de notificação'
  - [ ] Inventário atualizado: N-054 → resolvido (E054)
  - [ ] Inventário atualizado: N-053 → parcial, fecha em E059
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert e novo deploy da versão anterior de as 3 edges.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E055 — Fazer os avisos automáticos usarem o Telegram salvo pelo usuário

- **Rastreio:** N-055, N-053
- **Onda / ordem:** Onda 3 · depois de E054 · paralelizável com E052, E061, E065, E070
- **Objetivo de negócio:** Quem configurou o Telegram na tela recebe os alertas mesmo com o navegador fechado.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O token fica no Vault e só maintenance-alerts-dispatch o lê (`telegram_credential_para_envio`). send-alert-notification (:165) só envia se o token vier no corpo, e regras e saúde de câmera não o mandam; hasDeliverableChannel (`process-automation-rules/index.ts:133`) ainda descarta o canal telegram.
- **Escopo, fazer:**
  1. Aceitar userId opcional no schema; a edge só confia nele quando o Bearer é a service key; com JWT, usa o usuário do próprio token.
  2. Sem telegram no corpo, buscar a credencial com `telegram_credential_para_envio(userId)`.
  3. Em hasDeliverableChannel, aceitar telegram quando o usuário tiver linha em `telegram_user_settings`.
  4. Regras, camera-health-monitor e criticalAlert passam userId.
- **Escopo, NÃO fazer:** Não devolver nem registrar em log o token; não aceitar userId vindo do navegador.
- **Arquivos/objetos:** `supabase/functions/send-alert-notification/index.ts`, `supabase/functions/_shared/validation.ts`, `supabase/functions/process-automation-rules/index.ts`, `supabase/functions/camera-health-monitor/index.ts`, `supabase/functions/validate-rtsp-stream/criticalAlert.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `deno test --allow-all supabase/functions/_shared/__tests__/` → passa com caso "userId ignorado sem service key"
  - [ ] POST com JWT comum e userId de outro usuário → usa o dono do JWT
  - [ ] `npm run db:check:telegram-config` → passa
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Alerta que casa com regra de aviso: `rule_action_log` com outcome done e detalhe contendo 'telegram'
  - [ ] Inventário atualizado: N-055 → parcial, fecha em E059; N-053 → parcial, fecha em E059
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert e novo deploy da versão anterior de send-alert-notification e das 3 chamadoras.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E056 — Tirar o token do Telegram do navegador e religar o aviso de placa

- **Rastreio:** N-055, N-069
- **Onda / ordem:** Onda 3 · depois de E055 · paralelizável com E052, E057, E058, E059
- **Objetivo de negócio:** O aviso de veículo bloqueado volta a chegar e o token do bot não fica mais no computador do operador.
- **Tipo:** código-front · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `useTelegramConfig.ts:83` grava a configuração inteira no localStorage. O aviso de placa bloqueada lê outra chave, visao-telegram-config (`plateDetectionTypes.ts:54`), que ninguém grava: `usePlateDetections.ts:102` sai calado e nada é enviado. telegram-config exige o token em todo POST.
- **Escopo, fazer:**
  1. Em telegram-config POST, aceitar botToken vazio quando já houver token salvo e manter o atual.
  2. No hook, parar de gravar o token no localStorage e apagar as chaves antigas ao abrir a tela.
  3. Mostrar "token salvo no servidor" com opção de trocar.
  4. Em usePlateDetections, chamar send-alert-notification com canal telegram sem token e mostrar erro se falhar.
- **Escopo, NÃO fazer:** Não exibir o token de volta na tela; não remover o alerta gravado na tabela alerts.
- **Arquivos/objetos:** `src/components/telegram/useTelegramConfig.ts`, `src/hooks/usePlateDetections.ts`, `src/hooks/plate-detections/plateDetectionTypes.ts`, `supabase/functions/telegram-config/index.ts`, `src/__tests__/components/telegramConfigServer.test.tsx`, `src/hooks/__tests__/usePlateDetections.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -rn "visao-telegram-config" src` → 0 linhas
  - [ ] `npx vitest run src/__tests__/components/telegramConfigServer.test.tsx src/hooks/__tests__/usePlateDetections.test.tsx` → passa
  - [ ] localStorage.getItem("telegram-config") depois de salvar → null
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Registrar placa da lista bloqueada em /license-plate gera mensagem no Telegram configurado
  - [ ] Inventário atualizado: N-055 → parcial, fecha em E059; N-069 → parcial, fecha em E136
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert e novo deploy da versão anterior de telegram-config.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E057 — Fazer o bot do Telegram responder pelo bot e pelos dados de cada dono

- **Rastreio:** N-052
- **Onda / ordem:** Onda 3 · depois de E055 · paralelizável com E052, E056, E059, E063
- **Objetivo de negócio:** O dono consulta câmeras e alertas pelo próprio bot, sem depender de variável do servidor.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `telegram-bot/index.ts:60-68` só conhece `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` do projeto; o bot salvo pela tela, em `telegram_user_settings` e no Vault, é ignorado. As consultas de câmeras e alertas (:70-81 e :177-205) são pensadas para um único dono.
- **Escopo, fazer:**
  1. Achar o usuário por `telegram_user_settings.chat_id` e ler o token com `telegram_credential_para_envio`; manter a variável como alternativa.
  2. Conferir que o token começa com o botId da URL; se não, responder 200 sem mensagem.
  3. Filtrar cameras e alerts por `user_id` do dono encontrado.
  4. No GET de diagnóstico, informar ativo também quando houver credencial salva.
- **Escopo, NÃO fazer:** Não responder a chat desconhecido; não pôr token na URL nem em log.
- **Arquivos/objetos:** `supabase/functions/telegram-bot/index.ts`, `supabase/functions/_shared/telegramDono.ts` (novo), `supabase/functions/_shared/__tests__/telegramDono_test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `deno test --allow-all supabase/functions/_shared/__tests__/telegramDono_test.ts` → passa
  - [ ] `grep -c "user_id" supabase/functions/telegram-bot/index.ts` → 3 ou mais
  - [ ] POST com chat desconhecido → 200 e nenhuma mensagem enviada
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Enviar /status ao bot configurado na tela devolve a contagem só das câmeras do dono
  - [ ] Inventário atualizado: N-052 → parcial, fecha em E059
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert e novo deploy da versão anterior de telegram-bot.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E058 — Criar o envio dos e-mails de incidente e tornar o remetente configurável

- **Rastreio:** N-058, N-056
- **Onda / ordem:** Onda 3 · depois de E005 · paralelizável com E052, E053, E056, E063
- **Objetivo de negócio:** O destinatário cadastrado em Notificações de Incidentes recebe o e-mail sem ninguém clicar.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O gatilho de `event_alerts` grava `notification_dispatches` com canal email e status pending (migration 20260725161713:130), mas nenhuma edge lê essa fila. `send-alert-notification/index.ts:138` fixa o remetente alertas@visao.app, domínio sem comprovação no Resend (⚠ confirmar).
- **Escopo, fazer:**
  1. Criar a edge notification-email-dispatch com assertCronSecret: até 20 pendentes de email por rodada.
  2. Enviar com renderAlertEmail; gravar sent, `sent_at` ou failed com o motivo; idempotência pelo id da linha.
  3. Criar `_shared/emailRemetente.ts` lendo `ALERT_EMAIL_FROM` e usar nela e em send-alert-notification.
  4. Sem `RESEND_API_KEY`: responder 503 `email_not_configured` e deixar as linhas pending.
- **Escopo, NÃO fazer:** Não enviar pendências com mais de 24 h: marcar skipped. Não agendar aqui.
- **Arquivos/objetos:** `supabase/functions/notification-email-dispatch/index.ts` (novo), `supabase/functions/_shared/emailRemetente.ts` (novo), `supabase/functions/_shared/__tests__/emailRemetente_test.ts` (novo), `supabase/functions/send-alert-notification/index.ts`, `supabase/config.toml`, `.env.example`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `deno test --allow-all supabase/functions/_shared/__tests__/` → passa
  - [ ] POST sem x-cron-secret → 401
  - [ ] `grep -rn "alertas@visao.app" supabase/functions/send-alert-notification` → 0 linhas
  - [ ] POST com segredo e sem `RESEND_API_KEY` → 503 `email_not_configured`
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Chamada manual com o segredo muda 1 linha de `notification_dispatches` de pending para sent ou failed com motivo
  - [ ] Inventário atualizado: N-058 → parcial, fecha em E060; N-056 → parcial, fecha em E059
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert e supabase functions delete notification-email-dispatch.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E059 — Configurar as chaves dos canais e provar um envio real em cada um

- **Rastreio:** N-053, N-055, N-056, N-052
- **Onda / ordem:** Onda 3 · depois de E008, E055, E058 · paralelizável com E056, E057, E061, E063
- **Objetivo de negócio:** O sistema passa a avisar alguém de verdade, com prova de entrega.
- **Tipo:** verificação · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D12 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** Segundo `docs/estado/11-CREDENCIAIS-PRODUCAO.md`, faltavam `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `RESEND_API_KEY` e `WHATSAPP_*`. `ESTADO_ATUAL.md` registra 16.202 escalonamentos `telegram_not_configured`. Situação de hoje: ⚠ confirmar com supabase secrets list, que só mostra nomes.
- **Escopo, fazer:**
  1. Listar os nomes dos segredos e comparar com os canais escolhidos na decisão.
  2. O dono cadastra os valores no painel do Supabase; o agente não vê nem pede valor.
  3. Testar cada canal pela tela e registrar horário, canal e resultado em docs/estado/.
  4. Se um canal falhar, abrir issue com a mensagem exata da edge e seguir para o próximo.
- **Escopo, NÃO fazer:** Não colar segredo em chat, commit, log ou documento.
- **Arquivos/objetos:** `docs/estado/11-CREDENCIAIS-PRODUCAO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D12 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `supabase secrets list --project-ref pmzxbffnbenkmzpnbehb` → contém os nomes dos canais escolhidos
  - [ ] Teste em /notification-settings por canal escolhido → sucesso e mensagem recebida
  - [ ] `select outcome, sent from maintenance_dispatch_runs order by ran_at desc limit 5` → ao menos 1 delivered
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Em produção: uma mensagem real recebida em cada canal escolhido, com data e hora registradas
  - [ ] Inventário atualizado: N-053, N-055, N-056, N-052 → resolvido (E059)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Remover o segredo do canal: supabase secrets unset `<NOME>`.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E060 — Agendar a cada 5 minutos o envio dos e-mails de incidente

- **Rastreio:** N-058
- **Onda / ordem:** Onda 3 · depois de E058, E059 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O aviso de incidente sai sozinho, dia e noite.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A edge notification-email-dispatch só roda se alguém a chamar. O padrão do repo é cron.schedule com `edge_function_url()` e `edge_function_cron_extra_headers()`, cuja lista de nomes foi reescrita em `20261224120000_cron_secret_camera_health_e_rtsp.sql` e precisa incluir a edge nova.
- **Escopo, fazer:**
  1. Migration: repetir `edge_function_cron_extra_headers` acrescentando notification-email-dispatch.
  2. Na mesma migration: cron.unschedule condicional e cron.schedule de 5 em 5 minutos.
  3. Escrever o ROLLBACK no cabeçalho: unschedule e corpo anterior da função.
  4. Abrir a PR, obter o aprovo do dono, mergear e aplicar conforme `docs/agentes/banco.md`.
- **Escopo, NÃO fazer:** Não tirar nenhum nome já presente na lista do segredo de cron.
- **Arquivos/objetos:** `supabase/migrations/<data>_agenda_email_de_incidente.sql` (novo), `scripts/check-cron-secret-parity.mjs`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Estado anterior registrado (definição atual ou contagem de linhas) antes de aplicar
  - [ ] `npm run check:migrations` → OK
  - [ ] `npm run check:cron-secret-parity` → sai 0
  - [ ] `select jobname, schedule from cron.job where jobname='notification-email-dispatch'` → 1 linha
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: `net._http_response` com status 200 para a edge e nenhuma linha email pending com mais de 10 minutos
  - [ ] Inventário atualizado: N-058 → resolvido (E060)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** select cron.unschedule('notification-email-dispatch') e reaplicar a função anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E061 — Preparar o relatório por e-mail para cobrir o mês inteiro

- **Rastreio:** N-105
- **Onda / ordem:** Onda 3 · depois de E021 · paralelizável com E056, E059, E063, E065
- **Objetivo de negócio:** O dono pode receber o fechamento do mês no mesmo formato do relatório diário.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** send-report-email já monta o e-mail diário, mas normalizarJanela limita a janela a 168 h (`reportAggregation.ts:15`) e rotuloPeriodo só sabe dizer "ultimas N horas". O `ANALYTICS_GUIDE` promete diário, semanal e mensal; o semanal existe como tela (/relatorio-semanal).
- **Escopo, fazer:**
  1. Aceitar periodo "mensal" no corpo: janela do primeiro ao último dia do mês anterior, no horário de Brasília.
  2. Acrescentar comparação com o mês anterior ao fechado, usando a mesma contagem exata do relatório diário.
  3. Escrever o rótulo como "novembro de 2026" e ajustar o assunto do e-mail.
  4. Cobrir com teste a virada de mês e de ano; publicar a função e chamar com `dry_run`.
- **Escopo, NÃO fazer:** Não criar a rotina agendada aqui. Não incluir nome de pessoa nem imagem no e-mail: só totais.
- **Arquivos/objetos:** `supabase/functions/send-report-email/index.ts`, `supabase/functions/_shared/reportAggregation.ts`, `supabase/functions/_shared/__tests__/reportAggregation_test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `deno test --allow-all supabase/functions/_shared/__tests__/reportAggregation_test.ts` → 0 falhas
  - [ ] POST {"periodo":"mensal","`dry_run`":true} com x-cron-secret → 200 com periodLabel do mês anterior, ou 503 citando o segredo que falta
  - [ ] `POST {"window_hours":24,"dry_run":true}` → mesma resposta de antes
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: o `dry_run` mensal em produção devolve o total de alertas igual ao count(*) do mês anterior
  - [ ] Inventário atualizado: N-105 → parcial, fecha em E062
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit e publicar a função de novo.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
