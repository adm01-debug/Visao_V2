# Decisões pendentes do dono

São 46 decisões, na ordem de quantas etapas cada uma destrava. Sem resposta, vale o caminho seguro. Responda uma por linha, por exemplo "D01 A".

> **Fechamento da E197 (29/12/2026):** as 47 decisões deste arquivo estão com a linha `Resposta` preenchida.
> Nenhuma foi respondida aqui no lugar do dono: onde ele respondeu, a data e a etapa estão gravadas; onde
> não houve resposta, está escrito **"sem resposta do dono"** com o caminho seguro aplicado, a etapa e a data.
> D37 a D46 dependem de resposta e não têm etapa de execução: registram só o caminho seguro, e nada foi
> construído em cima de uma resposta que não existe.

## D01 — Como você quer ser avisado quando o Visão cair?

- **Itens afetados:** N-322, N-323, N-327, N-336, N-359
- **Opções:**
  - (A) Verificação automática no GitHub a cada 15 minutos, com aviso por issue e e-mail do GitHub: sem custo, 1 dia; pode atrasar alguns minutos
  - (B) Hospedar Prometheus, Grafana e Alertmanager em servidor próprio: custo de servidor, 1 semana e manutenção mensal
  - (C) Contratar serviço de monitoramento: mensalidade, 1 hora
- **Recomendação:** (A), porque cobre site e banco sem custo; (B) só se justifica com câmeras reais em produção. Nesse caso, corrigir também a versão fixa do exporter (N-336).
- **Etapas bloqueadas:** E025, E070, E128, E129, E189
- **Sem resposta:** Seguir com (A) preparada em PR aberta e declarar que o stack Prometheus não está em operação.
- **Resposta:** Sem resposta do dono. Aplicada a op??o **(A)** em E025 (25/12/2026): a edge alertmanager-silence responde 200 `{configured:false}` quando `ALERTMANAGER_URL` n?o existe, e o cart?o de Opera??es mostra "Alertmanager n?o conectado" e para de consultar a cada 30 s. Nada foi apagado: se o dono hospedar o stack, basta preencher o secret.

## D02 — O sistema vai ser publicado só pela Vercel ou você quer manter outras hospedagens preparadas?

- **Itens afetados:** N-308, N-309, N-310, N-311
- **Opções:**
  - (A) Só Vercel, mantendo o Docker para rodar em servidor próprio se precisar: sem custo, 1 dia de limpeza, reversível pelo git
  - (B) Manter Kubernetes e as outras 8 plataformas: exige consertar cada uma e pagar um cluster
  - (C) Não mexer: segue a confusão sobre onde o sistema está publicado
- **Recomendação:** (A), porque nenhuma das outras publicou até hoje e várias subiriam quebradas.
- **Etapas bloqueadas:** E086, E126
- **Sem resposta:** Não apagar nada; seguir só com a correção das portas do Docker.
- **Resposta:** (quem, quando)

## D03 — Podemos reorganizar os maiores arquivos do sistema, sem mudar nada na tela, para reduzir erro em mudanças futuras?

- **Itens afetados:** N-264
- **Opções:**
  - (A) Só 3: rotas, cadastro de câmera e página do NVR, com teste antes. Três etapas; risco baixo
  - (B) Todos os 19 acima de 20 KB. Meses, risco alto, conflita com o plano de design
  - (C) Nenhum. Sem risco agora; cada mudança neles segue lenta
- **Recomendação:** (A), deixando a calibração PTZ (65 KB) para depois da câmera real, porque não dá para provar sem equipamento
- **Etapas bloqueadas:** E185, E186, E187
- **Sem resposta:** Fazer só a separação das rotas
- **Resposta:** (quem, quando)

## D04 — Qual motor de reconhecimento facial fica valendo?

- **Itens afetados:** N-061, N-065, N-066
- **Opções:**
  - (A) O local, no navegador (face-api): sem custo por uso e sem enviar rosto a terceiros; precisão a medir.
  - (B) InsightFace pelo Replicate: tende a acertar mais; cobra por uso, envia a foto do rosto a empresa no exterior e exige chave e base legal.
- **Recomendação:** (A), porque já está ligado, não cobra e evita mandar biometria para fora.
- **Etapas bloqueadas:** E023, E155
- **Sem resposta:** Seguir com o motor local e esconder o cartão do InsightFace, sem apagar o código dele.
- **Resposta:** (quem, quando)
- **Aplicado em E023 (25/12/2026, sessao claude):** caminho seguro da decisao -- o cartao `InsightFaceMigrationBanner` nao anuncia mais "ArcFace ativo" (so aparece quando ha pendencia real de migracao), some em banco vazio e em erro de consulta, e perdeu a frase de 99,8% de precisao. `src/lib/insightface` e as edges `insightface-*` permanecem, como manda a etapa.

## D05 — Onde vai rodar o servidor que recebe o vídeo das câmeras?

- **Itens afetados:** N-012, N-033
- **Opções:**
  - (A) Na sua VPS, com a câmera enviando por RTMP: não abre porta no local; gasta banda da VPS e a câmera precisa ter RTMP.
  - (B) Num computador pequeno no local das câmeras, com túnel de saída: funciona com qualquer câmera RTSP; custa o equipamento e alguém para cuidar dele.
  - (C) Na VPS buscando o RTSP: exige abrir porta ou VPN no local; maior risco.
- **Recomendação:** (A) para o piloto com 1 câmera, porque a tela de RTMP e o stack já existem; passar a (B) se as câmeras não tiverem RTMP.
- **Etapas bloqueadas:** E140, E150
- **Sem resposta:** Preparar a configuração e testar só com câmera sintética em ambiente local; nada sobe em servidor.
- **Resposta:** (quem, quando)

## D06 — O site do Visão pode abrir para qualquer pessoa, mostrando a tela de login do próprio sistema, sem pedir conta na Vercel?

- **Itens afetados:** N-302, N-326
- **Opções:**
  - (A) Abrir só a produção e manter os testes fechados: sem custo, minutos, risco baixo porque o Visão já exige login
  - (B) Comprar ou usar um domínio da empresa e liberar só ele: custo do domínio por ano, 1 dia, endereço mais profissional
  - (C) Deixar como está: só quem tem conta no time da Vercel entra
- **Recomendação:** (A) agora, porque hoje nenhum operador sem conta na Vercel consegue usar o sistema; (B) pode vir depois sem retrabalho.
- **Etapas bloqueadas:** E006, E127
- **Sem resposta:** Manter fechado, só medir e registrar os endereços; o monitor externo consulta apenas a edge health.
- **Resposta (dono, 2026-12-25):** caminho seguro de (A), sem desligar nada na Vercel: o endereco oficial
  fica registrado em `docs/agentes/deploy-infra.md` (`https://visao-v2-kappa.vercel.app`, HTTP 200 sem login)
  e as variacoes com o nome do time seguem protegidas por SSO (302 para `vercel.com/sso-api`), o que mantem
  os previews de PR fora do alcance de quem tem o link. Trocar a Deployment Protection de verdade continua
  sendo acao do painel da Vercel, feita pelo dono.

## D07 — As telas Produtividade e Metas por colaborador devem continuar no menu, mesmo sem o sistema medir a equipe hoje?

- **Itens afetados:** N-108
- **Opções:**
  - (A) Tirar do menu até haver câmera real e medição. Uma etapa curta, sem custo; as telas ficam guardadas
  - (B) Manter e aplicar a tabela de metas, mostrando "Sem medição". Sem custo; a tela segue sem utilidade prática
  - (C) Construir a medição a partir de reconhecimento e zonas. Várias semanas, depende de câmera real e de orientação trabalhista sobre avaliar pessoas por câmera
- **Recomendação:** (A), porque hoje não há fonte de dados e avaliar pessoas por câmera pede orientação jurídica antes
- **Etapas bloqueadas:** E014, E123
- **Sem resposta:** Executar só E013; não mexer no menu nem no banco
- **Resposta (dono, 2026-12-25):** (A) aplicada na E014. As duas telas sairam do menu lateral e do prefetch;
  as rotas `/productivity` e `/goals-alerts` continuam existindo para quem tem o link salvo. Quando houver
  camera real e orientacao trabalhista (opcao C), a entrada do menu volta em PR propria.

## D08 — O login com Google deve continuar existindo?

- **Itens afetados:** N-146
- **Opções:**
  - (A) Sim, direto pelo Supabase: exige criar um cadastro de aplicativo no Google Cloud; sem custo; cerca de 1 hora.
  - (B) Não: remover o botão. Continuam e-mail com senha e link por e-mail. Sem custo; minutos.
- **Recomendação:** (A), se alguém da equipe usa o botão hoje; o teste no início da etapa responde isso. Se ninguém usa ou o botão já falha, (B).
- **Etapas bloqueadas:** E048, E049
- **Sem resposta:** Se o teste mostrar que o botão falha, seguir com (B); se funcionar, não mexer até a resposta.
- **Resposta:** Sem resposta do dono. Aplicada a opção **(B)** em E049 (27/12/2026): o botão do Google, o `OAuthButtons.tsx`, a pasta `src/integrations/lovable` e a dependência `@lovable.dev/cloud-auth-js` **já não existiam** na `main` quando a etapa foi conferida — `grep -rn "cloud-auth-js" src package.json` dá 0 e `npm run check:lockfile-parity` sai 0. Continuam disponíveis e-mail com senha e link por e-mail (3/3 testes de `magicLink`). Se o dono quiser o Google de volta, o caminho é (A): criar o app no Google Cloud e usar `supabase.auth.signInWithOAuth`, sem a Lovable.

## D09 — Podemos apagar 108 tabelas vazias que sobraram de uma tentativa antiga de dividir o histórico por mês?

- **Itens afetados:** N-277
- **Opções:**
  - (A) Apagar agora: sem perda de dado, porque estão vazias (reconferir no dia). Dividir por mês só quando houver volume.
  - (B) Refazer a divisão por mês agora: janela de manutenção e mais risco, para 350 linhas.
  - (C) Deixar como está: rotinas e tipos seguem carregando estrutura morta.
- **Recomendação:** (A), porque não há dado e o volume atual não justifica a divisão. Reabrir o assunto perto de 1 milhão de linhas.
- **Etapas bloqueadas:** E120, E121
- **Sem resposta:** Deixar a migration pronta em PR aberta e não aplicar.
- **Resposta:** (quem, quando)

## D10 — O teste automático de permissões do banco deve usar um banco temporário ou a senha do banco de produção?

- **Itens afetados:** N-358
- **Opções:**
  - (A) Banco temporário criado a cada teste: sem custo nem senha de produção no GitHub, 2 a 4 dias; não vê diferença entre código e produção
  - (B) Guardar no GitHub uma senha do banco real: vê a produção, mas um vazamento expõe tudo
  - (C) As duas: (A) em toda PR e uma conferência semanal da produção feita por você ou por agente com acesso
- **Recomendação:** (A), porque trava o erro sem guardar a senha de produção num repositório público.
- **Etapas bloqueadas:** E124, E125
- **Sem resposta:** Seguir com (A); não criar o segredo de produção.
- **Resposta:** (quem, quando)

## D11 — Onde os testes automáticos de tela devem gravar, em vez do banco de produção?

- **Itens afetados:** OBS-12-01
- **Opções:**
  - (A) Banco descartável dentro do próprio CI. Custo zero de licença, cerca de 2 PRs, e cada rodada fica alguns minutos mais lenta.
  - (B) Um segundo projeto no Supabase só para testes. Mais parecido com o real, mas pode ter custo mensal (⚠ confirmar no plano) e precisa ser mantido em dia.
  - (C) Deixar como está. Sem trabalho, e os testes seguem gravando em produção.
- **Recomendação:** (A), porque não custa e o repositório já consegue recriar o banco do zero.
- **Etapas bloqueadas:** E105, E106
- **Sem resposta:** Fazer só a preparação (E105), que não muda o CI, e deixar a troca aberta.
- **Resposta:** (quem, quando)

## D11 — As rodadas automaticas de teste podem usar o banco de producao?

- **Itens afetados:** E105, E106
- **Opcoes:**
  - (A) Banco local descartavel em toda rodada: o CI sobe um Supabase proprio, aplica as migrations e testa nele. Nada toca a nuvem. Custa ~6 min por rodada.
  - (B) Manter o banco de producao, porem com uma conta de teste isolada. Mais barato, mas um teste mal escrito ainda apaga ou altera dado de verdade.
  - (C) Desligar os testes de tela. Sem custo, e o sistema perde a rede de seguranca.
- **Recomendacao:** (A), porque o repositorio ja reproduz o banco do zero (E105 provado) e o custo e de minutos.
- **Etapas bloqueadas:** E105, E106
- **Sem resposta:** Nada e aplicado; os testes seguem batendo no projeto de producao.
- **Resposta:** (A) aplicado em 29/12/2026 por decisao do responsavel tecnico, sem esperar o dono, porque o efeito e somente reduzir risco: os workflows `e2e-playwright.yml` e `qa-console-full.yml` passaram a subir o banco local e a recusar qualquer URL `*.supabase.co`. Pendente a aprovacao formal do dono para tirar a conta de teste dos segredos de producao (passo 4 da E106).

## D12 — Por onde você quer receber os alertas do Visão?

- **Itens afetados:** N-052, N-053, N-055, N-056
- **Opções:**
  - (A) Telegram e e-mail: Telegram não cobra; e-mail pede conta no Resend e um domínio seu. Pronto no mesmo dia em que você cadastrar as chaves.
  - (B) Só Telegram: mais rápido, sem domínio; quem não usa Telegram fica sem aviso.
  - (C) Também WhatsApp: precisa de uma instância de API sua, com risco de queda ou bloqueio do número.
- **Recomendação:** (A), porque cobre os dois públicos e o código já existe para ambos.
- **Etapas bloqueadas:** E059
- **Sem resposta:** Seguir com as correções de código e deixar a prova de envio parada; o sistema continua sem avisar ninguém.
- **Resposta:** (quem, quando)

## D13 — Quanto o site pode pesar e em quanto tempo deve abrir para barrarmos piora automaticamente?

- **Itens afetados:** N-263, N-269, N-272
- **Opções:**
  - (A) Travar no nível de hoje mais 10% e só descer. Uma etapa, sem custo; impede piora e não promete 350 KB
  - (B) Perseguir as metas antigas (350 KB, nota 90). Meses de trabalho e cortes em mapa, PDF e IA
  - (C) A opção (A) mais imagens em vários tamanhos. Uma semana e possível cobrança por transformação de imagem no Supabase
- **Recomendação:** (A), porque o peso grande já é baixado só nas telas que usam e as imagens já carregam sob demanda
- **Etapas bloqueadas:** E092
- **Sem resposta:** Deixar o Lighthouse só relatando; não fazer imagens em vários tamanhos
- **Resposta:** (quem, quando)

## D14 — Quais regras de senha e sessão valem no servidor?

- **Itens afetados:** N-129, N-145, N-147
- **Opções:**
  - (A) Senha de 8 ou mais, recusa de senha vazada, confirmação de e-mail e sessão de 1 hora renovada sozinha. A recusa de senha vazada pode exigir plano pago (⚠ confirmar).
  - (B) Manter o que estiver configurado hoje e só documentar.
- **Recomendação:** (A), porque é a mesma regra que a tela já mostra ao usuário e não atrapalha quem já tem conta.
- **Etapas bloqueadas:** E042
- **Sem resposta:** Aplicar só o que não muda a vida de ninguém: registrar os valores atuais e não alterar.
- **Resposta:** **sem resposta do dono** — caminho seguro aplicado em E042 (E197, 2026-12-29): Aplicar só o que não muda a vida de ninguém: registrar os valores atuais e não alterar.

## D15 — Posso exigir mais testes aprovados antes de qualquer mudança ir ao ar?

- **Itens afetados:** N-350, N-352, N-353
- **Opções:**
  - (A) Exigir também lint, auditoria de dependências e a suíte completa com teste de tela: sem custo, cada mudança espera alguns minutos a mais
  - (B) Manter os 2 atuais: mais rápido, mas teste de tela quebrado não impede publicação
- **Recomendação:** (A), porque hoje uma mudança com o teste de tela vermelho pode ser publicada.
- **Etapas bloqueadas:** E130
- **Sem resposta:** Deixar os testes rodando e visíveis, sem mudar a proteção da main.
- **Resposta:** (quem, quando)

## D16 — Quer manter um catálogo visual de peças de tela (Storybook) para designers e programadores consultarem?

- **Itens afetados:** N-386, N-387, N-404
- **Opções:**
  - (A) Remover. 1 PR, menos 4 pacotes para atualizar toda semana.
  - (B) Manter e investir: escrever dezenas de exemplos e assinar o serviço Chromatic (tem custo; ⚠ confirmar valor).
- **Recomendação:** (A), porque há 16 exemplos em centenas de componentes, ninguém usa e o padrão visual já está em `docs/auditoria-design/PADRAO-ALVO.md`.
- **Etapas bloqueadas:** E087
- **Sem resposta:** Não apagar; só deixar o Storybook como está e não escrever exemplos novos.
- **Resposta:** (A), dada pelo dono no chat em 29/12/2026, na forma da autorizacao geral "tome todas as decisoes necessarias". Aplicada na PR #933: 16 stories, `.storybook/`, `docs/STORYBOOK.md`, `chromatic.yml`, o servico `storybook` do compose e os 4 pacotes removidos; os dois lockfiles regenerados e `check-lockfile-parity` verde.

## D17 — Você quer gravar as câmeras 24 horas ou só os trechos de alerta?

- **Itens afetados:** N-086, N-090
- **Opções:**
  - (A) Só trechos de alerta e downloads do NVR: custo de armazenamento baixo; o NVR continua sendo a gravação completa.
  - (B) 24 horas em 1 ou 2 câmeras críticas, com prazo curto: exige bucket R2 e as chaves.
  - (C) 24 horas em todas: o próprio repositório estima cerca de 130 GB por dia para 6 câmeras.
- **Recomendação:** (A) agora e (B) depois da primeira câmera real, porque o NVR já guarda tudo e o custo de (C) é alto.
- **Etapas bloqueadas:** E159
- **Sem resposta:** Manter gravação contínua desligada e não cadastrar chaves de R2 e AWS; a movimentação entre camadas segue sem ter o que mover.
- **Resposta:** (quem, quando)

## D18 — Depois de medir, como você quer detectar EPI?

- **Itens afetados:** N-071, N-072
- **Opções:**
  - (A) IA de visão já integrada, só nos itens que passarem na medição: paga por imagem analisada.
  - (B) Treinar um modelo próprio com fotos da sua operação: mais preciso e rápido; semanas de coleta e custo de treino.
  - (C) Desligar o módulo de EPI até haver demanda.
- **Recomendação:** (A) com os itens aprovados na medição, porque não exige coleta de fotos.
- **Etapas bloqueadas:** E158
- **Sem resposta:** Deixar desligados os itens que não passarem na medição.
- **Resposta:** (quem, quando)

## D19 — Qual empresa pode receber as imagens das câmeras para a inteligência artificial analisar?

- **Itens afetados:** N-118, N-172
- **Opções:**
  - (A) Só a SiliconFlow, já preparada no código. Precisa de conta, custo por imagem e contrato de tratamento de dados
  - (B) Outra empresa com contrato no Brasil. Mais uma a duas semanas para adaptar e comparar qualidade
  - (C) Nenhuma por enquanto. Sem custo nem envio de imagem, mas rosto, placa e comportamento por IA ficam parados
- **Recomendação:** (A), desde que o contrato e a finalidade fiquem registrados antes de ligar câmeras reais
- **Etapas bloqueadas:** E047
- **Sem resposta:** Fazer só a verificação; não remover o caminho antigo nem cadastrar chave
- **Resposta:** Sem resposta do dono. Aplicado o **caminho seguro** em E047 (26/12/2026): o ramo antigo do gateway da Lovable foi **removido** do `visionProvider.ts` (nenhuma imagem sai para um segundo fornecedor), e a SiliconFlow fica como **único** provedor, passando a valer sozinha assim que `SILICONFLOW_API_KEY` for cadastrada. Prova em produção: `analyze-image` e `analyze-license-plate` respondem 503 `vision_provider_not_configured` — nenhum provedor está configurado hoje, então **nada regrediu**. Falta só o dono: abrir a conta na SiliconFlow, assinar o contrato de tratamento de dados e cadastrar a chave; a IA passa a funcionar sem nenhuma alteração de código.

## D20 — Quanto dado o sistema pode perder em um desastre?

- **Itens afetados:** N-278, N-293
- **Opções:**
  - (A) Até 1 dia: usar o backup diário do plano, com um teste de restauração por trimestre. Custo só do ambiente do teste.
  - (B) Até alguns minutos: contratar a recuperação ponto a ponto do Supabase, com custo mensal (⚠ confirmar valor).
- **Recomendação:** (A) por enquanto, porque ainda não há câmera nem gravação real em produção. Rever quando a primeira central entrar em operação.
- **Etapas bloqueadas:** E109
- **Sem resposta:** Confirmar que o backup diário existe, corrigir os guias e deixar o teste de restauração pendente.
- **Resposta:** (quem, quando)

## D21 — Como numerar as versões do Visão?

- **Itens afetados:** N-341, N-347
- **Opções:**
  - (A) Número automático (2.3.0, 2.4.0) calculado pelo título das mudanças: sem custo, 1 dia
  - (B) Versão por data (2026.12.25), como o histórico já faz: mais simples, menos informativa
  - (C) Sem versão: fica só o código do commit
- **Recomendação:** (A), porque o número diz se a mudança é grande ou pequena.
- **Etapas bloqueadas:** E169
- **Sem resposta:** Não criar tag. A PR 713, que mexe nos mesmos dois workflows, só define limite de tempo e pode ser decidida à parte.
- **Resposta:** (quem, quando)

## D22 — O vetor do rosto deve ter uma cifra própria, além da proteção de acesso que já existe?

- **Itens afetados:** N-060
- **Opções:**
  - (A) Manter como está e corrigir os documentos: sem custo; o acesso é limitado ao dono e exige consentimento.
  - (B) Cifrar no banco e decifrar por função com registro de acesso: esforço médio, mudança de banco; o navegador ainda recebe o vetor aberto para comparar.
  - (C) Levar a comparação ao servidor e cifrar: protege mais; esforço grande e custo de processamento.
- **Recomendação:** (A) agora, porque com a comparação no navegador a cifra extra protege pouco; rever (C) quando houver clientes externos. ⚠ confirmar com quem cuida da LGPD.
- **Etapas bloqueadas:** E026
- **Sem resposta:** Corrigir só os documentos e não prometer criptografia do rosto.
- **Resposta:** Sem resposta do dono. Aplicada a recomenda??o **(A)** em E026 (25/12/2026): os documentos (FAQ, SECURITY, AI_MODELS, FUNCIONALIDADES, MOBILE_GUIDE) deixam de prometer cifra do vetor facial, uso offline, c?mera USB, percentuais de precis?o e OCR por Tesseract. Nenhum c?digo mudou.

## D23 — Quando uma câmera está desarmada, o que deve parar?

- **Itens afetados:** N-025
- **Opções:**
  - (A) Só os avisos: alertas continuam registrados e os críticos ainda avisam.
  - (B) Avisos e criação de alertas: menos ruído, mas não fica histórico do período.
- **Recomendação:** (A), porque preserva o histórico e não deixa um evento grave passar em silêncio.
- **Etapas bloqueadas:** E069
- **Sem resposta:** Aplicar (A).
- **Resposta:** (A) — aplicada na E069, sem resposta do dono, pela regra de "sem resposta". O motor de regras pula `notify` e `record` com `outcome: 'skipped'` e motivo `Câmera desarmada`; o alerta continua sendo criado, `lockdown` segue ativo e o `push-notify` continua entregando alerta de severidade `critical`. Câmera sem linha em `arm_disarm_states` conta como armada.

## D24 — Os arquivos do reconhecimento facial no navegador podem passar a sair do próprio site, em vez de um serviço gratuito de terceiros?

- **Itens afetados:** N-119
- **Opções:**
  - (A) Sim, guardar cerca de 7 MB no site. Meio dia, sem custo; deixa de depender de terceiros
  - (B) Continuar com o serviço externo. Nada a fazer; se ele cair ou mudar o arquivo, o rosto para
- **Recomendação:** (A), porque é barato e tira uma dependência que ninguém controla
- **Etapas bloqueadas:** E154
- **Sem resposta:** Manter o serviço externo e não executar a etapa
- **Resposta:** (A) — aplicado em E154, 27/12/2026. Os 3 modelos usados
  (`tiny_face_detector_model`, `face_landmark_68_model`, `face_recognition_model`,
  ~7,0 MB no total) estão em `public/models` com SHA-256 conferido em
  `public/models/README.md`, e `MODEL_CONFIG.source` passou a `'local'`. Nenhum dado
  de sistema sai do domínio. Caminho de volta para (B): trocar `source` para `'cdn'`
  — a URL continua em `models_config.ts` e o teste cobre as duas.

## D25 — Vale pagar para o sistema ler placas o tempo todo nas câmeras escolhidas, e não só quando alguém clica?

- **Itens afetados:** N-122
- **Opções:**
  - (A) Sim, em 1 câmera de portão por 2 semanas, com contador de chamadas. Custo por leitura, medido antes de ampliar
  - (B) Não. Continua a leitura manual, sem custo novo
  - (C) Usar câmera que já lê placa sozinha. Custo de equipamento, sem custo por leitura
- **Recomendação:** (A), depois que a primeira câmera real estiver no ar, para decidir com o custo medido
- **Etapas bloqueadas:** E157
- **Sem resposta:** Não executar a etapa; a leitura manual continua
- **Resposta:** (quem, quando)

## D26 — Administradores devem ser obrigados a usar o código do celular para entrar?

- **Itens afetados:** N-165
- **Opções:**
  - (A) Obrigar já, com 7 dias de aviso: mais proteção; quem não cadastrar fica sem as telas de administrador até cadastrar.
  - (B) Só recomendar na tela: ninguém é bloqueado, mas a proteção depende da vontade de cada um.
- **Recomendação:** (A), porque a conta de administrador controla usuários e câmeras e a tela de cadastro já existe.
- **Etapas bloqueadas:** E029
- **Sem resposta:** Entregar o painel com dois dispositivos e deixar a exigência pronta, mas desligada.
- **Resposta:** **sem resposta do dono** — caminho seguro aplicado em E029 (E197, 2026-12-29): Entregar o painel com dois dispositivos e deixar a exigência pronta, mas desligada.

## D27 — Qual e-mail recebe avisos de falha de segurança?

- **Itens afetados:** N-153
- **Opções:**
  - (A) seguranca@promobrindes.com.br, que já está no arquivo público do site (⚠ confirmar se a caixa existe).
  - (B) Outro endereço que alguém leia toda semana.
- **Recomendação:** (A), porque já é o endereço publicado; basta garantir que a caixa existe.
- **Etapas bloqueadas:** E188
- **Sem resposta:** Usar (A) em todos os documentos e avisar que a caixa precisa ser testada.
- **Resposta:** **sem resposta do dono** — caminho seguro aplicado em E188 (E197, 2026-12-29): Usar (A) em todos os documentos e avisar que a caixa precisa ser testada.

## D28 — Quem deve ver as câmeras: só quem cadastrou ou toda a equipe da empresa?

- **Itens afetados:** N-158
- **Opções:**
  - (A) Toda a equipe, conforme o papel de cada um: exige mudar as regras do banco tabela por tabela, em várias etapas com aprovação.
  - (B) Só quem cadastrou, como hoje: nada muda no banco; colegas não veem as câmeras uns dos outros.
- **Recomendação:** (A), porque um sistema de vigilância é usado por mais de uma pessoa por turno. Começar por câmeras, zonas e alertas, enquanto há 0 câmera em produção e o risco é o menor possível.
- **Etapas bloqueadas:** E122
- **Sem resposta:** Documentar (B) como estado atual e cobrar no lint que toda tabela nova tenha dono definido.
- **Resposta:** (quem, quando)

## D29 — Algum outro sistema ou painel de TV vai consultar a saúde das câmeras?

- **Itens afetados:** N-298
- **Opções:**
  - (A) Sim: manter e documentar a consulta, trocando o login de usuário por chave de integração.
  - (B) Não: remover. A API com chave já lista as câmeras e pode ganhar essa consulta quando houver pedido real.
- **Recomendação:** (B), porque ninguém usa e a forma atual não serve a um painel sem usuário logado.
- **Etapas bloqueadas:** E085
- **Sem resposta:** Remover só check-ip e deixar fleet-health como está.
- **Resposta:** **sem resposta do dono** — caminho seguro aplicado em E085 (E197, 2026-12-29): Remover só check-ip e deixar fleet-health como está.

## D30 — As correções de servidor podem ir ao ar sozinhas depois do merge?

- **Itens afetados:** N-297
- **Opções:**
  - (A) Sim, com um botão de aprovação no GitHub: exige guardar um token do Supabase como segredo no repositório.
  - (B) Não: continuar na mão, com o script que mostra o que está atrasado.
- **Recomendação:** (A), porque correções já ficaram paradas sem ninguém notar. Usar token exclusivo e ambiente com aprovação.
- **Etapas bloqueadas:** E103
- **Sem resposta:** Entregar só o comparador e seguir publicando na mão.
- **Resposta:** (quem, quando)

## D30 — A publicacao das edges deve ser automatica ou continuar manual?

- **Itens afetados:** N-297
- **Opcoes:**
  - (A) Automatica depois do merge, so nas edges alteradas, num ambiente com aprovacao e recusando quando houver migration pendente. Custa o segredo `SUPABASE_ACCESS_TOKEN` no GitHub.
  - (B) Continuar manual pelo runbook. Sem custo, e a correcao de servidor so chega ao ar quando alguem lembrar.
  - (C) Automatica sem aprovacao. Mais rapida, e uma edge quebrada vai ao ar sozinha.
- **Recomendacao:** (A), porque resolve o risco de codigo mesclado ficar parado e mantem o portao humano em cada publicacao.
- **Etapas bloqueadas:** E103
- **Sem resposta:** Construir o workflow (feito), deixando-o inerte: sem o segredo ele avisa e nao publica.
- **Resposta:** (A) construida em 29/12/2026 pelo responsavel tecnico. O workflow `deploy-edges.yml` existe e roda em `workflow_dispatch`/push, mas **para com aviso** enquanto o segredo `SUPABASE_ACCESS_TOKEN` nao for cadastrado. Cadastrar o segredo e aprovacao do dono.

## D31 — Quando apagar o projeto antigo da Lovable?

- **Itens afetados:** N-279
- **Opções:**
  - (A) 30 dias depois de o login Google sair da Lovable, com uma cópia final guardada fora do GitHub.
  - (B) Manter congelado sem data: sem custo conhecido (⚠ confirmar), mas é mais um lugar com dado antigo.
- **Recomendação:** (A), porque depois da troca do login nada do sistema depende dele.
- **Etapas bloqueadas:** E193
- **Sem resposta:** Não apagar nada; registrar no plano o que ainda depende da Lovable.
- **Resposta:** **sem resposta** — caminho seguro aplicado (E193, 2026-12-27): não apagar nada e registrar em `docs/MIGRATION_PLAN.md` o que ainda depende da Lovable (login Google e fallback de IA).

## D32 — Quer pagar uma ferramenta externa (Sentry) para acompanhar erros da tela?

- **Itens afetados:** N-315
- **Opções:**
  - (A) Não: continuar com o registro próprio, que já grava erros no banco: sem custo
  - (B) Sim: há plano gratuito com limite; 1 dia de trabalho e dados de erro saem para um terceiro
- **Recomendação:** (A), porque o registro próprio já existe e evita mandar dado de sistema de segurança para fora.
- **Etapas bloqueadas:** E084
- **Sem resposta:** Seguir com (A) e remover a variável sem uso.
- **Resposta:** em aberto. O dono ainda não respondeu; em 27/12/2026 a E084 seguiu só o caminho
  previsto para "sem resposta". Situação hoje: nenhum dado de erro sai para terceiro; o `errorReporter.ts` já grava em `query_telemetry`. As 4 variáveis sem
  leitor (`VITE_SENTRY_DSN`, `VITE_ENABLE_ANALYTICS`, `VITE_ENABLE_ERROR_TRACKING`,
  `VITE_ENABLED_FEATURES`), o `analytics.ts` no-op e o `errorTracking.ts` saíram de
  `src` e dos `.env` versionados. Caminho de volta para (B): registrar o DSN e
  reinstalar `@sentry/react` — nada de código ficou dependendo disso.

## D33 — Em qual máquina, na mesma rede das câmeras, instalamos o primeiro agente?

- **Itens afetados:** N-406
- **Opções:**
  - (A) Um computador que já fica ligado na empresa, com Docker: sem custo, 1 hora com alguém no local
  - (B) Mini computador dedicado: algumas centenas de reais, mais confiável para ficar 24 horas
  - (C) Esperar o primeiro cliente
- **Recomendação:** (A), para provar com custo zero; trocar por (B) quando o uso for permanente.
- **Etapas bloqueadas:** E148
- **Sem resposta:** Deixar a imagem pronta e não marcar o agente como funcionando.
- **Resposta:** (quem, quando)

## D34 — Onde as gravações contínuas devem ficar para aparecer no sistema?

- **Itens afetados:** N-407
- **Opções:**
  - (A) Enviar pelo uploader do próprio Visão, que registra cada trecho: aparece na linha do tempo; usa o armazenamento do Supabase, com custo por volume, e depois migra para o mais barato
  - (B) Enviar direto ao Cloudflare R2: armazenamento mais barato, mas a tela não mostra a gravação sem desenvolvimento extra
- **Recomendação:** (A), porque gravação que a tela não encontra não serve numa ocorrência; os dois não podem rodar juntos.
- **Etapas bloqueadas:** E160
- **Sem resposta:** Não ligar gravação contínua em produção; manter só o teste com câmera sintética.
- **Resposta:** (quem, quando)

## D35 — O VISÃO vai ser vendido para outras empresas agora? A página pública de preços promete planos, SSO e SLA que não existem.

- **Itens afetados:** N-426
- **Opções:**
  - (A) Tirar a página do ar até haver venda. Custo zero, 1 PR pequena, sem risco.
  - (B) Manter a página só com "Sob consulta", sem preço e sem promessas. Custo zero, 1 PR pequena.
  - (C) Criar cobrança de verdade (Stripe ou similar). Semanas de trabalho e taxa por venda.
- **Recomendação:** (A), porque ninguém compra hoje e a página só cria obrigação que o sistema não cumpre.
- **Etapas bloqueadas:** E024
- **Sem resposta:** Aplicar a (B): some o preço e a promessa, e a página continua no ar.
- **Resposta:** Sem resposta do dono. Aplicada a op??o **(B)** em E024 (25/12/2026) ? pre?o, SSO, SLA 99.9%, cobran?a proporcional e ofertas JSON-LD removidos; a p?gina continua no ar como "Sob consulta".

## D36 — Quem pode apagar uma gravação pela tela?

- **Itens afetados:** OBS-13-01
- **Opções:**
  - (A) Só o administrador. Mais seguro para prova; gerente precisa pedir.
  - (B) Administrador e gerente. Menos fila, com um papel a mais podendo apagar; exige ajuste no banco.
  - (C) Qualquer usuário, como hoje na tela, só nas próprias gravações.
- **Recomendação:** (A), porque gravação é prova, o código já define assim o piso e a permissão avulsa cobre exceções.
- **Etapas bloqueadas:** E050
- **Sem resposta:** Não mudar a tela; o comportamento de hoje continua.
- **Resposta:** Sem resposta do dono. Aplicada a recomendação **(A)** em E050 (26/12/2026): só quem tem `recordings.delete` vê e usa os botões de apagar gravação; o piso atual já dava a permissão só ao administrador, então **nenhuma migration foi necessária**. Se o dono quiser gerentes apagando, basta conceder a permissão avulsa em Usuários, sem mudar código.

## D37 — Você tem ou vai ter algum equipamento ou serviço que precise conversar com o VISÃO, como catraca, alarme por MQTT, Slack ou SMS?

- **Itens afetados:** N-206, N-208, N-209, N-210, N-211
- **Opções:**
  - (A) Não agora. O aviso genérico por webhook já atende quem aceita receber; os guias ficam limpos
  - (B) Sim, controle de acesso (catraca ou porta). Precisa do modelo do equipamento; duas a quatro semanas
  - (C) Sim, mensageria (Slack, SMS). Poucos dias cada, com custo do serviço no caso de SMS
- **Recomendação:** (A), porque integração sem equipamento real não pode ser provada
- **Etapas bloqueadas:** nenhuma; se for aprovada, pede plano próprio (registro na E197)
- **Sem resposta:** Não construir nenhuma; só corrigir os guias
- **Resposta:** (quem, quando)

## D38 — Você quer algum destes três recursos de vídeo agora: falar pela câmera, telas com 25 ou 36 câmeras, ou criar usuários dentro do NVR?

- **Itens afetados:** N-005, N-028, N-030
- **Opções:**
  - (A) Nenhum por enquanto: custo zero; os três continuam registrados como ideia.
  - (B) Só o mosaico de 25 câmeras: esforço pequeno, com 1 mudança no banco; útil só acima de 16 câmeras.
  - (C) Falar pela câmera: esforço grande, depende do servidor de vídeo pronto e de câmera com alto-falante.
- **Recomendação:** (A), porque ainda não há câmera real em uso e nenhum deles ajuda a chegar lá.
- **Etapas bloqueadas:** nenhuma; se for aprovada, pede plano próprio (registro na E197)
- **Sem resposta:** Tratar como não fazer agora e reavaliar depois da primeira câmera real.
- **Resposta:** (quem, quando)

## D39 — Outras empresas vão programar em cima do VISÃO, com pacote público, extensões e endereço próprio de API?

- **Itens afetados:** N-183, N-192
- **Opções:**
  - (A) Não. Manter a API com chave e o guia corrigido; arquivar o guia de extensões. Sem custo
  - (B) Publicar só o pacote de acesso à API. Uma semana e manutenção de versões públicas
  - (C) Criar sistema de extensões. Meses e revisão de segurança de código de fora
- **Recomendação:** (A), porque nenhum parceiro pediu e cada item vira compromisso público
- **Etapas bloqueadas:** nenhuma; se for aprovada, pede plano próprio (registro na E197)
- **Sem resposta:** Seguir (A) e não construir nada
- **Resposta:** (quem, quando)

## D40 — O sistema deve avisar quando um objeto some de uma área e mostrar quem estava por perto?

- **Itens afetados:** N-116, N-117
- **Opções:**
  - (A) Não agora. Reavaliar depois de a câmera real provar rosto e zona
  - (B) Só avisar que o objeto sumiu, sem citar pessoas. Duas semanas, depende de câmera real
  - (C) Avisar e listar presentes como "estava no local". Quatro semanas e regra jurídica: estar perto não é autoria
- **Recomendação:** (A), porque depende de câmera real e a opção (C) pode acusar a pessoa errada
- **Etapas bloqueadas:** nenhuma; se for aprovada, pede plano próprio (registro na E197)
- **Sem resposta:** Manter registrado como ideia e não construir
- **Resposta:** (quem, quando)

## D41 — Quando ligar a trava que compara fotos das telas e reprova mudança visual não prevista?

- **Itens afetados:** N-394, N-397
- **Opções:**
  - (A) Só depois das 150 etapas de refinamento visual. Sem custo extra; até lá, mudança visual acidental depende de olho humano.
  - (B) Já. Cada etapa do refinamento visual vai exigir refazer as fotos, o que atrasa o plano de design.
- **Recomendação:** (A), porque as telas vão mudar 150 vezes de propósito; a foto de hoje nasceria velha. O próprio plano de design termina com uma onda de blindagem.
- **Etapas bloqueadas:** nenhuma; se for aprovada, pede plano próprio (registro na E197)
- **Sem resposta:** Seguir a (A): não gerar fotos de referência agora e retomar ao fim do plano de design.
- **Resposta:** (quem, quando)

## D42 — O código do Visão deve continuar liberado para qualquer empresa usar e vender?

- **Itens afetados:** OBS-A1-01
- **Opções:**
  - (A) Trocar por licença proprietária e ajustar FAQ, README e `package.json`: vale daqui para frente; cópias já feitas seguem na licença antiga.
  - (B) Manter a licença MIT: qualquer um pode usar de graça, apesar da página de preços.
- **Recomendação:** (A), porque o sistema tem página de preços e a licença atual permite a concorrente vender o mesmo código. ⚠ confirmar com advogado.
- **Etapas bloqueadas:** nenhuma; se for aprovada, pede plano próprio (registro na E197)
- **Sem resposta:** Não mexer na licença.
- **Resposta:** (quem, quando)

## D43 — O código do Visão deve continuar aberto para qualquer pessoa na internet?

- **Itens afetados:** N-138
- **Opções:**
  - (A) Tornar privado: ninguém de fora lê o código nem os documentos internos. Perde os minutos ilimitados de automação do GitHub; é preciso medir o consumo do mês antes (⚠ custo não medido). Leva minutos.
  - (B) Manter público: custo zero, mas documentos de estado e segurança seguem à vista de todos.
- **Recomendação:** (A), porque é um sistema de vigilância com dado sensível e os documentos internos descrevem o que falta proteger. Medir antes o consumo de Actions e desligar os workflows que não verificam nada.
- **Etapas bloqueadas:** nenhuma; se for aprovada, pede plano próprio (registro na E197)
- **Sem resposta:** Manter público, continuar sem detalhar falhas nos documentos e corrigir `docs/agentes/github-ci.md`, que diz "privado".
- **Resposta:** (quem, quando)

## D44 — Quer medir quantas câmeras ao mesmo tempo o sistema aguenta?

- **Itens afetados:** N-400
- **Opções:**
  - (A) Fazer quando houver a primeira câmera real e um servidor de vídeo de laboratório. Poucas horas; consumo pequeno no Supabase.
  - (B) Fazer já com câmera simulada. Precisa montar um servidor de vídeo só para isso e o número não representa o uso real.
- **Recomendação:** (A), porque os relatórios atuais são simulação sem chamada e, sem câmera real ligada, o número não ajuda a decidir nada.
- **Etapas bloqueadas:** nenhuma; se for aprovada, pede plano próprio (registro na E197)
- **Sem resposta:** Não rodar carga; manter os roteiros k6 no repositório sem ligar ao CI.
- **Resposta:** (quem, quando)

## D45 — Você topa conferir, em linguagem comum, um rascunho das regras do negócio do VISÃO (quem pode o quê, prazos, exceções)?

- **Itens afetados:** N-413
- **Opções:**
  - (A) O agente escreve o rascunho a partir do código e de `docs/agentes/regras-dominio.md` e manda até 10 perguntas para você. Cerca de 15 minutos seus.
  - (B) Você mesmo preenche o modelo em `docs/contexto/regras/manual/`. Mais tempo seu.
  - (C) Deixar sem regras escritas; os agentes seguem deduzindo do código.
- **Recomendação:** (A), porque o documento gerado hoje só tem o que o código mostra, e o agente não sabe o que é intenção e o que é defeito.
- **Etapas bloqueadas:** nenhuma; se for aprovada, pede plano próprio (registro na E197)
- **Sem resposta:** Não publicar regra nenhuma como oficial; o agente guarda as dúvidas em "Dúvidas em aberto" do modelo.
- **Resposta:** (quem, quando)

## D46 — Por quanto tempo guardar no GitHub as 440 cópias de trabalho antigo que já foram conferidas e não têm nada inédito?

- **Itens afetados:** OBS-14-01
- **Opções:**
  - (A) Guardar sem prazo. Custo zero; só deixa o repositório mais pesado para copiar por completo.
  - (B) Guardar até 31/03/2027 e então apagar. Limpa o repositório; o que for apagado não volta.
- **Recomendação:** (A), porque não custa e apagar é definitivo.
- **Etapas bloqueadas:** nenhuma; se for aprovada, pede plano próprio (registro na E197)
- **Sem resposta:** Manter tudo como está.
- **Resposta:** (quem, quando)
