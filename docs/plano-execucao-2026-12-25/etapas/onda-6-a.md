# Onda 6: Câmera real de ponta a ponta (parte 1 de 3)

A primeira câmera de verdade entra, grava, analisa e avisa. Etapas E132 a E161. Só começa com a onda 5 fechada; etapa ⛔ por decisão não segura as outras.

Leia antes as regras globais em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md). Etapa sem dependência própria na lista só espera a onda anterior.

```mermaid
flowchart LR
  E005 --> E136
  E056 --> E136
  E067 --> E137
  E138 --> E139
  E138 --> E140
  E139 --> E140
  E140 --> E141
  E139 --> E142
  E140 --> E142
  E020 --> E143
  E140 --> E143
  E011 --> E144
  E142 --> E144
  E143 --> E144
  E144 --> E145
  E009 --> E146
  E144 --> E146
  E018 --> E147
  E147 --> E148
  E148 --> E149
  E144 --> E150
  E148 --> E150
  E149 --> E150
  E053 --> E151
  E150 --> E151
  E005 --> E152
  E150 --> E152
  E150 --> E153
  E012 --> E156
  E155 --> E156
  E005 --> E157
  E150 --> E157
  E005 --> E158
  E010 --> E158
  E140 --> E159
  E150 --> E159
  E150 --> E160
  E136 --> E161
  E137 --> E161
  E141 --> E161
  E145 --> E161
  E146 --> E161
  E151 --> E161
  E152 --> E161
  E153 --> E161
  E156 --> E161
  E157 --> E161
  E158 --> E161
  E159 --> E161
  E160 --> E161
  livres["Sem dependência entre si: E132, E133, E134, E135, E154"] --> E161
```

### E132 — Fazer a foto da pessoa abrir em todas as telas

- **Rastreio:** N-064
- **Onda / ordem:** Onda 6 · depois de E005 · paralelizável com E133, E134, E135, E136
- **Objetivo de negócio:** O operador vê o rosto de quem está na lista em vez de um espaço vazio.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** useStorage.upload devolve getPublicUrl (:183) e essa URL é gravada em `registered_persons.photo_url`, mas person-photos é privado desde a migration 20260404164601:5, então a imagem não abre. Avatares já resolveram o mesmo caso em `src/lib/avatarUrl.ts` com URL assinada.
- **Escopo, fazer:**
  1. Generalizar `avatarUrl.ts` para receber o bucket e usar com person-photos.
  2. Reassinar as fotos em lote ao carregar pessoas, em usePeopleData e nos logs de reconhecimento.
  3. No formulário, mostrar a foto existente com a URL assinada e continuar gravando o caminho.
  4. Testar extração do caminho a partir de URL pública, assinada e caminho cru.
- **Escopo, NÃO fazer:** Não tornar o bucket público; não gravar URL assinada, que expira, como valor definitivo.
- **Arquivos/objetos:** `src/lib/avatarUrl.ts`, `src/components/people/usePeopleData.ts`, `src/components/people/PersonFormDialog.tsx`, `src/components/recognition-logs/RecognitionLogsTable.tsx`, `src/lib/__tests__/avatarUrl.test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/lib/__tests__/avatarUrl.test.ts src/components/people` → passa
  - [ ] `npm run type-check:strict` → sai 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /people, a foto de uma pessoa recém-cadastrada responde 200 com URL que contém /object/sign/
  - [ ] Inventário atualizado: N-064 → resolvido (E132)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert do commit da PR; a Vercel republica o front anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E133 — Contar no painel o tempo até a primeira imagem do player principal

- **Rastreio:** N-330
- **Onda / ordem:** Onda 6 · depois de E005 · paralelizável com E132, E135, E136, E137
- **Objetivo de negócio:** Mostra se a câmera abre nos 3 segundos prometidos, contando a tela que o vigia usa.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/hooks/useVideoStream.ts:275-282` registra o evento started só com durationMs. O resumo `get_preview_telemetry_summary` (migration 20260723134311:109-111) calcula média e P95 por `latency_ms`, então o cartão `PreviewTelemetryCard.tsx:281-283` ignora o player principal. LivePreviewPlayer já envia latencyMs em outro evento.
- **Escopo, fazer:**
  1. No started de useVideoStream, enviar latencyMs com o mesmo valor hoje posto em durationMs.
  2. Manter durationMs para não quebrar leitura antiga.
  3. Criar teste do hook que simula entrada em playing e confere latencyMs preenchido uma vez por conexão.
  4. Em `docs/SLO.md`, ligar a meta de primeira imagem à consulta de P90 sobre `latency_ms`.
- **Escopo, NÃO fazer:** Não mudar a função do banco nem o formato da tabela `preview_telemetry_events`.
- **Arquivos/objetos:** `src/hooks/useVideoStream.ts`, `src/test/hooks/useVideoStream.latencia.test.ts` (novo), `docs/SLO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/test/hooks/useVideoStream.latencia.test.ts` → todos passam
  - [ ] `npm run type-check:strict` → exit 0
  - [ ] `grep -n "latencyMs" src/hooks/useVideoStream.ts` → 1 ou mais linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Abrir uma câmera gera evento started com `latency_ms` preenchido e o cartão de telemetria mostra P95
  - [ ] Inventário atualizado: N-330 → parcial, fecha em E166
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E134 — Cobrir com teste a conexão, a troca de protocolo e a reconexão do player

- **Rastreio:** N-367, N-369
- **Onda / ordem:** Onda 6 · depois de E005 · paralelizável com E132, E135, E136, E137
- **Objetivo de negócio:** Quando a câmera cai, o operador vê "reconectando" ou o motivo, e o vídeo volta sozinho.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `useVideoStream.ts` escolhe entre HLS, WebRTC e MJPEG, cai de WebRTC para HLS e reconecta com espera crescente; `useHLSConnection.ts`, `useWhepConnection.ts` e `useStreamState.ts` também não têm teste, só controles e estatística. `connect()` chama `onConnect` mesmo quando a conexão falhou (`useVideoStream.ts:263`). `VideoStreamPlayer.tsx` depende disso.
- **Escopo, fazer:**
  1. Testar com `hls.js` simulado: erro de rede agenda nova tentativa com espera crescente, limite de tentativas vira erro final, erro de mídia chama `recoverMediaError`.
  2. Testar a queda de WebRTC para HLS e a limpeza de temporizadores ao desmontar.
  3. Chamar `onConnect` só quando o estado virar conectado.
  4. Testar `VideoStreamPlayer`: estados conectando, erro com "Tentar novamente" e desconectado.
- **Escopo, NÃO fazer:** Não mudar tempos, buffers ou visual do player; não testar com câmera real aqui.
- **Arquivos/objetos:** `src/hooks/useVideoStream.ts`, `src/hooks/video-stream/useHLSConnection.ts`, `src/hooks/video-stream/__tests__/useVideoStream.test.tsx` (novo), `src/hooks/video-stream/__tests__/useHLSConnection.test.tsx` (novo), `src/components/__tests__/VideoStreamPlayer.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/hooks/video-stream src/components/__tests__/VideoStreamPlayer.test.tsx` → todos passam
  - [ ] Teste com conexão recusada → `onConnect` chamado 0 vezes
  - [ ] Teste de desmontagem → 0 temporizadores pendentes
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: Com uma câmera de URL inválida, o player mostra o erro e o botão de tentar de novo
  - [ ] Inventário atualizado: N-369 → resolvido (E134)
  - [ ] Inventário atualizado: N-367 → parcial, fecha em E155
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR; nenhum dado muda.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E135 — Cobrir o reconhecimento facial ao vivo e avisar quando a lista de pessoas não carregou

- **Rastreio:** N-367
- **Onda / ordem:** Onda 6 · depois de E005 · paralelizável com E133, E134, E136, E137
- **Objetivo de negócio:** Pessoa bloqueada não passa como "desconhecida" só porque a lista falhou ao carregar.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `useStreamFaceDetection.ts:70-117` engole o erro de `loadLocalFaceGallery` e devolve `unknown`, sem aviso. `useRealtimeRecognition.ts` já repassa o erro. Os dois decidem alerta de bloqueado, com intervalo de 30 s e 60 s, e nenhum tem teste; só `localFaceMatch` e `useFaceRecognitionAlerts` são cobertos.
- **Escopo, fazer:**
  1. Fazer a falha da lista aparecer em `error` do hook e na tela ao vivo, sem classificar o rosto como desconhecido.
  2. Testar os dois hooks com câmera e modelos simulados: bloqueado dispara 1 alerta por janela, conhecido não alerta, rosto sem descritor não vira conhecido.
  3. Testar que a lista é recarregada após 60 s e que parar limpa os temporizadores.
- **Escopo, NÃO fazer:** Não mudar o corte de semelhança, o modelo nem gravar foto; dado biométrico de teste é sintético.
- **Arquivos/objetos:** `src/hooks/useStreamFaceDetection.ts`, `src/hooks/useRealtimeRecognition.ts`, `src/hooks/__tests__/useStreamFaceDetection.test.tsx` (novo), `src/hooks/__tests__/useRealtimeRecognition.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/hooks/__tests__/useStreamFaceDetection.test.tsx src/hooks/__tests__/useRealtimeRecognition.test.tsx` → todos passam
  - [ ] Teste com `registered_persons` devolvendo erro → `error` preenchido e 0 rostos marcados `unknown`
  - [ ] Teste com o mesmo bloqueado em 2 quadros → `onAlert` chamado 1 vez
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: na tela ao vivo, com a consulta de pessoas bloqueada no navegador, aparece aviso de lista indisponível
  - [ ] Inventário atualizado: N-367 → parcial, fecha em E155
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; nenhum dado muda.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E136 — Medir a leitura de placas com 30 fotos e uma câmera real

- **Rastreio:** N-069
- **Onda / ordem:** Onda 6 · depois de E005, E056 · paralelizável com E134, E135, E137, E138
- **Objetivo de negócio:** Saber quantas placas o sistema acerta antes de confiar nele no portão.
- **Tipo:** verificação · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** analyze-license-plate lê a placa por IA e depende da chave do provedor (`_shared/visionProvider.ts`); sem ela responde 500. As 100 leituras antigas eram de seed. Nunca houve medição de acerto nem leitura de câmera real.
- **Escopo, fazer:**
  1. Montar fora do repositório 30 fotos com placa conhecida: dia, noite, moto e Mercosul.
  2. Script local chama a edge e grava acerto exato, erro de 1 caractere, sem leitura e tempo médio.
  3. Se acerto exato for 90% ou mais, liberar com a lista de limites; se menor, abrir issue comparando outro modelo pela variável `SILICONFLOW_VISION_MODEL`.
  4. Repetir 5 leituras com quadro da câmera real.
- **Escopo, NÃO fazer:** Não versionar foto nem placa real; não gravar as fotos de teste em `plate_detections`.
- **Arquivos/objetos:** `scripts/medir-leitura-de-placas.mjs` (novo), `docs/estado/medicao-placas.md` (novo)
- **Checklist de conclusão:**
  - [ ] `node scripts/medir-leitura-de-placas.mjs <pasta>` → tabela com 30 linhas e percentual
  - [ ] `git ls-files | grep -iE "placa.*\.(jpg|png)"` → 0 linhas
  - [ ] Documento traz data, modelo usado e percentual
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Em produção: 1 leitura feita com imagem da câmera real aparece em /license-plate com a placa correta
  - [ ] Inventário atualizado: N-069 → resolvido (E136)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** git revert do commit; nenhuma mudança de comportamento.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E137 — Testar as edges de IA e impedir comparação facial aprovada abaixo do corte

- **Rastreio:** N-374
- **Onda / ordem:** Onda 6 · depois de E067 · paralelizável com E134, E135, E136, E138
- **Objetivo de negócio:** Duas pessoas diferentes não são dadas como a mesma só porque o modelo disse "sim".
- **Tipo:** edge · **Risco:** R2 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `compare-faces/index.ts:91-93` aceita `matched: true` do modelo mesmo com semelhança abaixo de `threshold`, sem checar se o número é válido; `public-api/index.ts:253` repete a regra. `detect-faces`, `analyze-image`, `analyze-license-plate` e `generate-face-encoding` só têm `index.ts`: a leitura da resposta não é testada. O provedor já é coberto por `visionProvider_test.ts`.
- **Escopo, fazer:**
  1. Extrair a leitura da resposta de cada edge para funções puras em `_shared/visionParsers.ts`.
  2. Em `compare-faces` e `public-api`, decidir só por semelhança numérica finita maior ou igual ao corte.
  3. Testar: JSON quebrado, cerca de código, número ausente, placa em texto livre, lista de rostos vazia e vetor com tamanho errado.
- **Escopo, NÃO fazer:** Não trocar de provedor, não mudar o corte padrão de 0,6 e não chamar IA real nos testes.
- **Arquivos/objetos:** `supabase/functions/compare-faces/index.ts`, `supabase/functions/detect-faces/index.ts`, `supabase/functions/analyze-image/index.ts`, `supabase/functions/analyze-license-plate/index.ts`, `supabase/functions/generate-face-encoding/index.ts`, `supabase/functions/public-api/index.ts`, `supabase/functions/_shared/visionParsers.ts` (novo), `supabase/functions/_shared/__tests__/visionParsers_test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `deno test --allow-all supabase/functions/_shared/__tests__/visionParsers_test.ts` → todos passam
  - [ ] Caso `{matched:true, similarity:0.2}` com corte 0,6 → `matched:false`
  - [ ] `deno check` das 6 funções alteradas → sem erro
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Após publicar, `compare-faces` com duas fotos de pessoas diferentes responde `matched:false`. ⚠ confirmar com provedor ativo
  - [ ] Inventário atualizado: N-374 → resolvido (E137)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Republicar a versão anterior das funções.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E138 — Dar ao servidor de vídeo de produção uma configuração com API e login

- **Rastreio:** N-033, N-086
- **Onda / ordem:** Onda 6 · depois de E005 · paralelizável com E134, E135, E136, E137
- **Objetivo de negócio:** O servidor de vídeo sobe controlável pelo sistema e fechado para estranhos.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O stack Swarm usa `docker/mediamtx-recording.yml`, que não tem bloco api nem authInternalUsers, embora o healthcheck consulte :9997 e mediamtx-proxy dependa da API. O `mediamtx.yml` endurecido tem os dois, mas escuta a API só em 127.0.0.1 e aceita caminhos edge/, não cam_`<id>`.
- **Escopo, fazer:**
  1. Levar para `mediamtx-recording.yml`: api ligada na rede interna, authMethod e os 3 papéis de `mediamtx.yml`.
  2. Aceitar só dois padrões: cam_`<uuid>` (câmera) e ingest/`<chave>` (envio RTMP da tela); gravação desligada por padrão.
  3. Senhas por segredo do Swarm; nenhuma no arquivo.
  4. Subir local com docker compose e rodar `docker/pilot-synthetic-camera.sh` contra ele.
- **Escopo, NÃO fazer:** Não publicar a porta 9997; não usar imagem latest; não tocar em servidor de produção.
- **Arquivos/objetos:** `docker/mediamtx-recording.yml`, `docker/docker-compose.mediamtx.swarm.yml`, `docker/README.mediamtx.md`, `docker/pilot-synthetic-camera.sh`
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] GET local /v3/paths/list sem senha → 401; com o usuário da API → 200
  - [ ] `PILOT_SPAWN`=0 `docker/pilot-synthetic-camera.sh` → 0 falharam
  - [ ] `npm run check:mediamtx-path-contract` → OK
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-033 → parcial, fecha em E142; N-086 → parcial, fecha em E159
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert do commit da PR; nada foi aplicado em servidor.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E139 — Adaptar a autorização de envio ao formato que o MediaMTX manda

- **Rastreio:** N-034
- **Onda / ordem:** Onda 6 · depois de E138 · paralelizável com E133, E134, E135, E136
- **Objetivo de negócio:** Só câmera com chave válida consegue enviar vídeo ao sistema.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** ingest-auth exige o header x-ingest-secret e { `stream_key`, action } (`index.ts:48-80`). O login externo do MediaMTX envia outro JSON (user, password, action, path, protocol, query) e não manda header próprio (⚠ confirmar na doc da v1.18.2). Hoje o servidor usa authMethod internal e nada chama a edge.
- **Escopo, fazer:**
  1. Aceitar também o corpo do MediaMTX: ler a chave do path ou da query e mapear publish para `authorize_ingest_publish`.
  2. Aceitar o segredo por parâmetro da URL além do header, com comparação em tempo constante.
  3. Traduzir protocol rtmp e srt para `rtmp_push` e `srt_push`; ação desconhecida responde 403.
  4. Escrever em `docker/README.mediamtx.md` o bloco authMethod http correspondente.
- **Escopo, NÃO fazer:** Não registrar chave de envio em log; não aceitar publicação sem chave.
- **Arquivos/objetos:** `supabase/functions/ingest-auth/index.ts`, `supabase/functions/_shared/mediamtxAuth.ts` (novo), `supabase/functions/_shared/__tests__/mediamtxAuth_test.ts` (novo), `docker/README.mediamtx.md`
- **Checklist de conclusão:**
  - [ ] `deno test --allow-all supabase/functions/_shared/__tests__/mediamtxAuth_test.ts` → passa
  - [ ] POST no formato MediaMTX com chave revogada → 403
  - [ ] POST sem segredo → 401
  - [ ] `npm run db:check:ingest-endpoints` → passa
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: Publicar com chave válida muda `camera_ingest_endpoints.status` para 'publishing'
  - [ ] Inventário atualizado: N-034 → parcial, fecha em E141
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert e novo deploy da versão anterior de ingest-auth.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E140 — Subir o servidor de vídeo e provar com uma câmera sintética

- **Rastreio:** N-033
- **Onda / ordem:** Onda 6 · depois de E138, E139 · paralelizável com E134, E135, E136, E137
- **Objetivo de negócio:** Passa a existir um lugar por onde o vídeo das câmeras chega ao navegador.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D05 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** Nenhuma prova de servidor MediaMTX ativo. O stack está em `docker/docker-compose.mediamtx.swarm.yml` e o passo a passo em `docker/README.mediamtx.md`. A edge mediamtx-proxy espera `MEDIAMTX_API_URL`, `_USER` e `_PASS` e hoje responde proxy-misconfigured sem elas (:82).
- **Escopo, fazer:**
  1. Com o aprovo do dono, criar os segredos do Swarm e subir o stack no local escolhido, com HTTPS nos domínios de HLS e WebRTC.
  2. Expor a API só por túnel protegido e cadastrar `MEDIAMTX_API_*` e `MEDIAMTX_HLS_BASE` nas edges.
  3. Publicar a câmera sintética e abrir o HLS de fora da rede.
  4. Registrar versão, domínios e como desligar em `docker/README.mediamtx.md`.
- **Escopo, NÃO fazer:** Não abrir a porta 9997 na internet; não ligar gravação contínua ainda.
- **Arquivos/objetos:** `docker/docker-compose.mediamtx.swarm.yml`, `docker/README.mediamtx.md`
- **Checklist de conclusão:**
  - [ ] Resposta de D05 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `pilot-synthetic-camera.sh` com `MTX_HOST` do servidor → 0 falharam
  - [ ] mediamtx-proxy {action:list} com JWT → 200 e items
  - [ ] curl https://`<dominio-hls>`/`<caminho>`/index.m3u8 sem login → 401
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: Vídeo sintético toca em /stream-settings a partir do site publicado
  - [ ] Inventário atualizado: N-033 → parcial, fecha em E142
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** docker stack rm visao-mtx e supabase secrets unset das `MEDIAMTX_*`.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E141 — Trocar os endereços de vídeo de exemplo do build de produção

- **Rastreio:** N-033, N-034
- **Onda / ordem:** Onda 6 · depois de E140 · paralelizável com E137, E142, E143, E144
- **Objetivo de negócio:** O site publicado passa a falar com o servidor de vídeo real.
- **Tipo:** código-front · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `.env`.production:10-12 ainda tem stream.seudominio.com.br e webrtc.seudominio.com.br, e esses valores entram no site publicado. `VITE_MEDIA_INGEST_HOST`, lido em `CameraIngestPushCard.tsx:42`, não existe em nenhum `.env` nem no contrato de variáveis.
- **Escopo, fazer:**
  1. Pôr os domínios reais nas 3 `VITE_MEDIAMTX_*` e acrescentar `VITE_MEDIA_INGEST_HOST`.
  2. Incluir `VITE_MEDIA_INGEST_HOST` no contrato de `scripts/check-env-contract.mjs` e em `.env.example`.
  3. Fazer o mesmo gate recusar seudominio.com.br em `.env`.production.
  4. Liberar os domínios de vídeo na CSP (connect-src e media-src) onde ela é definida.
- **Escopo, NÃO fazer:** Não colocar `MEDIAMTX_API_*` com prefixo VITE_; não liberar curinga na CSP.
- **Arquivos/objetos:** `.env.production`, `.env.example`, `scripts/check-env-contract.mjs`, `vercel.json`, `public/_headers`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -n "seudominio" .env.production` → 0 linhas
  - [ ] `npm run check:env-contract` → OK
  - [ ] `npm run check:csp` → 0 violações
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: no site publicado, a chamada de vídeo vai ao domínio real e o console não mostra bloqueio de CSP
  - [ ] Inventário atualizado: N-034 → resolvido (E141)
  - [ ] Inventário atualizado: N-033 → parcial, fecha em E142
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert do commit da PR; a Vercel republica o front anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
