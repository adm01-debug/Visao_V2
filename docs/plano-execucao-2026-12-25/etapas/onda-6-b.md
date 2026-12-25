# Onda 6: Câmera real de ponta a ponta (parte 2 de 3)

### E142 — Permitir que só o dono da câmera assista ao vídeo pelo navegador

- **Rastreio:** N-033
- **Onda / ordem:** Onda 6 · depois de E139, E140 · paralelizável com E137, E141, E143, E147
- **Objetivo de negócio:** O vídeo toca para quem tem acesso e para mais ninguém.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O `mediamtx.yml` endurecido exige o usuário `visao_leitor` para assistir, mas o player não manda credencial nenhuma (grep de xhrSetup e withCredentials em src: 0). Com o servidor fechado, todo vídeo daria 401; aberto, qualquer pessoa com o link assistiria.
- **Escopo, fazer:**
  1. Na edge de autorização, tratar action read e playback: validar o JWT recebido e conferir que a câmera do caminho é do usuário.
  2. No player HLS (`hls.js`), enviar o token da sessão em Authorization via xhrSetup, só para o domínio de vídeo configurado.
  3. Fazer o mesmo na conexão WHEP.
  4. Renovar o token quando a sessão for atualizada.
- **Escopo, NÃO fazer:** Não pôr senha fixa de leitura no front nem token na URL do vídeo.
- **Arquivos/objetos:** `supabase/functions/ingest-auth/index.ts`, `supabase/functions/_shared/mediamtxAuth.ts` (novo), `src/components/StreamPlayer.tsx`, `src/hooks/useVideoStream.ts`, `src/hooks/video-stream/useWhepConnection.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] curl do index.m3u8 sem token → 401
  - [ ] curl com JWT do dono → 200; com JWT de outro usuário → 401 ou 403
  - [ ] `npx vitest run src/test/lib/whepPlayer.test.ts` → passa
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Usuário A vê a própria câmera no /dashboard; usuário B recebe recusa no mesmo endereço
  - [ ] Inventário atualizado: N-033 → resolvido (E142)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert e novo deploy da versão anterior de ingest-auth.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E143 — Fazer o preview RTSP criar e apagar o caminho no servidor de vídeo

- **Rastreio:** N-042
- **Onda / ordem:** Onda 6 · depois de E020, E140 · paralelizável com E141, E142, E147, E148
- **Objetivo de negócio:** Ao cadastrar a câmera, o instalador vê a imagem antes de salvar.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** rtsp-preview action start só grava `rtsp_preview_sessions` e devolve a URL HLS de prev_`<id>`; em nenhum ponto pede ao MediaMTX que abra esse RTSP, então o vídeo nunca existe. stop e a expiração também não removem nada. A lógica de adicionar e remover caminho já existe em mediamtx-proxy.
- **Escopo, fazer:**
  1. Extrair o cliente da Control API de mediamtx-proxy para `_shared/mediamtxClient.ts`, mantendo sanitizePathName e validatePathBody.
  2. No start, adicionar prev_`<id>` com a URL RTSP e sourceOnDemand; se falhar, apagar a sessão e devolver 502.
  3. No stop, remover o caminho.
  4. A cada start, remover caminhos prev_ de sessões já expiradas.
- **Escopo, NÃO fazer:** Não aceitar endereço de metadados de nuvem nem devolver a URL RTSP ao navegador.
- **Arquivos/objetos:** `supabase/functions/rtsp-preview/index.ts`, `supabase/functions/mediamtx-proxy/index.ts`, `supabase/functions/_shared/mediamtxClient.ts` (novo), `scripts/check-mediamtx-path-contract.mjs`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npm run check:mediamtx-path-contract` → OK
  - [ ] start com RTSP sintético e GET do hlsUrl em até 10 s → 200 com #EXTM3U
  - [ ] stop e mediamtx-proxy {action:get} do mesmo nome → 404
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: no cadastro de câmera, o preview ao vivo mostra imagem em até 10 segundos
  - [ ] Inventário atualizado: N-042 → resolvido (E143)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert e novo deploy da versão anterior de rtsp-preview e mediamtx-proxy.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E144 — Publicar no servidor de vídeo cada câmera cadastrada

- **Rastreio:** N-012
- **Onda / ordem:** Onda 6 · depois de E011, E142, E143 · paralelizável com E141, E147, E148, E149
- **Objetivo de negócio:** Cadastrar a câmera passa a ser suficiente para ela aparecer ao vivo.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Depois de salvar a credencial no cofre, nada registra a câmera no MediaMTX nem preenche `substream_url`, campo que todas as telas usam para tocar vídeo. useMediaMTX.addPath existe (:215) sem consumidor. Câmera recém-criada fica sem vídeo para sempre.
- **Escopo, fazer:**
  1. Na edge camera-credentials-vault, ação store: após salvar, adicionar cam_`<id>` no MediaMTX com a URL do cofre.
  2. Câmera por RTMP: criar cam_`<id>` com origem em ingest/`<chave>` do próprio servidor, para a chave nunca ir ao navegador.
  3. Gravar `substream_url` com o HLS de cam_`<id>` e `substream_enabled` true.
  4. Falha do servidor não desfaz o cadastro: devolver published:false e a tela avisa com botão "Tentar de novo".
  5. Ao excluir a câmera, remover o caminho.
- **Escopo, NÃO fazer:** Não gravar URL com senha em `substream_url`; não registrar a URL em log.
- **Arquivos/objetos:** `supabase/functions/camera-credentials-vault/index.ts`, `supabase/functions/_shared/mediamtxClient.ts` (novo), `src/hooks/useCameraVault.ts`, `src/hooks/useCameraIngest.ts`, `src/components/cameras/AddCameraDialog.tsx`, `src/hooks/__tests__/useCameraVault.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npm run check:vault-audit-coverage` → todas as actions auditadas
  - [ ] `npm run check:no-plain-rtsp` → OK
  - [ ] `npx vitest run src/hooks/__tests__/useCameraVault.test.tsx` → passa com o caso published:false
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Cadastrar câmera com RTSP válido preenche `substream_url` e o vídeo toca no /dashboard
  - [ ] Inventário atualizado: N-012 → parcial, fecha em E150
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert e novo deploy da versão anterior de camera-credentials-vault.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E145 — Registrar o consumo de banda enquanto o vídeo toca

- **Rastreio:** N-040
- **Onda / ordem:** Onda 6 · depois de E144 · paralelizável com E141, E146, E147, E148
- **Objetivo de negócio:** A tela de banda passa a mostrar quanto cada câmera consome.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** /bandwidth-monitor lê `camera_bandwidth_samples`, e só recordSample (`useBandwidthMonitor.ts:64`) grava nela, mas nenhuma tela o chama (grep em src). A página fica vazia mesmo com vídeo tocando.
- **Escopo, fazer:**
  1. No player HLS, somar bytes dos eventos `FRAG_LOADED` do `hls.js` e fechar 1 amostra por minuto de reprodução.
  2. Chamar uma função de gravação extraída de recordSample, com `camera_id`, bytes, bitrate, resolução e tipo de stream.
  3. Não gravar em aba oculta nem sem `camera_id`; falha não mostra toast ao operador.
  4. Testar com relógio simulado: 3 minutos geram 3 amostras.
- **Escopo, NÃO fazer:** Não medir por requisição extra ao servidor; não gravar mais de 1 linha por minuto por player.
- **Arquivos/objetos:** `src/hooks/useBandwidthMonitor.ts`, `src/hooks/video-stream/useBandwidthSampler.ts` (novo), `src/components/VideoStreamPlayer.tsx`, `src/hooks/__tests__/useBandwidthMonitor.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/hooks/__tests__/useBandwidthMonitor.test.tsx` → passa
  - [ ] `grep -rn "useBandwidthSampler" src/components/VideoStreamPlayer.tsx` → 1 uso
  - [ ] `npm run type-check:strict` → sai 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Após 3 minutos de vídeo, /bandwidth-monitor lista a câmera com bitrate maior que zero
  - [ ] Inventário atualizado: N-040 → resolvido (E145)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert do commit da PR; a Vercel republica o front anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E146 — Executar de fato os reinícios de stream e registrar o resultado

- **Rastreio:** N-041
- **Onda / ordem:** Onda 6 · depois de E009, E144 · paralelizável com E145, E147, E148, E149
- **Objetivo de negócio:** Câmera que travou volta sozinha, com histórico de quantas vezes funcionou.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `evaluate_and_restart_streams()` e o botão manual gravam `stream_restart_events` com succeeded nulo; nenhuma edge lê a tabela. Por isso a auditoria mediu 0 sucesso. As colunas succeeded e message já existem (migration 20260721224954:32-42).
- **Escopo, fazer:**
  1. Criar a edge stream-restart-worker (assertCronSecret): pega eventos com succeeded nulo dos últimos 10 minutos.
  2. Para cada um: remover e recriar cam_`<id>` no MediaMTX, esperar ready e gravar succeeded e message.
  3. Migration: agendar a cada minuto, incluir a edge na lista do segredo de cron e trazer ROLLBACK.
  4. Reativar o botão Restart das duas telas mostrando o resultado gravado.
- **Escopo, NÃO fazer:** Não reiniciar mais de 1 câmera por dono por minuto; não reprocessar evento antigo.
- **Arquivos/objetos:** `supabase/functions/stream-restart-worker/index.ts` (novo), `supabase/migrations/<data>_agenda_stream_restart_worker.sql` (novo), `src/pages/StreamHealthPage.tsx`, `src/pages/CameraStatusPage.tsx`, `supabase/config.toml`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `npm run check:migrations` → OK
  - [ ] POST sem segredo → 401
  - [ ] select count(*) from `stream_restart_events` where succeeded is null and `created_at` < now() - interval '15 minutes' and `created_at` > `<data do deploy>` → 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Clicar em Restart em /stream-health muda o evento para sucesso ou falha com motivo em até 2 minutos
  - [ ] Inventário atualizado: N-041 → resolvido (E146)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** cron.unschedule do job e git revert.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E147 — Publicar a imagem do agente local por workflow

- **Rastreio:** N-406
- **Onda / ordem:** Onda 6 · depois de E018 · paralelizável com E143, E144, E145, E146
- **Objetivo de negócio:** Instalar o agente na rede das câmeras vira um comando, com versão rastreável.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Nenhum workflow constrói agent/. O agent/Dockerfile usa Node 20, não copia o `package-lock.json`, instala typescript sem versão fixa e roda como root. O agente compila com npm ci e npm run build desde 10/12 (#517). `agent/README.md` não cita `RELAY_ENABLED` nem `RELAY_MAX_CONCURRENT`, lidas em `index.ts`.
- **Escopo, fazer:**
  1. Reescrever o Dockerfile em 2 estágios com node:22-alpine, npm ci, npm run build e USER node.
  2. Criar `agent-image.yml`: em PR que toca agent/, só build e subida curta; na main, publicar em ghcr.io/adm01-debug/visao-agent com tag do commit e latest.
  3. Tornar o pacote público no GHCR, com aval do dono.
  4. Trocar o bloco Docker da tela e do README pela imagem publicada e documentar as 2 variáveis.
- **Escopo, NÃO fazer:** Não embutir token, URL de cliente nem senha ONVIF na imagem.
- **Arquivos/objetos:** `agent/Dockerfile`, `agent/README.md`, `.github/workflows/agent-image.yml` (novo), `src/pages/LocalAgentsPage.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `docker build agent && docker run --rm <imagem>` → sai com log `missing_env` (prova que iniciou)
  - [ ] `docker run --rm --entrypoint id <imagem> -u` → diferente de 0
  - [ ] docker pull ghcr.io/adm01-debug/visao-agent:latest sem login → sucesso
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: a tela de agentes locais mostra a imagem publicada e o docker pull dela funciona sem login
  - [ ] Inventário atualizado: N-406 → parcial, fecha em E148
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR; apagar a tag da imagem no GHCR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E148 — Parear um agente real e ver uma câmera descoberta na tela

- **Rastreio:** N-406
- **Onda / ordem:** Onda 6 · depois de E147 · paralelizável com E143, E144, E145, E146
- **Objetivo de negócio:** Primeira prova de que o Visão enxerga câmeras dentro da rede de um cliente.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D33 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** O código do agente faz descoberta ONVIF, heartbeat a cada 30 s e relé (`agent/src/index.ts`, `relay.ts`), falando com a edge agent-ingest. A auditoria mediu `local_agents` com 0 linhas. O container exige `--network` host e multicast liberado no switch. ⚠ confirmar as edges agent-ingest e agent-pair publicadas.
- **Escopo, fazer:**
  1. Na tela de agentes locais, criar o agente e entregar o comando com o token ao responsável pela máquina escolhida.
  2. Rodar o container e acompanhar o log até `discovery_batch`.
  3. Conferir em `local_agents` o último heartbeat e a descoberta na tela.
  4. Se count for 0, checar multicast e VLAN pelo README; se a edge der 404, publicar e repetir; se tudo passar, registrar modelo da câmera e fechar.
- **Escopo, NÃO fazer:** Não colar o token em PR, issue ou documento; não usar a senha padrão da câmera.
- **Arquivos/objetos:** `agent/README.md`, `docs/agentes/mediamtx-streaming.md`
- **Checklist de conclusão:**
  - [ ] Resposta de D33 registrada em `decisoes.md`
  - [ ] select count(*) from `local_agents` com heartbeat nos últimos 2 min → 1
  - [ ] log do container → `discovery_batch` com count maior que 0
  - [ ] desligar o container por 5 min → a tela mostra o agente offline
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Em produção: a tela de agentes locais mostra 1 agente online e pelo menos 1 dispositivo descoberto
  - [ ] Inventário atualizado: N-406 → resolvido (E148)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Revogar o agente na tela e parar o container.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E149 — Passar alarmes ONVIF e timelapse pelo agente local da rede da câmera

- **Rastreio:** N-021, N-025
- **Onda / ordem:** Onda 6 · depois de E148 · paralelizável com E144, E145, E146, E154
- **Objetivo de negócio:** Alarme da própria câmera e fotos do timelapse funcionam sem abrir porta no roteador.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** onvif-event-puller e timelapse-capture chamam a câmera direto da nuvem (`_shared/onvifSoap.ts:75`; `timelapse-capture/index.ts:209`): IP 192.168.x nunca responde. PTZ já usa o relé (`_shared/relayTransport.ts`), mas resolveRelayTransport exige JWT de usuário e rotina de cron não tem.
- **Escopo, fazer:**
  1. Em `relayTransport.ts`, criar uma resolução para service role: agente por `camera_connectivity_preferences.relay_agent_id`, do mesmo dono e com heartbeat recente.
  2. Dar a soapCall um transporte opcional, mantendo o direto como padrão.
  3. Usar nas 2 edges, inclusive no download do JPEG.
  4. Agente offline: registrar `relay_agent_offline` e não contar como falha da câmera.
- **Escopo, NÃO fazer:** Não usar agente de outro dono; não mudar o tempo das rotinas de cron.
- **Arquivos/objetos:** `supabase/functions/_shared/relayTransport.ts`, `supabase/functions/_shared/onvifSoap.ts`, `supabase/functions/onvif-event-puller/index.ts`, `supabase/functions/timelapse-capture/index.ts`, `supabase/functions/_shared/__tests__/relayTransportCron_test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `deno test --allow-all supabase/functions/_shared/__tests__/relayTransportCron_test.ts` → casos dono diferente, offline e ok passam
  - [ ] grep -c "relayTransport" nas 2 edges → 1 ou mais em cada
  - [ ] `npm run db:check:onvif-events` → passa
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Câmera atrás de agente: `onvif_event_subscriptions` com status active e 1 linha nova em `timelapse_snapshots`
  - [ ] Inventário atualizado: N-025 → resolvido (E149)
  - [ ] Inventário atualizado: N-021 → parcial, fecha em E150
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert e novo deploy da versão anterior de onvif-event-puller e timelapse-capture.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E150 — Cadastrar a primeira câmera real e homologar cofre, vídeo, PTZ e ONVIF

- **Rastreio:** N-012, N-013, N-019, N-020, N-021
- **Onda / ordem:** Onda 6 · depois de E144, E148, E149 · paralelizável com E145, E146, E154, E155
- **Objetivo de negócio:** Prova de que o sistema vigia uma câmera de verdade, do cadastro ao movimento.
- **Tipo:** verificação · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D05 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** Nenhuma câmera real passou pelo sistema: `camera_credentials`, `camera_ptz_config` e `onvif_event_subscriptions` estavam vazias na auditoria. O código dos fluxos existe e tem chamador. Precisa do dono com uma câmera IP, de preferência PTZ e ONVIF, e do agente local rodando na mesma rede.
- **Escopo, fazer:**
  1. Parear o agente e cadastrar a câmera pelo assistente guiado.
  2. Conferir vídeo ao vivo, snapshot, mover PTZ, salvar e chamar 1 preset, descobrir I/O e firmware.
  3. Provocar 1 evento na câmera e conferir a chegada em `onvif_event_deliveries`.
  4. Registrar modelo, data e resultado de cada passo; cada falha vira issue com a mensagem exata.
- **Escopo, NÃO fazer:** Não colocar IP, usuário, senha ou imagem do local no repositório, que é público.
- **Arquivos/objetos:** `docs/estado/homologacao-primeira-camera.md` (novo)
- **Checklist de conclusão:**
  - [ ] Resposta de D05 registrada em `decisoes.md`
  - [ ] `select count(*) from camera_credentials` → 1 ou mais
  - [ ] `select success from camera_vault_audit where action='store' order by created_at desc limit 1` → true
  - [ ] Preset salvo → 1 linha em `camera_presets`
  - [ ] Quadro de 8 passos preenchido com ok ou número da issue
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Em produção: a câmera real aparece ao vivo no /dashboard e responde ao controle PTZ
  - [ ] Inventário atualizado: N-012, N-013, N-019, N-020, N-021 → resolvido (E150)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Excluir a câmera de teste pela tela.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E151 — Provar download, conversão e gravação por regra com um NVR real

- **Rastreio:** N-023, N-085, N-087, N-091
- **Onda / ordem:** Onda 6 · depois de E053, E150 · paralelizável com E146, E152, E154, E155
- **Objetivo de negócio:** O trecho de um alerta chega ao dono em MP4 que abre em qualquer aparelho.
- **Tipo:** verificação · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** nvr-recording-convert roda ffmpeg.wasm dentro da edge e aceita até 512 MiB (`index.ts:33`), embora o próprio comentário cite cerca de 256 MiB de memória (:20). Nenhuma execução real foi provada. A ação record das regras só avisa e aponta para /nvr-downloads.
- **Escopo, fazer:**
  1. Antes do NVR: supabase functions serve local e converter arquivos H.264 de 5, 50 e 200 MB, anotando tempo e erro.
  2. Se só os pequenos passarem, baixar `MAX_INPUT_BYTES` ao tamanho provado e explicar na tela; se nenhum passar, abrir issue para mover a conversão a um worker.
  3. Cadastrar o NVR, baixar 1 trecho e tocar o MP4.
  4. Criar regra com ação gravar, provocar o alerta e seguir o link recebido.
- **Escopo, NÃO fazer:** Não versionar trecho de vídeo real; não aumentar o limite de tamanho.
- **Arquivos/objetos:** `supabase/functions/nvr-recording-convert/index.ts`, `docs/estado/homologacao-nvr.md` (novo)
- **Checklist de conclusão:**
  - [ ] Tabela com 3 tamanhos, tempo e resultado no documento
  - [ ] `select conversion_status from nvr_recording_downloads order by created_at desc limit 1` → completed
  - [ ] `select outcome from rule_action_log where action='record' order by created_at desc limit 1` → done
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Em produção: em /nvr-downloads, o trecho do alerta baixa e toca em MP4
  - [ ] Inventário atualizado: N-023, N-085, N-087, N-091 → resolvido (E151)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Excluir o NVR de teste pela tela; git revert do ajuste de limite.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
