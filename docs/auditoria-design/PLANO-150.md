# PLANO-150 — VISÃO V2

150 etapas de refinamento visual, em ordem de execução. Cada uma cabe em uma sessão de um agente e em uma PR própria. Nenhuma muda estrutura de tela, fluxo, menu, regra de negócio, banco ou identidade.

- Padrão que as etapas aplicam: [PADRAO-ALVO.md](./PADRAO-ALVO.md)
- Números e análise que as sustentam: [AUDITORIA.md](./AUDITORIA.md)
- Base: commit `c6034bc` da `main`. As linhas citadas valem para esse commit; depois das primeiras etapas elas andam, e o texto do problema serve para reencontrar o ponto.
- Origem: 456 achados com evidência. 81 eram o mesmo problema visto por dois ângulos e foram fundidos; 225 ficaram no [backlog](#backlog-além-das-150).

## Índice por onda

| Onda                            | O que resolve                                                                                                    | Etapas      | Quantidade |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------- | ---------- |
| 1 Quebras de design             | o que está visivelmente quebrado: tela que não abre, tela que rola para o lado, texto cortado ou da cor do fundo | E001 a E034 | 34         |
| 2 Fundação                      | papéis de texto, cores legíveis nos 6 temas, camadas                                                             | E035 a E046 | 12         |
| 3 Fontes e proporções globais   | título, letra mínima de 12 px, margem, raio, ícone e movimento iguais em todo lugar                              | E047 a E057 | 11         |
| 4 Componentes base              | cartão, botão, campo, janela, tabela, aviso, selo e cabeçalho certos na origem                                   | E058 a E072 | 15         |
| 5 Telas das tarefas frequentes  | uma tela por vez, começando pelas do dia a dia da vigilância                                                     | E073 a E105 | 33         |
| 6 Demais telas                  | telas de configuração e análise                                                                                  | E106 a E110 | 5          |
| 7 Estados e retorno             | carregando, vazio, erro, confirmação e sucesso que dizem a verdade                                               | E111 a E130 | 20         |
| 8 Navegação e acessibilidade    | nome único de tela, teclado, foco e leitor de tela                                                               | E131 a E140 | 10         |
| 9 Responsivo, textos e formatos | português, números, datas e toque no celular                                                                     | E141 a E147 | 7          |
| 10 Blindagem                    | trava automática para o padrão não se perder                                                                     | E148 a E150 | 3          |
| **Total**                       |                                                                                                                  |             | **150**    |

Por tipo: 108 correções, 24 padronizações, 18 ajustes. Por esforço: 93 pequenas, 48 médias, 9 grandes. Por impacto: 133 altas, 17 médias, 0 baixas.

## As 15 primeiras, se só der para fazer 15

Escolhidas pelo peso da tela no dia a dia e pelo tamanho do estrago. Todas podem ser feitas agora, sem esperar a fundação, salvo a dependência indicada.

| #   | Etapa                                                                                   | Por quê                                                                                                                                                   | Esforço | Depende de |
| --- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ---------- |
| 1   | E001 — Consertar o Detalhe do NVR, que não abre em produção                             | Clicar em um NVR volta a mostrar os canais em vez da tela de erro.                                                                                        | P       | —          |
| 2   | E002 — Parar de sequestrar Ctrl+C, Ctrl+A, Ctrl+R, Ctrl+P, Ctrl+Z e Ctrl+F              | Ao copiar um IP ou número de série, o operador é jogado para Câmeras e perde o que estava fazendo.                                                        | P       | —          |
| 3   | E003 — Parar de cortar a borda direita do menu lateral                                  | Os contadores e as setas do menu aparecem inteiros em todas as telas.                                                                                     | P       | —          |
| 4   | E004 — Parar de apagar o Dashboard a cada atualização automática                        | A tela fica parada no lugar: não pisca, não perde a rolagem e não derruba o vídeo aberto. O aviso "Dados atualizados" só aparece quando a busca terminou. | P       | —          |
| 5   | E005 — Trazer a lista de alertas para a primeira tela                                   | Ao abrir Alertas, a pessoa já vê os alertas, em vez de duas fileiras iguais de números.                                                                   | P       | —          |
| 6   | E009 — Devolver o fundo preto ao vídeo, inclusive quando a câmera falha                 | Some o clarão antes do vídeo, e dá para ler o motivo quando a câmera cai.                                                                                 | P       | —          |
| 7   | E006 — Reequilibrar as colunas do Dashboard para os alertas caberem                     | O operador lê hora e nível de cada alerta, vê os 5 números do turno e os blocos ficam alinhados.                                                          | M       | —          |
| 8   | E111 — Parar de dizer "tudo tranquilo" quando Alertas, Dashboard ou Pânico não carregam | Quem está de plantão não confunde queda do serviço com ausência de emergência.                                                                            | M       | E005       |
| 9   | E112 — Mostrar "Enviando…" e o resultado certo ao acionar o pânico                      | Em emergência, a pessoa vê que o chamado está saindo, se chegou, e repete com um toque se falhou.                                                         | P       | E068       |
| 10  | E115 — Não mostrar frota zerada nem "tudo em ordem" quando a verificação falha          | O gestor distingue "está tudo bem" de "não consegui verificar" e sabe tentar de novo.                                                                     | M       | —          |
| 11  | E116 — Mostrar falha ao criar ou editar zona                                            | O operador sabe na hora que a zona não ficou gravada e o desenho continua na tela para tentar de novo.                                                    | P       | —          |
| 12  | E117 — Parar de avisar "salvo" quando o banco recusou nas Configurações                 | Se algo não foi salvo ou apagado, a tela diz isso em vez de confirmar.                                                                                    | P       | —          |
| 13  | E019 — Trazer de volta o botão principal que sai da tela no celular                     | No celular dá para cadastrar, salvar e conferir sem empurrar a tela para o lado; hoje só se vê uma lasca azul do botão.                                   | P       | —          |
| 14  | E017 — Quebrar as filas de botões nas sete telas que ainda rolam para o lado            | No celular a página para de escorregar para o lado e todos os botões ficam à vista.                                                                       | P       | —          |
| 15  | E087 — Abrir Downloads com um período válido e o botão de baixar à vista                | A tela abre pronta para baixar a última hora, com o botão e o andamento sempre visíveis.                                                                  | P       | E017       |

## Como executar

1. Siga a ordem. Etapa só começa quando as de "Depende de" estiverem mergeadas.
2. Uma etapa, uma branch, uma PR. Marque `Status: [x]` na mesma PR.
3. O aceite é o critério: comando que deve dar 0 ou comportamento medido. Confira em 375, 1366 e 1920 px.
4. Impacto e risco: A alto, M médio, B baixo. Esforço: P pequeno, M médio, G grande.
5. "NÃO VERIFICADO VISUALMENTE" quer dizer que o problema foi comprovado no código, mas a tela não foi vista naquele estado: capture antes de mudar.

## Onda 1 — Quebras de design

34 etapas. O que está visivelmente quebrado: tela que não abre, tela que rola para o lado, texto cortado ou da cor do fundo.

### E001 — Consertar o Detalhe do NVR, que não abre em produção

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A página usa autoRefreshPaused e autoRefreshSeconds nas linhas 123 e 124 antes de criá-las (linhas 271 e 259): na versão publicada isso derruba a tela inteira. O valor inicial de autoRefreshSeconds ainda depende de prefsKey, criada só na linha 194.
- Usuário percebe: Clicar em um NVR volta a mostrar os canais em vez da tela de erro.
- Evidência: src/pages/NvrDetailPage.tsx:123, src/pages/NvrDetailPage.tsx:124, src/pages/NvrDetailPage.tsx:194, src/pages/NvrDetailPage.tsx:259, src/pages/NvrDetailPage.tsx:271 (1 tela inteira fora do ar)
- Mudança: Mover, nesta ordem, a constante prefsKey (linha 194) e os dois useState (linhas 259 e 271) para antes do useQuery de canais, que os usa no refetchInterval; nenhuma outra mudança.
- Arquivos: src/pages/NvrDetailPage.tsx
- Aceite: Na versão de produção /nvrs/:id abre com a lista de canais; no arquivo, prefsKey vem antes dos dois useState e os dois useState vêm antes de refetchInterval
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

### E002 — Parar de sequestrar Ctrl+C, Ctrl+A, Ctrl+R, Ctrl+P, Ctrl+Z e Ctrl+F

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: 8 atalhos padrão do navegador (C, A, R, P, Z, F, D e Y) são interceptados fora de campos de texto e trocam de tela ou abrem tela cheia.
- Usuário percebe: Ao copiar um IP ou número de série, o operador é jogado para Câmeras e perde o que estava fazendo.
- Evidência: src/hooks/useGlobalShortcuts.ts:30, src/hooks/useGlobalShortcuts.ts:37, src/hooks/useGlobalShortcuts.ts:44, src/hooks/useGlobalShortcuts.ts:103, src/hooks/useGlobalShortcuts.ts:163 (8 atalhos)
- Mudança: Trocar os 7 atalhos de navegação (D, C, A, R, P, Z e Y com Ctrl) pela sequência G e depois a letra: G sozinho arma a espera por 1,5 segundo; se nesse tempo vier uma das 7 letras sem Ctrl, Alt ou Shift, vai para a tela; qualquer outra tecla ou o fim do tempo cancela. A sequência não vale com o cursor em campo de texto nem com uma janela (role=dialog) aberta. Tela cheia passa de Ctrl+F para Shift+F, com a mesma regra. Manter Ctrl+K, a barra e os demais atalhos. formatShortcut passa a escrever G depois C na janela de ajuda. No arquivo de teste, trocar os casos de Ctrl+D, Ctrl+C, Ctrl+A e Ctrl+Z pela sequência nova e acrescentar um caso que prova que Ctrl+C não navega nem é bloqueado.
- Arquivos: src/hooks/useGlobalShortcuts.ts, `src/hooks/__tests__/useGlobalShortcuts.test.tsx`
- Aceite: Com texto selecionado, Ctrl+C copia e a tela não muda; Ctrl+R recarrega; Ctrl+F abre a busca do navegador; G e depois C abre Câmeras, e G seguido de 2 segundos de espera e C não faz nada; `npx vitest run src/hooks/__tests__/useGlobalShortcuts.test.tsx` passa
- Impacto: A · Esforço: P · Risco: M
- Depende de: —
- Status: [ ]

### E003 — Parar de cortar a borda direita do menu lateral

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O miolo da área de rolagem usa display: table e cresce até 285 px dentro de 231 px: 54 px do menu ficam cortados em 66 das 78 telas a 1366 e 1920.
- Usuário percebe: Os contadores e as setas do menu aparecem inteiros em todas as telas.
- Evidência: src/components/ui/scroll-area.tsx:15, src/components/sidebar/components/SidebarNav.tsx:43 (1 componente; 66 de 78 telas)
- Mudança: ScrollAreaPrimitive.Viewport className="h-full w-full `rounded-[inherit]`" → acrescentar "`[&>div]:!block`"; os textos do menu já têm truncate. Testado no navegador: 285 px → 231 px.
- Arquivos: src/components/ui/scroll-area.tsx
- Aceite: Em 1366, no menu lateral, scrollWidth = clientWidth do `[data-radix-scroll-area-viewport]`
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E004 — Parar de apagar o Dashboard a cada atualização automática

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A atualização automática vem ligada e roda a cada 30 s; cada busca de alertas liga "carregando" e a tela inteira vira esqueleto, inclusive com o vídeo de uma câmera aberto.
- Usuário percebe: A tela fica parada no lugar: não pisca, não perde a rolagem e não derruba o vídeo aberto. O aviso "Dados atualizados" só aparece quando a busca terminou.
- Evidência: src/pages/DashboardV2.tsx:119, src/pages/DashboardV2.tsx:181, src/hooks/useAlerts.ts:22, src/hooks/useCameras.ts:144, src/components/dashboard/DashboardTypes.ts:29, src/components/dashboard/DashboardTypes.ts:30, src/pages/DashboardV2.tsx:178 (1 tela; a cada 30.000 ms e a cada clique em Atualizar)
- Mudança: Esqueleto quando camerasLoading || alertsLoading → esqueleto só na primeira carga (ainda sem dado). Em useAlerts, fetchAlerts liga loading só na primeira busca, devolve true quando deu certo e false quando falhou, e o hook passa a devolver também refreshing, ligado durante qualquer busca. Em AlertsPage, o botão Atualizar usa refreshing no lugar de loading para girar o ícone e ficar desativado. No botão Atualizar do Dashboard: se estaOffline() (de src/lib/offlineMutations.ts) for verdadeiro, mostrar na hora o toast de erro Sem conexão e não iniciar as buscas. Com conexão, manter o conteúdo, girar o ícone enquanto as duas buscas rodam e, no fim, ler o retorno de fetchAlerts e o isError do resultado de refetch das câmeras: toast de sucesso só se as duas deram certo, toast de erro se qualquer uma falhou.
- Arquivos: src/pages/DashboardV2.tsx, src/hooks/useAlerts.ts, src/pages/AlertsPage.tsx
- Aceite: Com a página aberta por 60 s e a rede lenta, o h1, as câmeras e o modal da câmera continuam montados (nenhum esqueleto após a primeira carga); com o navegador em modo offline, clicar em Atualizar mostra o aviso de erro na hora, não mostra o de sucesso e o ícone não fica girando; em Alertas, clicar em Atualizar gira o ícone até a busca terminar
- Impacto: A · Esforço: P · Risco: M
- Depende de: —
- Status: [ ]

### E005 — Trazer a lista de alertas para a primeira tela

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O resumo de números e o de severidade aparecem duas vezes seguidas, e em 1366x768 a primeira linha da lista só começa perto de y 755: nenhum alerta legível sem rolar.
- Usuário percebe: Ao abrir Alertas, a pessoa já vê os alertas, em vez de duas fileiras iguais de números.
- Evidência: src/pages/AlertsPage.tsx:283, src/pages/AlertsPage.tsx:289, src/pages/AlertsPage.tsx:300, src/pages/AlertsPage.tsx:305 (2 blocos escritos 2 vezes: 8 cartões repetidos, 207 px)
- Mudança: Apagar o segundo par (linhas 300 a 313, sem estado de carregando) e manter o primeiro. Em AlertStatsCards, cartões de até 96 px de altura. Em AlertSeveritySummary, a partir de sm, os 4 botões ficam em uma fileira com número e rótulo lado a lado e p-3 → p-2. Entre as seções da página, space-y-6.
- Arquivos: src/pages/AlertsPage.tsx, src/components/alerts/AlertStatsCards.tsx, src/components/alerts/AlertSeveritySummary.tsx
- Aceite: `rg -c '<AlertStatsCards' src/pages/AlertsPage.tsx` deve dar 1 e o mesmo para `'<AlertSeveritySummary'` (hoje 2 e 2); em 1366x768 pelo menos 2 alertas inteiros e legíveis sem rolar (hoje nenhum)
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E006 — Reequilibrar as colunas do Dashboard para os alertas caberem

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A coluna de alertas tem 247 px em 1366: o "há X min" é cortado em até 221 px (117 px em 1920), "Nível 1" quebra em 2 linhas e a página rola 11 px; o 5º cartão de resumo fica escondido e os blocos do Painel personalizado variam de 185 a 894 px na mesma fileira.
- Usuário percebe: O operador lê hora e nível de cada alerta, vê os 5 números do turno e os blocos ficam alinhados.
- Evidência: src/pages/DashboardV2.tsx:378, src/pages/DashboardV2.tsx:463, src/components/AlertCard.tsx:189, src/components/AlertCard.tsx:232, src/index.css:545, src/index.css:567, src/pages/DashboardV2.tsx:347, src/components/dashboard/WidgetBoard.tsx:55, src/components/widgets/WidgetWrapper.tsx:90, src/components/widgets/WidgetWrapper.tsx:100 e mais 2 pontos (1 coluna de alertas, 5 cartões de resumo, 9 tipos de bloco)
- Mudança: 1) grid lg:grid-cols-4 → `lg:grid-cols-[minmax(0,1fr)_20rem]` e tirar lg:col-span-3 do bloco das câmeras (linha 379), que passa a min-w-0; com o bloco de alertas desligado, uma coluna só. Cabeçalho e topo do AlertCard com flex-wrap, selos sem quebra, horário em text-xs na própria linha. 2) Em DashboardV2, a classe stats-grid → grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3, apagando em index.css todas as regras de .stats-grid e dos seus filhos (o bloco inteiro, da linha 541 à 574, parando antes de .touch-target). 3) Em WidgetBoard, WidgetGrid columns 4 → 2 com className `min-[120rem]:grid-cols-4` (em rem, não em px: em px a regra não vale). Em WidgetWrapper, tirar gridColumn do style e usar classes conforme widget.size.cols: 1 → nenhuma; 2 → md:col-span-2; 3 ou mais → col-span-full. Título truncate com title, botões shrink-0; Minimizar fixo → Reduzir quando o bloco está ampliado e Aumentar quando não está; LIVE/OFF → Ao vivo/Offline; Tamanho: full/lg/md → Largura total/Larga/Média.
- Arquivos: src/pages/DashboardV2.tsx, src/components/AlertCard.tsx, src/index.css, src/components/dashboard/WidgetBoard.tsx, src/components/dashboard/WidgetLayoutConfig.tsx, src/components/widgets/WidgetWrapper.tsx, src/components/widgets/CamerasGridWidget.tsx
- Aceite: Em 375, 1366 e 1920: scrollWidth = clientWidth em `[data-app-scroll]` e em cada cartão de alerta; os 5 cartões de resumo visíveis em 1366; nenhum título de bloco com mais de 1 linha; no Painel personalizado padrão, 1 coluna em 375, 2 em 1366 e 4 em 1920, sem coluna extra; `rg -n 'stats-grid' src/index.css src/pages/DashboardV2.tsx` deve dar 0; `npm run build` passa
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

### E007 — Impedir que o caminho de navegação cubra os ícones do topo no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Em 375px a categoria em maiúsculas ("SEGURANÇA", 89px) e o nome da tela são desenhados por cima dos ícones de tema, som e atividade.
- Usuário percebe: O topo do celular fica ilegível, com texto sobre ícone.
- Evidência: src/components/Header.tsx:47, src/components/Breadcrumbs.tsx:168, src/components/Header.tsx:49, src/components/Breadcrumbs.tsx:151, src/components/Breadcrumbs.tsx:182 (27 rotas em 375 px; trilha de até 200 px sobre 5 botões)
- Mudança: No celular mostrar só o nome da tela atual, com truncate; ocultar início, setas e categoria com "hidden md:flex". O bloco esquerdo passa a cortar o excesso.
- Arquivos: src/components/Breadcrumbs.tsx, src/components/Header.tsx
- Aceite: Em 375px nenhum texto do cabeçalho se sobrepõe a ícone nas 27 rotas.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E008 — Desfazer as bolinhas de página gigantes no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Os indicadores de página foram desenhados com 8 px, mas a classe touch-target força 44×44 px e eles viram círculos cheios sobre o conteúdo.
- Usuário percebe: Some a fileira de círculos cinza que cobre alertas, câmeras e configurações no celular.
- Evidência: src/components/SwipeableView.tsx:155, src/index.css:577 (1 componente presente em todas as rotas de deslize; visto em /alerts, /dashboard, /settings e /people a 375 px)
- Mudança: touch-target no próprio ponto → botão transparente de 24×44 com um `<span>` interno de h-2 w-2 (ativo w-4) rounded-full
- Arquivos: src/components/SwipeableView.tsx
- Aceite: Em 375 px o ponto visível mede 8 px de altura (16 px de largura quando ativo), o botão mede ao menos 24×44 e tem fundo transparente: nenhum círculo cheio de 44 px aparece sobre o conteúdo
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E009 — Devolver o fundo preto ao vídeo, inclusive quando a câmera falha

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: 11 áreas de vídeo usam bg-foreground, que no tema escuro é quase branco; no erro, o título "Erro de conexão" fica da mesma cor do fundo (contraste 1,00:1).
- Usuário percebe: Some o clarão antes do vídeo, e dá para ler o motivo quando a câmera cai.
- Evidência: src/components/VideoStreamPlayer.tsx:326, src/components/VideoStreamPlayer.tsx:394, src/components/VideoStreamPlayer.tsx:401, src/components/VideoStreamPlayer.tsx:404, src/components/VideoStreamPlayer.tsx:405, src/components/StreamPlayer.tsx:203, src/components/StreamPlayer.tsx:208, src/components/StreamPlayer.tsx:209, src/components/StreamPlayer.tsx:215, src/components/WebcamCapture.tsx:49 e mais 12 pontos (11 fundos de vídeo + 6 camadas de carregando ou erro) · NÃO VERIFICADO VISUALMENTE
- Mudança: Fundo de vídeo: bg-foreground → bg-black (igual a EvaluationPage.tsx:360), nos 6 temas. Camada de carregando ou erro: bg-foreground/NN → bg-black/80, título text-white, mensagem text-white/80. Ícone girando de carregando: text-white. Ícone de erro: text-destructive-soft.
- Arquivos: src/components/VideoStreamPlayer.tsx, src/components/StreamPlayer.tsx, src/components/cameras/CameraDetailView.tsx, src/components/recordings/VideoPlayerDialog.tsx, src/components/recordings/ClipCard.tsx, src/components/LiveFaceRecognition.tsx, src/components/MultiCameraRecognition.tsx, src/components/recognition/CameraFeedCard.tsx, src/components/zones/ZoneViewDialog.tsx, src/components/zones/ZoneEditorSheet.tsx, src/components/WebcamCapture.tsx
- Aceite: `rg -nP 'bg-foreground(?!/)' src/components -g '*.tsx' -g '!BottomSheet.tsx'` deve dar 0 (hoje 11) e `rg -n 'inset-0[^"]*bg-foreground/(50|80|90)' src/components/VideoStreamPlayer.tsx src/components/StreamPlayer.tsx src/components/WebcamCapture.tsx` deve dar 0 (hoje 6); com o vídeo em erro, título com contraste ≥ 4,5:1 nos 6 temas
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E010 — Escurecer a pílula do resultado da IA sobre o vídeo

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O painel usa bg-foreground/75 (cinza-claro no escuro) e dentro dele text-foreground/40 a /100: de 1,29 a 1,82:1 sobre vídeo preto.
- Usuário percebe: Contagem de pessoas, tempo da análise e resumo da IA ficam quase ilegíveis em cima do vídeo.
- Evidência: src/components/AnalysisResultsOverlay.tsx:282, src/components/AnalysisResultsOverlay.tsx:313, src/components/AnalysisResultsOverlay.tsx:314, src/components/AnalysisResultsOverlay.tsx:316, src/components/AnalysisResultsOverlay.tsx:334, src/components/AnalysisResultsOverlay.tsx:342 (18 ocorrências) · NÃO VERIFICADO VISUALMENTE
- Mudança: bg-foreground/75 text-background → bg-black/70 text-white; text-foreground/40..70 → text-white/80; text-foreground → text-white (branco sobre preto 70% em cena clara: 8,5:1).
- Arquivos: src/components/AnalysisResultsOverlay.tsx
- Aceite: `rg -n 'text-foreground|bg-foreground' src/components/AnalysisResultsOverlay.tsx` deve dar 0
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E011 — Mostrar o nome da câmera em Saúde dos Streams

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: As duas tabelas identificam a câmera pelos 8 primeiros caracteres do código ("00000001…"), sem nome nem local, em 32 linhas.
- Usuário percebe: O gestor descobre qual câmera está fora do ar sem ter de adivinhar pelo código.
- Evidência: src/pages/StreamHealthPage.tsx:69, src/pages/StreamHealthPage.tsx:125 (2 colunas; 8 câmeras e 24 reinícios na captura)
- Mudança: O código cortado em font-mono, nas duas tabelas → nome da câmera (useCameras) + local em text-xs, com link para /cameras/:id/status. Enquanto useCameras carrega: Carregando…. Se useCameras devolver erro: o código completo da câmera em font-mono text-xs break-all. Câmera removida só quando a lista carregou sem erro e o código não está nela.
- Arquivos: src/pages/StreamHealthPage.tsx
- Aceite: `rg 'slice\(0, 8\)' src/pages/StreamHealthPage.tsx` deve dar 0 (hoje 2); com a busca de câmeras lenta ou com erro, nenhuma linha diz Câmera removida
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E012 — Fazer o gráfico de alertas por período aparecer

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O gráfico nunca é desenhado: o cartão fica com um retângulo cinza de 256 px para sempre, porque a detecção de "está na tela" roda antes de o elemento existir.
- Usuário percebe: No lugar do bloco cinza vazio aparece o gráfico de alertas.
- Evidência: src/pages/EventAlertsDashboardPage.tsx:111, src/pages/EventAlertsDashboardPage.tsx:297, src/pages/EventAlertsDashboardPage.tsx:298, src/pages/EventAlertsDashboardPage.tsx:294, src/hooks/usePerformance.ts:33 (1 cartão de 354 px com 305 px vazios em todas as larguras)
- Mudança: Colocar `ref={chartRef}` num contêiner que existe também durante o carregamento (o CardContent), mantendo o skeleton só enquanto isLoading; sem dados → estado vazio com frase
- Arquivos: src/pages/EventAlertsDashboardPage.tsx
- Aceite: Com dados carregados e o cartão na tela, há um svg do gráfico dentro dele e nenhum skeleton em até 1 s
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E013 — Criar as quatro cores de gráfico que faltam e hoje saem pretas

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: 11 usos de hsl(var(--chart-N)) apontam para variáveis nunca declaradas; a barra sai em preto puro, 1,19:1 contra o card escuro (mínimo 3:1).
- Usuário percebe: As barras de metas e a série "Reconhecidos" aparecem como blocos pretos sobre fundo quase preto; parece gráfico quebrado.
- Evidência: src/pages/GoalsAlertsPage.tsx:106, src/pages/GoalsAlertsPage.tsx:109, src/pages/GoalsAlertsPage.tsx:324, src/components/RecognitionAnalytics.tsx:159, src/components/RecognitionAnalytics.tsx:249, src/components/RecognitionAnalytics.tsx:297, src/components/RecognitionAnalytics.tsx:340, src/components/alpr/ALPRCharts.tsx:170 (11 ocorrências)
- Mudança: Em src/index.css, criar em :root --chart-1: var(--success), --chart-2: var(--primary), --chart-3: var(--warning) e --chart-4: var(--destructive), que acompanham cada tema; em .light, trocar --chart-1 por 142 71% 27% e --chart-3 por 38 92% 30% (valores da tabela B2 do PADRAO-ALVO), porque verde e âmbar atuais ficam abaixo de 3:1 no cartão branco. Em .colorblind, declarar --chart-1: 200 100% 40%, para o modo daltônico continuar azul também no claro. Nas faixas de nota (90-100, 70-89, 50-69, 0-49) a ordem já comunica bom → ruim.
- Arquivos: src/index.css
- Aceite: `rg -c -- '--chart-[1-4]:' src/index.css` deve dar ≥ 7 (hoje 0); nenhuma barra renderiza em rgb(0,0,0) e cada uma das 4 cores tem ≥ 3:1 contra o cartão nos 6 temas; no claro com modo daltônico ligado, a faixa 90-100 aparece em azul
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E014 — Dar cor à severidade "Média", que aponta para um token inexistente

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: 5 usos de info (bg-info, text-info, text-info-foreground, --info) sem declaração em index.css nem no tailwind.config: a fatia "Média" da pizza sai preta (1,19:1) e o selo sai sem fundo.
- Usuário percebe: No Relatório Semanal, a pizza de Severidade tem uma fatia preta; em Notificações o selo da severidade média (hoje escrito MEDIUM) fica sem cor de fundo.
- Evidência: src/pages/WeeklyReportPage.tsx:59, src/pages/IncidentNotificationsPage.tsx:68, src/components/widgets/ActivityFeedWidget.tsx:22 (5 usos em 3 linhas de 3 arquivos)
- Mudança: WeeklyReportPage: medium: hsl(var(--info)) → hsl(var(--severity-medium)). IncidentNotificationsPage: bg-info text-info-foreground → bg-severity-medium/15 text-foreground. ActivityFeedWidget, analytics: text-info bg-info/10 → text-primary bg-primary/10.
- Arquivos: src/pages/WeeklyReportPage.tsx, src/pages/IncidentNotificationsPage.tsx, src/components/widgets/ActivityFeedWidget.tsx
- Aceite: `rg -n -g '*.tsx' -e '--info|(bg|text)-info\b' src` deve dar 0 (hoje 3 linhas); a fatia Média do Relatório Semanal e os selos MEDIUM e ≥ medium de Notificações aparecem em amarelo-ocre
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E015 — Clarear o texto quase preto dos avisos em âmbar

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: 5 lugares usam text-warning-foreground (cor feita para fundo âmbar cheio) sobre bg-warning/5, /10 ou /20: 1,13 a 1,51:1 no escuro (axe mediu 1,51 em 7 selos).
- Usuário percebe: O selo "dry-run" some na lista de detecções e, com o modo teste ligado, o rótulo "Modo teste" da faixa fica ilegível.
- Evidência: src/components/testMode/TestModeBanner.tsx:24, src/components/testMode/TestModeBanner.tsx:29, src/pages/TestModePage.tsx:645, src/pages/TestModePage.tsx:652, src/components/ptz/RelayHealthWatchdog.tsx:33 (5 ocorrências)
- Mudança: Nos 5 lugares com fundo bg-warning/5, /10 ou /20: text-warning-foreground → text-foreground, mantendo fundo e borda âmbar, que já dizem que é aviso. text-warning-foreground fica só com fundo âmbar cheio (bg-warning ou bg-warning/80).
- Arquivos: src/components/testMode/TestModeBanner.tsx, src/pages/TestModePage.tsx, src/components/ptz/RelayHealthWatchdog.tsx
- Aceite: `rg -n 'bg-warning/(5|10|20)\b[^"]*text-warning-foreground' src -g '*.tsx'` deve dar 0 (hoje 5); texto dos 5 avisos com ≥ 4,5:1 no escuro e no claro
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E016 — Deixar as abas rolarem no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: As abas não rolam: em 375 px, 5 colunas sobrepõem os textos ("NotificaçõesAnálise IA") e as abas soltas saem da tela.
- Usuário percebe: Todas as abas ficam legíveis e alcançáveis no celular.
- Evidência: src/components/ui/tabs.tsx:15, src/components/ui/tabs.tsx:30, src/pages/SettingsPage.tsx:81, src/pages/NotificationSettingsPage.tsx:96, src/components/cameras/CameraDetailView.tsx:217, src/components/RuleTemplateSelector.tsx:165, src/components/admin/PreviewTelemetryCard.tsx:209, src/pages/SecurityPage.tsx:144, src/pages/LocalAgentsPage.tsx:181 (26 TabsList, 5 com grid-cols-5 e só 1 com overflow-x-auto; causa da rolagem lateral de 302 px em /agentes-locais e de 11 px em /evaluation; causa da rolagem lateral de 302 px em /agentes-locais e de 11 px em /evaluation)
- Mudança: Em tabs.tsx: TabsList inline-flex h-10 justify-center → inline-flex h-10 max-w-full justify-start overflow-x-auto; TabsTrigger ganha shrink-0 e, quando inativa, hover:text-foreground. Em CameraDetailView: grid grid-cols-5 → flex, em todas as larguras, porque o painel tem sempre 320 px. Nos outros 4 usos: grid grid-cols-5 → flex lg:grid lg:grid-cols-5.
- Arquivos: src/components/ui/tabs.tsx, src/pages/SettingsPage.tsx, src/pages/NotificationSettingsPage.tsx, src/components/cameras/CameraDetailView.tsx, src/components/RuleTemplateSelector.tsx, src/components/admin/PreviewTelemetryCard.tsx
- Aceite: `rg -nP '<TabsList[^>]*(?<!lg:)grid-cols-5' src -g '*.tsx'` deve dar 0 (hoje 5); em 375, 768 e 1366 px nenhum rótulo de aba se sobrepõe, inclusive no painel lateral da câmera; em 375 px a barra de abas rola por dentro e `[data-app-scroll]` não ganha rolagem lateral por causa dela
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E017 — Quebrar as filas de botões nas sete telas que ainda rolam para o lado

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Em 375 px a fila de selos e botões do topo não quebra linha e a página inteira rola para o lado: Operações 165 px, Rede Colaborativa 102, Downloads 63, Centrais 59, Zonas 56, Agendamentos 24 e Reprodução 15.
- Usuário percebe: No celular a página para de escorregar para o lado e todos os botões ficam à vista.
- Evidência: src/components/admin/CameraHealthCard.tsx:109, src/components/security/VaultAuditTimeline.tsx:117, src/components/collab/CollabNotificationsCard.tsx:94, src/pages/NvrDownloadsPage.tsx:368, src/pages/NvrDownloadsPage.tsx:76, src/pages/MonitoringCentersPage.tsx:328, src/pages/zones/ZonesHeader.tsx:44, src/pages/SchedulesPage.tsx:49, src/pages/SyncPlaybackPage.tsx:142 (9 filas em 7 telas)
- Mudança: flex gap-2 / flex items-center gap-2 → acrescentar flex-wrap; onde o cabeçalho é uma linha só, flex-wrap gap-3 também no pai; no cartão Avisos da rede, shrink-0 → sm:shrink-0. Data e hora em Downloads (NvrDownloadsPage.tsx:76): flex gap-2 → flex flex-wrap gap-2; botão da data com min-w-0 basis-60, mantendo flex-1, e o texto da data dentro de um span truncate; o campo de hora desce para a linha de baixo quando não couber ao lado.
- Arquivos: src/components/collab/CollabNotificationsCard.tsx, src/pages/SyncPlaybackPage.tsx, src/pages/NvrDownloadsPage.tsx, src/components/admin/CameraHealthCard.tsx, src/components/security/VaultAuditTimeline.tsx, src/pages/MonitoringCentersPage.tsx, src/pages/zones/ZonesHeader.tsx, src/pages/SchedulesPage.tsx
- Aceite: Em 375 px, scrollWidth = clientWidth em `[data-app-scroll]` nas 7 rotas, também com nomes de 80 caracteres; em Downloads, a data 25 de dezembro de 2026 aparece inteira e não encosta no campo de hora
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E018 — Quebrar o cabeçalho e os filtros de Alertas no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Título e botões ficam na mesma linha sem quebra, e a página rola 230 px para o lado em 375 px.
- Usuário percebe: No celular a tela cabe inteira e os filtros dizem o que filtram.
- Evidência: src/pages/AlertsPage.tsx:253, src/pages/AlertsPage.tsx:332, src/pages/AlertsPage.tsx:336, src/pages/AlertsPage.tsx:348, src/pages/AlertsPage.tsx:352, src/pages/AlertsPage.tsx:364 (1 cabeçalho e 3 seletores)
- Mudança: Cabeçalho: flex items-center justify-between → flex flex-wrap items-center justify-between gap-3. Grupo de botões do cabeçalho (Atualizar, Marcar todos como lidos, Exportar): flex items-center gap-2 → flex flex-wrap items-center gap-2. Grupo dos seletores: flex items-center gap-2 → flex w-full flex-wrap items-center gap-2 sm:w-auto; seletores w-32/w-36 → w-full sm:w-44. Todas → Todas as severidades; Todos → Todo o período.
- Arquivos: src/pages/AlertsPage.tsx
- Aceite: Em 375 px, com pelo menos 1 alerta não lido (o botão Marcar todos como lidos aparece), scrollWidth = clientWidth em `[data-app-scroll]` (hoje 230 px a mais); os três botões do cabeçalho inteiros na tela; nenhum seletor com texto cortado
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E019 — Trazer de volta o botão principal que sai da tela no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Em 375 px o botão azul do cabeçalho fica cortado na borda direita e a página inteira ganha rolagem lateral de 82 px (Colaboradores), 93 px (Configurações) e 119 px (Registro probatório).
- Usuário percebe: No celular dá para cadastrar, salvar e conferir sem empurrar a tela para o lado; hoje só se vê uma lasca azul do botão.
- Evidência: src/pages/PeoplePage.tsx:65, src/pages/PeoplePage.tsx:77, src/pages/SettingsPage.tsx:60, src/pages/SettingsPage.tsx:68, src/pages/EvidenceExportsPage.tsx:66 (3 telas, 5 linhas)
- Mudança: Colaboradores e Configurações: cabeçalho flex items-center justify-between → flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between. Nas 3 telas: grupo de ações flex → flex flex-wrap gap-2, com o botão principal primeiro no celular (max-sm:order-first max-sm:w-full).
- Arquivos: src/pages/PeoplePage.tsx, src/pages/SettingsPage.tsx, src/pages/EvidenceExportsPage.tsx
- Aceite: Em 375 px, scrollWidth = clientWidth em `[data-app-scroll]` nas 3 rotas e o botão principal (Cadastrar, Salvar, Conferir todas) aparece inteiro
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E020 — Quebrar o cabeçalho e os números de Segurança no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A página rola 362 px para o lado em 375 e o botão de exportar fica fora da tela.
- Usuário percebe: No celular tudo cabe, inclusive Exportar.
- Evidência: src/pages/SecurityPage.tsx:121, src/pages/SecurityPage.tsx:104, src/components/security/SecurityStatsCards.tsx:56, src/components/security/SecurityStatsCards.tsx:12 (1 cabeçalho e 6 cartões)
- Mudança: Cabeçalho → flex flex-wrap gap-3; esqueleto grid-cols-4 → grid-cols-2 lg:grid-cols-4; rótulos "Acessos Liberados"/"Acessos Negados" → "Liberados"/"Negados"; "Total Logs" → "Registros"
- Arquivos: src/pages/SecurityPage.tsx, src/components/security/SecurityStatsCards.tsx
- Aceite: Em 375 px, scrollWidth = clientWidth em `[data-app-scroll]` (hoje 362 px a mais) e o botão Exportar está inteiro na tela; em 1366 os 6 rótulos ocupam 1 linha
- Impacto: A · Esforço: P · Risco: B
- Depende de: E016
- Status: [ ]

### E021 — Quebrar cabeçalho, selos e histórico da Automação no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Em 375 a página rola 112 px e "Nova Regra" some da tela; com nome longo de zona rola 399 px, e os quatro números do histórico estouram seus blocos.
- Usuário percebe: No celular o botão de criar regra aparece e nada sai do cartão.
- Evidência: src/components/AutomationRulesManager.tsx:151, src/components/AutomationRulesManager.tsx:165, src/components/automation/RuleCard.tsx:62, src/components/RuleActionLogPanel.tsx:94, src/components/RuleExecutionHistory.tsx:240 (4 blocos)
- Mudança: Cabeçalho → flex-wrap gap-3; selo de zona → max-w-full, com o nome dentro de um span truncate e title com o nome completo; em RuleActionLogPanel e em RuleExecutionHistory, grid-cols-4 → grid-cols-2 sm:grid-cols-4
- Arquivos: src/components/AutomationRulesManager.tsx, src/components/automation/RuleCard.tsx, src/components/RuleActionLogPanel.tsx, src/components/RuleExecutionHistory.tsx
- Aceite: Em 375 px, com dados normais e com nome de zona longo, scrollWidth = clientWidth em `[data-app-scroll]`, Nova Regra inteiro na tela e os quatro números dentro dos seus blocos nas abas de histórico e de Ações por Etapa
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E022 — Quebrar as duas barras de botões do Reconhecimento Facial

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Em 375 px a página rola 211 px para o lado; "Histórico", "Selecionar Câmeras" e "Iniciar Todas" ficam fora da tela.
- Usuário percebe: No celular não dá para escolher câmera nem começar o reconhecimento sem arrastar a tela.
- Evidência: src/pages/FaceRecognitionPage.tsx:142, src/components/MultiCameraRecognition.tsx:61, src/components/MultiCameraRecognition.tsx:79, src/components/MultiCameraRecognition.tsx:126, src/components/MultiCameraRecognition.tsx:173 (211 px de rolagem lateral; 3 botões cortados)
- Mudança: flex → flex flex-wrap nas duas barras; "Configurações" só com ícone abaixo de sm, com aria-label; "Selecionar câmeras" e "Iniciar todas" com flex-1 sm:flex-none
- Arquivos: src/pages/FaceRecognitionPage.tsx, src/components/MultiCameraRecognition.tsx
- Aceite: Em 375 a largura rolável é igual à da tela e os três botões aparecem inteiros
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E023 — Devolver o cadastro e a busca de placa ao celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Em 375 px a página rola 185 px para o lado, "Cadastrar Veículo" some da tela e o campo de busca encolhe para cerca de 30 px.
- Usuário percebe: No celular não dá para cadastrar um veículo nem enxergar a placa que se está digitando.
- Evidência: src/pages/LicensePlatePage.tsx:55, src/pages/LicensePlatePage.tsx:78, src/components/license-plate/VehiclesTab.tsx:63, src/components/license-plate/VehiclesTab.tsx:71, src/components/license-plate/DetectionsHistoryTab.tsx:69, src/components/alpr/ALPRVehicleHistory.tsx:81, src/components/alpr/ALPRVehicleHistory.tsx:96, src/components/alpr/ALPRVehicleHistory.tsx:100, src/components/license-plate/PlateDetectionList.tsx:129 (185 px de rolagem lateral; 5 barras sem quebra)
- Mudança: cabeçalho flex → flex flex-wrap gap-3; barras de busca flex → flex flex-wrap, com campo basis-full sm:basis-auto e seletor w-full sm:w-44; linha de detalhes da detecção com flex-wrap
- Arquivos: src/pages/LicensePlatePage.tsx, src/components/license-plate/VehiclesTab.tsx, src/components/license-plate/DetectionsHistoryTab.tsx, src/components/alpr/ALPRVehicleHistory.tsx, src/components/license-plate/PlateDetectionList.tsx
- Aceite: Em 375 a largura rolável é igual à da tela nas quatro abas e o campo de busca tem 200 px ou mais
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E024 — Fazer "Analisar agora" caber no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A barra de ações não quebra linha: em 375 px a página rola 89 px para o lado e o botão principal fica cortado; o quinto indicador sobra sozinho.
- Usuário percebe: No celular a pessoa não vê o botão que dispara a análise.
- Evidência: src/pages/BehaviorDetectionPage.tsx:62, src/pages/BehaviorDetectionPage.tsx:64, src/pages/BehaviorDetectionPage.tsx:80, src/pages/BehaviorDetectionPage.tsx:102 (89 px de rolagem lateral; 1 cartão órfão)
- Mudança: flex → flex flex-wrap w-full sm:w-auto; seletor w-44 → w-full sm:w-44; botão principal com flex-1 sm:flex-none; quinto cartão last:col-span-2 md:last:col-span-1
- Arquivos: src/pages/BehaviorDetectionPage.tsx
- Aceite: Em 375 a largura rolável é igual à da tela e "Analisar agora" aparece inteiro
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E025 — Fazer "Exportar PDF" caber no Relatório Semanal

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A barra com critérios, período e exportar não quebra linha: em 375 px a página rola 109 px para o lado e o botão principal fica cortado.
- Usuário percebe: No celular o botão de baixar o relatório some na borda.
- Evidência: src/pages/WeeklyReportPage.tsx:316, src/pages/WeeklyReportPage.tsx:331, src/pages/WeeklyReportPage.tsx:341, src/pages/WeeklyReportPage.tsx:351 (109 px de rolagem lateral)
- Mudança: flex gap-2 → flex flex-wrap gap-2 w-full sm:w-auto; seletor flex-1 sm:w-40; botão w-full sm:w-auto
- Arquivos: src/pages/WeeklyReportPage.tsx
- Aceite: Em 375 a largura rolável é igual à da tela e "Exportar PDF" aparece inteiro
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E026 — Caber a linha de dispositivo no celular e acalmar o "Revogar"

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Em 375 a fileira de 3 botões não quebra e a página rola 68 px para o lado; "Revogar" em vermelho cheio aparece em toda linha e age no primeiro clique, assim como "Trocar segredo", que derruba o equipamento em 5 minutos, embora o próprio texto diga que é imediato e definitivo.
- Usuário percebe: No celular tudo cabe, e ninguém derruba um dispositivo sem querer.
- Evidência: src/pages/DeviceRegistrationsPage.tsx:180, src/pages/DeviceRegistrationsPage.tsx:207, src/pages/DeviceRegistrationsPage.tsx:240, src/pages/DeviceRegistrationsPage.tsx:235, src/pages/DeviceRegistrationsPage.tsx:165, src/pages/DeviceRegistrationsPage.tsx:93, src/pages/DeviceRegistrationsPage.tsx:198 (1 lista; 1 botão vermelho cheio por linha)
- Mudança: Grupo de botões flex shrink-0 gap-2 → flex w-full flex-wrap gap-2 sm:w-auto. Revogar: variant destructive → ghost com text-destructive-soft, abrindo o ConfirmDialog de src/components/ui com variant="destructive", título "Revogar `{nome}?`", descrição "O dispositivo para de enviar na hora. Não dá para desfazer.", confirmLabel="Revogar" e cancelLabel="Cancelar". Endereço de conexão com break-all; nome com title; ícone do título shrink-0. "Trocar segredo" abre a mesma janela: "Trocar o segredo de `{nome}?`", com o texto "O segredo atual para de valer em 5 minutos e o equipamento só volta com o novo."; depois da troca, a tela rola até o segredo novo.
- Arquivos: src/pages/DeviceRegistrationsPage.tsx
- Aceite: Em 375 px, scrollWidth = clientWidth em `[data-app-scroll]`; clicar em Revogar ou em Trocar segredo abre a confirmação em português com o nome do dispositivo, e Cancelar não muda nada
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E027 — Encaixar a planta baixa na largura do celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Em 375 px a coluna do mapa estica além da tela (124 px de rolagem lateral; 526 px com nomes longos), corta o marcador na borda, e a faixa vermelha mostra só "Entrad…" no lugar de qual planta está em alarme.
- Usuário percebe: No celular se lê onde está o alarme e o mapa cabe na tela.
- Evidência: src/pages/SitePlanPage.tsx:368, src/components/emap/CrossFloorAttentionBanner.tsx:45 (1 grade sem coluna definida no celular; 284 px de texto cortado na faixa)
- Mudança: grid gap-4 `lg:grid-cols-[1fr_320px]` → grid grid-cols-1 gap-4 `lg:grid-cols-[minmax(0,1fr)_320px]`; na faixa, texto truncate → `basis-[calc(100%-2rem)]` break-words sm:basis-0 sm:truncate, com title: no celular a frase quebra em quantas linhas precisar ao lado do ícone, e o botão "Ir para a planta" fica embaixo.
- Arquivos: src/pages/SitePlanPage.tsx, src/components/emap/CrossFloorAttentionBanner.tsx
- Aceite: Em 375 px, scrollWidth = clientWidth em `[data-app-scroll]` com nomes normais e longos, e a frase do alarme aparece inteira ao lado do ícone
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E028 — Parar a rolagem lateral de Relatórios CSP no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A 375 px a página inteira rola 273 px para o lado: um endereço longo estica a grade sem colunas definidas; em Operações o mesmo motivo alarga um cartão e quebra "0 falhas" em 2 linhas.
- Usuário percebe: A tela cabe no celular e os números ao lado dos endereços voltam a aparecer.
- Evidência: src/pages/CspReportsDashboardPage.tsx:145, src/pages/CspReportsDashboardPage.tsx:187, src/pages/OperationsPage.tsx:299, src/pages/OperationsPage.tsx:317, src/pages/OperationsPage.tsx:330 (2 telas)
- Mudança: grid gap-4 md:grid-cols-2 → grid grid-cols-1 gap-4 md:grid-cols-2; `<code>` com min-w-0 flex-1; selo com shrink-0 whitespace-nowrap e gap-3 na linha
- Arquivos: src/pages/CspReportsDashboardPage.tsx, src/pages/OperationsPage.tsx
- Aceite: Em 375 px, scrollWidth = clientWidth em `[data-app-scroll]` em /admin/csp-reports; em Operações, o cartão "Saúde dos jobs automatizados" não passa da largura da tela e "0 falhas" fica em 1 linha
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E029 — Conter as linhas longas e igualar os filtros do painel de alertas

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Com nomes longos a página rola 405 px para o lado em 375 e o conteúdo passa 203 px da margem em 1366; os quatro filtros têm três larguras diferentes e o ponto de severidade baixa some no fundo.
- Usuário percebe: Os nomes grandes cortam com reticências e os filtros ficam alinhados.
- Evidência: src/pages/EventAlertsDashboardPage.tsx:331, src/pages/EventAlertsDashboardPage.tsx:347, src/pages/EventAlertsDashboardPage.tsx:197, src/pages/EventAlertsDashboardPage.tsx:210, src/pages/EventAlertsDashboardPage.tsx:224, src/pages/EventAlertsDashboardPage.tsx:266, src/pages/EventAlertsDashboardPage.tsx:56 (4 filtros e as linhas de Top câmeras e Alertas recentes)
- Mudança: Grade dos dois cartões com filhos min-w-0; textos truncate com title; os quatro filtros → w-full sm:w-48; só no ponto da linha 266, severidade baixa bg-muted → bg-muted-foreground, sem mexer no mapa `SEVERITY_TONE`, que também pinta o selo.
- Arquivos: src/pages/EventAlertsDashboardPage.tsx
- Aceite: Com nomes longos, scrollWidth = clientWidth em `[data-app-scroll]` em 375 e 1366; os quatro filtros com a mesma largura; o ponto da severidade baixa visível e o selo "Baixa" legível
- Impacto: A · Esforço: P · Risco: B
- Depende de: E003
- Status: [ ]

### E030 — Impedir que nome de zona longo estoure o Mapa de Calor

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Com nome de zona longo a página rola 815 px para o lado em 1366 e 754 px em 375, porque o cartão "Zona Mais Ativa" não pode encolher.
- Usuário percebe: Basta um nome comprido para a tela inteira sair do lugar.
- Evidência: src/components/heatmap/HeatmapStatsCards.tsx:56, src/components/heatmap/HeatmapStatsCards.tsx:57, src/components/heatmap/HeatmapMatrixTab.tsx:67, src/components/HeatmapVisualization.tsx:259, src/components/HeatmapVisualization.tsx:312 (815 px de rolagem em 1366; 754 px em 375)
- Mudança: Em HeatmapStatsCards, bloco de texto com min-w-0, para o truncate funcionar, e title com o nome completo; em HeatmapMatrixTab, coluna Zona com max-w-48 truncate e title; em HeatmapVisualization, nome da zona nas abas Por Zona e Timeline com min-w-0 truncate e title, selo e total de eventos ao lado com shrink-0, e gap-2 nas duas linhas
- Arquivos: src/components/heatmap/HeatmapStatsCards.tsx, src/components/heatmap/HeatmapMatrixTab.tsx, src/components/HeatmapVisualization.tsx
- Aceite: Com nome de zona de 120 letras sem espaço, scrollWidth = clientWidth em `[data-app-scroll]` em 1366 e em 375 nas três abas (Matriz de Calor, Por Zona e Timeline), e o nome completo aparece ao passar o mouse
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E031 — Mostrar o nome inteiro no cartão do colaborador

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O nome divide a linha com os selos e com um botão de opções invisível de 40 px: em 1366 sobra 1 letra ("M", "C", "J"), em 375 não sobra nenhuma e em 1920 ainda corta "Carlos Eduar…".
- Usuário percebe: Dá para achar a pessoa pelo nome sem abrir cartão por cartão, e o menu Editar/Excluir aparece também no toque.
- Evidência: src/components/people/PersonCard.tsx:45, src/components/people/PersonCard.tsx:46, src/components/people/PersonCard.tsx:82, src/components/people/PersonCard.tsx:64 (6 de 8 nomes medidos com 94 a 152 px cortados em 1366; no conteúdo extremo, 670 px)
- Mudança: Nome em linha própria (text-base font-semibold line-clamp-2, com title); selos Ativo/Classificação na linha de baixo com flex flex-wrap gap-1; departamento ganha truncate + title; botão de opções opacity-0 group-hover:opacity-100 → sempre visível, em text-muted-foreground.
- Arquivos: src/components/people/PersonCard.tsx
- Aceite: Em 375, 1366 e 1920 px, o h3 dos 8 nomes do cenário normal tem scrollHeight ≤ clientHeight e scrollWidth ≤ clientWidth (nenhum nome cortado); em 375 px o botão de opções é visível sem tocar no cartão.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E032 — Devolver o menu e o cabeçalho à tela Conexão por Registro

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: 1 das 65 telas internas medidas abre sem menu lateral, sem cabeçalho e sem margem: o título fica em y=0, cortado no topo.
- Usuário percebe: Quem clica em "Conexão por Registro" cai numa página crua e só sai pelo botão voltar do navegador.
- Evidência: src/App.tsx:329, src/pages/DeviceRegistrationsPage.tsx:95 (1 rota)
- Mudança: Trocar o wrapper da rota por ProtectedLayoutRoute, o mesmo das rotas vizinhas; nada muda dentro da página.
- Arquivos: src/App.tsx
- Aceite: Em 1366 e 375 a tela mostra menu, cabeçalho e título com a mesma margem de /nvrs.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E033 — Tirar o cabeçalho da página de cima da faixa "Sistema operando"

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: 3 páginas aplicam -m-4 md:-m-6 no PageContent para anular o respiro do layout; o cabeçalho sobe 24 px e tampa a borda inferior da faixa de status.
- Usuário percebe: A caixa "Sistema operando" aparece cortada embaixo, e o conteúdo começa em 256 px em vez dos 280 px das outras telas.
- Evidência: src/pages/HeatmapPage.tsx:19, src/pages/PPEPage.tsx:90, src/pages/StreamSettingsPage.tsx:145 (3 ocorrências)
- Mudança: Remover -m-4 md:-m-6 do PageContent nas 3 páginas e tirar as classes de faixa do cabeçalho: em Heatmap e PPE, border-b border-border/40 bg-card/80 backdrop-blur-sm; em StreamSettings, border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50. O contêiner interno sai na etapa que unifica margem e largura (E050).
- Arquivos: src/pages/HeatmapPage.tsx, src/pages/PPEPage.tsx, src/pages/StreamSettingsPage.tsx
- Aceite: `rg -n 'md:-m-6' src/pages` deve dar 0; em 1366 px, nas 3 telas, a borda esquerda do PageContent fica em 280 px e a borda inferior da faixa "Sistema operando" aparece inteira.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E034 — Fazer aparecer as barras do gráfico "Volume por dia"

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Os 2 gráficos mostram só as datas e nenhuma barra: a altura é em % dentro de uma coluna sem altura definida, o que resulta em 0 px. As datas saem como "12-23".
- Usuário percebe: O administrador enxerga os dias de pico, que hoje são invisíveis.
- Evidência: src/pages/ApiUsageDashboardPage.tsx:152, src/pages/ApiUsageDashboardPage.tsx:155, src/pages/CspReportsDashboardPage.tsx:212, src/pages/CspReportsDashboardPage.tsx:215, src/pages/CspReportsDashboardPage.tsx:218 (2 gráficos em 2 telas (Uso da API e Relatórios CSP))
- Mudança: Coluna: flex flex-1 flex-col items-center gap-1 → flex h-full min-w-0 flex-1 flex-col items-center gap-1; barra dentro de um trilho novo flex min-h-0 w-full flex-1 items-end, mantendo height em % e o title com data e total; data d.day.slice(5) → dd/mm, com d.day.slice(8,10) + '/' + d.day.slice(5,7), em whitespace-nowrap. Com até 8 dias: valor visível no topo de cada coluna e data em todas. Com mais de 8 dias (a tela de Relatórios CSP oferece 30 e 90): espaço entre colunas gap-1 → gap-px, valor só no title, e data só em 1 a cada Math.ceil(total de dias / 6) colunas; nas outras, a linha da data fica vazia com h-4, para todas as barras partirem da mesma base.
- Arquivos: src/pages/ApiUsageDashboardPage.tsx, src/pages/CspReportsDashboardPage.tsx
- Aceite: Nas 2 telas, com 7 dias, o dia de maior volume tem barra com pelo menos 100 px de altura, um dia com metade do volume tem metade dessa altura (tolerância de 2 px) e a data aparece como 23/12. Em Relatórios CSP, com 30 e com 90 dias, em 375 e em 1366 px, nenhuma data encosta na vizinha e o gráfico não passa da largura do cartão.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

## Onda 2 — Fundação

12 etapas. Papéis de texto, cores legíveis nos 6 temas, camadas.

### E035 — Criar os oito papéis de texto e registrá-los no cn()

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Só 3 dos 8 papéis existem no CSS (text-stat, text-section-title e text-page-title) e apenas 1 é usado (text-page-title, em 2 telas); há ainda text-stat-label, fora da lista e sem uso. Além disso, o twMerge puro do cn() descarta o papel quando ele vem junto de uma cor (text-card-title text-destructive vira só text-destructive).
- Usuário percebe: Cada tela escolhe um tamanho por conta própria; o mesmo tipo de texto muda de tamanho entre telas.
- Evidência: src/index.css:610, src/index.css:615, src/index.css:623, src/index.css:627, src/lib/utils.ts:15, src/pages/CamerasPage.tsx:289, src/pages/SettingsPage.tsx:62 (3 de 8 papéis definidos; 0 usos de text-stat, text-stat-label e text-section-title; 2 usos de text-page-title) · NÃO VERIFICADO VISUALMENTE
- Mudança: Classes soltas em @layer utilities → oito papéis como @utility, sem cor embutida, com tamanho, peso e espaçamento da tabela A2 do PADRAO-ALVO: showcase 36/44 700, stat 30/36 700 com tabular-nums e sem font-mono, page-title 24/32 700, section-title 18/28 600, card-title 16/24 600, body 14/20 400, label 14/20 500, caption 12/16 400; apagar text-stat-label, sem uso. Em src/lib/utils.ts, twMerge → extendTailwindMerge com esses nomes no grupo font-size.
- Arquivos: src/index.css, src/lib/utils.ts, src/test/lib/utils.test.ts
- Aceite: cn('text-card-title','text-destructive') devolve as duas classes e cn('text-card-title','text-sm') devolve só text-sm (teste unitário do cn)
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E036 — Servir as fontes pelo próprio site, só com os pesos usados

- Onda: 2 Fundação
- Tipo: Correção
- Problema: A linha 1 do CSS importa a folha do Google Fonts: o navegador só descobre a fonte depois do CSS, depende de servidor externo e baixa os pesos 300 e 800 da Inter, que não têm uso.
- Usuário percebe: O texto já abre na fonte certa, sem trocar de forma, e continua igual em rede sem internet.
- Evidência: src/index.css:1, src/components/StatsCard.tsx:238, src/components/analytics/KPICard.tsx:85, src/components/alerts/AlertStatsCards.tsx:98, src/pages/DashboardV2.tsx:555, src/components/local-agents/RelayReliabilityCard.tsx:82 (1 @import, 2 famílias; 2 pesos sem uso de 6) · NÃO VERIFICADO VISUALMENTE
- Mudança: @import do Google → arquivos woff2 no próprio site: Inter 400, 500, 600 e 700 e JetBrains Mono 400 e 500, com @font-face, font-display: swap e preload da Inter; remover os hosts do Google da CSP e os preconnect. A JetBrains fica sem negrito, porque sai dos números grandes na etapa dos cartões de número.
- Arquivos: src/index.css, index.html, `public/_headers`, vercel.json, docker/nginx.conf, .storybook/preview-head.html, public/fonts/, src/components/local-agents/RelayReliabilityCard.tsx
- Aceite: `rg -n 'fonts\.(googleapis|gstatic)' src index.html public vercel.json docker .storybook` deve dar 0; ao abrir /auth, a aba de rede não mostra nenhuma requisição a fonts.googleapis.com nem a fonts.gstatic.com e os arquivos woff2 vêm do próprio site.
- Impacto: A · Esforço: M · Risco: M
- Depende de: —
- Status: [ ]

### E037 — Tornar visível o contorno de campos e botões

- Onda: 2 Fundação
- Tipo: Correção
- Problema: --input tem 1,16:1 contra o fundo e 1,08:1 contra o card no escuro; nos 6 temas fica entre 1,08 e 1,54 (mínimo de componente 3:1).
- Usuário percebe: Campos, listas e botões de contorno parecem texto solto; o interruptor desligado some no fundo (visto em Telegram e Pessoas).
- Evidência: src/index.css:40, src/index.css:112, src/index.css:175, src/index.css:212, src/index.css:249, src/components/ui/input.tsx:11, src/components/ui/select.tsx:20, src/components/ui/textarea.tsx:12, src/components/ui/button.tsx:14, src/components/ui/switch.tsx:12 (1 token em 6 temas)
- Mudança: --input por tema: escuro 228 18% 44%; claro 220 13% 58%; soc 220 16% 42%; midnight 230 18% 44%; contraste 0 0% 37%; industrial 30 8% 40% (todos ≥ 3:1 sobre fundo e card).
- Arquivos: src/index.css
- Aceite: Contraste --input/--card e --input/--background ≥ 3:1 nos 6 temas
- Impacto: A · Esforço: P · Risco: M
- Depende de: —
- Status: [ ]

### E038 — Escurecer o texto sobre o verde de sucesso

- Onda: 2 Fundação
- Tipo: Correção
- Problema: --success-foreground é branco: 2,30:1 no escuro e no máximo 3,16:1 nos outros temas (industrial).
- Usuário percebe: Botões e selos verdes ("Câmera ativa", passo concluído do PTZ, contador do menu inferior) com letra branca lavada.
- Evidência: src/index.css:36, src/components/ui/button.tsx:20, src/components/WebcamCapture.tsx:101, src/components/BottomNavigation.tsx:180, src/components/ptz/PtzSetupWizard.tsx:375, src/components/emap/FloorPlanCanvas.tsx:39, src/components/people/PersonFormDialog.tsx:300 (1 token em 6 temas) · NÃO VERIFICADO VISUALMENTE
- Mudança: --success-foreground: 0 0% 100% → 228 25% 8% no :root e no .light (8,18:1 escuro; 6,50 claro; 5,94 no pior tema).
- Arquivos: src/index.css
- Aceite: `rg -n 'success-foreground: 0 0% 100%' src/index.css` deve dar 0
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E039 — Trocar o vermelho dos textos pelo tom legível

- Onda: 2 Fundação
- Tipo: Correção
- Problema: 392 usos de text-destructive: 3,68:1 sobre o cartão e 3,92:1 sobre o fundo no escuro, abaixo de 4,5:1. O tom certo, text-destructive-soft, já existe.
- Usuário percebe: Mensagens de erro, "Offline" e contadores críticos em vermelho-escuro pequeno, justamente o que mais importa ler.
- Evidência: src/pages/NvrsPage.tsx:78, src/components/ui/alert.tsx:13, src/components/scanner/detected-risks/types.ts:44, src/pages/NvrsPage.tsx:128, src/components/face-recognition/FaceWatchlistPanel.tsx:31, src/components/ui/PasswordStrength.tsx:71, src/components/scanner/detected-risks/RiskRow.tsx:113, src/pages/NvrDetailPage.tsx:686, src/components/PanicButton.tsx:65, src/pages/NvrDetailPage.tsx:1227 e mais 7 pontos (392 usos de text-destructive, parte em ícone; 1 de text-severity-critical e 8 da mesma cor escrita por extenso)
- Mudança: Texto: text-destructive → text-destructive-soft (6,40:1 no escuro) e text-severity-critical → text-severity-critical-soft (6,15:1). A cor escrita por extenso, `text-[hsl(var(--severity-critical))]`, também → text-severity-critical-soft. Ícone isolado pode manter o tom atual (3:1). Texto sobre fundo vermelho translúcido (bg-destructive/NN) entra aqui quando aparece nos comandos do aceite; os selos e mapas de cor que sobrarem ficam para a etapa dos selos vermelhos (E040). Exceção: src/components/AnalysisResultsOverlay.tsx fica sobre fundo preto em todos os temas (E010), e ali o tom -soft do tema claro é escuro demais. Nesse arquivo, os textos que usam text-destructive ou `SEVERITY_COLORS` (linhas 184, 226, 235, 252 e 301) → text-white; o triângulo da linha 106 mantém a cor atual; e a bolinha da linha 89, hoje montada com replace('text-', 'bg-'), passa a usar um mapa próprio de fundo: low bg-success, medium bg-warning, high bg-warning, critical bg-destructive.
- Arquivos: src/pages, src/components
- Aceite: `rg -nP 'text-(xs|sm|base|lg|xl|2xl|3xl)[^"]*text-destructive(?!-)' src -g '*.tsx'` deve dar 0 (hoje 115); `rg -nUP '<(p|td|li|h\d|span)\b[^>]*text-destructive(?![-\w])' src -g '*.tsx'` deve dar 0 (hoje 175); `rg -nP 'text-severity-critical(?!-soft)' src -g '*.ts*'` deve dar 0; `rg -nF 'text-[hsl(var(--severity-critical))]' src -g '!**/__tests__/**'` deve dar 0 (hoje 8); `rg -n "replace\('text-'" src` deve dar 0 (hoje 1); no resultado da IA sobre o vídeo, a bolinha de cada detecção continua colorida e o texto fica branco no tema claro e no escuro.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E010
- Status: [ ]

### E040 — Clarear o texto dos selos vermelhos

- Onda: 2 Fundação
- Tipo: Correção
- Problema: Texto text-destructive sobre bg-destructive/5 a /30 cai para 3,18 a 3,70:1; o selo "CSP anomalias" do topo aparece em 65 medições.
- Usuário percebe: O aviso vermelho do cabeçalho e os selos "Alto"/"Crítico" ficam apagados, vermelho no vermelho.
- Evidência: src/components/admin/CspAnomalyBadge.tsx:68, src/components/behavior/BehaviorResultCard.tsx:34, src/components/behavior/BehaviorResultCard.tsx:35, src/pages/AttestationConferencePage.tsx:61, src/components/AnalysisHistoryPanel.tsx:48, src/components/RuleTemplateSelector.tsx:77, src/components/alarms/ArmedNowBadge.tsx:36 (70 linhas em 57 arquivos)
- Mudança: Usar `<Badge variant="destructive">` (badge.tsx:15 já aplica bg-destructive/15 text-destructive-soft) ou, fora de selo, trocar text-destructive → text-destructive-soft em tudo que tem fundo bg-destructive/NN na mesma classe, incluindo o quadradinho de ícone dos cartões de número.
- Arquivos: src/components, src/pages, src/lib/vision/warmup.ts
- Aceite: `rg -nP 'bg-destructive/\d+[^"\x27]*text-destructive(?![-\w])|text-destructive(?![-\w])[^"\x27]*bg-destructive/\d' src -g '*.ts*'` deve dar 0
- Impacto: A · Esforço: P · Risco: B
- Depende de: E039
- Status: [ ]

### E041 — Criar os tons de texto para verde, âmbar e severidades

- Onda: 2 Fundação
- Tipo: Correção
- Problema: No tema claro o verde tem 2,89:1 e o âmbar 2,14:1 sobre branco (207 e 197 usos); severidade alta 3,68:1 e média 2,69:1. Só o vermelho tem versão para texto.
- Usuário percebe: No modo claro, "Online", percentuais, avisos e os números "Alto" e "Médio" voltam a ser lidos.
- Evidência: src/index.css:106, src/index.css:122, src/index.css:109, src/index.css:123, src/components/ui/badge.tsx:17, src/components/alerts/AlertSeveritySummary.tsx:29, src/components/ui/badge.tsx:19, src/components/alerts/AlertSeveritySummary.tsx:39, src/components/alerts/AlertItem.tsx:39, src/components/alerts/AlertItem.tsx:40 e mais 2 pontos (404 usos de verde e âmbar (207 e 197); 15 de severidade alta, média e baixa, mais 13 com a cor escrita por extenso) · NÃO VERIFICADO VISUALMENTE
- Mudança: Criar --success-soft, --warning-soft, --severity-high-soft, --severity-medium-soft e --severity-low-soft em src/index.css e em tailwind.config.ts. No :root, cada um = var() da cor base. No .light: success 142 71% 27%, warning 38 92% 30%, high 20 70% 38%, medium 42 75% 30%, low 217 55% 45%. No .theme-industrial: low 217 60% 62%. No .light.colorblind: success 200 100% 31%, warning 45 100% 25%, high 25 100% 33%, medium 45 100% 25%, low 205 100% 34%. São os valores da tabela B2 do PADRAO-ALVO. Em texto: text-success → text-success-soft, text-warning → text-warning-soft, text-severity-(high|medium|low) e a forma por extenso `text-[hsl(var(--severity-…))]` → a versão -soft, inclusive nas variantes success e warning de src/components/ui/badge.tsx; ícone isolado pode manter o tom atual. Exceção: em src/components/AnalysisResultsOverlay.tsx, que fica sobre fundo preto em todos os temas (E010), os números em text-success e text-warning (linhas 166, 170, 181, 183, 223 e 225) → text-white; os ícones mantêm a cor atual.
- Arquivos: src/index.css, tailwind.config.ts, src/components, src/pages
- Aceite: Contraste dos 5 tons ≥ 4,5:1 sobre card, background, muted e sobre a própria cor a 10%, nos 6 temas, e também a 15% no claro; no claro com modo daltônico ligado, ≥ 4,5:1 sobre card; `rg -nP 'text-(xs|sm|base|lg|xl|2xl|3xl)[^"]*text-(success|warning)(?!-)' src -g '*.tsx'` deve dar 0; `rg -nUP '<(p|td|li|h\d|span|Badge)\b[^>]*text-(success|warning)(?![-\w])' src -g '*.tsx'` deve dar 0 (hoje mais de 100); `rg -nP 'text-(success|warning)(?![-\w])' src/components/ui/badge.tsx` deve dar 0 (hoje 2); `rg -nP 'text-severity-(high|medium|low)(?![-\w])' src -g '!**/__tests__/**'` deve dar 0 (hoje 15); `rg -nP 'text-\[hsl\(var\(--severity-(high|medium|low)\)\)\]' src -g '!**/__tests__/**'` deve dar 0; no resultado da IA sobre o vídeo, os números aparecem em branco no tema claro e no escuro.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E010, E039
- Status: [ ]

### E042 — Acertar a letra do selo de estado do player em cada cor de fundo

- Onda: 2 Fundação
- Tipo: Correção
- Problema: VideoStatusBadge fixa text-foreground sobre bg-warning (1,81:1), bg-success (1,95), bg-primary (2,68) e bg-muted-foreground (2,71).
- Usuário percebe: "Ao Vivo", "Conectando..." e "Desconectado" ficam lavados em cima do vídeo.
- Evidência: src/components/video-player/VideoStatusBadge.tsx:10, src/components/video-player/VideoStatusBadge.tsx:11, src/components/video-player/VideoStatusBadge.tsx:13, src/components/video-player/VideoStatusBadge.tsx:25 (8 ocorrências)
- Mudança: Trocar o text-foreground fixo por um par por estado: tocando → bg-success text-success-foreground; conectando, carregando e reconectando → bg-warning text-warning-foreground; conectado → bg-primary text-primary-foreground; erro → bg-destructive text-destructive-foreground; pausado e desconectado → bg-muted text-foreground.
- Arquivos: src/components/video-player/VideoStatusBadge.tsx
- Aceite: No VideoStatusBadge, o contraste entre letra e fundo dos 8 estados é ≥ 4,5:1 nos temas escuro e claro; axe color-contrast = 0 no selo em /cameras.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E038
- Status: [ ]

### E043 — Tirar a opacidade do texto secundário

- Onda: 2 Fundação
- Tipo: Correção
- Problema: 58 usos de text-muted-foreground/NN; em texto, /30 dá 1,61:1, /50 2,34, /60 2,81, /70 3,37 e /80 4,0 sobre o card escuro (mínimo 4,5).
- Usuário percebe: "Sem stream", horários de riscos, dicas e instruções ficam quase da cor do fundo.
- Evidência: src/components/cameras/CameraPlaceholder.tsx:86, src/components/scanner/detected-risks/RiskRow.tsx:27, src/components/scanner/detected-risks/RiskRow.tsx:42, src/components/VideoStreamPlayer.tsx:384, src/pages/FaceRecognitionPage.tsx:277, src/pages/NotFound.tsx:72, src/pages/NotFound.tsx:113, src/pages/AlertsTimelinePage.tsx:276, src/pages/EvaluationPage.tsx:369, src/pages/NvrDetailPage.tsx:1107 (58 ocorrências, parte em ícone)
- Mudança: Texto: text-muted-foreground/NN → text-muted-foreground. Opacidade só em ícone decorativo e na marca-d'água de EvidenceSharePage.tsx:165.
- Arquivos: src/components, src/pages
- Aceite: `rg -nUP '<(motion\.)?(p|span|div|h\d|td|li)\b[^>]*text-muted-foreground/\d' src -g '*.tsx' -g '!EvidenceSharePage.tsx'` deve dar 0
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E044 — Usar uma cor só para cada severidade em todas as telas

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: São 15 mapas locais de cor, embora exista severityConfig em alerts/AlertTypes.ts:40. "Média" é âmbar em 10, azul em 3 e sem cor em 2; "Alta" é vermelha em 5 e âmbar em 10. O gráfico de tendência do Dashboard também usa cores próprias.
- Usuário percebe: O operador vê o mesmo alerta âmbar numa tela, azul em outra e vermelho na seguinte; a cor deixa de significar gravidade.
- Evidência: src/components/alerts/AlertTypes.ts:40, src/components/AlertTrendsChart.tsx:49, src/components/video-player/VideoDetectionOverlay.tsx:5, src/components/alerts-timeline/AlertReplayPlayer.tsx:33, src/components/RuleExecutionHistory.tsx:101, src/components/AlertCard.tsx:113, src/components/AlertCard.tsx:119, src/pages/EventAlertsDashboardPage.tsx:54, src/pages/EventAlertsDashboardPage.tsx:55, src/pages/AlertsTimelinePage.tsx:55 e mais 5 pontos (15 mapas locais em 15 arquivos)
- Mudança: Fonte única: usar severityConfig, que src/components/alerts/AlertTypes.ts já exporta, nos 15 mapas locais: color para fundo cheio, textColor para texto (na versão -soft), bgLight para fundo suave, borderColor para borda suave e label para o rótulo. Acrescentar nele dois campos escritos por extenso: borderStrong (border-severity-critical, border-severity-high, border-severity-medium, border-severity-low) e ring (ring-severity-critical, ring-severity-high, ring-severity-medium, ring-severity-low). AlertsTimelinePage e AlertReplayPlayer usam ring; VideoDetectionOverlay usa borderStrong com bgLight. Nos gráficos (AlertTrendsChart e a pizza de WeeklyReportPage), usar hsl(var(--severity-critical)), hsl(var(--severity-high)), hsl(var(--severity-medium)) e hsl(var(--severity-low)); as cores por tipo de alerta ficam como estão. Em NightSuspiciousEventsPage, trocar a função de cor pelo severityConfig. Em RuleExecutionHistory, trocar as 4 condições por severityConfig e mostrar o label em vez da palavra em inglês. Em AnalysisResultsOverlay, que fica sobre fundo preto em todos os temas, a bolinha usa color, a borda usa borderStrong, e o texto e o triângulo ficam em text-white. Em src/components/notification-settings/types.ts, o nível Alta, hoje pintado com a cor da Média (linha 24), usa a cor de Alta. Sempre cor + rótulo.
- Arquivos: src/components/alerts/AlertTypes.ts, src/components/AlertCard.tsx, src/components/AlertTrendsChart.tsx, src/components/RuleExecutionHistory.tsx, src/components/video-player/VideoDetectionOverlay.tsx, src/components/alerts-timeline/AlertReplayPlayer.tsx, src/pages/EventAlertsDashboardPage.tsx, src/pages/AlertsTimelinePage.tsx, src/components/widgets/AlertsListWidget.tsx, src/components/behavior/BehaviorResultCard.tsx, src/components/RuleTemplateSelector.tsx, src/components/AnalysisHistoryPanel.tsx, src/components/AnalysisResultsOverlay.tsx, src/pages/NightSuspiciousEventsPage.tsx, src/pages/IncidentNotificationsPage.tsx, src/pages/WeeklyReportPage.tsx, src/components/notification-settings/types.ts
- Aceite: `rg -nP "\b(low|medium|high|critical)'?:\s*.*(warning|destructive|primary|success)" src/components/{AlertCard,RuleTemplateSelector,AnalysisHistoryPanel,AnalysisResultsOverlay}.tsx src/components/widgets/AlertsListWidget.tsx src/components/behavior/BehaviorResultCard.tsx src/pages/{EventAlertsDashboardPage,AlertsTimelinePage,IncidentNotificationsPage,WeeklyReportPage}.tsx` deve dar 0; `rg -nP "\b(critical|high|medium|low): 'hsl\((\d|var\(--destructive)" src/components/AlertTrendsChart.tsx` deve dar 0 (hoje 4); `rg -nP "\b(low|medium|high|critical): '(border|ring)-(primary|warning|destructive)" src/components/video-player/VideoDetectionOverlay.tsx src/components/alerts-timeline/AlertReplayPlayer.tsx` deve dar 0 (hoje 8); `rg -n "execution.rule.severity === '" src/components/RuleExecutionHistory.tsx` deve dar 0 (hoje 4); `rg -n 'bg-(warning|primary/20|destructive) text' src/pages/NightSuspiciousEventsPage.tsx` deve dar 0; `rg -n "dot: 'bg-(destructive|warning|primary)" src/pages/AlertsTimelinePage.tsx` deve dar 0; um alerta de severidade alta tem a mesma cor em /alerts, na linha do tempo e no gráfico de tendência do Dashboard.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E010, E039, E041
- Status: [ ]

### E045 — Dar nome às camadas e resolver as que brigam com a janela aberta

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Mais de 10 valores (9 a 9999) sem significado: o cabeçalho fixo da página Streams, o carregando local, a navegação inferior e o balão de feedback usam z-50, o mesmo do modal, enquanto o cabeçalho do app é z-30.
- Usuário percebe: A ordem de quem fica por cima depende da ordem de montagem: um painel de feedback aberto e um modal disputam a mesma camada.
- Evidência: src/pages/StreamSettingsPage.tsx:151, src/components/Header.tsx:38, src/components/BottomNavigation.tsx:135, src/components/FeedbackWidget.tsx:86, src/components/ui/LoadingState.tsx:295, src/pages/CamerasPage.tsx:274, src/components/ui/NavigationProgress.tsx:30, src/components/ui/toast.tsx:17 (38 usos de z-50 e 9 de `z-[N]`, 5 deles só em ferramentas de depuração) · NÃO VERIFICADO VISUALMENTE
- Mudança: Criar no tema: z-base 10, z-sticky 20, z-header 30, z-overlay 40, z-modal 50, z-toast 100. LoadingState → z-base; indicador de puxar para atualizar de Câmeras → z-sticky; barra do menu inferior e painel de feedback aberto → z-overlay, que já fica atrás das janelas; gaveta do menu inferior → z-modal, com o fundo dela em z-overlay; canal em tela cheia do NVR → z-modal; toast, Notifications, NavigationProgress e o atalho "pular para o conteúdo" do MainLayout → z-toast. Não mudar a ordem de montagem: a barra vem depois do fundo da gaveta em BottomNavigation.tsx, e o feedback vem depois do botão de pânico em App.tsx. Ferramentas de debug e dev ficam como estão.
- Arquivos: tailwind.config.ts, src/index.css, src/pages/StreamSettingsPage.tsx, src/pages/CamerasPage.tsx, src/pages/NvrDetailPage.tsx, src/components/ui/LoadingState.tsx, src/components/FeedbackWidget.tsx, src/components/BottomNavigation.tsx, src/components/ui/toast.tsx, src/components/ui/Notifications.tsx, src/components/ui/NavigationProgress.tsx, src/components/layout/MainLayout.tsx
- Aceite: `rg -n 'z-\[' src -g '*.tsx' -g '!**/{debug,dev}/**'` deve dar 0; `rg -n '\bz-50\b' src/pages` deve dar 0; com um modal aberto, o painel de feedback, a barra inferior e o cabeçalho ficam atrás do fundo escuro; em 375 px, com a gaveta do menu inferior aberta, a gaveta é tocável, a barra continua nítida e tocar em outra categoria troca o conteúdo da gaveta; em 375 e em 1366 px, o painel de feedback aberto fica por cima do botão de pânico.
- Impacto: M · Esforço: M · Risco: M
- Depende de: E033
- Status: [ ]

### E046 — Corrigir os contrastes que faltam nos temas Midnight, Industrial e Alto Contraste

- Onda: 2 Fundação
- Tipo: Correção
- Problema: No Midnight, branco sobre o botão azul dá 3,36:1 e o texto secundário 4,13:1; no Industrial o secundário dá 3,82:1; no Alto Contraste, a letra do botão destrutivo dá 3,64:1.
- Usuário percebe: "Salvar", "Excluir" e as legendas ficam legíveis nos três temas.
- Evidência: src/index.css:201, src/index.css:301, src/index.css:245, src/index.css:205, src/index.css:247 (4 pares em 3 temas) · NÃO VERIFICADO VISUALMENTE
- Mudança: Midnight: --primary-foreground 0 0% 100% → 228 25% 8% (5,59:1) e --muted-foreground 210 20% 52% → 210 20% 55% (4,58:1). Industrial: --muted-foreground 30 5% 50% → 30 5% 55% (4,52:1). Alto Contraste: --destructive-foreground 0 0% 100% → 228 25% 8% (5,17:1).
- Arquivos: src/index.css
- Aceite: --primary-foreground sobre --primary no Midnight e --destructive-foreground sobre --destructive no Alto Contraste ≥ 4,5:1; --muted-foreground sobre card, background e muted ≥ 4,5:1 no Midnight e no Industrial.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

## Onda 3 — Fontes e proporções globais

11 etapas. Título, letra mínima de 12 px, margem, raio, ícone e movimento iguais em todo lugar.

### E047 — Criar o cabeçalho de página único e usar nele o título padrão

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: 51 h1 repetem text-2xl font-bold à mão, 11 com tracking-tight e o resto sem, e o ícone do título varia entre 20, 24, 28 e 32 px.
- Usuário percebe: Pequenas diferenças de espaçamento entre letras e de ícone de uma tela para outra.
- Evidência: src/pages/AcessoNegado.tsx:50, src/pages/AlarmSchemesPage.tsx:113, src/pages/AlertsPage.tsx:255, src/pages/AlertsTimelinePage.tsx:138, src/pages/AnalyticsPage.tsx:443, src/pages/ApiDocsPage.tsx:58, src/pages/AttestationConferencePage.tsx:197, src/pages/Auth.tsx:254, src/pages/AutomationRulesPage.tsx:27, src/pages/BehaviorDetectionPage.tsx:54 e mais 2 pontos (51 h1)
- Mudança: Criar PageHeader em src/components/layout/PageHeader.tsx (título, descrição de uma linha, ações à direita com flex-wrap, até 72 px de altura em 1366) e trocar por ele os cabeçalhos: text-2xl font-bold → text-page-title, ícone h-6 w-6. Em Auth, ResetPassword, AcessoNegado e EvidenceShare, que não têm menu, trocar só a classe do h1. O Dashboard e os títulos com outro tamanho ou peso ficam para a etapa seguinte (E048).
- Arquivos: src/components/layout/PageHeader.tsx, src/pages, src/components/ReportsPanel.tsx, src/components/ALPRDashboard.tsx
- Aceite: `rg -nP '<h1(?![^>]*(semibold|sm:text-2xl))[^>]*text-2xl' src/pages src/components/ReportsPanel.tsx src/components/ALPRDashboard.tsx` deve dar 0; em /alerts, /people e /security o h1 mede 24/32 px, peso 700
- Impacto: M · Esforço: G · Risco: B
- Depende de: E035
- Status: [ ]

### E048 — Pôr todos os títulos de página em 24 px, peso 700

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: 9 telas têm título de 30 px, 2 de 20 px (e o Dashboard cai para 20 no celular), e 9 usam peso 600 em vez de 700; o resto usa 24 px em 700.
- Usuário percebe: O título para de crescer e encolher quando a pessoa troca de tela.
- Evidência: src/pages/WeeklyReportPage.tsx:318, src/pages/FaceRecognitionPage.tsx:135, src/pages/NightSuspiciousEventsPage.tsx:172, src/pages/NvrsPage.tsx:52, src/pages/StreamSettingsPage.tsx:160, src/pages/SyncPlaybackPage.tsx:134, src/pages/NvrDetailPage.tsx:699, src/pages/DashboardV2.tsx:188, src/pages/NvrDownloadsPage.tsx:359, src/pages/IncidentNotificationsPage.tsx:226 e mais 12 pontos (22 h1: 9 com 30 px, 4 com 20 px, 9 com peso 600)
- Mudança: text-3xl font-bold, text-xl font-semibold, text-xl sm:text-2xl e text-2xl font-semibold → text-page-title (24/32, 700); descrição sem tamanho → text-sm text-muted-foreground.
- Arquivos: src/pages/WeeklyReportPage.tsx, src/pages/NvrsPage.tsx, src/pages/NvrDetailPage.tsx, src/pages/IncidentNotificationsPage.tsx, src/pages/BandwidthMonitorPage.tsx, src/pages/CspReportsDashboardPage.tsx, src/pages/MonitoringCentersPage.tsx, src/pages/HelpPage.tsx, src/pages/ApiUsageDashboardPage.tsx, src/pages/FaceRecognitionPage.tsx, src/pages/StreamSettingsPage.tsx, src/pages/DashboardV2.tsx, src/pages/NightSuspiciousEventsPage.tsx, src/pages/SyncPlaybackPage.tsx, src/pages/NvrDownloadsPage.tsx, src/pages/NvrDownloadHistoryPage.tsx, src/pages/SchedulesPage.tsx, src/pages/TimelapsePage.tsx, src/pages/MotionMasksPage.tsx, src/pages/AdminFeedbackPage.tsx, src/pages/LoadingStatesChecklistPage.tsx
- Aceite: `rg -n '<h1[^>]*(text-3xl|text-xl|font-semibold)' src/pages -g '!**/dev/**' -g '!DetachedMonitorPage.tsx'` deve dar 0; em 375 e 1366 px o h1 do Dashboard mede 24/32 px, peso 700
- Impacto: A · Esforço: P · Risco: B
- Depende de: E035
- Status: [ ]

### E049 — Separar número de indicador de título de cartão

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: 6 números usam CardTitle (vira h3) com text-3xl forçado, em 3 telas: são indicadores marcados como título de seção e furam a regra de tamanho único do título de cartão.
- Usuário percebe: O leitor de tela deixa de anunciar "0" como título de seção, e o número grande fica igual nas três telas.
- Evidência: src/pages/NvrDetailPage.tsx:746, src/pages/NvrDetailPage.tsx:754, src/pages/NvrDetailPage.tsx:760, src/pages/UserManagementPage.tsx:177, src/pages/UserManagementPage.tsx:187, src/components/coverage/CoverageStatsCards.tsx:38 (6 números em 3 arquivos)
- Mudança: `<CardTitle className="text-3xl …">` → `<p className="text-stat …">`, mantendo a cor de estado que já existe; rótulo em CardDescription → text-label text-muted-foreground.
- Arquivos: src/pages/NvrDetailPage.tsx, src/pages/UserManagementPage.tsx, src/components/coverage/CoverageStatsCards.tsx
- Aceite: `rg -nU '<CardTitle[^>]*text-3xl' src` deve dar 0; em /users e no detalhe do NVR os números medem 30/36 px com tabular-nums
- Impacto: M · Esforço: P · Risco: B
- Depende de: E035
- Status: [ ]

### E050 — Deixar só o layout mandar na margem e na largura da página

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: O layout já aplica margem de 16 ou 24 px, mas 22 páginas somam outra, 8 põem um contêiner dentro do contêiner (32 px perdidos de cada lado) e há 5 larguras máximas diferentes.
- Usuário percebe: Título e conteúdo param de pular de lugar entre telas, e as listas usam a largura do monitor.
- Evidência: src/components/layout/MainLayout.tsx:10, src/pages/RecordingsPage.tsx:361, src/pages/GoalsAlertsPage.tsx:137, src/components/layout/MainLayout.tsx:73, src/pages/RecordingsPage.tsx:431, src/pages/BehaviorDetectionPage.tsx:44, src/pages/NvrsPage.tsx:44, src/pages/LicensePlatePage.tsx:54, src/pages/CollaboratorFlowMapPage.tsx:97, src/pages/NvrDetailPage.tsx:670 e mais 37 pontos (22 páginas com margem repetida, 17 contêineres internos em 8 telas, 8 larguras avulsas)
- Mudança: Margem: tirar container mx-auto, `p-*`, `px-*` e `py-*` do className do PageContent. Contêiner interno: tirar container, mx-auto e padding das div que repetem a margem do layout. Em StreamSettings, tirar também space-y-0 do PageContent, para o cabeçalho ficar a 24 px dos cartões. Em Recordings, LicensePlate, Analytics, People e zones/ZonesHeader, tirar da faixa do cabeçalho as classes border-b border-border/40 bg-card/80 backdrop-blur-sm, como a E033 já fez em Heatmap e PPE, para o texto não encostar na borda de um fundo sem respiro. Largura: GoalsAlerts, BehaviorDetection, ProductivityDashboard, CollaboratorFlowMap e JourneyReports, maxWidth="xl" → sem limite; LoadingStatesChecklist, max-w-7xl mx-auto → sem limite; Help, maxWidth="lg" → maxWidth="md"; NotificationSettings, max-w-4xl mx-auto → maxWidth="md" no PageContent.
- Arquivos: src/pages/NvrsPage.tsx, src/pages/NvrDetailPage.tsx, src/pages/WeeklyReportPage.tsx, src/pages/OperationsPage.tsx, src/pages/FaceSearchPage.tsx, src/pages/SitePlanPage.tsx, src/pages/SchedulesPage.tsx, src/pages/MonitoringCentersPage.tsx, src/pages/CspReportsDashboardPage.tsx, src/pages/MotionMasksPage.tsx, src/pages/CollabNetworkPage.tsx, src/pages/MaintenanceConsolePage.tsx, src/pages/TimelapsePage.tsx, src/pages/AttestationConferencePage.tsx, src/pages/IncidentNotificationsPage.tsx, src/pages/LocalAgentsPage.tsx, src/pages/AlarmSchemesPage.tsx, src/pages/EvidenceExportsPage.tsx, src/pages/BandwidthMonitorPage.tsx, src/pages/ApiUsageDashboardPage.tsx, src/pages/OutOfAreaEventsPage.tsx, src/pages/NightSuspiciousEventsPage.tsx, src/pages/AnalyticsPage.tsx, src/pages/HeatmapPage.tsx, src/pages/LicensePlatePage.tsx, src/pages/PPEPage.tsx, src/pages/PeoplePage.tsx, src/pages/RecordingsPage.tsx, src/pages/StreamSettingsPage.tsx, src/pages/ZonesPage.tsx, src/pages/zones/ZonesHeader.tsx, src/pages/GoalsAlertsPage.tsx, src/pages/BehaviorDetectionPage.tsx, src/pages/CollaboratorFlowMapPage.tsx, src/pages/JourneyReportsPage.tsx, src/pages/ProductivityDashboardPage.tsx, src/pages/HelpPage.tsx, src/pages/NotificationSettingsPage.tsx, src/pages/LoadingStatesChecklistPage.tsx
- Aceite: `rg -nP '<PageContent[^>]*className="[^"]*(container|\bp[xy]?-\d)' src/pages` deve dar 0; `rg -n 'className="container' src/pages -g '!PricingPage.tsx'` deve dar 0; `rg -n 'maxWidth="(xl|lg|2xl|sm)"' src/pages` deve dar 0; `rg -n 'max-w-4xl' src/pages/NotificationSettingsPage.tsx` deve dar 0; `rg -n 'max-w-7xl' src/pages/LoadingStatesChecklistPage.tsx` deve dar 0 (hoje 1); `rg -n 'border-b border-border/40 bg-card/80' src/pages/{RecordingsPage,LicensePlatePage,AnalyticsPage,PeoplePage}.tsx src/pages/zones/ZonesHeader.tsx` deve dar 0 (hoje 5); `rg -n 'space-y-0' src/pages/StreamSettingsPage.tsx` deve dar 0 (hoje 1); na tela Configuração de Streams, a distância entre o cabeçalho e os cartões é de 24 px.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E033, E047
- Status: [ ]

### E051 — Subir para 12 px os textos do vídeo, do cadastro e do controle da câmera

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: 152 textos de 9 a 11 px no controle PTZ, no cadastro, no diagnóstico de conexão e escritos sobre a própria imagem.
- Usuário percebe: Limites, motivos de falha e rótulos sobre o vídeo ficam legíveis enquanto a câmera se move.
- Evidência: src/components/ptz/PtzCalibrationPanel.tsx:1027, src/components/AnalysisResultsOverlay.tsx:84, src/components/cameras/AddCameraDialog.tsx:1147, src/components/cameras/RtspVariantBenchmarkCard.tsx:77, src/components/ptz/PtzMultiAxisPreflightDialog.tsx:617, src/components/ptz/PtzLiveStatusPanel.tsx:134, src/components/ptz/PtzSetupWizard.tsx:422, src/components/ZoneOverlay.tsx:42, src/components/cameras/AddCameraDialog.tsx:1159, src/components/cameras/CameraTestHistoryCard.tsx:167 e mais 38 pontos (152 usos em 27 arquivos (PTZ 86, sobre o vídeo 24, diagnóstico 27, cadastro 15)) · NÃO VERIFICADO VISUALMENTE
- Mudança: 9, 10 e 11 px → text-caption (12/16); valores que mudam com tabular-nums; texto sobre o vídeo com fundo bg-background/80 e text-foreground sem opacidade; selo → text-caption.
- Arquivos: src/components/ptz/PtzCalibrationPanel.tsx, src/components/ptz/PtzSetupWizard.tsx, src/components/ptz/PtzCalibratedPresetsPanel.tsx, src/components/ptz/PtzPresetImportPanel.tsx, src/components/ptz/PtzAxisRangeVisualizer.tsx, src/components/AnalysisResultsOverlay.tsx, src/components/ZoneOverlay.tsx, src/components/FaceRecognitionOverlay.tsx, src/components/LiveFaceRecognition.tsx, src/components/alerts-timeline/AlertReplayPlayer.tsx, src/components/events/AnnotatedSnapshot.tsx, src/components/cameras/AddCameraDialog.tsx, src/components/cameras/RtspVariantBenchmarkCard.tsx, src/components/cameras/CameraTestHistoryCard.tsx, src/components/cameras/FirmwareAutodetectCard.tsx, src/components/cameras/RtspValidationPanel.tsx, src/components/cameras/PrivateHostBlockedWizard.tsx, src/components/cameras/LivePreviewPlayer.tsx, src/components/cameras/FirstCameraEmptyState.tsx, src/components/ptz/PtzMultiAxisPreflightDialog.tsx, src/components/ptz/PtzLimitPreflightDialog.tsx, src/components/ptz/PtzPreflightHistory.tsx, src/components/ptz/PtzLiveStatusPanel.tsx, src/components/ptz/PtzControlPanel.tsx, src/components/ptz/QuickPtzBar.tsx, src/components/ptz/RelayHealthWatchdog.tsx, src/components/ptz/RelayAgentSelector.tsx
- Aceite: `rg -n 'text-\[(8|9|10|11)px\]|text-\[0\.(65|7)rem\]' src/components/{ptz,cameras,events,alerts-timeline} src/components/{AnalysisResultsOverlay,ZoneOverlay,FaceRecognitionOverlay,LiveFaceRecognition}.tsx -g '!{CameraCard,CameraPlaceholder,CameraDetailView}.tsx'` deve dar 0
- Impacto: A · Esforço: M · Risco: B
- Depende de: E035
- Status: [ ]

### E052 — Subir para 12 px os textos das telas de trabalho e dos gráficos

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: 117 textos de 8 a 11 px em metas, listas de observação, downloads, avaliação, fluxo, comportamento, blocos do Dashboard e linha do tempo, mais 32 eixos de gráfico com 9 a 11 px. Sozinhos geram centenas de textos miúdos por tela (180 em Metas, 165 em Avaliação, 153 em Downloads).
- Usuário percebe: Nome da meta, motivo da falha, canal, hora e eixo do gráfico deixam de exigir lupa.
- Evidência: src/pages/GoalsAlertsPage.tsx:199, src/components/nvr-downloads/NvrDownloadJobRow.tsx:180, src/components/widgets/CamerasGridWidget.tsx:62, src/pages/EvaluationPage.tsx:333, src/pages/CollaboratorFlowMapPage.tsx:137, src/components/face-recognition/FaceWatchlistPanel.tsx:160, src/pages/BehaviorDetectionPage.tsx:110, src/pages/AlertsTimelinePage.tsx:270, src/components/analytics/SimpleBarChart.tsx:37, src/components/ui/Notifications.tsx:145 e mais 18 pontos (117 usos + 32 de 42 fontSize de gráfico)
- Mudança: 8 a 11 px → text-caption (12/16); fontSize 9/10/11 e '11px' → 12, nos eixos pela constante única `CHART_TICK` = `{` fontSize: 12, fill: "hsl(var(--muted-foreground))" `}` em src/components/analytics/analyticsConstants.ts; mapa por hora mostra a hora de 3 em 3; contador sobre ícone em círculo de no mínimo 18 px; o que não couber em bloco pequeno vai para title.
- Arquivos: src/pages/GoalsAlertsPage.tsx, src/pages/goals-alerts/CollaboratorKPICard.tsx, src/pages/goals-alerts/GoalsSettingsPanel.tsx, src/components/nvr-downloads/NvrDownloadJobRow.tsx, src/pages/NvrDownloadsPage.tsx, src/pages/NvrDownloadHistoryPage.tsx, src/components/widgets/CamerasGridWidget.tsx, src/components/widgets/SystemHealthWidget.tsx, src/components/widgets/AlertsListWidget.tsx, src/components/widgets/StatsWidget.tsx, src/components/widgets/PeopleCountWidget.tsx, src/components/widgets/ActivityFeedWidget.tsx, src/components/widgets/QuickActionsWidget.tsx, src/components/widgets/WidgetCatalog.tsx, src/components/dashboard/WidgetLayoutConfig.tsx, src/pages/EvaluationPage.tsx, src/pages/evaluation/KpiCard.tsx, src/pages/evaluation/ThresholdCard.tsx, src/pages/CollaboratorFlowMapPage.tsx, src/pages/JourneyReportsPage.tsx, src/components/journey/JourneyTable.tsx, src/pages/ProductivityDashboardPage.tsx, src/pages/BehaviorDetectionPage.tsx, src/components/behavior/BehaviorResultCard.tsx, src/pages/FaceRecognitionPage.tsx, src/pages/AlertsTimelinePage.tsx, src/components/recordings/RecordingsTimeline.tsx, src/pages/EventAlertsDashboardPage.tsx, src/components/emap/PlanSwitcher.tsx, src/components/emap/ShiftHandoffCard.tsx, src/components/favorite-views/DetachedMonitorsBar.tsx, src/components/favorite-views/FavoriteViewsBar.tsx, src/components/schedules/ScheduleForm.tsx, src/components/people/PersonFormDialog.tsx, src/components/analytics/SimpleBarChart.tsx, src/components/analytics/HourlyHeatmap.tsx, src/components/analytics/AnalyticsComparison.tsx, src/pages/AnalyticsPage.tsx, src/components/AlertTrendsChart.tsx, src/components/AlertsByCameraChart.tsx e mais 11
- Aceite: `rg -n 'text-\[(8|9|10|11)px\]|text-\[0\.(65|7)rem\]' src/pages src/components/{face-recognition,widgets,dashboard,nvr-downloads,journey,behavior,recordings,emap,favorite-views,schedules,people,analytics,zones} src/components/{OfflineIndicator,StatusIndicator}.tsx src/components/ui/Notifications.tsx -g '!**/dev/**' -g '!{NotFound,NvrDetailPage,CLSReportPage,KPICard,CameraStreamCard,StreamCameraCard}.tsx'` deve dar 0; `rg -nP 'fontSize\W{1,4}(9|10|11)(px)?\b' src -g '!ptzPreflightPdf.ts' -g '!**/__tests__/**'` deve dar 0
- Impacto: A · Esforço: M · Risco: B
- Depende de: E035
- Status: [ ]

### E053 — Subir para 12 px os textos de administração, senha e ferramentas internas

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: 85 textos de 9 a 11 px nos cartões de administração, nas regras de senha, nas teclas de atalho, no histórico de análises e nas ferramentas da equipe técnica.
- Usuário percebe: Gravidade, data, teclas de atalho e a regra de senha que faltou ficam legíveis sem aproximar o rosto da tela.
- Evidência: src/components/admin/CronWatchdogEscalationCard.tsx:168, src/components/ui/PasswordStrength.tsx:70, src/components/SearchInput.tsx:144, src/components/AnalysisHistoryPanel.tsx:92, src/components/vision/VisionMetricsAuditCard.tsx:97, src/pages/CLSReportPage.tsx:90, src/components/admin/LegalHoldManagerCard.tsx:195, src/components/layout/SectionErrorBoundary.tsx:95, src/components/ui/SearchInput.tsx:184, src/components/analysis-history/AnalysisHistoryFilters.tsx:46 e mais 34 pontos (85 usos em 34 arquivos) · NÃO VERIFICADO VISUALMENTE
- Mudança: 9 a 11 px, 0.65rem e 0.7rem → text-caption (12/16); teclas `<kbd>` escritas à mão → um componente Kbd novo em src/components/ui/kbd.tsx com text-caption font-mono, nos arquivos NotFound, SearchInput, ui/SearchInput, GlobalSearch, QuickSearchDialog, ShortcutsHelpDialog e ptz/PtzControlPanel (a tecla do menu lateral, em SearchTrigger, fica com a E073); selo → text-caption.
- Arquivos: src/components/ui/kbd.tsx (novo), src/components/ShortcutsHelpDialog.tsx, src/components/ptz/PtzControlPanel.tsx, src/components/admin/CronWatchdogEscalationCard.tsx, src/components/admin/LegalHoldManagerCard.tsx, src/components/admin/StorageTierCostsCard.tsx, src/components/admin/StorageTieringSloCard.tsx, src/components/admin/GlacierStuckAlertsCard.tsx, src/components/admin/GlacierRestoreMonitorCard.tsx, src/components/admin/CronJobRunsCard.tsx, src/components/admin/SeqScanHotspotsCard.tsx, src/components/admin/PreviewTelemetryCard.tsx, src/components/admin/EdgeErrorsAuditCard.tsx, src/components/admin/BgWriterStatsCard.tsx, src/components/admin/ArbiterInvariantsCard.tsx, src/components/maintenance/MaintenanceAlertsCard.tsx, src/components/maintenance/DeviceSilenceCard.tsx, src/components/ui/PasswordStrength.tsx, src/components/layout/SectionErrorBoundary.tsx, src/components/SearchInput.tsx, src/components/ui/SearchInput.tsx, src/components/GlobalSearch.tsx, src/components/sidebar/components/QuickSearchDialog.tsx, src/pages/NotFound.tsx, src/components/AnalysisHistoryPanel.tsx, src/components/analysis-history/AnalysisHistoryFilters.tsx, src/components/vision/VisionMetricsAuditCard.tsx, src/components/vision/VisionPipelineFleetCard.tsx, src/components/local-agents/RelayReliabilityCard.tsx, src/components/local-agents/RelayCameraTestCard.tsx, src/components/testMode/DryRunReportCard.tsx, src/pages/NvrDetailPage.tsx, src/pages/CLSReportPage.tsx, src/components/dev/MobileMenuChecklist.tsx, src/components/debug/CLSBadge.tsx, src/pages/dev/LivePreviewHarnessPage.tsx, src/components/debug/CLSShiftOverlay.tsx
- Aceite: `rg -n 'text-\[(8|9|10|11)px\]|text-\[0\.(65|7)rem\]' src/components/{admin,maintenance,vision,local-agents,testMode,dev,debug,layout,analysis-history} src/components/{SearchInput,GlobalSearch,AnalysisHistoryPanel}.tsx src/components/ui/{PasswordStrength,SearchInput}.tsx src/components/sidebar/components/QuickSearchDialog.tsx src/pages/{NotFound,NvrDetailPage,CLSReportPage}.tsx src/pages/dev -g '!{CspAnomalyBadge,CronStaleBadge,OnlineUsersBadge}.tsx'` deve dar 0; `rg -n '<kbd' src -g '*.tsx' -g '!kbd.tsx' -g '!SearchTrigger.tsx'` deve dar 0 (hoje 19)
- Impacto: M · Esforço: M · Risco: B
- Depende de: E035
- Status: [ ]

### E054 — Arredondar os espaços de meio degrau para a escala

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: 342 usos fora da escala 4/8/12/16/24/32: 258 de 1.5 (6 px), 60 de 2.5 (10 px), 4 de 3.5 (14 px) e 20 de 5 (20 px).
- Usuário percebe: Distâncias de 6, 8, 10 e 12 px convivem no mesmo cartão e o ritmo parece aleatório.
- Evidência: src/components/AnalysisResultsOverlay.tsx:119, src/components/AnalysisResultsOverlay.tsx:282, src/components/ui/card.tsx:18, src/components/analytics/KPICard.tsx:71, src/pages/PeoplePage.tsx:67, src/components/sidebar/components/QuickSearchDialog.tsx:148 (342 ocorrências) · NÃO VERIFICADO VISUALMENTE
- Mudança: 1.5 → 2 (dentro de selo ou tecla de atalho, → 1); 2.5 → 3; 3.5 → 4; 5 → 6 (dentro de cartão, → 4).
- Arquivos: src/components, src/pages
- Aceite: `rg -oP '(?<![\w-])(p[xytblr]?|m[xytblr]?|gap(-[xy])?|space-[xy])-(1\.5|2\.5|3\.5|5)\b' src -g '*.tsx'` deve dar 0
- Impacto: M · Esforço: G · Risco: M
- Depende de: —
- Status: [ ]

### E055 — Usar um raio de canto só para cartões

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: São 8 raios em uso: full 269, lg 302, md 241, sem sufixo (4 px) 162, xl 66 (igual a lg, 12 px), sm 29, 2xl e 3xl 12; e mais um valor avulso de 10 px na gaveta (drawer.tsx:43).
- Usuário percebe: Caixinhas de 4 px ao lado de cartões de 12 px e painéis de 16 ou 24 px.
- Evidência: src/components/heatmap/HeatmapMatrixTab.tsx:72, src/components/AnalysisResultsOverlay.tsx:103, src/components/analytics/HourlyHeatmap.tsx:17, src/components/analytics/KPICard.tsx:71, src/components/AlertCard.tsx:179, src/pages/NotFound.tsx:37, src/pages/NotFound.tsx:43, src/pages/RecordingsPage.tsx:569, src/pages/FaceRecognitionPage.tsx:273, src/components/BottomNavigation.tsx:79 (240 ocorrências (162 sem sufixo e 78 de xl, 2xl e 3xl)) · NÃO VERIFICADO VISUALMENTE
- Mudança: rounded → rounded-sm; rounded-xl/2xl/3xl → rounded-lg; na gaveta, `rounded-t-[10px]` → rounded-t-lg. Vale igual para os de um lado só (rounded-t → rounded-t-sm, rounded-t-2xl → rounded-t-lg).
- Arquivos: src/components, src/pages
- Aceite: `rg -oP '(?<![\w-])rounded(-[tblr]{1,2})?(-(xl|2xl|3xl))?(?![\w-])' src -g '*.tsx'` deve dar 0; `rg -n 'rounded-t-\[' src -g '*.tsx'` deve dar 0
- Impacto: M · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

### E056 — Encurtar as transições para 200 ms

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: 55 usos acima de 200 ms (46 de 300, 9 de 500/700), 90 transition-all, e o `<html>` anima a cor por 300 ms.
- Usuário percebe: Cartões, barras e painéis respondem com atraso; em uso contínuo parece lentidão.
- Evidência: src/components/ui/sheet.tsx:33, src/pages/DashboardV2.tsx:573, src/components/alerts/AlertSeveritySummary.tsx:128, src/components/StatsCard.tsx:79, src/components/AlertCard.tsx:170, src/components/analytics/KPICard.tsx:71, src/index.css:353, src/index.css:355 (145 ocorrências, mais a transição do html) · NÃO VERIFICADO VISUALMENTE
- Mudança: duration-300/500/700 → duration-200 ease-out; painel lateral (sheet.tsx) → `duration-[250ms]` ao abrir e ao fechar; transition-all → a propriedade que muda: transition-colors, transition-transform, transition-shadow ou, nas barras de progresso, `transition-[width]`; remover a transição do seletor html em src/index.css:353-357 (a de html.theme-transition, usada só na troca de tema, fica).
- Arquivos: src/index.css, src/components/ui/sheet.tsx, src/components, src/pages
- Aceite: `rg -n 'duration-(300|500|700|1000)|transition-all' src -g '*.tsx'` deve dar 0; `rg -nU 'html \{\s+transition' src/index.css` deve dar 0; a barra de progresso do Dashboard ainda desliza ao mudar de valor
- Impacto: M · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

### E057 — Pôr os ícones de 10 e 14 px na escala de 12 e 16

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: 175 linhas com ícone de 14 px (3.5) e 16 com ícone de 10 px (2.5), contra os 16 px do padrão ao lado de texto.
- Usuário percebe: Ícones de 10, 12, 14 e 16 px misturados na mesma linha; os de 10 px viram um borrão.
- Evidência: src/components/testMode/TestModeBanner.tsx:31, src/components/AnalysisResultsOverlay.tsx:319, src/components/widgets/AlertsListWidget.tsx:66, src/components/widgets/PeopleCountWidget.tsx:36, src/components/ptz/RelayAgentSelector.tsx:93, src/components/ptz/RelayHealthWatchdog.tsx:61, src/components/local-agents/RelayReliabilityCard.tsx:88, src/components/dashboard/CameraStreamCard.tsx:112 (191 linhas (175 de 14 px e 16 de 10 px)) · NÃO VERIFICADO VISUALMENTE
- Mudança: Ao lado de texto de 14 px: h-3.5 w-3.5 → h-4 w-4; dentro de selo ou legenda de 12 px: h-3.5 e h-2.5 → h-3 w-3. O espaço reservado para a marca de seleção (select.tsx, dropdown-menu.tsx) e a caixa de AddCameraDialog.tsx:1800 também vão para h-4 w-4. Bolinha de cor (span ou div de 10 px) fica como está.
- Arquivos: src/components, src/pages
- Aceite: `rg -nP '(?<![\w-])([hw]|size)-3\.5\b' src -g '*.tsx'` deve dar 0; `rg -nUP '<[A-Z]\w*\b[^>]*?(?<![\w-])[hw]-2\.5\b' src -g '*.tsx' -g '!{scroll-area,radio-group}.tsx'` deve dar 0
- Impacto: M · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

## Onda 4 — Componentes base

15 etapas. Cartão, botão, campo, janela, tabela, aviso, selo e cabeçalho certos na origem.

### E058 — Fixar o título de cartão em 16 px e apagar os tamanhos avulsos

- Onda: 4 Componentes base
- Tipo: Correção
- Problema: O padrão do CardTitle é text-2xl (24 px) com entrelinha 1, e 115 títulos de cartão herdam isso; em 15 das 78 telas medidas o título do cartão fica igual ou maior que o título da página.
- Usuário percebe: O cartão grita mais que a página: em /stream-settings "Câmeras" tem 24 px sob um título de página de 20 px.
- Evidência: src/components/ui/card.tsx:27, src/pages/BandwidthMonitorPage.tsx:84, src/pages/StreamSettingsPage.tsx:176, src/pages/BandwidthMonitorPage.tsx:96, src/pages/StreamAlertThresholdsPage.tsx:140, src/pages/BandwidthMonitorPage.tsx:106, src/pages/StreamAlertThresholdsPage.tsx:170, src/components/cameras/CameraDetailView.tsx:250, src/pages/StreamAlertThresholdsPage.tsx:218, src/pages/OutOfAreaEventsPage.tsx:209 e mais 4 pontos (115 de 305 sem tamanho; 184 com tamanho próprio (122 text-base, 40 text-sm, 19 text-lg, 1 text-xl, 1 text-2xl, 1 text-xs))
- Mudança: No componente: text-2xl font-semibold leading-none tracking-tight → text-card-title (16/24, 600). Nas telas: apagar text-xs, text-sm, text-base, text-lg, text-xl e text-2xl dos CardTitle; rótulo de indicador que usa CardTitle → text-label.
- Arquivos: src/components/ui/card.tsx, src/pages, src/components
- Aceite: `rg -n 'text-2xl' src/components/ui/card.tsx` deve dar 0; `rg -nU '<CardTitle[^>]*text-(xs|sm|base|lg|xl|2xl)\b' src --glob '!**/__tests__/**'` deve dar 0
- Impacto: A · Esforço: M · Risco: M
- Depende de: E035, E049
- Status: [ ]

### E059 — Reduzir o respiro do cartão para 16 px e apagar as exceções

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: card.tsx usa p-6 em cabeçalho, corpo e rodapé; as telas corrigem à mão com 25 valores (pb-2 69 vezes, p-4 64, pb-3 50).
- Usuário percebe: Cartões vizinhos com a mesma margem e mais informação na tela do notebook.
- Evidência: src/components/ui/card.tsx:18, src/components/ui/card.tsx:44, src/components/ui/card.tsx:51, src/pages/GoalsAlertsPage.tsx:193, src/pages/GoalsAlertsPage.tsx:335, src/pages/OperationsPage.tsx:162, src/pages/FavoriteViewsPage.tsx:166, src/components/analytics/KPICard.tsx:71 (248 sobrescritas de respiro com 25 valores (pb-2 69, p-4 64, pb-3 50)) · NÃO VERIFICADO VISUALMENTE
- Mudança: card.tsx: CardHeader p-6 → p-4 com space-y-1; CardContent p-6 pt-0 → p-4 pt-0; CardFooter p-6 pt-0 → p-4 pt-0. Nas telas: apagar pb-2, pb-3 e p-4 do CardHeader; no CardContent que vem depois de CardHeader, apagar p-4; no CardContent sem CardHeader acima, p-4 ou pt-6 → pt-4, para não colar no topo. Ficam p-0 (tabela e vídeo) e o respiro vertical dos estados vazios.
- Arquivos: src/components/ui/card.tsx, src/pages, src/components
- Aceite: `rg -oUP '<Card(Header|Content|Footer)\b[^>]*?(?<![\w-])(p-4|pb-2|pb-3)(?![\w-])' src -g '*.tsx'` deve dar 0; em /goals-alerts e /schedules o conteúdo do cartão mede 16 px de respiro nos quatro lados
- Impacto: A · Esforço: M · Risco: M
- Depende de: E058
- Status: [ ]

### E060 — Dar um tamanho pequeno ao selo

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: 115 selos em 46 arquivos são encolhidos por fora, porque o componente só oferece um tamanho.
- Usuário percebe: Selos do mesmo tipo mudam de tamanho de uma lista para outra.
- Evidência: src/components/ui/badge.tsx:7, src/components/journey/JourneyTable.tsx:17, src/components/journey/JourneyTable.tsx:23, src/components/admin/CronJobRunsCard.tsx:151, src/components/behavior/BehaviorResultCard.tsx:38, src/pages/CollaboratorFlowMapPage.tsx:269 (115 selos com letra de 9 a 11 px em 46 arquivos, mais 62 que repetem text-xs à toa)
- Mudança: Criar size="sm" no Badge (text-caption px-2 py-0 font-medium). Selo com `text-[9px]`, `text-[10px]`, `text-[11px]` ou text-caption escrito à mão → size="sm", apagando também o padding avulso; selo com text-xs → apagar o text-xs, que já é o tamanho padrão.
- Arquivos: src/components/ui/badge.tsx, src/components, src/pages
- Aceite: `rg -nU '<Badge\b[^>]*?text-(\[|xs|caption)' src -g '*.tsx'` deve dar 0; Badge size="sm" medido em 12/16 px
- Impacto: A · Esforço: M · Risco: B
- Depende de: E035, E039, E041
- Status: [ ]

### E061 — Tirar o espaço em dobro entre ícone e texto dos botões

- Onda: 4 Componentes base
- Tipo: Correção
- Problema: O Button já aplica gap-2 (8 px) e 380 ícones e selos, em 166 arquivos, somam margem própria (mr-2 e afins): 16 px entre ícone e texto.
- Usuário percebe: "Atualizar", "Exportar" e "Nova Regra" têm um buraco entre ícone e palavra, e outros botões não têm.
- Evidência: src/components/ui/button.tsx:8, src/components/VideoStreamPlayer.tsx:408, src/components/WebcamCapture.tsx:87, src/components/testMode/TestModeBanner.tsx:50, src/pages/NvrDownloadsPage.tsx:477, src/components/AlertFilters.tsx:99 (380 ícones e selos em 166 arquivos)
- Mudança: Remover mr-1, mr-1.5, mr-2 e ml-1, ml-1.5, ml-2 dos ícones e selos dentro de `<Button>` (inclusive quando há um Link ou `<a>` no meio, por asChild); o gap-2 do botão fica como única distância. Fazer o mesmo nos 6 span e div que o comando do aceite não enxerga: CameraIoPanel.tsx:93, CameraTestHistoryCard.tsx:216, 225 e 239, OAuthButtons.tsx:83 e RuleFormDialog.tsx:206. Não mexer em ícone de DropdownMenuItem, TabsTrigger, SelectTrigger nem Badge.
- Arquivos: src/components, src/pages
- Aceite: `rg -nUP '(?s)<Button\b(?:(?!</Button>).)*?<[A-Z]\w+ [^<>]*\bm[lr]-(1|1\.5|2)\b' src -g '*.tsx'` deve dar 0 (hoje 306 botões); os 6 pontos com span e div ficam sem margem própria; distância entre ícone e texto medida em 8 px
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

### E062 — Criar os tamanhos 32 px no botão base

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: O botão tem 36, 40 e 44 px, então 133 usos forçam altura menor à mão: 63 com h-8 (32 px), 45 com h-7 (28 px) e 25 com h-6 (24 px).
- Usuário percebe: Botões pequenos ficam todos do mesmo tamanho e mais fáceis de acertar.
- Evidência: src/components/ui/button.tsx:23, src/components/ui/button.tsx:26, src/components/NotificationsPanel.tsx:87, src/pages/SchedulesPage.tsx:119, src/pages/RecordingsPage.tsx:445, src/components/widgets/WidgetWrapper.tsx:98 (133 botões com altura à mão em 71 arquivos (63 h-8, 45 h-7, 25 h-6); 342 botões de 28 px somados nas 78 capturas a 1366 px)
- Mudança: Em button.tsx, aos sizes sm/default/lg/icon acrescentar xs: "h-8 px-2 text-xs" e "icon-xs": "h-8 w-8", os dois com relative max-md:before:absolute max-md:before:-inset-2 max-md:before:content-`['']` (área de toque de pelo menos 44 px). Nas telas: botão só com ícone e h-6, h-7 ou h-8 → size="icon-xs"; botão com texto e h-6, h-7 ou h-8 → size="xs"; apagar a altura e a largura escritas à mão. Os botões de Header.tsx ficam para a etapa do cabeçalho, que usa 40 px.
- Arquivos: src/components/ui/button.tsx, src/components, src/pages
- Aceite: `rg -nUP '<Button\b(?:=>|[^>])*?className=[^>]*?(?<![\w:-])h-[678](?![\w.])' src -g '*.tsx' -g '!src/components/ui/**' -g '!Header.tsx'` deve dar 0 (hoje 126 botões); em 375 px a área de toque de xs e icon-xs mede pelo menos 44 px
- Impacto: A · Esforço: G · Risco: M
- Depende de: —
- Status: [ ]

### E063 — Dar foco, erro e tamanho certo a campo, seletor e área de texto

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: O seletor mostra anel também no clique do mouse, nenhum dos três campos tem aparência de erro, e a área de texto e a busca dos menus de comando usam 14 px no celular, o que faz o iPhone dar zoom; o seletor também usa 14 px, diferente do campo ao lado.
- Usuário percebe: Dá para ver qual campo está errado, e o celular não amplia a tela sozinho.
- Evidência: src/components/ui/input.tsx:11, src/components/ui/textarea.tsx:12, src/components/ui/select.tsx:20, src/components/ui/command.tsx:47 (3 componentes base; 337 linhas com SelectTrigger em 81 arquivos; 10 usos de Textarea) · NÃO VERIFICADO VISUALMENTE
- Mudança: SelectTrigger: focus: → focus-visible:. Input, Textarea e SelectTrigger: acrescentar aria-invalid:border-destructive aria-invalid:ring-destructive/30. Textarea, SelectTrigger e CommandInput (command.tsx:47): text-sm → text-base md:text-sm, igual a ui/input.tsx:11. Nos 18 usos que escrevem o tamanho à mão: text-xs → md:text-xs (no computador fica como está, no celular vai a 16 px) e text-sm → apagar, porque a base já dá esse tamanho. Em DashboardV2.tsx:474 e FavoriteViewsPage.tsx:196, w-28 → w-40 md:w-28, para o texto maior caber no celular. O contorno vem do token --input.
- Arquivos: src/components/ui/input.tsx, src/components/ui/select.tsx, src/components/ui/textarea.tsx, src/components/ui/command.tsx, src/pages/goals-alerts/GoalsSettingsPanel.tsx, src/pages/DashboardV2.tsx, src/pages/AttestationConferencePage.tsx, src/pages/FavoriteViewsPage.tsx, src/components/AlertTrendsChart.tsx, src/components/stream/StreamTranscodingTab.tsx, src/components/stream/StreamConfigTab.tsx, src/components/dashboard/DashboardAlerts.tsx, src/components/ptz/RelayAgentSelector.tsx, src/components/ptz/PtzCalibrationPanel.tsx, src/components/cameras/CameraIngestPushCard.tsx, src/components/admin/LegalHoldManagerCard.tsx, src/components/admin/PreviewTelemetryCard.tsx, src/components/favorite-views/FavoriteArrangementGrid.tsx, src/components/CameraModal.tsx, src/components/monitor-groups/MonitorGroupSelector.tsx
- Aceite: `<Input aria-invalid="true">`, `<Textarea aria-invalid="true">` e SelectTrigger com aria-invalid ficam com borda destrutiva; clique com mouse no seletor não mostra anel e Tab mostra; em 375 px os três e a busca de comandos medem 16 px; `rg -UP --count-matches --no-filename '<(SelectTrigger|Input|Textarea|CommandInput)\b(?:=>|[^>])*?(?<![\w:-])text-(xs|sm)\b' src -g '*.tsx' -g '!src/components/ui/**' não` deve achar nada (hoje a soma é 18)
- Impacto: A · Esforço: P · Risco: B
- Depende de: E037
- Status: [ ]

### E064 — Tornar visível a chave desligada e aumentar seu toque

- Onda: 4 Componentes base
- Tipo: Ajuste
- Problema: Desligada, a chave usa bg-input com 1,16:1 sobre o fundo e quase some; o alvo tem 24 px de altura no celular.
- Usuário percebe: Fica claro o que está ligado e o que está desligado.
- Evidência: src/components/ui/switch.tsx:12 (40 arquivos importam a chave)
- Mudança: Trilho desligado continua em bg-input, que já vem com o valor novo da etapa do contorno (3:1 ou mais sobre card nos 6 temas); conferir que a bolinha (bg-background) aparece sobre ele. Acrescentar relative e, no celular, max-md:after:absolute max-md:after:-inset-3 max-md:after:content-`['']` para a área de toque de 44 px (de 24 px hoje).
- Arquivos: src/components/ui/switch.tsx
- Aceite: Trilho desligado ≥ 3:1 sobre card nos 6 temas; bolinha ≥ 3:1 sobre o trilho; área de toque ≥ 44 px de altura em 375 px
- Impacto: A · Esforço: P · Risco: B
- Depende de: E037
- Status: [ ]

### E065 — Unificar a janela de confirmação

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: Dois ConfirmDialog convivem: o de ui/ usa janela comum, rótulos "Confirm" e "Cancel" e fecha antes do fim; o da raiz usa o tipo certo, mas o botão vermelho fica com o texto do botão azul.
- Usuário percebe: Confirmar uma exclusão tem sempre a mesma janela, em português, e mostra que está em andamento.
- Evidência: src/components/ui/ConfirmDialog.tsx:29, src/components/ui/ConfirmDialog.tsx:30, src/components/ui/ConfirmDialog.tsx:41, src/components/ui/ConfirmDialog.tsx:45, src/components/ConfirmDialog.tsx:49, src/pages/MonitoringCentersPage.tsx:12, src/components/AutomationRulesManager.tsx:219, src/pages/PeoplePage.tsx:294 (2 versões; ui/: 1 uso; raiz: 2 usos e 1 reexportação; 15 arquivos montam o AlertDialog à mão) · NÃO VERIFICADO VISUALMENTE
- Mudança: Reescrever src/components/ui/ConfirmDialog.tsx sobre AlertDialog: rótulos padrão "Confirm"/"Cancel" → "Confirmar"/"Cancelar"; onConfirm pode devolver Promise e a janela fica aberta, com giro e botões desativados, até terminar (preventDefault no AlertDialogAction, que hoje fecha sozinho); botão de ação com `buttonVariants({` variant `}`); manter as propriedades onCancel e onCloseAutoFocus. Apagar o da raiz, trocar a exportação em src/components/index.ts e apontar os 3 usos para o de ui/. Nos usos que hoje fecham antes: em MonitoringCentersPage, `onConfirm={() => void remover()}` → `onConfirm={remover}`, e o setContaParaRemover(null) do início de remover() sai, porque a própria janela fecha no fim; em CameraVaultAuditCard, tirar o setConfirmOpen(false) do início de handleMigrate e passar `onConfirm={handleMigrate}`.
- Arquivos: src/components/ui/ConfirmDialog.tsx, src/components/ConfirmDialog.tsx, src/components/index.ts, src/pages/MonitoringCentersPage.tsx, src/providers/FilterPersistenceProvider.tsx, src/components/security/CameraVaultAuditCard.tsx
- Aceite: `rg -n "'Confirm'|'Cancel'" src/components/ui` deve dar 0 (hoje 2); `rg --files src | rg -c '/ConfirmDialog\.tsx$'` deve dar 1 (hoje 2); em Centrais (Remover) e no Cofre de credenciais (Migrar), com resposta demorada, a janela mostra o giro e só fecha no fim
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

### E066 — Fazer toda janela caber na tela e ampliar o botão de fechar

- Onda: 4 Componentes base
- Tipo: Correção
- Problema: A janela base não tem altura máxima nem rolagem (38 das 51 linhas com DialogContent não definem) e o X mede 16×16 px e é lido como "Close".
- Usuário percebe: O botão de salvar nunca fica fora da tela e fechar fica fácil.
- Evidência: src/components/ui/dialog.tsx:40, src/components/ui/dialog.tsx:46, src/components/ui/dialog.tsx:62, src/components/ui/dialog.tsx:48, src/components/ui/alert-dialog.tsx:38, src/components/ui/sheet.tsx:64, src/components/ui/sheet.tsx:66 (47 importadores de Dialog; 2 componentes base com X de 16 px) · NÃO VERIFICADO VISUALMENTE
- Mudança: dialog.tsx e alert-dialog.tsx: w-full → `w-[calc(100%-2rem)]` `max-h-[85dvh]` overflow-y-auto rounded-lg, mantendo p-6; rodapé sm:space-x-2 → gap-2 sticky bottom-0 -mb-6 bg-background pt-4 pb-6, para os botões ficarem à vista com respiro embaixo e sem pulo no fim da rolagem. Em RuleFormDialog.tsx:477, cuja janela usa p-4 no celular, acrescentar max-sm:-mb-4 max-sm:pb-4 ao DialogFooter. dialog.tsx e sheet.tsx: X de 16 px → inline-flex h-8 w-8 items-center justify-center rounded-md (44 px no celular), focus: → focus-visible:, texto "Close" → "Fechar". Apagar o max-h escrito à mão nas linhas de DialogContent, menos nas 5 com overflow-hidden, que já rolam por dentro.
- Arquivos: src/components/ui/dialog.tsx, src/components/ui/alert-dialog.tsx, src/components/ui/sheet.tsx, src/components, src/pages
- Aceite: Com conteúdo de 1200 px em 1366×768 e 375×812 a janela inteira cabe, rola por dentro e os botões do rodapé ficam à vista sem rolar, com 16 px ou mais livres abaixo deles no começo e no fim da rolagem; `rg -n '>Close<' src/components/ui` deve dar 0 (hoje 2); alvo do X ≥ 32 px (44 no celular)
- Impacto: A · Esforço: P · Risco: M
- Depende de: —
- Status: [ ]

### E067 — Fixar o cabeçalho e compactar a tabela base

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: Célula de 16 px de respiro dá linha de 55 a 73 px e o cabeçalho some na rolagem: só 1 das 23 telas com tabela medidas tem cabeçalho fixo.
- Usuário percebe: Aparecem mais registros por tela e os nomes das colunas ficam sempre à vista.
- Evidência: src/components/ui/table.tsx:7, src/components/ui/table.tsx:18, src/components/ui/table.tsx:63, src/components/ui/table.tsx:77, src/components/recognition-logs/RecognitionLogsTable.tsx:40 (29 tabelas usam a base; linha medida de 55 px em /security, 73 em /recognition-logs e /ppe, 69 em /nvrs)
- Mudança: TableHead: h-12 px-4 → h-10 px-3 sticky top-0 z-sticky bg-card. TableCell: p-4 → h-10 px-3 py-1 (em tabela, h-10 funciona como altura mínima). Contêiner da tabela (table.tsx:7): acrescentar `max-h-[70dvh]`, sem o qual o cabeçalho não fica fixo, e uma propriedade containerClassName para a tela que precisar de outra altura.
- Arquivos: src/components/ui/table.tsx
- Aceite: Em 1366 px, linha de uma linha de texto entre 40 e 44 px e cabeçalho visível após rolar a lista
- Impacto: A · Esforço: M · Risco: M
- Depende de: E045
- Status: [ ]

### E068 — Unificar os avisos rápidos em um sistema só

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: Dois sistemas de aviso convivem: 140 arquivos usam sonner (canto superior direito) e 18 consumidores usam use-toast (canto inferior direito), com cores e tempo diferentes.
- Usuário percebe: Todo aviso aparece no mesmo lugar, com a mesma cara.
- Evidência: src/App.tsx:191, src/App.tsx:192, src/hooks/use-toast.ts:5, src/hooks/usePanicButton.ts:24, src/pages/NvrDetailPage.tsx:8, src/pages/MaintenanceConsolePage.tsx:55 (18 consumidores de use-toast; `TOAST_LIMIT` = 1 faz o segundo aviso apagar o primeiro) · NÃO VERIFICADO VISUALMENTE
- Mudança: `toast({` title, description, variant `}`) → toast.success/toast.error(title, `{` description `}`) do sonner nos 18 consumidores; depois tirar o `<Toaster />` de App.tsx:191 e apagar ui/toast.tsx, ui/toaster.tsx, ui/use-toast.ts e hooks/use-toast.ts; ajustar os 3 testes que simulam o use-toast.
- Arquivos: src/App.tsx, src/hooks/use-toast.ts, src/components/ui/toast.tsx, src/components/ui/toaster.tsx, src/components/ui/use-toast.ts, src/pages/NvrDetailPage.tsx, src/pages/MaintenanceConsolePage.tsx, src/pages/Auth.tsx, src/pages/EvidenceExportsPage.tsx, src/pages/UserManagementPage.tsx, src/pages/ResetPasswordPage.tsx, src/hooks/usePanicButton.ts, src/hooks/useImageAnalysis.ts, src/hooks/useArmDisarm.ts, src/components/license-plate/useLicensePlateData.ts, src/components/license-plate/DetectionsHistoryTab.tsx, src/components/VideoStreamPlayer.tsx, src/components/permissions/CapabilityGrantsCard.tsx, src/components/settings/InsightFaceMigrationBanner.tsx, src/components/alarms/AlarmSchemeFormDialog.tsx, src/components/admin/MaintenanceEscalationCard.tsx, src/components/OAuthButtons.tsx, src/components/api-keys/ApiKeysPanel.tsx, `src/__tests__/components/magicLink.test.tsx`, `src/__tests__/components/apiKeys.test.tsx`, `src/hooks/__tests__/useArmDisarm.test.tsx`
- Aceite: `rg -l 'use-toast' src` deve dar 0 (hoje 23 arquivos, contando 3 testes), os 3 testes passam e App.tsx monta um só Toaster
- Impacto: A · Esforço: M · Risco: M
- Depende de: —
- Status: [ ]

### E069 — Unificar os cartões de número

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: 17 lugares desenham o cartão de número por conta própria, em 7 famílias, com número de 20 a 30 px, rótulo de 10 a 14 px em 7 estilos e só parte com algarismos de largura fixa.
- Usuário percebe: O mesmo tipo de número tem o mesmo tamanho em toda tela e não treme quando atualiza.
- Evidência: src/components/StatsCard.tsx:172, src/components/StatsCard.tsx:222, src/components/alerts/AlertStatsCards.tsx:98, src/components/StatsCard.tsx:174, src/components/StatsCard.tsx:239, src/components/security/SecurityStatsCards.tsx:64, src/components/analytics/KPICard.tsx:75, src/components/StatsCard.tsx:246, src/components/heatmap/HeatmapStatsCards.tsx:57, src/components/alerts/AlertStatsCards.tsx:93 e mais 20 pontos (7 famílias de componente + 10 faixas feitas à mão; rótulo em 7 estilos)
- Mudança: src/components/StatsCard.tsx vira o único: rounded-lg p-4, até 96 px de altura; na primeira linha rótulo em text-caption sem caixa alta e ícone de 16 px; na segunda, número em text-stat (30/36, Inter, tabular-nums, sem font-mono) e, ao lado dele, apoio em text-caption. Valor em texto, como nome de zona ou "Ativa" (o isTextValue que já existe), usa text-section-title truncate com title, em linha de 36 px de altura para alinhar com os vizinhos. Sem crescer com a tela e sem movimento quando não é clicável; onClick e carregando opcionais, porque os cartões de Alertas filtram a lista. As outras famílias passam a renderizá-lo; StatCard.tsx da raiz e analysis/StatCard.tsx, sem uso, são apagados.
- Arquivos: src/components/StatsCard.tsx, src/components/StatCard.tsx, src/components/analysis/StatCard.tsx, src/components/widgets/StatCard.tsx, src/components/analytics/KPICard.tsx, src/components/alerts/AlertStatsCards.tsx, src/components/security/SecurityStatsCards.tsx, src/components/heatmap/HeatmapStatsCards.tsx, src/components/recognition-logs/RecognitionStatsCards.tsx, src/components/recognition/RecognitionStatsCards.tsx, src/components/panic-events/PanicStatsCards.tsx, src/components/people/PeopleStatsBar.tsx, src/components/ppe/ComplianceCard.tsx, src/components/alpr/ALPRStatsCards.tsx, src/pages/zones/ZonesStats.tsx, src/pages/evaluation/KpiCard.tsx, src/pages/AlertsTimelinePage.tsx, src/pages/AnalyticsPage.tsx, src/pages/EventAlertsDashboardPage.tsx
- Aceite: `rg -n 'text-2xl font-bold|uppercase' -g '*Stat*Card*.tsx' -g '{KPICard,KpiCard,ComplianceCard,PeopleStatsBar,ZonesStats}.tsx' -g '!**/admin/**' src/components src/pages` deve dar 0 (hoje 25); `rg -l 'StatsCard' src/pages/AlertsTimelinePage.tsx src/pages/AnalyticsPage.tsx src/pages/EventAlertsDashboardPage.tsx` deve listar os 3 (hoje nenhum); em /dashboard, /alerts, /analytics, /panic-events, /security e /recognition-logs o número mede 30/36 px com tabular-nums; valor em texto mede 18 px e, se cortado, mostra o texto inteiro no title
- Impacto: A · Esforço: G · Risco: B
- Depende de: E035, E059
- Status: [ ]

### E070 — Desligar pulso, reduzir e realinhar o botão de pânico

- Onda: 4 Componentes base
- Tipo: Correção
- Problema: O botão pulsa o tempo todo, cobre os botões da última coluna das listas, e o ícone pedido em 32 px sai com 16 px porque a base força o tamanho.
- Usuário percebe: O botão continua fácil de achar sem piscar nem tampar a lixeira e o interruptor das linhas.
- Evidência: src/components/PanicButton.tsx:38, src/components/PanicButton.tsx:51, src/components/ui/button.tsx:8, src/components/FeedbackWidget.tsx:74, src/components/layout/MainLayout.tsx:73, src/index.css:895 (2 botões flutuantes sobrepostos em todas as rotas autenticadas)
- Mudança: animate-pulse hover:animate-none → sair, fica shadow-lg; h-16 w-16 → h-14 w-14; ícone → `[&_svg]:size-6`; right-6 → right-4, alinhado ao de feedback; bottom-32 → bottom-32 md:bottom-20, logo acima do de feedback. No fim do `<main>`, depois do conteúdo, um espaçador `<div aria-hidden className="h-32 md:h-36" />`, porque a regra .mb-mobile-nav de src/index.css anula qualquer `pb-*` no main.
- Arquivos: src/components/PanicButton.tsx, src/components/layout/MainLayout.tsx
- Aceite: `rg -n 'animate-pulse' src/components/PanicButton.tsx` deve dar 0 (hoje 1); ícone medido em 24 px; em 375 e 1366 px, rolando até o fim, a última linha fica livre dos dois botões
- Impacto: A · Esforço: P · Risco: M
- Depende de: —
- Status: [ ]

### E071 — Subir textos e toque da barra inferior

- Onda: 4 Componentes base
- Tipo: Correção
- Problema: A barra usa 10 px nos nomes, 9 px nos contadores, que ainda cobrem o ícone, e 11 px nos itens do menu aberto, que tem um X sem nome.
- Usuário percebe: A navegação principal do celular fica legível.
- Evidência: src/components/BottomNavigation.tsx:87, src/components/BottomNavigation.tsx:118, src/components/BottomNavigation.tsx:160, src/components/BottomNavigation.tsx:177, src/components/BottomNavigation.tsx:204, src/components/BottomNavigation.tsx:180, src/components/BottomNavigation.tsx:236 (3 textos de 9, 10 e 11 px, em todas as telas no celular)
- Mudança: Nome da aba `text-[10px]` → text-caption; contador `text-[9px]` `h-[16px]` `min-w-[16px]` → text-caption h-5 min-w-5 em -top-2 -right-3; nome dos itens do menu aberto `text-[11px]` → text-caption; X com aria-label="Fechar" e 44 px; espaçador `h-[60px]` → 60 px + env(safe-area-inset-bottom)
- Arquivos: src/components/BottomNavigation.tsx
- Aceite: `rg -n 'text-\[(9|10|11)px\]' src/components/BottomNavigation.tsx` deve dar 0
- Impacto: A · Esforço: P · Risco: B
- Depende de: E035
- Status: [ ]

### E072 — Igualar os botões e selos do cabeçalho e compactar a faixa de status

- Onda: 4 Componentes base
- Tipo: Ajuste
- Problema: Os ícones do cabeçalho têm 32, 36 e 40 px lado a lado, e 6 textos (Online, anomalias, rotinas atrasadas, usuários, caminho do Voltar) usam 10 ou 11 px. Abaixo dele, a faixa "Sistema operando" ocupa 52 px (36 + 16 de margem) em toda tela, com um botão Verificar de 20 px de altura.
- Usuário percebe: Ícones alinhados, avisos do sistema legíveis no topo e mais uma linha de conteúdo em cada tela.
- Evidência: src/components/Header.tsx:56, src/components/Header.tsx:80, src/components/Header.tsx:94, src/components/Header.tsx:103, src/components/AnalysisHistoryPanel.tsx:194, src/components/SystemStatusBar.tsx:65, src/components/SystemStatusBar.tsx:72, src/components/SystemStatusBar.tsx:81, src/components/SystemStatusBar.tsx:84 (5 botões com 3 tamanhos; 6 selos de 10 e 11 px em 5 arquivos; faixa presente em 65 de 78 telas)
- Mudança: Cabeçalho: h-8 w-8 e h-9 w-9 → size="icon" (40 px); `text-[10px]` e `text-[11px]` → text-caption; "Modo Claro" → "Modo claro" e "Modo Escuro" → "Modo escuro". O tamanho no celular fica na etapa dos 44 px. Faixa: mb-4 h-9 → mb-2 h-8 no estado normal, sem borda; tirar o overflow-hidden da faixa, que cortaria o foco e a área de toque do botão (o detalhe já tem truncate próprio); botão py-0.5 → size="xs"; ícone h-3 → h-4; detalhe truncado com Tooltip, no lugar do title da faixa. A altura fica reservada para não causar salto de layout.
- Arquivos: src/components/Header.tsx, src/components/AnalysisHistoryPanel.tsx, src/components/admin/CspAnomalyBadge.tsx, src/components/admin/CronStaleBadge.tsx, src/components/admin/OnlineUsersBadge.tsx, src/components/ui/BackButton.tsx, src/components/SystemStatusBar.tsx
- Aceite: Os 5 botões medem 40 px em 1366; `rg -n 'text-\[(8|9|10|11)px\]|text-\[0\.(65|7)rem\]' src/components/Header.tsx src/components/admin/CspAnomalyBadge.tsx src/components/admin/CronStaleBadge.tsx src/components/admin/OnlineUsersBadge.tsx src/components/ui/BackButton.tsx` deve dar 0; `rg 'overflow-hidden' src/components/SystemStatusBar.tsx` deve dar 0 (hoje 1); no estado normal a faixa ocupa até 40 px com margem e o botão tem 24 px ou mais, com o contorno de foco inteiro, sem aumento do CLS
- Impacto: M · Esforço: P · Risco: B
- Depende de: E035, E062
- Status: [ ]

## Onda 5 — Telas das tarefas frequentes

33 etapas. Uma tela por vez, começando pelas do dia a dia da vigilância.

### E073 — Subir para 12 px os selos e atalhos do menu lateral

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: 8 textos do menu ficam entre 9 e 11 px e se repetem em todas as telas logadas (603 ocorrências medidas em 78 rotas).
- Usuário percebe: Os contadores "6/24", "Alertas" e "8P / 24Z" pedem aproximar o rosto da tela.
- Evidência: src/components/sidebar/components/CategoryStatusIndicator.tsx:67, src/components/sidebar/components/nav/NavItemLink.tsx:102, src/components/sidebar/components/nav/NavItemCollapsed.tsx:101, src/components/sidebar/components/nav/CollapsedCategory.tsx:54, src/components/sidebar/components/SidebarHeader.tsx:35, src/components/sidebar/components/SearchTrigger.tsx:36, src/components/sidebar/components/CategoryStatusIndicator.tsx:88, src/components/sidebar/components/nav/CollapsedCategory.tsx:76 (8 usos em 6 arquivo(s))
- Mudança: `text-[9px]` e `text-[10px]` → text-caption (12/16); o Badge da dica do menu recolhido fica em size="sm". Círculos de contagem `min-w-[14px]` `h-[14px]` e `min-w-[18px]` `h-[18px]` → min-w-5 h-5. No selo da categoria com o menu aberto, não escrever a contagem quando o texto já começa com ela: "6 6/24" → "6/24".
- Arquivos: src/components/sidebar/components/CategoryStatusIndicator.tsx, src/components/sidebar/components/nav/NavItemLink.tsx, src/components/sidebar/components/nav/NavItemCollapsed.tsx, src/components/sidebar/components/nav/CollapsedCategory.tsx, src/components/sidebar/components/SidebarHeader.tsx, src/components/sidebar/components/SearchTrigger.tsx
- Aceite: `rg -n 'text-\[(8|9|10|11)px\]|text-\[0\.(65|7)rem\]' src/components/sidebar/components/CategoryStatusIndicator.tsx src/components/sidebar/components/nav/NavItemLink.tsx src/components/sidebar/components/nav/NavItemCollapsed.tsx src/components/sidebar/components/nav/CollapsedCategory.tsx src/components/sidebar/components/SidebarHeader.tsx src/components/sidebar/components/SearchTrigger.tsx` deve dar 0
- Impacto: A · Esforço: P · Risco: M
- Depende de: E035, E060
- Status: [ ]

### E074 — Subir para 12 px os textos do alerta

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: 9 textos do alerta (nível, categoria, hora, câmera) têm 10 ou 11 px; no Dashboard o selo "Nível 1" quebra em duas linhas.
- Usuário percebe: Hora e gravidade, que decidem a ação, são o menor texto do cartão.
- Evidência: src/components/AlertCard.tsx:196, src/components/alerts/AlertItem.tsx:116, src/components/alerts/AlertSeveritySummary.tsx:100, src/components/AlertCard.tsx:218, src/components/alerts/AlertItem.tsx:120, src/components/AlertCard.tsx:232, src/components/alerts/AlertItem.tsx:211, src/components/AlertCard.tsx:264 (9 usos em 3 arquivo(s))
- Mudança: Nos selos (Badge), size="sm" sem tamanho escrito à mão, com whitespace-nowrap; nos outros textos (hora, zona e rótulo do resumo de severidade), `text-[11px]` → text-caption.
- Arquivos: src/components/AlertCard.tsx, src/components/alerts/AlertItem.tsx, src/components/alerts/AlertSeveritySummary.tsx
- Aceite: `rg -n 'text-\[(8|9|10|11)px\]|text-\[0\.(65|7)rem\]' src/components/AlertCard.tsx src/components/alerts/AlertItem.tsx src/components/alerts/AlertSeveritySummary.tsx` deve dar 0
- Impacto: A · Esforço: P · Risco: B
- Depende de: E035, E060
- Status: [ ]

### E075 — Subir para 12 px os textos do cartão de câmera

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: 13 textos sobre a imagem ou no rodapé do cartão de câmera ficam abaixo de 12 px.
- Usuário percebe: Local, contagem e estado da câmera somem sobre o vídeo.
- Evidência: src/components/dashboard/CameraStreamCard.tsx:100, src/components/dashboard/StreamCameraCard.tsx:118, src/components/cameras/CameraCard.tsx:75, src/components/cameras/CameraPlaceholder.tsx:86, src/components/cameras/CameraDetailView.tsx:261, src/components/CameraMap.tsx:184, src/components/dashboard/CameraStreamCard.tsx:118, src/components/dashboard/StreamCameraCard.tsx:129 (13 usos em 6 arquivo(s))
- Mudança: Nos selos (Badge), size="sm" sem tamanho escrito à mão; nos outros textos, 10 e 11 px → text-caption; o texto de apoio do espaço vazio também sobe de text-muted-foreground/30 para text-muted-foreground.
- Arquivos: src/components/dashboard/CameraStreamCard.tsx, src/components/dashboard/StreamCameraCard.tsx, src/components/cameras/CameraCard.tsx, src/components/cameras/CameraPlaceholder.tsx, src/components/cameras/CameraDetailView.tsx, src/components/CameraMap.tsx
- Aceite: `rg -n 'text-\[(8|9|10|11)px\]|text-\[0\.(65|7)rem\]' src/components/dashboard/CameraStreamCard.tsx src/components/dashboard/StreamCameraCard.tsx src/components/cameras/CameraCard.tsx src/components/cameras/CameraPlaceholder.tsx src/components/cameras/CameraDetailView.tsx src/components/CameraMap.tsx` deve dar 0
- Impacto: A · Esforço: P · Risco: B
- Depende de: E035, E060
- Status: [ ]

### E076 — Parar de apagar o cartão inteiro para dizer "lido" ou "inativo"

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: opacity-60, opacity-65 e opacity-70 no cartão derrubam o texto secundário para 2,57 a 3,45:1 (axe: 11 falhas em Regras, 12 em Zonas, 9 em Alertas).
- Usuário percebe: Regra desativada e alerta lido ficam difíceis de ler, inclusive os botões que servem para reativar.
- Evidência: src/components/alerts/AlertItem.tsx:71, src/components/alerts/AlertItem.tsx:188, src/components/AlertCard.tsx:151, src/components/zones/ZoneCard.tsx:44, src/components/automation/RuleCard.tsx:34 (5 ocorrências em 4 arquivos)
- Mudança: Remover opacity-NN do cartão. Inativo = bg-muted/30 e o selo que já existe ("Inativo" em Regras, "Desativada" em Zonas); lido = título em font-normal e sem barra lateral de cor.
- Arquivos: src/components/alerts/AlertItem.tsx, src/components/AlertCard.tsx, src/components/zones/ZoneCard.tsx, src/components/automation/RuleCard.tsx
- Aceite: `rg -n '(is_read|is_active|isRead) &&.*opacity-' src -g '*.tsx'` deve dar 0 (hoje 5)
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E077 — Manter o nome da câmera branco sobre o vídeo no tema claro

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: Texto text-foreground sobre degradê preto fixo (from-black/80): 1,14:1 no claro, onde foreground é quase preto.
- Usuário percebe: No modo claro, nome e local da câmera e os botões de controle ficam pretos sobre preto.
- Evidência: src/components/VideoStreamPlayer.tsx:460, src/components/VideoStreamPlayer.tsx:461, src/components/VideoStreamPlayer.tsx:604, src/components/cameras/CameraDetailView.tsx:89, src/components/cameras/CameraDetailView.tsx:91, src/components/cameras/CameraDetailView.tsx:106, src/components/cameras/CameraDetailView.tsx:174, src/components/StreamPlayer.tsx:232, src/components/StreamPlayer.tsx:262, src/components/dashboard/CameraStreamCard.tsx:142 e mais 1 pontos (19 linhas com text-foreground sobre vídeo em 4 arquivos) · NÃO VERIFICADO VISUALMENTE
- Mudança: Sobre vídeo, em todos os temas: text-foreground → text-white; text-foreground/70 e /80 → text-white/80, com a exceção de lint que SyncPlaybackGrid.tsx já usa para controle sobre vídeo. Nos botões Zonas, Faces e IA de CameraDetailView, text-white só quando desligado (variant ghost); ligado (variant secondary) fica sem classe de cor, com a cor do próprio botão. Em todo botão ghost sobre vídeo (ControlButton do VideoStreamPlayer, os 3 do StreamPlayer e os de CameraDetailView), hover:bg-background/20 → hover:bg-white/20 e acrescentar hover:bg-white/20 onde não há, sempre com hover:text-white.
- Arquivos: src/components/VideoStreamPlayer.tsx, src/components/cameras/CameraDetailView.tsx, src/components/StreamPlayer.tsx, src/components/dashboard/CameraStreamCard.tsx
- Aceite: `rg -nP 'text-foreground(?!-)' src/components/VideoStreamPlayer.tsx src/components/StreamPlayer.tsx src/components/cameras/CameraDetailView.tsx src/components/dashboard/CameraStreamCard.tsx` deve dar 0 (hoje 19); no tema claro, texto sobre o degradê do player ≥ 4,5:1, também com o mouse em cima e nos botões Zonas, Faces e IA ligados e desligados
- Impacto: A · Esforço: P · Risco: B
- Depende de: E009
- Status: [ ]

### E078 — Alinhar a linha do alerta e mostrar sempre o menu de ações

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: O menu de cada alerta só aparece ao passar o mouse, deixando 48 px vazios à direita, e a bolinha de não lido empurra o título 24 px, desalinhando lidos e não lidos.
- Usuário percebe: Os títulos ficam na mesma coluna e o botão de ações está sempre visível, inclusive no toque.
- Evidência: src/components/alerts/AlertItem.tsx:130, src/components/alerts/AlertItem.tsx:83, src/components/alerts/AlertItem.tsx:96, src/components/alerts/AlertItem.tsx:235 (Todas as linhas da lista (24 na captura))
- Mudança: opacity-0 group-hover:opacity-100 → sempre visível em text-muted-foreground; reservar coluna fixa de 8 px (w-2 shrink-0) para a bolinha, vazia quando lido; title no texto cortado; na grade, câmera `max-w-[100px]` → min-w-0 flex-1 truncate, com min-w-0 flex-1 também no bloco em volta (linha 233), shrink-0 no ícone e shrink-0 whitespace-nowrap no horário
- Arquivos: src/components/alerts/AlertItem.tsx
- Aceite: `rg 'opacity-0 group-hover' src/components/alerts/AlertItem.tsx` deve dar 0 (hoje 1); diferença horizontal entre títulos lidos e não lidos = 0 px; na grade, com câmera de 80 caracteres, o horário fica inteiro dentro do cartão
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E079 — Fazer o alerta do Dashboard levar ao vídeo da câmera

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: O cartão de alerta tem cursor de clique mas não faz nada; a janela da câmera nunca recebe o endereço do vídeo e ainda exige situação "online", então nenhuma câmera mostra vídeo ali e a que está em alerta aparece como "Offline"; e o botão "streaming" não muda a tela.
- Usuário percebe: Do alerta o operador chega ao vídeo daquela câmera em 1 clique, e nenhum botão fica sem resposta.
- Evidência: src/pages/DashboardV2.tsx:499, src/pages/DashboardV2.tsx:66, src/pages/DashboardV2.tsx:585, src/components/AlertCard.tsx:163, src/components/AlertCard.tsx:251, src/components/CameraModal.tsx:145, src/components/CameraModal.tsx:158, src/components/dashboard/CameraStreamCard.tsx:49, src/pages/DashboardV2.tsx:454, src/pages/DashboardV2.tsx:230 e mais 1 pontos (2 cliques sem resposta por alerta, 2 condições na janela, 1 botão sem efeito e 1 filtro sem saída) · NÃO VERIFICADO VISUALMENTE
- Mudança: Passar onClick e onCameraClick ao AlertCard abrindo a janela que já existe (setSelectedCamera com a câmera do alerta), e trocar o nome do botão da câmera de "Filtrar alertas da câmera `{nome}`" para "Ver a câmera `{nome}`". Alerta sem câmera encontrada na lista: não passar onClick nem onCameraClick; no AlertCard, sem onClick não há botão sobreposto nem cursor-pointer, e sem onCameraClick o nome da câmera vira texto comum. No CameraModal do Dashboard, passar a câmera com streamUrl = `substream_url` da câmera correspondente na lista cameras (vazio vira undefined) e streamProtocol = 'hls'; não usar `stream_url`, que a trava do projeto proíbe no navegador, e não mexer em mapDbCameraToUI, para não ligar todos os vídeos da grade de uma vez. Na janela, camera.status === 'online' → camera.status !== 'offline' nos dois pontos. 3 modos só com ícone → "Grade" e "Mapa", com o mapa no topo da coluna; quem tem o modo 'stream' salvo no navegador passa para "Grade". Filtro vindo do gráfico mostra, acima da lista de alertas, "Filtrando por `{câmera}`" + "Limpar".
- Arquivos: src/pages/DashboardV2.tsx, src/components/CameraModal.tsx, src/components/AlertCard.tsx
- Aceite: Clicar no alerta abre a janela da câmera e, se ela tem `substream_url`, o player é montado com esse endereço; alerta sem câmera não mostra cursor de clique; `rg "camera.status === 'online'" src/components/CameraModal.tsx` deve dar 0 (hoje 2); `rg 'substream_url' src/pages/DashboardV2.tsx` deve dar pelo menos 1 (hoje 0); `rg 'Visualização em streaming' src/pages/DashboardV2.tsx` deve dar 0 (hoje 1); com 'stream' salvo no navegador, "Grade" aparece marcado
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

### E080 — Pôr "Ver ao vivo" visível no cartão e tirar botões mortos

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: Clicar no cartão só seleciona: abrir ao vivo depende de um botão que só aparece com o mouse em cima ou do menu "…", e a janela que abre não recebe o endereço do vídeo; "Pausar" e "Ativar som" do cartão só trocam o próprio ícone, o gravador do cartão sempre dá erro e "Remover" não tem ação.
- Usuário percebe: Dá para ver onde clicar para assistir, inclusive no celular, e todo botão responde.
- Evidência: src/components/cameras/CameraCard.tsx:91, src/components/cameras/CameraCard.tsx:173, src/components/cameras/CameraCard.tsx:184, src/components/cameras/CameraCard.tsx:197, src/components/cameras/CameraCard.tsx:206, src/components/cameras/CameraCard.tsx:249, src/components/cameras/CameraCard.tsx:258, src/components/cameras/CameraDetailView.tsx:119, src/components/VideoStreamPlayer.tsx:482 (4 ações mortas e 1 ação principal escondida por cartão × 24 câmeras; 1 janela sem endereço do vídeo) · NÃO VERIFICADO VISUALMENTE
- Mudança: No rodapé do cartão, botão size="xs" "Ver ao vivo" sempre visível, ligado ao onExpand que já existe, com stopPropagation. Na grade 4×4, que não tem rodapé, o mesmo botão em size="icon-xs" variant="secondary", com aria-label "Ver ao vivo `{nome}`", sobre o vídeo em absolute right-2 top-1/2 -translate-y-1/2, também sempre visível: os quatro cantos já são do selo e do player. Apagar a camada escura inteira do cartão (linhas 169 a 221) com reproduzir, som, gravador e expandir: o player já tem os quatro e ela cobria os controles dele. No menu "…", "Expandir" → "Ver ao vivo"; o item "Remover", que não faz nada, sai com o separador. Em CameraDetailView, passar streamUrl = `camera.substream_url` (vazio vira undefined) ao player e montar o player quando houver `substream_url` ou foto; acrescentar `substream_url` opcional ao tipo CameraData. Não passar o endereço ao player do cartão, para não ligar 24 vídeos e 24 análises de uma vez.
- Arquivos: src/components/cameras/CameraCard.tsx, src/components/cameras/CameraDetailView.tsx, src/components/cameras/types.ts
- Aceite: `rg 'setIsPlaying|setIsMuted|Remover|ClipRecorderControls' src/components/cameras/CameraCard.tsx` deve dar 0; `rg 'substream_url' src/components/cameras/CameraDetailView.tsx` deve dar pelo menos 1 (hoje 0); em 375 px o botão "Ver ao vivo" está visível sem tocar no cartão, no rodapé e na grade 4×4, e em câmera com `substream_url` a janela monta o player com esse endereço
- Impacto: A · Esforço: M · Risco: B
- Depende de: E062
- Status: [ ]

### E081 — Tirar o selo de cima do nome da câmera e corrigir a orientação

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: O selo de situação é desenhado sobre o nome no topo do vídeo ("…or Produção"), o nome se repete embaixo e o aviso manda ir a "Configurações → Stream", aba que não existe (as 5 abas são Geral, Notificações, Análise IA, Facial e Sistema).
- Usuário percebe: Lê-se a situação e o nome sem sobreposição e a orientação leva a um lugar que existe.
- Evidência: src/components/cameras/CameraCard.tsx:134, src/components/VideoStreamPlayer.tsx:460, src/components/VideoStreamPlayer.tsx:385, src/lib/livePreviewErrors.ts:58, src/pages/SettingsPage.tsx:82, src/components/cameras/CameraCard.tsx:229 (todo cartão com player; 2 textos com o caminho errado)
- Mudança: Nova propriedade noCartao no player, usada só pelo cartão. Com ela: nome e local não aparecem no topo do vídeo, e o bloco da situação e do relógio ganha ml-auto para continuar à direita; sem endereço, o texto do player é "Vídeo não carregado neste cartão" / "Use Ver ao vivo para abrir a câmera.", porque o cartão não passa o endereço ao player. Sem noCartao: "Sem URL de stream configurada" / "Configure o endereço do vídeo em Configurações → Stream." → "Câmera sem endereço de vídeo" / "Peça ao administrador para refazer o cadastro." No cartão o nome fica só no rodapé, com title no texto cortado; na grade 4×4, que não tem rodapé, o nome vai em text-caption text-white truncate, com title, numa faixa from-black/70 na base do vídeo com pointer-events-none e acima dos controles (bottom-14). O selo do cartão continua no canto superior esquerdo, agora livre. Em livePreviewErrors.ts, "Se persistir, verifique o status do serviço em Configurações → Stream." → "Se continuar, avise o administrador do sistema."
- Arquivos: src/components/cameras/CameraCard.tsx, src/components/VideoStreamPlayer.tsx, src/lib/livePreviewErrors.ts
- Aceite: `rg 'Configurações → Stream' src` deve dar 0 (hoje 2); em 1366 e 1920 o selo do cartão, a situação do player e o nome não se sobrepõem; câmera com `substream_url` nunca mostra "Câmera sem endereço de vídeo"; na grade 4×4 o nome da câmera continua legível
- Impacto: A · Esforço: P · Risco: B
- Depende de: E080
- Status: [ ]

### E082 — Pôr pânicos ativos no topo e afastar Resolver do botão vermelho

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: A lista abre em "Todos" por data, com um caso resolvido em primeiro e 16 ativos abaixo, e o botão "Resolver" fica embaixo do botão flutuante de pânico.
- Usuário percebe: Quem precisa de socorro aparece primeiro e ninguém dispara um pânico ao tentar resolver outro.
- Evidência: src/pages/PanicEventsPage.tsx:37, src/pages/PanicEventsPage.tsx:43, src/components/panic-events/PanicEventCard.tsx:115, src/components/PanicButton.tsx:38 (16 ativos entre 24 eventos)
- Mudança: Ordenar ativos antes dos resolvidos, mantendo a data dentro de cada grupo; botão "Resolver" da direita do cartão para a esquerda, abaixo do nome e das informações, mantendo a variante outline.
- Arquivos: src/pages/PanicEventsPage.tsx, src/components/panic-events/PanicEventCard.tsx
- Aceite: O primeiro cartão é ativo sempre que houver ativo; em 1366, 1920 e 375 o botão Resolver nunca se sobrepõe ao flutuante
- Impacto: A · Esforço: P · Risco: M
- Depende de: —
- Status: [ ]

### E083 — Mostrar ações no detalhe do alerta da linha do tempo

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: O painel de detalhe mostra o alerta e nenhum botão: não dá para abrir a câmera, e o tipo sai como código interno.
- Usuário percebe: Depois de escolher um alerta, a pessoa tem o próximo passo ali mesmo.
- Evidência: src/pages/AlertsTimelinePage.tsx:301, src/pages/AlertsTimelinePage.tsx:323, src/pages/AlertsTimelinePage.tsx:333, src/pages/AlertsTimelinePage.tsx:397 (1 painel, 0 ações)
- Mudança: Rodapé do cartão com "Abrir câmera" (rota /cameras/:id, que já existe; só com câmera vinculada). Tipo cru → rótulo do typeConfig de src/components/alerts/AlertTypes.ts; tipo fora do mapa → "Outro". "Sem buffer" → "Sem gravação". Em DetailRow, tirar capitalize, que escreveria "Sem Gravação" e "Segurança Do Trabalho", e pôr title nos valores cortados.
- Arquivos: src/pages/AlertsTimelinePage.tsx
- Aceite: Com alerta selecionado com câmera vinculada há 1 botão visível que abre a câmera; nenhum valor do detalhe com "`_`" na tela; `rg 'capitalize' src/pages/AlertsTimelinePage.tsx` deve dar 0 (hoje 1)
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

### E084 — Dar botão de câmera às ocorrências de fora da área e noturnas, e contar certo

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Nas duas listas a linha não tem nenhuma ação; em Fora da área ela ainda repete o nome da tela num selo, o cartão "Ocorrências" soma pessoas e mostra 0 com a lista cheia, e a data quebra em duas linhas.
- Usuário percebe: Da ocorrência para a câmera em um clique, e o número do topo bate com a lista.
- Evidência: src/pages/OutOfAreaEventsPage.tsx:249, src/pages/OutOfAreaEventsPage.tsx:257, src/pages/OutOfAreaEventsPage.tsx:153, src/pages/OutOfAreaEventsPage.tsx:210, src/pages/OutOfAreaEventsPage.tsx:214, src/pages/NightSuspiciousEventsPage.tsx:261, src/pages/NightSuspiciousEventsPage.tsx:285 (2 telas; todas as linhas; 1 de 3 cartões com conta errada)
- Mudança: Nas duas telas, botão outline sm "Abrir câmera" na linha (rota /cameras/:id, que já existe; só com câmera vinculada). Em Fora da área, sai o selo "Fora da área" e a soma de r.count → enriched.length. Em Noturnos, o selo do tipo fica, porque diferencia as ocorrências. Data com shrink-0 whitespace-nowrap text-caption; texto com min-w-0 line-clamp-2; linha com flex-wrap gap-3.
- Arquivos: src/pages/OutOfAreaEventsPage.tsx, src/pages/NightSuspiciousEventsPage.tsx
- Aceite: Cada linha com câmera tem 1 ação visível; sem filtro, o cartão "Ocorrências" é igual à quantidade de linhas; a data ocupa 1 linha; em 375 px nada sai do cartão
- Impacto: A · Esforço: P · Risco: B
- Depende de: E035
- Status: [ ]

### E085 — Ajustar números, filtros e duração em Gravações

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Dois indicadores numa grade de 4 deixam 507 px vazios em 1366 (676 em 1920), os filtros cortam "Todas as câmeras" e a duração sai como "20.04s".
- Usuário percebe: Os filtros se leem inteiros e a duração aparece como em qualquer player.
- Evidência: src/pages/RecordingsPage.tsx:398, src/pages/RecordingsPage.tsx:457, src/pages/RecordingsPage.tsx:474, src/components/recordings/ClipCard.tsx:22, src/components/recordings/ClipCard.tsx:89, src/components/recordings/RecordingsTimeline.tsx:171 (2 cartões, 2 seletores, todos os cartões de gravação)
- Mudança: Grade de 4 com 2 cartões → uma linha "24 gravações · 08:12 no total" ao lado do título, com os dois números que a tela já calcula. SelectTrigger `w-[180px]` e `w-[150px]` → w-full sm:w-52. formatClipDuration: arredondar e escrever mm:ss ("00:20"), h:mm:ss a partir de 1 hora e "—" sem duração; vale também na lista e na janela do vídeo. Em RecordingsTimeline.tsx:171, a duração crua seguida de "s" → formatClipDuration. Nome da câmera com truncate e title.
- Arquivos: src/pages/RecordingsPage.tsx, src/components/recordings/ClipCard.tsx, src/components/recordings/RecordingsTimeline.tsx
- Aceite: Nenhum texto de filtro cortado em 1366 px; duração em mm:ss (ou h:mm:ss) em todos os cartões, na lista, na janela do vídeo e no texto da linha do tempo; `rg 'duration \?\? 0\}s' src/components/recordings` deve dar 0 (hoje 1); nenhuma duração com casa decimal
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E086 — Mostrar de quando é cada vídeo na reprodução sincronizada

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: A tela carrega a gravação mais recente de cada câmera e o quadro mostra só o nome: não há data nem hora, então o operador pode comparar dias diferentes sem perceber.
- Usuário percebe: Cada quadro diz a câmera, a data e a hora do que está passando.
- Evidência: src/components/playback/SyncPlaybackGrid.tsx:169, src/components/playback/SyncPlaybackGrid.tsx:33, src/pages/SyncPlaybackPage.tsx:65 (até 4 quadros) · NÃO VERIFICADO VISUALMENTE
- Mudança: Rótulo do quadro "`{câmera}`" → "`{câmera}` · dd/mm/aaaa HH:mm:ss" com o startsAt que o componente já recebe; só o nome corta (truncate com title), data e hora ficam com shrink-0 e tabular-nums. Aviso acima da grade, "As gravações são de horários diferentes", quando não há nenhum instante comum a todas (início e duração de cada uma).
- Arquivos: src/components/playback/SyncPlaybackGrid.tsx, src/pages/SyncPlaybackPage.tsx
- Aceite: Cada quadro exibe data e hora da gravação, inclusive com nome de 80 caracteres; gravações de dias diferentes mostram o aviso
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E087 — Abrir Downloads com um período válido e o botão de baixar à vista

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: Início e fim abrem no mesmo instante, então o primeiro clique falha; e o botão de baixar fica a 1.520 px do topo, depois de todos os NVRs.
- Usuário percebe: A tela abre pronta para baixar a última hora, com o botão e o andamento sempre visíveis.
- Evidência: src/pages/NvrDownloadsPage.tsx:116, src/pages/NvrDownloadsPage.tsx:119, src/pages/NvrDownloadsPage.tsx:121, src/pages/NvrDownloadsPage.tsx:232, src/pages/NvrDownloadsPage.tsx:309, src/pages/NvrDownloadsPage.tsx:475, src/pages/NvrDownloadsPage.tsx:486, src/pages/NvrDownloadsPage.tsx:101 (2 campos, 1 botão e 1 tabela fora da primeira tela)
- Mudança: Hora 00:00 nos dois campos → início = agora − 1 h e fim = agora. Erro em aviso passageiro → texto abaixo do campo "Fim" e botão desativado com o motivo. Campo de hora w-32 → w-36. O botão sai do cartão Câmeras e vai para uma barra que é o último filho do bloco space-y-6 da página, depois do cartão dos recentes, para ficar presa durante a rolagem inteira: sticky `bottom-[calc(4rem+env(safe-area-inset-bottom))]` md:bottom-0, fundo bg-card, borda em cima e flex flex-wrap, contendo "`{n}` câmeras · `{período}`" e "Baixar gravações" à esquerda e pr-20 para não ficar sob os botões flutuantes. Lista de NVRs com até 360 px e rolagem própria. handleStart recebe as senhas por parâmetro (padrão nvrCreds) e handleCredsConfirm chama handleStart(merged), para a senha do mesmo NVR não ser pedida duas vezes.
- Arquivos: src/pages/NvrDownloadsPage.tsx
- Aceite: Abrir a tela, marcar uma câmera e baixar funciona sem editar datas, com a senha do NVR pedida uma vez só; em 1366×768 e 375×812 o botão está visível no topo, no meio e no fim da rolagem, livre dos flutuantes e da barra inferior; em 1366×768 os recentes começam em ≤ 900 px
- Impacto: A · Esforço: P · Risco: B
- Depende de: E017
- Status: [ ]

### E088 — Mostrar todos os canais do NVR com situação clara

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: O resumo só soma online e offline (6 + 6 de 24 canais), o selo dos outros 12 mostra o valor cru em inglês e a lista começa em 625 px: 2 canais à vista em 1366 e 0 em 375.
- Usuário percebe: A conta fecha, canal instável aparece como instável e o gestor acha um canal sem rolar.
- Evidência: src/pages/NvrDetailPage.tsx:91, src/pages/NvrDetailPage.tsx:143, src/pages/NvrDetailPage.tsx:144, src/pages/NvrDetailPage.tsx:765, src/pages/NvrDetailPage.tsx:775, src/pages/NvrDetailPage.tsx:923, src/pages/NvrDetailPage.tsx:823, src/pages/NvrDetailPage.tsx:919 (12 de 24 canais fora da conta; 1 seletor sem efeito na aba Lista)
- Mudança: Resumo ganha "Em alerta ou instáveis" = total − online − offline. Selo cru → Online, Offline, Em alerta, Instável; valor vazio ou desconhecido → "Não informado". Faixa de números ≤ 72 px, 4 cartões lado a lado a partir de md. Busca e situação na mesma linha das abas a partir de 1280 px (abaixo disso quebram para a linha de baixo), valendo para Lista e Mosaico; seletor 2×/3×/4× só no Mosaico. Aba Lista: tirar o cabeçalho do cartão ("Canais" e a descrição) e usar p-4; o intervalo de atualização, escrito igual ao real, vai em text-caption no fim da linha das abas. Linha 69 → 44 px com a tabela base compactada. "tile" → "quadro".
- Arquivos: src/pages/NvrDetailPage.tsx
- Aceite: Online + Offline + Em alerta/instáveis = total; nenhum selo em inglês; a busca e a situação filtram também a aba Lista; em 1366×768 aparecem ≥ 6 canais, com a primeira linha da lista começando em ≤ 500 px
- Impacto: A · Esforço: M · Risco: B
- Depende de: E001, E050, E067
- Status: [ ]

### E089 — Explicar a coluna "3 / 1" e abrir o NVR pela linha

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: A coluna Online mostra "3 / 1" sem dizer que são online e offline, pinta de verde até o zero, e só o nome do NVR é clicável; linhas de 69 px deixam 5 de 8 NVRs à vista em 1366.
- Usuário percebe: O gestor vê na hora qual NVR tem canal caído e abre com um clique.
- Evidência: src/pages/NvrsPage.tsx:122, src/pages/NvrsPage.tsx:123, src/pages/NvrsPage.tsx:98, src/pages/NvrsPage.tsx:99, src/pages/NvrsPage.tsx:108, src/pages/NvrsPage.tsx:101 (1 tabela, 7 colunas)
- Mudança: Coluna "Online" → "Canais no ar" com "`{channels_online}` de `{channels_registered}`" ("3 de 4"), em text-destructive-soft quando houver canal offline e sem verde no zero; números à direita com tabular-nums. Botão outline "Ver canais" na linha, para a rota /nvrs/:id. Coluna "Criado" some abaixo de 1400 px (hidden 2xl:table-cell). Linha 69 → 44 px com a tabela base compactada.
- Arquivos: src/pages/NvrsPage.tsx
- Aceite: Em 1366×768 os 8 NVRs aparecem sem rolar; nenhum "0" em verde
- Impacto: A · Esforço: P · Risco: B
- Depende de: E067
- Status: [ ]

### E090 — Mostrar câmera falhando como falha em Saúde dos Streams

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: Uma câmera com 3 falhas em 3 verificações aparece com selo "OK", porque o selo só muda a partir de 6 verificações; a lista também não traz as piores primeiro nem um total de quantas estão fora.
- Usuário percebe: A resposta para "o que está fora do ar?" fica no topo da tela, em português.
- Evidência: src/pages/StreamHealthPage.tsx:80, src/pages/StreamHealthPage.tsx:77, src/hooks/useStreamHealth.ts:89, src/hooks/useStreamHealth.ts:83, src/pages/StreamHealthPage.tsx:67, src/pages/StreamHealthPage.tsx:38, src/pages/StreamHealthPage.tsx:90, src/pages/StreamHealthPage.tsx:103, src/hooks/useStreamHealth.ts:102, src/hooks/useStreamHealth.ts:105 (2 estados possíveis; linhas de 69 px, 6 visíveis em 1366)
- Mudança: selo OK/Degradado → 3 estados só de exibição, calculados nesta ordem: "Falhando" (última verificação falhou, variant destructive), "Instável" (regra atual, variant warning) e "Normal" (variant secondary); ordenar Falhando, Instável, Normal e, dentro de cada um, mais falhas primeiro; faixa "`{n}` falhando · `{n}` instáveis · `{n}` normais"; botão xs na linha, com a altura de 44 px vinda da tabela base compactada (sem p-4 escrito à mão); "Restart" → "Reiniciar"; "Eventos de restart recentes" → "Reinícios recentes"; avisos "Restart solicitado" → "Reinício pedido" e "Falha ao registrar restart" → "Não foi possível pedir o reinício"; "Saúde dos Streams" → "Saúde das transmissões"; descrição sem "backoff exponencial"
- Arquivos: src/pages/StreamHealthPage.tsx, src/hooks/useStreamHealth.ts
- Aceite: Câmera com última verificação em falha nunca mostra selo positivo; linha ≤ 44 px em 1366; `rg -n '>OK<|^\s+Restart$|· backoff|de restart recentes' src/pages/StreamHealthPage.tsx` deve dar 0 (hoje 4)
- Impacto: A · Esforço: M · Risco: B
- Depende de: E062, E067
- Status: [ ]

### E091 — Dar botão e destaque ao primeiro passo do reconhecimento

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: O aviso manda clicar em "Selecionar Câmeras" mas não tem botão, enquanto os botões azuis da tela são a aba ativa e "Iniciar Todas", que está desligado; logo abaixo vêm quatro números zerados e uma lista longa, que tiram a atenção do primeiro passo.
- Usuário percebe: A pessoa abre a tela e já vê o botão por onde começar.
- Evidência: src/components/MultiCameraRecognition.tsx:126, src/components/MultiCameraRecognition.tsx:173, src/components/MultiCameraRecognition.tsx:185, src/components/MultiCameraRecognition.tsx:190, src/components/MultiCameraRecognition.tsx:73, src/pages/FaceRecognitionPage.tsx:127, src/pages/FaceRecognitionPage.tsx:145 (1 vazio sem ação; 3 opções "Grid"; 1 "feeds")
- Mudança: Colocar "Selecionar câmeras" como botão primário dentro do aviso de vazio; o do topo continua outline; "Iniciar todas" fica outline enquanto não houver câmera e volta a primário depois; a janela de seleção passa a abrir por estado (open), para os dois botões abrirem a mesma. Em FaceRecognitionPage, a aba ativa (Multi-Câmeras ou Webcam) sai de variant default com bg-primary text-primary-foreground para variant secondary, sem essas classes, e ganha aria-pressed. Textos: "2x2 Grid", "3x3 Grid", "4x4 Grid" → "2 × 2", "3 × 3", "4 × 4"; "adicionar feeds" → "ver as imagens".
- Arquivos: src/components/MultiCameraRecognition.tsx, src/pages/FaceRecognitionPage.tsx
- Aceite: Sem câmera escolhida existe exatamente um botão primário na primeira tela, dentro do aviso, e ele abre a janela de seleção; `rg -n "Grid<|feeds$" src/components/MultiCameraRecognition.tsx` deve dar 0 (hoje 4)
- Impacto: A · Esforço: P · Risco: B
- Depende de: E022
- Status: [ ]

### E092 — Mostrar pelo menos 8 registros e filtros legíveis no histórico de reconhecimento

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Cada linha tem 73 px e a tabela começa a 546 px: só 3 registros aparecem em 1366×768. Os dois seletores cortam em "Todas as…" e o período mostra só "De".
- Usuário percebe: Confere a passagem sem rolar e sabe qual filtro é qual.
- Evidência: src/pages/RecognitionLogsPage.tsx:132, src/pages/RecognitionLogsPage.tsx:139, src/pages/RecognitionLogsPage.tsx:156, src/components/recognition-logs/RecognitionLogsTable.tsx:57, src/pages/RecognitionLogsPage.tsx:170, src/components/recognition-logs/RecognitionLogsTable.tsx:59, src/pages/RecognitionLogsPage.tsx:192, src/components/recognition-logs/RecognitionLogsTable.tsx:62, src/pages/RecognitionLogsPage.tsx:197, src/components/recognition-logs/RecognitionLogsTable.tsx:72 e mais 2 pontos (3 linhas visíveis (meta 8); 73 px por linha; 3 filtros ambíguos)
- Mudança: Data e hora em uma linha; nome e câmera truncate max-w-56 com title; avatar 32 → 28 px; botão da linha size="icon" → "icon-xs"; células do avatar e do botão com py-1; tirar o p-6 interno da página (linha 115); filtros em barra de 40 px sem o cabeçalho "Filtros", com "Pessoa: todas", "Câmera: todas", "Situação: todas" e "Período"; calendários flex-col sm:flex-row
- Arquivos: src/pages/RecognitionLogsPage.tsx, src/components/recognition-logs/RecognitionLogsTable.tsx
- Aceite: Em 1366×768 com 24 registros, 8 linhas ou mais visíveis; com nome longo a linha não passa de 44 px; nenhum seletor termina em reticências no estado padrão
- Impacto: A · Esforço: M · Risco: B
- Depende de: E062, E067
- Status: [ ]

### E093 — Subir a busca de placa para o topo da primeira aba

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Na aba que abre, a busca de placa vem depois de 6 indicadores e 4 gráficos, a cerca de 1.340 px do topo.
- Usuário percebe: Quem precisa saber se um carro pode entrar digita a placa logo na primeira tela, sem rolar.
- Evidência: src/components/ALPRDashboard.tsx:164, src/components/ALPRDashboard.tsx:165, src/components/ALPRDashboard.tsx:166, src/components/alpr/ALPRVehicleHistory.tsx:93, src/components/alpr/ALPRVehicleHistory.tsx:114, src/components/alpr/ALPRVehicleHistory.tsx:119 (busca a ~1.340 px; meta: primeira tela de 768 px)
- Mudança: ordem: indicadores, histórico com busca, gráficos; linha do histórico p-4 → px-3 py-2; nenhum bloco sai
- Arquivos: src/components/ALPRDashboard.tsx, src/components/alpr/ALPRVehicleHistory.tsx
- Aceite: Em 1366×768 o campo "Buscar placa" aparece sem rolar
- Impacto: A · Esforço: P · Risco: B
- Depende de: E023
- Status: [ ]

### E094 — Trazer "Gerar e baixar PDF" para a primeira tela

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: O botão principal termina a 831 px, abaixo da dobra em 1366×768; em 1920 ele se estica por cerca de 890 px e a coluna da direita fica com 350 px vazios.
- Usuário percebe: A pessoa escolhe o tipo e o período com o botão de gerar sempre à vista.
- Evidência: src/components/ReportsPanel.tsx:62, src/components/ReportsPanel.tsx:63, src/components/ReportsPanel.tsx:66, src/components/ReportsPanel.tsx:68, src/components/ReportsPanel.tsx:80, src/components/ReportsPanel.tsx:85, src/components/reports/ReportTypeSelector.tsx:86 (1 ação principal fora da tela; colunas de 234 e 618 px)
- Mudança: Coluna direita passa a ser um bloco único (space-y-4 lg:sticky lg:top-4 lg:self-start) com o botão em cima e o Histórico Recente embaixo; "Gerar e Baixar PDF" → "Gerar e baixar PDF"; abaixo de lg o botão continua depois do período, em largura total; opções de tipo p-4 → p-3 e descrição sem corte no celular
- Arquivos: src/components/ReportsPanel.tsx, src/components/reports/ReportTypeSelector.tsx
- Aceite: Em 1366×768 o botão aparece inteiro sem rolar; em 1920 não passa da largura da coluna lateral; ao rolar, o botão nunca cobre o Histórico Recente
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E095 — Colocar o mapa na primeira tela da planta baixa

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Antes do mapa há título, seletor, botões de planta que repetem o seletor, faixa e selos: ele começa em y≈495 de 768 e aparece pela metade; com 60 plantas os botões tomam mais de 12 fileiras e o mapa some.
- Usuário percebe: O operador abre a tela e vê o alarme no desenho, sem rolar; o mapa continua à vista enquanto percorre a fila.
- Evidência: src/pages/SitePlanPage.tsx:308, src/pages/SitePlanPage.tsx:321, src/pages/SitePlanPage.tsx:338, src/pages/SitePlanPage.tsx:356, src/pages/SitePlanPage.tsx:396, src/pages/SitePlanPage.tsx:399, src/components/emap/PlanSwitcher.tsx:33, src/components/emap/PlanSwitcher.tsx:57, src/lib/emap/planNavigator.ts:94 (2 controles para a mesma escolha; 8 plantas = 2 fileiras em 1366 e 7 em 375)
- Mudança: PlanSwitcher flex-wrap → uma linha com rolagem horizontal (flex-nowrap overflow-x-auto), plantas com atenção primeiro, cada uma mantendo o próprio número de atalho; seletor continua como lista completa; descrição da página em uma linha; selos de resumo na mesma linha da faixa; altura do mapa `h-[520px]` → `h-[min(70vh,640px)]` `min-h-[360px]` nos 3 lugares (mapa e blocos de carregando/vazio); coluna do mapa lg:sticky lg:top-4 lg:self-start; contador do botão ativo com texto text-primary-foreground em vez de verde sobre azul.
- Arquivos: src/pages/SitePlanPage.tsx, src/components/emap/PlanSwitcher.tsx
- Aceite: Em 1366×768 o mapa começa em y ≤ 400 com 8 e com 60 plantas, e segue visível com a página rolada 1000 px; `rg -n 'h-\[520px\]' src/pages/SitePlanPage.tsx` deve dar 0 (hoje 3); o número de atalho de cada planta não muda.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E027, E050
- Status: [ ]

### E096 — Subir a lista de colaboradores para a primeira tela

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Título e três contadores com 1 número cada ocupam até a altura 363 de 768 e a lista só começa perto de 480, mostrando 2 fileiras; no celular os círculos dos ícones viram ovais.
- Usuário percebe: Ao abrir a tela já se vê a lista e a busca, em vez de três cartões quase vazios.
- Evidência: src/pages/PeoplePage.tsx:63, src/pages/PeoplePage.tsx:99, src/components/people/PeopleStatsBar.tsx:10, src/components/people/PeopleStatsBar.tsx:14, src/components/people/PeopleStatsBar.tsx:27, src/components/people/PeopleStatsBar.tsx:40 (1 faixa de cabeçalho + 3 contadores)
- Mudança: Tirar a faixa própria (border-b bg-card/80 + py-6) e usar o PageHeader; os três cartões de contagem viram uma linha de texto "8 no total · 6 ativos · 2 inativos" em text-body text-muted-foreground ao lado da busca, sem ícones nem círculos.
- Arquivos: src/pages/PeoplePage.tsx, src/components/people/PeopleStatsBar.tsx
- Aceite: Em 1366×768 o primeiro cartão começa em y ≤ 340 e aparecem ao menos 3 fileiras; `rg -n 'rounded-full' src/components/people/PeopleStatsBar.tsx` deve dar 0 (hoje 3)
- Impacto: M · Esforço: P · Risco: B
- Depende de: E019, E047, E050, E069
- Status: [ ]

### E097 — Dar ordem e retorno ao formulário de cadastro com foto

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: "Upload" é texto-link ao lado de "Webcam", que é botão; faltou nome ou consentimento, o aviso só passa no canto da tela e nenhum dos 2 campos fica marcado; sem foto o botão final troca "Salvar" por "Foto obrigatória" apagado.
- Usuário percebe: Quem cadastra entende o que falta e onde, sem adivinhar por que o botão não responde.
- Evidência: src/components/people/PersonFormDialog.tsx:313, src/components/people/PersonFormDialog.tsx:315, src/components/people/PersonFormDialog.tsx:326, src/components/people/PersonFormDialog.tsx:170, src/components/people/PersonFormDialog.tsx:187, src/components/people/PersonFormDialog.tsx:164, src/components/people/PersonFormDialog.tsx:398, src/components/people/PersonFormDialog.tsx:360, src/components/people/PersonFormDialog.tsx:75, src/components/people/PersonFormDialog.tsx:132 e mais 1 pontos (2 botões de foto com pesos diferentes, 2 erros só em aviso passageiro, 5 grupos sem respiro entre rótulo e campo)
- Mudança: Dois botões outline sm iguais: "Enviar foto" e "Usar câmera"; grupos `<div>` → space-y-2; Departamento e Cargo lado a lado (grid sm:grid-cols-2 gap-4) para encurtar a janela; botão final sempre "Salvar" (só apaga enquanto analisa ou grava) e, ao clicar, a mesma regra atual (canSave, nome e consentimento) é conferida antes de gravar: se faltar algo, nada é gravado e aparece mensagem text-caption text-destructive-soft embaixo do campo que falta (Foto, Nome, Consentimento), com foco nele. A mensagem fixa é acrescentada: os toast.error que já existem em handleSubmit continuam com os mesmos textos, porque o teste `src/__tests__/components/biometricConsent.test.tsx` confere o do consentimento. "Encoding facial gerado" e "Encoding facial existente" → "Rosto reconhecido"; tirar "(magic bytes)".
- Arquivos: src/components/people/PersonFormDialog.tsx
- Aceite: `rg -n 'Encoding facial|magic bytes|Foto obrigatória|^\s+(Upload|Webcam)$' src/components/people/PersonFormDialog.tsx` deve dar 0 (hoje 6); ao salvar vazio, os campos obrigatórios exibem mensagem fixa com aria-invalid e nada é gravado; `npx vitest run src/__tests__/components/biometricConsent.test.tsx` passa
- Impacto: A · Esforço: M · Risco: M
- Depende de: E035, E063
- Status: [ ]

### E098 — Caber mais evidências por tela no registro probatório

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Cada linha mede 155 px porque a mesma frase "A corrente ainda não foi recalculada nesta sessão." se repete em todas: só 1 linha cabe inteira em 1366 e a ação Compartilhar fica cortada à direita.
- Usuário percebe: O gestor compara várias exportações de uma vez e alcança Compartilhar sem rolar para o lado.
- Evidência: src/components/evidence/EvidenceExportsTable.tsx:119, src/components/evidence/EvidenceExportsTable.tsx:116, src/components/evidence/EvidenceExportsTable.tsx:124, src/components/evidence/EvidenceExportsTable.tsx:90, src/components/evidence/EvidenceExportsTable.tsx:96, src/lib/evidence/exportRegistryView.ts:231 (24 linhas de 155 px no normal (4.425 px de página) e 200 no extremo (31.705 px), sem páginas)
- Mudança: Mostrar integrity.detail na linha só quando há problema, isto é, integrity.tone igual a critical ou warning (Adulterada, Não localizada, Indeterminada); em "Não conferida", "Conferindo…" e "Íntegra" a frase vai para um Tooltip no selo; selos com whitespace-nowrap; "Conferir" como botão xs outline, e "Dossiê" e "Compartilhar" num menu "Mais ações" (botão icon-xs) com os textos "Baixar dossiê" e "Compartilhar"; célula de ações com py-1; PaginationControls (já existe em src/components/PaginationControls.tsx) com 10 por página, para o bloco "Conferir dossiê recebido" deixar de ficar depois de todas as linhas.
- Arquivos: src/components/evidence/EvidenceExportsTable.tsx
- Aceite: Em 1366×768, antes e depois de clicar em "Conferir todas", as linhas sem problema medem no máximo 48 px, há pelo menos 6 linhas visíveis e nenhuma coluna escondida à direita; linha com problema continua mostrando a explicação.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E019, E062, E067
- Status: [ ]

### E099 — Orientar o desenho da zona e dizer o que falta

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: O editor não diz como desenhar, "Criar Zona" fica apagado sem motivo e o resultado aparece como "Zona desenhada: rectangle com 4 pontos".
- Usuário percebe: A pessoa lê onde clicar para desenhar cada forma e o que falta para salvar.
- Evidência: src/components/zones/ZoneEditorSheet.tsx:269, src/components/zones/ZoneEditorSheet.tsx:385, src/components/zones/ZoneEditorSheet.tsx:194 (3 formas e 1 botão) · NÃO VERIFICADO VISUALMENTE
- Mudança: Frase text-caption acima da imagem, conforme a forma escolhida: Retângulo → "Clique em um canto e depois no canto oposto."; Polígono → "Clique em cada ponto e, para fechar, clique de novo no primeiro."; Linha → "Clique no início e depois no fim.". No resultado, rectangle/polygon/line → Retângulo/Polígono/Linha. Acima dos botões Cancelar e Criar Zona, uma linha text-caption com o que falta: sem desenho → "Falta desenhar a zona"; com desenho e sem nome → "Falta o nome"; com os dois, a linha some.
- Arquivos: src/components/zones/ZoneEditorSheet.tsx
- Aceite: Editor aberto sem desenho mostra a instrução da forma escolhida e "Falta desenhar a zona"; trocar a forma troca a instrução; seguir a instrução de cada uma das 3 formas cria o desenho; nenhum nome de forma em inglês
- Impacto: A · Esforço: P · Risco: B
- Depende de: E035
- Status: [ ]

### E100 — Levar ao teste ao clicar em Testar na central

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: O botão "Testar" só preenche um formulário muito abaixo da lista, sem rolar nem avisar: parece que não fez nada.
- Usuário percebe: Clicar em Testar leva direto ao teste já preenchido.
- Evidência: src/pages/MonitoringCentersPage.tsx:429, src/pages/MonitoringCentersPage.tsx:434, src/pages/MonitoringCentersPage.tsx:420, src/pages/MonitoringCentersPage.tsx:406 (1 botão por central (24 na captura))
- Mudança: Após preencher, scrollIntoView no cartão de teste e foco no botão de enviar; remover o selo "Ativa" que repete a chave; alternar central → toast de sucesso
- Arquivos: src/pages/MonitoringCentersPage.tsx
- Aceite: Após o clique em Testar, o cartão "Teste de entrega" está visível na janela, com a central já escolhida e o foco no botão "Enfileirar evento de teste"; ligar ou desligar uma central mostra aviso
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E101 — Fazer de Encerrar a ação principal da sessão de teste

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: Com teste ativo, o botão em destaque é "Promover sessão", que envia avisos reais sem confirmar, e "Encerrar agora" fica apagado ao lado.
- Usuário percebe: O botão mais visível é o de terminar o teste, e enviar avisos de verdade pede confirmação.
- Evidência: src/pages/TestModePage.tsx:463, src/pages/TestModePage.tsx:462, src/pages/TestModePage.tsx:470, src/pages/TestModePage.tsx:467, src/pages/TestModePage.tsx:697, src/pages/TestModePage.tsx:688, src/pages/TestModePage.tsx:255, src/pages/TestModePage.tsx:257 (3 ações sem confirmação (promover sessão, promover uma, descartar)) · NÃO VERIFICADO VISUALMENTE
- Mudança: "Encerrar agora" → "Encerrar teste", variant default; "Promover sessão (n)" → outline, ícone Send, texto "Enviar avisos reais (n)", com ConfirmDialog "Enviar avisos reais de n detecções?"; na linha, "Promover" → "Enviar aviso real" com ConfirmDialog "Enviar aviso real desta detecção?"; descartar com ConfirmDialog variant="destructive"
- Arquivos: src/pages/TestModePage.tsx
- Aceite: Só 1 botão primário no cartão da sessão; enviar a sessão, enviar uma detecção e descartar abrem confirmação antes de qualquer chamada
- Impacto: A · Esforço: P · Risco: M
- Depende de: E065
- Status: [ ]

### E102 — Mostrar em EPI só número verdadeiro e nome de câmera

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: A tela abre com 100% de conformidade e "Melhoria vs. ontem" sem cálculo, ao lado de 24 violações; as violações mostram o código interno da câmera, e "Iniciar" só reclama depois do clique.
- Usuário percebe: O gestor não vê um 100% falso e sabe em qual câmera foi a violação.
- Evidência: src/hooks/usePPEDetection.ts:60, src/components/ppe/PPEViolationsTab.tsx:57, src/pages/PPEPage.tsx:184, src/pages/PPEPage.tsx:125, src/pages/PPEPage.tsx:69, src/components/ppe/ComplianceCard.tsx:47, src/components/ppe/ComplianceCard.tsx:30, src/components/ppe/ComplianceCard.tsx:35 (1 cartão principal; todas as violações listadas; 1 botão)
- Mudança: Sem detecção (totalDetections = 0) → "—" com "Sem detecções agora", sem cor de sucesso; remover "Melhoria/Queda vs. ontem"; passar a lista de câmeras para a aba de violações e trocar cameraId pelo nome, "Câmera removida" se não achar; "Iniciar" desabilitado com o motivo ao lado: "Escolha uma câmera" ou, se a câmera não tem `substream_url`, "Câmera sem transmissão ao vivo"; cartão gap-3 min-w-0 e ícone shrink-0
- Arquivos: src/pages/PPEPage.tsx, src/components/ppe/ComplianceCard.tsx, src/components/ppe/PPEViolationsTab.tsx
- Aceite: Sem detecções não aparece 100%; `rg -n 'vs. ontem' src/components/ppe` deve dar 0 (hoje 1); nenhum código de 36 caracteres na aba de violações; com câmera sem transmissão, "Iniciar" fica apagado com o motivo escrito
- Impacto: A · Esforço: P · Risco: B
- Depende de: E069
- Status: [ ]

### E103 — Trazer os esquemas de alarme para a primeira tela e deixar Salvar à vista

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: A tabela só começa a 840 px em uma tela de 768: nenhum esquema visível. No formulário, "Salvar esquema" fica depois de 7 dias de agenda, fora da vista.
- Usuário percebe: Abre e já vê os esquemas; ao editar, o botão de salvar e o que falta estão sempre na tela.
- Evidência: src/pages/AlarmSchemesPage.tsx:135, src/pages/AlarmSchemesPage.tsx:168, src/pages/AlarmSchemesPage.tsx:175, src/components/alarms/AlarmSchemeFormDialog.tsx:119, src/pages/AlarmSchemesPage.tsx:111, src/components/alarms/AlarmSchemeFormDialog.tsx:339, src/components/alarms/AlarmSchemeTable.tsx:102, src/components/alarms/AlarmSchemeFormDialog.tsx:306, src/components/alarms/AlarmSchemeTable.tsx:156, src/components/alarms/AlarmScheduleEditor.tsx:65 e mais 1 pontos (24 linhas, 0 visíveis; 7 blocos de dia antes do botão)
- Mudança: Tabela, com a barra de filtro dela, antes do cartão de auditoria; lg:grid-cols-6 → lg:grid-cols-5; descrição min-w-0 flex-1; na linha, 1 mensagem e "ver mais n"; janela do formulário → flex flex-col overflow-hidden, sem altura escrita à mão (vale o `max-h-[85dvh]` que a E066 pôs na base), com o corpo em flex-1 min-h-0 overflow-y-auto e o rodapé fora da área que rola, com border-t; dia sem período p-3 → px-3 py-1
- Arquivos: src/pages/AlarmSchemesPage.tsx, src/components/alarms/AlarmSchemeTable.tsx, src/components/alarms/AlarmSchemeFormDialog.tsx, src/components/alarms/AlarmScheduleEditor.tsx
- Aceite: Em 1366×768 pelo menos 3 esquemas visíveis sem rolar e "Salvar esquema" visível em qualquer ponto do formulário; `rg -n 'max-h-\[90vh\]' src/components/alarms` deve dar 0
- Impacto: A · Esforço: M · Risco: B
- Depende de: E050, E066, E067
- Status: [ ]

### E104 — Pôr "Esqueceu a senha?" ao lado do campo Senha

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: O link é o último item do cartão, depois de Google e link mágico, a cerca de 200 px do campo Senha; o campo ainda traz 8 pontos de exemplo que parecem senha já preenchida.
- Usuário percebe: Quem erra a senha acha a saída no lugar onde está olhando.
- Evidência: src/pages/auth/AuthForms.tsx:111, src/pages/auth/AuthForms.tsx:61, src/pages/auth/AuthForms.tsx:66 (1 tela (/ e /auth))
- Mudança: Botão link w-full no fim → link text-body na linha do rótulo "Senha", à direita, depois do campo na ordem do Tab; placeholder "••••••••" → vazio
- Arquivos: src/pages/auth/AuthForms.tsx
- Aceite: A distância vertical entre o link e o campo Senha é de no máximo 24 px a 1366 e a 375 px
- Impacto: A · Esforço: P · Risco: B
- Depende de: E035
- Status: [ ]

### E105 — Mostrar a foto ou as iniciais de verdade

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: Sem foto, o Perfil mostra um círculo branco de 96 px, porque a imagem de reserva carrega por cima das iniciais; no topo o círculo é sempre "U", mesmo depois de trocar a foto.
- Usuário percebe: Trocar a foto passa a ter efeito visível na hora, na tela e no topo.
- Evidência: src/pages/ProfilePage.tsx:139, src/pages/ProfilePage.tsx:143, src/components/Header.tsx:129, src/components/UserAvatar.tsx:13, src/hooks/useAvatarUpload.ts:11, src/hooks/useAvatarUpload.ts:44 (2 avatares; UserAvatar tem 1 uso, sem nome nem imagem)
- Mudança: `src={avatarUrl || '/placeholder.svg'}` → `src={avatarUrl || undefined}`; criar src/hooks/useMyProfile.ts com useQuery de chave `['my-profile', user.id]`, ligado só com usuário logado, que faz a mesma leitura já feita no Perfil (`full_name` e `avatar_url`, com reassinarUrlDoAvatar); useAvatarUpload e o salvar do Perfil invalidam essa chave depois de gravar; no cabeçalho, `<UserAvatar />` → `<UserAvatar name={nome, com o e-mail de reserva quando o nome está vazio} image={foto} />`. No teste de useAvatarUpload, passar um wrapper com QueryClientProvider em cada renderHook, sem mudar o que ele confere.
- Arquivos: src/pages/ProfilePage.tsx, src/components/Header.tsx, src/hooks/useAvatarUpload.ts, src/hooks/useMyProfile.ts, `src/hooks/__tests__/useAvatarUpload.test.tsx`
- Aceite: `rg -n 'placeholder.svg' src/pages/ProfilePage.tsx` deve dar 0 (hoje 1); sem foto aparecem as iniciais no Perfil e no topo; depois de trocar ou remover a foto, o círculo do topo muda sem recarregar; `npx vitest run src/hooks/__tests__/useAvatarUpload.test.tsx` passa
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

## Onda 6 — Demais telas

5 etapas. Telas de configuração e análise.

### E106 — Caber o editor de máscara e o botão Salvar na mesma tela

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: O quadro de desenho ocupa 541 px de altura em 1366 e joga Desfazer, Limpar e Salvar para cerca de 1.010 px; a tela conta "`{n}` pontos" mas não diz que são precisos 3 para salvar.
- Usuário percebe: O gestor desenha e salva sem rolar, e sabe o que falta.
- Evidência: src/components/motion/MotionMaskEditor.tsx:93, src/components/motion/MotionMaskEditor.tsx:80, src/components/motion/MotionMaskEditor.tsx:131, src/components/motion/MotionMaskEditor.tsx:139, src/components/motion/MotionMaskEditor.tsx:149, src/components/motion/MotionMaskEditor.tsx:103 (1 editor)
- Mudança: A partir de 1280 px, editor em duas colunas (xl:grid `xl:grid-cols-[minmax(0,1fr)_16rem]` gap-6): à esquerda o quadro, à direita os campos Nome, Modo e Sensibilidade e os botões Desfazer, Limpar e Salvar; quadro continua aspect-video, com a largura limitada por `max-w-[calc(50vh*16/9)]` (nunca max-h, para não distorcer o desenho); "`{n}` pontos" → "`{n}` de 3 pontos mínimos" até habilitar, depois "`{n}` pontos"
- Arquivos: src/components/motion/MotionMaskEditor.tsx
- Aceite: Em 1366×768 o quadro inteiro e o botão Salvar aparecem juntos sem rolar; o quadro mede largura ÷ altura = 1,78 em 1366, 1920 e 375; com 2 pontos lê-se "2 de 3 pontos mínimos"
- Impacto: A · Esforço: P · Risco: B
- Depende de: E050
- Status: [ ]

### E107 — Deixar visível o menu da zona e conter selos no cartão

- Onda: 6 Demais telas
- Tipo: Correção
- Problema: Editar e excluir ficam num botão que só aparece com o mouse, o selo "Desativada" vaza do cartão na quarta coluna e nomes longos deformam a linha.
- Usuário percebe: Editar a zona fica à vista e nada sai do cartão.
- Evidência: src/components/zones/ZoneCard.tsx:77, src/components/zones/ZoneCard.tsx:59, src/components/zones/ZoneCard.tsx:53, src/components/zones/ZoneCard.tsx:58, src/components/zones/ZoneCard.tsx:142, src/components/zones/ZoneCard.tsx:165 (Todos os cartões de zona (24))
- Mudança: Menu sempre visível; selos com flex-wrap; nome truncate com title em bloco min-w-0; quadrado de cor shrink-0; número 0 em text-muted-foreground e vermelho só quando maior que 0
- Arquivos: src/components/zones/ZoneCard.tsx
- Aceite: `rg 'opacity-0 group-hover' src/components/zones/ZoneCard.tsx` deve dar 0; em 1366 o selo Desativada fica dentro do cartão
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E108 — Encolher as zonas sem movimento no Fluxo

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: 24 cartões de cerca de 158 px repetem "Sem evento de entrada/saída na janela" e "Permanência: —"; com 200 zonas a página chega a 9.512 px. Sem zona cadastrada, o bloco fica só com o título.
- Usuário percebe: As zonas com gente aparecem primeiro, sem procurar entre dezenas de cartões vazios.
- Evidência: src/pages/CollaboratorFlowMapPage.tsx:247, src/pages/CollaboratorFlowMapPage.tsx:248, src/pages/CollaboratorFlowMapPage.tsx:258, src/pages/CollaboratorFlowMapPage.tsx:311, src/pages/CollaboratorFlowMapPage.tsx:315 (24 mensagens repetidas; 9.512 px em 1366 e 23.100 px em 375 no extremo)
- Mudança: Ordenar com movimento primeiro; zonas sem evento em lista de uma linha (nome e tipo, 40 px) sob "Sem movimento (N)", recolhida acima de 12; tirar a linha "Permanência"; sem zona → EmptyState de '@/components/ui/EmptyState' (type="zones") com botão "Cadastrar zona" para /zones
- Arquivos: src/pages/CollaboratorFlowMapPage.tsx
- Aceite: "Sem evento de entrada/saída na janela" aparece no máximo uma vez; com 200 zonas sem movimento a página fica abaixo de 3.000 px em 1366; sem zona há aviso com botão
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

### E109 — Manter lista de câmeras e configuração lado a lado

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: A lista não tem busca nem rolagem própria: 24 câmeras fazem uma página de 2.226 px e 200 fazem 43.930 px, enquanto a configuração fica presa no topo (384 px); quem escolhe uma câmera do fim não vê nada mudar.
- Usuário percebe: Escolhe a câmera e a configuração aparece na hora, à vista.
- Evidência: src/pages/StreamSettingsPage.tsx:151, src/pages/StreamSettingsPage.tsx:171, src/pages/StreamSettingsPage.tsx:173, src/pages/StreamSettingsPage.tsx:204, src/pages/StreamSettingsPage.tsx:212, src/pages/StreamSettingsPage.tsx:259, src/pages/StreamSettingsPage.tsx:299 (colunas de 384 e 2.012 px; no celular o painel vem depois de toda a lista)
- Mudança: Campo de busca no topo da lista; lista com `max-h-[calc(100vh-14rem)]` overflow-y-auto e cartão lg:sticky lg:top-4 lg:self-start; nome da câmera escolhida como título no alto do painel da direita; no celular, ao escolher, rolar até o painel; bloco vazio h-96 → EmptyState de '@/components/ui/EmptyState' (type="cameras", título "Escolha uma câmera") em altura natural.
- Arquivos: src/pages/StreamSettingsPage.tsx
- Aceite: Com 200 câmeras em 1366 e nenhuma escolhida, a página mede ≤ 1.200 px; ao clicar na última câmera, o nome dela aparece no alto do painel sem rolar.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E033
- Status: [ ]

### E110 — Encolher as listas longas de Operações

- Onda: 6 Demais telas
- Tipo: Correção
- Problema: A página tem 40.628 px a 1366 (53 telas) e 65.897 px no celular; só o par "Tendência do backlog" e "Vigilância da manutenção" ocupa 4.600 px, com um cartão esticado e vazio ao lado do outro.
- Usuário percebe: O administrador percorre a saúde do sistema em poucos segundos, com o pior no alto de cada cartão.
- Evidência: src/pages/OperationsPage.tsx:423, src/components/admin/PartitionBacklogTrendCard.tsx:201, src/components/admin/PartitionBacklogTrendCard.tsx:127, src/components/admin/MaintenanceAlertsCard.tsx:143, src/components/admin/MaintenanceAlertsCard.tsx:77, src/components/admin/CameraHealthCard.tsx:142, src/components/admin/MaintenanceEscalationCard.tsx:202 (4 cartões e 5 listas (Vigilância tem duas) sem limite de exibição; medido com 24 registros simulados por lista)
- Mudança: lista.map → ordenar por gravidade (crítico, atenção, normal; em câmeras: offline, instável, sem dados, online) e mostrar os 5 primeiros, 3 em "Tendência do backlog", com um botão "Ver todos (n)" que abre no próprio cartão; o mesmo limite de 5 em "Últimos alertas"; section da linha 423 com items-start para o cartão curto não esticar
- Arquivos: src/pages/OperationsPage.tsx, src/components/admin/PartitionBacklogTrendCard.tsx, src/components/admin/MaintenanceAlertsCard.tsx, src/components/admin/CameraHealthCard.tsx, src/components/admin/MaintenanceEscalationCard.tsx
- Aceite: Em 1366, com 24 registros por lista, nenhum desses 4 cartões passa de 800 px fechado, e um registro crítico aparece sempre antes dos normais
- Impacto: A · Esforço: M · Risco: B
- Depende de: E017
- Status: [ ]

## Onda 7 — Estados e retorno

20 etapas. Carregando, vazio, erro, confirmação e sucesso que dizem a verdade.

### E111 — Parar de dizer "tudo tranquilo" quando Alertas, Dashboard ou Pânico não carregam

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Em falha de conexão, Alertas diz "Seu sistema está tranquilo!", o Dashboard diz "Tudo tranquilo" e Pânico diz que nunca houve evento, porque nenhuma das três telas lê o erro da busca.
- Usuário percebe: Quem está de plantão não confunde queda do serviço com ausência de emergência.
- Evidência: src/hooks/useAlerts.ts:33, src/pages/DashboardV2.tsx:505, src/hooks/usePanicButton.ts:27, src/pages/AlertsPage.tsx:84, src/pages/DashboardV2.tsx:515, src/pages/PanicEventsPage.tsx:35, src/pages/AlertsPage.tsx:483, src/pages/DashboardV2.tsx:101, src/pages/PanicEventsPage.tsx:142, src/pages/AlertsPage.tsx:487 e mais 1 pontos (3 telas de uso diário, 2 buscas)
- Mudança: Ler o erro da busca (error em useAlerts, que passa a ser limpo no início de cada busca; isError e refetch devolvidos por usePanicButton) → antes do vazio, "Não foi possível carregar os alertas" / "os eventos de pânico" + "Tentar novamente"; em Alertas e em Pânico, com erro e nenhum dado carregado, os cartões de número do alto não são mostrados, para não exibir zero falso; com erro e lista já carregada, a lista continua na tela com o aviso de erro acima dela; no Dashboard, busca sem resultado → "Nenhum alerta para essa busca" + "Limpar"
- Arquivos: src/pages/AlertsPage.tsx, src/hooks/useAlerts.ts, src/pages/DashboardV2.tsx, src/hooks/usePanicButton.ts, src/pages/PanicEventsPage.tsx
- Aceite: Com as buscas falhando, as frases "tranquilo" e "Nenhum evento de pânico" não aparecem nas 3 telas, Alertas e Pânico não mostram cartões com 0 e há botão "Tentar novamente"; quando a nova tentativa dá certo, o aviso de erro some e os cartões voltam
- Impacto: A · Esforço: M · Risco: B
- Depende de: E005
- Status: [ ]

### E112 — Mostrar "Enviando…" e o resultado certo ao acionar o pânico

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: A janela fecha no mesmo clique, antes do resultado, e sucesso e falha usam o mesmo aviso vermelho que some sozinho.
- Usuário percebe: Em emergência, a pessoa vê que o chamado está saindo, se chegou, e repete com um toque se falhou.
- Evidência: src/components/PanicButton.tsx:23, src/hooks/usePanicButton.ts:73, src/components/PanicButton.tsx:24, src/hooks/usePanicButton.ts:78, src/components/PanicButton.tsx:85, src/hooks/usePanicButton.ts:79, src/hooks/usePanicButton.ts:50 (1 componente crítico; 2 avisos no mesmo vermelho) · NÃO VERIFICADO VISUALMENTE
- Mudança: Fechar em onSuccess (event.preventDefault() no clique) e travar o fechamento durante o envio; sucesso → toast.success "Alerta de pânico enviado" com id 'panico' e duration de 8000; falha → janela aberta com "O alerta NÃO foi enviado" e botão "Tentar novamente", mais toast.error com o mesmo id 'panico' e duration: Infinity. O id igual faz o sucesso substituir o aviso de falha e impede que as falhas se empilhem; a duração vai escrita nos dois, porque o sonner herda a anterior. "🚨 ACIONAR PÂNICO" → "Acionar pânico" com ícone; título em text-destructive-soft
- Arquivos: src/components/PanicButton.tsx, src/hooks/usePanicButton.ts
- Aceite: Com resposta atrasada em 3 s a janela mostra "Enviando…" até o fim; em erro continua aberta com "Tentar novamente"; duas falhas seguidas deixam um só aviso; quando a nova tentativa dá certo, o aviso de falha some e fica só o de sucesso, que não é vermelho e fecha sozinho
- Impacto: A · Esforço: P · Risco: M
- Depende de: E068
- Status: [ ]

### E113 — Manter a janela aberta até a resolução do pânico ser gravada

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Ao confirmar, a janela fecha antes da resposta do servidor: se falhar, as observações digitadas se perdem.
- Usuário percebe: Se der erro, o texto continua lá para tentar de novo.
- Evidência: src/pages/PanicEventsPage.tsx:74, src/pages/PanicEventsPage.tsx:75, src/pages/PanicEventsPage.tsx:77 (1 fluxo) · NÃO VERIFICADO VISUALMENTE
- Mudança: Fechar as janelas em onSuccess do mutate; durante o envio, botão com Loader2 e texto "Salvando"; em erro, manter janela e observações
- Arquivos: src/pages/PanicEventsPage.tsx
- Aceite: Com o servidor em erro a janela continua aberta com o texto digitado
- Impacto: A · Esforço: P · Risco: B
- Depende de: E082
- Status: [ ]

### E114 — Parar de pedir "Cadastre sua primeira câmera" quando a busca falha

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: useCameras devolve error, mas nenhuma das 5 telas o lê: com o servidor fora, /cameras convida a cadastrar a primeira câmera de um sistema que já tem dezenas.
- Usuário percebe: O operador entende que houve falha de carregamento, e não que as câmeras sumiram.
- Evidência: src/hooks/useCameras.ts:142, src/pages/CamerasPage.tsx:423, src/pages/CamerasPage.tsx:424, src/pages/CamerasPage.tsx:152, src/pages/DashboardV2.tsx:94, src/pages/StreamSettingsPage.tsx:44, src/pages/FavoriteViewsPage.tsx:50, src/pages/NvrDownloadsPage.tsx:113, src/hooks/useCameras.ts:41, src/pages/FavoriteViewsPage.tsx:80 (1 hook; 5 telas em que a lista de câmeras é o conteúdo ou o filtro principal)
- Mudança: cameras, loading → cameras, loading, error, refetch; com erro e sem câmera carregada, bloco "Não foi possível carregar as câmeras" + "Tentar novamente" no lugar do vazio (inclusive no lugar de FirstCameraEmptyState); com erro e lista já carregada, faixa de erro acima da lista, que continua visível. Em useCameras.ts:41, trocar data ?? `[]` por data ?? `LISTA_VAZIA`, uma constante criada fora do hook: sem isso, clicar num favorito com a lista não carregada põe Visualizações em repetição sem fim.
- Arquivos: src/pages/CamerasPage.tsx, src/pages/DashboardV2.tsx, src/pages/StreamSettingsPage.tsx, src/pages/FavoriteViewsPage.tsx, src/pages/NvrDownloadsPage.tsx, src/hooks/useCameras.ts
- Aceite: Com a busca de câmeras falhando, as 5 telas mostram erro com botão "Tentar novamente", e /cameras não mostra o convite para cadastrar a primeira câmera; com a busca falhando, clicar num favorito não trava a tela
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

### E115 — Não mostrar frota zerada nem "tudo em ordem" quando a verificação falha

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Com a rede fora, a Frota mostra 0 em tudo e uma hora de sincronização inventada, a situação da câmera diz "Tudo em ordem" e Saúde dos Streams diz que nunca verificou.
- Usuário percebe: O gestor distingue "está tudo bem" de "não consegui verificar" e sabe tentar de novo.
- Evidência: src/pages/CameraFleetHealthPage.tsx:134, src/hooks/useStreamHealth.ts:49, src/pages/CameraFleetHealthPage.tsx:108, src/pages/CameraStatusPage.tsx:122, src/pages/CameraFleetHealthPage.tsx:377, src/pages/CameraStatusPage.tsx:174, src/pages/CameraFleetHealthPage.tsx:380, src/pages/CameraStatusPage.tsx:279, src/pages/CameraStatusPage.tsx:194, src/pages/StreamHealthPage.tsx:53 (3 telas; 3 buscas que ignoram o erro (2 em useStreamHealth, 1 na situação da câmera) e 1 tela (Frota) que só avisa por mensagem passageira)
- Mudança: `{` data `}` → `{` data, error `}` nas 2 buscas de useStreamHealth (devolvendo error) e na busca da câmera; na Frota, guardar o erro já lido no catch; erro → "Não foi possível carregar a frota" / "verificar esta câmera" / "verificar as transmissões" + "Tentar novamente", com os números como "—"; lastUpdate começa vazio e a frase de sincronização só aparece depois da primeira carga certa; sem câmeras → "Cadastre uma câmera" com link para /cameras; filtro sem resultado → "Limpar filtros"; câmera inexistente → "Voltar para Câmeras", sem o botão de reiniciar
- Arquivos: src/pages/CameraFleetHealthPage.tsx, src/hooks/useStreamHealth.ts, src/pages/CameraStatusPage.tsx, src/pages/StreamHealthPage.tsx
- Aceite: Com as buscas falhando, os 6 indicadores do topo da Frota mostram "—" e não aparecem "última sincronização", "Tudo em ordem" nem "Nenhum health check"; há "Tentar novamente" nas 3 telas
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

### E116 — Mostrar falha ao criar ou editar zona

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Em /zones, se o servidor recusa a zona, aparecem "Erro ao salvar zona" e "Zona criada" ao mesmo tempo, a janela fecha e o desenho se perde.
- Usuário percebe: O operador sabe na hora que a zona não ficou gravada e o desenho continua na tela para tentar de novo.
- Evidência: src/pages/ZonesPage.tsx:86, src/pages/ZonesPage.tsx:87, src/components/zones/ZoneEditorSheet.tsx:173, src/components/zones/ZoneEditorSheet.tsx:174, src/pages/zones/hooks/useZonesState.ts:176 (2 gravações com sucesso falso (criar e editar), no mesmo ponto) · NÃO VERIFICADO VISUALMENTE
- Mudança: ZonesPage.handleSave devolve o resultado de saveZone; em ZoneEditorSheet, onSave passa a aceitar Promise`<boolean | void>` e, se vier false, não fecha, não mostra sucesso e mantém nome e desenho para salvar de novo; só com sucesso fecha e mostra "Zona criada" ou "Zona atualizada"
- Arquivos: src/pages/ZonesPage.tsx, src/components/zones/ZoneEditorSheet.tsx
- Aceite: Em /zones, com o servidor em erro ao criar e ao editar: janela aberta, desenho mantido, uma mensagem de falha e nenhuma de sucesso
- Impacto: A · Esforço: P · Risco: M
- Depende de: —
- Status: [ ]

### E117 — Parar de avisar "salvo" quando o banco recusou nas Configurações

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Os 2 salvamentos e as 4 limpezas ignoram o error devolvido pelo supabase, que não lança exceção: o aviso verde aparece mesmo com falha.
- Usuário percebe: Se algo não foi salvo ou apagado, a tela diz isso em vez de confirmar.
- Evidência: src/components/settings/useSettingsData.ts:176, src/components/settings/useSettingsData.ts:191, src/components/settings/useSettingsData.ts:206, src/components/settings/useSettingsData.ts:258, src/components/settings/useSettingsData.ts:261, src/components/settings/useSettingsData.ts:262, src/components/settings/useSettingsData.ts:265 (6 gravações sem conferência) · NÃO VERIFICADO VISUALMENTE
- Mudança: await supabase… solto → const `{` error `}` = await supabase…; if (error) throw error, para cair no toast.error já existente
- Arquivos: src/components/settings/useSettingsData.ts
- Aceite: `rg -n '^\s+await supabase' src/components/settings/useSettingsData.ts` deve dar 0
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E118 — Mostrar falha ao remover pessoa, destinatário, foto e notificação

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: 9 ações confirmam sucesso ou ficam mudas sem ler o erro: remover pessoa da lista, ativar e remover destinatário, trocar e remover foto, e as 4 do sino de notificações.
- Usuário percebe: Ninguém acredita ter tirado alguém da lista de bloqueio que continua lá.
- Evidência: src/components/security/SecurityListsPanel.tsx:89, src/hooks/useNotifications.ts:136, src/components/security/SecurityListsPanel.tsx:91, src/hooks/useNotifications.ts:153, src/pages/IncidentNotificationsPage.tsx:182, src/hooks/useNotifications.ts:161, src/pages/IncidentNotificationsPage.tsx:188, src/hooks/useNotifications.ts:169, src/pages/IncidentNotificationsPage.tsx:189, src/hooks/useNotifications.ts:180 e mais 4 pontos (9 gravações em 4 arquivos) · NÃO VERIFICADO VISUALMENTE
- Mudança: await solto → const `{` error `}`; if (error) toast.error(...) e return, antes do aviso de sucesso; no sino, só mudar a lista local depois do sucesso
- Arquivos: src/components/security/SecurityListsPanel.tsx, src/pages/IncidentNotificationsPage.tsx, src/hooks/useAvatarUpload.ts, src/hooks/useNotifications.ts
- Aceite: `rg -n '^\s+await supabase($|\.from)' src/components/security/SecurityListsPanel.tsx src/pages/IncidentNotificationsPage.tsx src/hooks/useAvatarUpload.ts src/hooks/useNotifications.ts` deve dar 0 (hoje 9); com o servidor em erro, cada ação mostra falha e o item continua na lista
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E119 — Pedir confirmação ao excluir alertas

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Excluir alerta é imediato em 3 pontos (seleção em lote, menu do cartão e janela de detalhes), e em lote apaga de uma vez todos os marcados, inclusive os de outras páginas.
- Usuário percebe: Um clique errado não apaga mais registro de segurança.
- Evidência: src/pages/AlertsPage.tsx:414, src/pages/AlertsPage.tsx:471, src/pages/AlertsPage.tsx:512, src/components/alerts/AlertDetailsDialog.tsx:93 (3 caminhos de exclusão) · NÃO VERIFICADO VISUALMENTE
- Mudança: onClick direto → ConfirmDialog variant="destructive". Em lote: título "Excluir `{n}` alertas?", com a quantidade marcada, e botão "Excluir alertas". Para um só (menu do cartão, janela de detalhes e lote com 1 marcado): título "Excluir este alerta?", com o texto do alerta na descrição, e botão "Excluir alerta".
- Arquivos: src/pages/AlertsPage.tsx
- Aceite: Nenhuma exclusão chega ao backend sem passar pelo diálogo; o diálogo cita a quantidade ou o alerta
- Impacto: A · Esforço: P · Risco: B
- Depende de: E005, E065
- Status: [ ]

### E120 — Pedir confirmação ao excluir gravações e itens de configuração

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: 15 botões de excluir ou restaurar agem no primeiro clique, várias lixeiras com 28 px ao lado do lápis de editar, e excluir as gravações selecionadas pode apagar a página inteira sem perguntar. Outras 3 exclusões usam a janela cinza do navegador.
- Usuário percebe: Agendamento, máscara, zona, regra, meta, pessoa em lista de observação, placa, veículo ou gravação só some depois de confirmar, sempre na mesma janela.
- Evidência: src/pages/SchedulesPage.tsx:132, src/pages/RecordingsPage.tsx:389, src/pages/RecordingsPage.tsx:274, src/components/face-recognition/FaceWatchlistPanel.tsx:89, src/pages/TimelapsePage.tsx:170, src/pages/MotionMasksPage.tsx:200, src/components/ppe/PPEZonesTab.tsx:195, src/components/favorite-views/FavoriteViewsBar.tsx:75, src/components/ptz/PtzPatrolsPanel.tsx:155, src/components/cameras/CameraDetectionRulesManager.tsx:504 e mais 9 pontos (15 ações sem confirmação e 3 com a janela do navegador)
- Mudança: `onClick={() => remove(id)}` → abrir ConfirmDialog com o nome do item ("Excluir o agendamento Portaria Principal?"); em lote, "Excluir `{n}` gravações? Não dá para desfazer."; os 3 confirm() do navegador (destinatário, agente, veículo) → o mesmo ConfirmDialog. Nos casos 0005 e 0006 de `src/pages/__tests__/RecordingsPage.clips.test.tsx`, acrescentar o clique no botão de confirmar da janela depois de "Excluir (n)", mantendo o que eles conferem. Em Metas, "Restaurar padrão" pergunta "Voltar todas as metas ao padrão? As suas serão apagadas."; em Limites de alerta, "Remover personalização" cita a câmera; na planta, "Remover da planta" avisa que posição e ângulo se perdem.
- Arquivos: src/pages/RecordingsPage.tsx, src/pages/SchedulesPage.tsx, src/pages/TimelapsePage.tsx, src/components/face-recognition/FaceWatchlistPanel.tsx, src/pages/MotionMasksPage.tsx, src/components/ppe/PPEZonesTab.tsx, src/components/favorite-views/FavoriteViewsBar.tsx, src/components/ptz/PtzPatrolsPanel.tsx, src/components/cameras/CameraDetectionRulesManager.tsx, src/components/license-plate/PlateRegistrationForm.tsx, src/components/license-plate/PlateDetectionList.tsx, src/components/monitor-groups/MonitorGroupEditor.tsx, src/pages/IncidentNotificationsPage.tsx, src/pages/LocalAgentsPage.tsx, src/components/license-plate/useLicensePlateData.ts, src/pages/LicensePlatePage.tsx, `src/pages/__tests__/RecordingsPage.clips.test.tsx`, src/pages/GoalsAlertsPage.tsx, src/pages/StreamAlertThresholdsPage.tsx, src/components/emap/PlacementInspector.tsx
- Aceite: Em cada uma das 18 ações o primeiro clique abre a confirmação com o nome ou a quantidade; `rg -nP '(?<!\.)\bconfirm\(' src -g '!**/__tests__/**'` deve dar 0 (hoje 3); `npx vitest run src/pages/__tests__/RecordingsPage.clips.test.tsx` passa
- Impacto: A · Esforço: M · Risco: B
- Depende de: E065
- Status: [ ]

### E121 — Pedir confirmação ao revogar acessos e chaves

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: 7 ações que cortam acesso rodam no primeiro clique: agente, convite, permissão, chave de integrador, chave da câmera (gerar e revogar) e consentimento biométrico.
- Usuário percebe: Ninguém derruba uma câmera ou integração por engano.
- Evidência: src/pages/LocalAgentsPage.tsx:250, src/components/collab/CollabInvitesCard.tsx:271, src/components/permissions/CapabilityGrantsCard.tsx:289, src/components/api-keys/ApiKeysPanel.tsx:219, src/components/cameras/CameraIngestPushCard.tsx:173, src/components/cameras/CameraIngestPushCard.tsx:179, src/components/people/PersonDetailsDialog.tsx:224 (7 ações)
- Mudança: execução direta → ConfirmDialog com nome e consequência, ex.: "A câmera para de publicar até ser reconfigurada."
- Arquivos: src/pages/LocalAgentsPage.tsx, src/components/collab/CollabInvitesCard.tsx, src/components/permissions/CapabilityGrantsCard.tsx, src/components/api-keys/ApiKeysPanel.tsx, src/components/cameras/CameraIngestPushCard.tsx, src/components/people/PersonDetailsDialog.tsx
- Aceite: As 7 ações abrem diálogo que cita o item e a consequência
- Impacto: A · Esforço: M · Risco: B
- Depende de: E065
- Status: [ ]

### E122 — Pedir confirmação ao armar ou desarmar todos os canais

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: "Armar todos" e "Desarmar todos" têm o mesmo peso, ficam lado a lado e agem no primeiro clique em todos os canais do NVR.
- Usuário percebe: Um clique errado não desliga a vigilância de um prédio.
- Evidência: src/pages/NvrDetailPage.tsx:625, src/pages/NvrDetailPage.tsx:712, src/pages/NvrDetailPage.tsx:725, src/pages/NvrDetailPage.tsx:655, src/pages/NvrDetailPage.tsx:661 (2 botões; 24 canais por clique)
- Mudança: clique direto → ConfirmDialog "Desarmar os 24 canais de `{NVR}?` Os alertas param até você armar de novo."; Armar = outline, Desarmar = ghost com text-destructive-soft; avisos sem emoji nem mensagem técnica
- Arquivos: src/pages/NvrDetailPage.tsx
- Aceite: Os dois botões abrem confirmação com a quantidade de canais
- Impacto: A · Esforço: P · Risco: B
- Depende de: E001, E065
- Status: [ ]

### E123 — Dizer o que vai ser apagado na limpeza de dados

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: As três limpezas (alertas, histórico, eventos de zonas) abrem a mesma janela "Confirmar Limpeza… Todos os dados serão permanentemente removidos", sem dizer qual; e os três botões Limpar têm o mesmo desenho neutro.
- Usuário percebe: Antes de apagar para sempre, a pessoa lê exatamente o que some.
- Evidência: src/pages/SettingsPage.tsx:145, src/pages/SettingsPage.tsx:147, src/pages/SettingsPage.tsx:156, src/components/settings/SystemSettingsTab.tsx:127 (3 ações, 1 texto genérico) · NÃO VERIFICADO VISUALMENTE
- Mudança: Título e texto por tipo: "Apagar todos os alertas?", "Apagar análises e reconhecimentos?", "Apagar contagens e eventos de zonas?", com a quantidade quando já conhecida (stats.totalAlerts); botão final repete a ação ("Apagar alertas"); botões da lista com text-destructive-soft.
- Arquivos: src/pages/SettingsPage.tsx, src/components/settings/SystemSettingsTab.tsx
- Aceite: `rg -n 'Todos os dados serão' src/pages/SettingsPage.tsx = 0 e cada tipo abre um título diferente.`
- Impacto: A · Esforço: P · Risco: B
- Depende de: E065
- Status: [ ]

### E124 — Mostrar erro, e não zero, nas telas de análise e gestão

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: 11 telas ou painéis tratam falha como lista vazia ou zero, e 18 buscas descartam o erro devolvido pelo banco, então nada consegue avisar.
- Usuário percebe: Relatório zerado por falha de rede deixa de parecer resultado real.
- Evidência: src/pages/WeeklyReportPage.tsx:109, src/pages/WeeklyReportPage.tsx:125, src/pages/WeeklyReportPage.tsx:139, src/pages/EventAlertsDashboardPage.tsx:84, src/pages/ProductivityDashboardPage.tsx:80, src/pages/GoalsAlertsPage.tsx:62, src/pages/GoalsAlertsPage.tsx:259, src/pages/CollaboratorFlowMapPage.tsx:40, src/pages/CollaboratorFlowMapPage.tsx:58, src/pages/TestModePage.tsx:92 e mais 14 pontos (11 telas ou painéis; 18 buscas em 9 arquivos que engolem o erro do banco)
- Mudança: const `{` data `}` = await … → const `{` data, error `}` = await …; if (error) throw error. Em useJourneyData.ts, o catch que hoje registra o erro e devolve lista vazia passa a registrar e relançar o erro (throw err), senão a falha continua parecendo lista vazia. Exceção: nas 3 buscas que só completam um nome ou endereço (useReferenceFaceMatch, useAgentHealingTrail, RelayCameraTestCard), ler o error, registrar no log e manter a lista. Os hooks useJourneyData, useRecognitionData e useBehaviorAnalysis passam a devolver isError e refetch. Criar src/components/ui/EstadoErro.tsx (ícone, "Não foi possível carregar `{itens}`", botão "Tentar novamente") e mostrá-lo no lugar da lista ou do gráfico, lendo isError e refetch, nas 11 telas: WeeklyReportPage, EventAlertsDashboardPage, ProductivityDashboardPage, GoalsAlertsPage, CollaboratorFlowMapPage, TestModePage, LocalAgentsPage, RecognitionAnalytics, RecognitionLogsPage, BehaviorDetectionPage e JourneyReportsPage. Em Metas, enquanto as metas gravadas carregam ou se a leitura falha, "Salvar metas" fica desativado e o aviso ganha "Tentar novamente": hoje salvar nessa hora troca as metas gravadas pelas do padrão.
- Arquivos: src/components/ui/EstadoErro.tsx (novo), src/pages/GoalsAlertsPage.tsx, src/pages/CollaboratorFlowMapPage.tsx, src/hooks/usePtzControl.ts, src/hooks/useReferenceFaceMatch.ts, src/hooks/useAgentHealingTrail.ts, src/components/AutomationRulesManager.tsx, src/components/GlobalSearch.tsx, src/components/journey/useJourneyData.ts, src/components/local-agents/RelayCameraTestCard.tsx, src/pages/WeeklyReportPage.tsx, src/pages/EventAlertsDashboardPage.tsx, src/pages/ProductivityDashboardPage.tsx, src/pages/TestModePage.tsx, src/pages/LocalAgentsPage.tsx, src/components/RecognitionAnalytics.tsx, src/components/recognition-logs/useRecognitionData.ts, src/components/behavior/useBehaviorAnalysis.ts, src/pages/JourneyReportsPage.tsx, src/pages/RecognitionLogsPage.tsx, src/pages/BehaviorDetectionPage.tsx, src/hooks/useKpiGoals.ts, src/pages/goals-alerts/GoalsSettingsPanel.tsx
- Aceite: Com o servidor em erro, cada uma das 11 telas mostra "Tentar novamente"; em Metas, com a leitura em erro, "Salvar metas" não responde; `rg -n 'const \{ data(: \w+)? \} = await' src/pages/GoalsAlertsPage.tsx src/pages/CollaboratorFlowMapPage.tsx src/hooks/usePtzControl.ts src/hooks/useReferenceFaceMatch.ts src/hooks/useAgentHealingTrail.ts src/components/AutomationRulesManager.tsx src/components/GlobalSearch.tsx src/components/journey/useJourneyData.ts src/components/local-agents/RelayCameraTestCard.tsx` deve dar 0
- Impacto: A · Esforço: G · Risco: B
- Depende de: —
- Status: [ ]

### E125 — Mostrar erro nas telas que só avisam por mensagem passageira

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Essas telas buscam sem useQuery e, na falha, avisam no máximo por alguns segundos; depois fica o texto "Nenhum… ainda. Crie um para começar".
- Usuário percebe: Quem olha a tela um minuto depois da queda ainda vê que os dados não carregaram.
- Evidência: src/pages/SchedulesPage.tsx:73, src/pages/TimelapsePage.tsx:125, src/components/AutomationRulesManager.tsx:171, src/pages/ZonesPage.tsx:238, src/pages/PeoplePage.tsx:187, src/pages/RecordingsPage.tsx:573, src/components/ppe/PPEZonesTab.tsx:158, src/pages/UserManagementPage.tsx:214, src/components/security/AuditLogTable.tsx:111, src/hooks/useCameraSchedules.ts:71 e mais 1 pontos (9 telas)
- Mudança: toast.error sozinho → guardar error no hook e devolvê-lo junto com a função de buscar de novo; a tela mostra o EstadoErro da etapa E124 ("Não foi possível carregar `{itens}`" + "Tentar novamente") antes de testar lista vazia
- Arquivos: src/pages/SchedulesPage.tsx, src/hooks/useCameraSchedules.ts, src/pages/TimelapsePage.tsx, src/hooks/useTimelapse.ts, src/components/AutomationRulesManager.tsx, src/hooks/useRules.ts, src/pages/ZonesPage.tsx, src/pages/zones/hooks/useZonesState.ts, src/hooks/useZoneDetection.ts, src/pages/PeoplePage.tsx, src/components/people/usePeopleData.ts, src/pages/RecordingsPage.tsx, src/pages/PPEPage.tsx, src/components/ppe/PPEZonesTab.tsx, src/hooks/usePPEDetection.ts, src/pages/UserManagementPage.tsx, src/pages/SecurityPage.tsx, src/components/security/AuditLogTable.tsx, src/hooks/useAuditLogs.ts
- Aceite: Com o servidor em erro, as 9 rotas mostram "Tentar novamente" e nenhuma mostra o convite para criar o primeiro item
- Impacto: A · Esforço: G · Risco: B
- Depende de: E124
- Status: [ ]

### E126 — Adotar um único estado vazio

- Onda: 7 Estados e retorno
- Tipo: Padronização
- Problema: Existem 3 EmptyState exportados e um quarto escrito dentro do painel de Listas de Observação; o indicado como padrão (ui/) tem 0 usos reais. Outros vazios são feitos à mão, com ícone de 32 a 80 px e contraste de até 1,61:1.
- Usuário percebe: Toda lista vazia explica o motivo e mostra o próximo passo do mesmo jeito.
- Evidência: src/components/ui/EmptyState.tsx:36, src/components/ui/EmptyState.tsx:212, src/components/ui/EmptyState.tsx:255, src/components/EmptyState.tsx:18, src/components/common/EmptyState.tsx:21, src/components/index.ts:10, src/components/face-recognition/FaceWatchlistPanel.tsx:42, src/components/common/index.ts:13, src/pages/ZonesPage.tsx:29, src/components/dashboard/DashboardAlerts.tsx:13 e mais 8 pontos (3 versões e 1 cópia local; 7 usos em 6 arquivos a migrar; ícone de 32 a 80 px em 7 vazios feitos à mão) · NÃO VERIFICADO VISUALMENTE
- Mudança: src/components/ui/EmptyState.tsx: type opcional, aceitar icon, sem pulso infinito nem Plus fixo, ícone h-12 w-12 text-muted-foreground sem opacidade; apontar os 7 usos para '@/components/ui/EmptyState', trocar os 7 vazios com ícone próprio e a cópia local de FaceWatchlistPanel, tirar os reexports de src/components/index.ts e src/components/common/index.ts e apagar as outras duas versões
- Arquivos: src/components/ui/EmptyState.tsx, src/components/ui/index.ts, src/components/EmptyState.tsx (apagar), src/components/common/EmptyState.tsx (apagar), src/components/index.ts, src/components/common/index.ts, src/components/cameras/CameraSetupWizard.tsx, src/components/dashboard/DashboardAlerts.tsx, src/pages/AlertsPage.tsx, src/pages/CamerasPage.tsx, src/pages/TestModePage.tsx, src/pages/ZonesPage.tsx, `src/pages/__tests__/CamerasPage.monitorGroups.test.tsx`, src/pages/NvrDetailPage.tsx, src/pages/PeoplePage.tsx, src/pages/RecordingsPage.tsx, src/components/widgets/AlertsListWidget.tsx, src/components/heatmap/HeatmapMatrixTab.tsx, src/components/VideoStreamPlayer.tsx, src/components/MultiCameraRecognition.tsx, src/components/LiveFaceRecognition.tsx, src/components/face-recognition/FaceWatchlistPanel.tsx
- Aceite: `find src -name EmptyState.tsx | wc -l` deve dar 1 (hoje 3); `rg -n "from '@/components/(common/)?EmptyState'" src` deve dar 0; `npm run type-check:strict` passa; `rg -n 'function EmptyState' src/components/face-recognition` deve dar 0
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

### E127 — Fazer o painel Listas de Observação mostrar números e falhas de verdade

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: O painel abre a própria cópia dos eventos, separada da que a página alimenta: "Total analisado", "Blacklist", "Visitas VIP" e "Similaridade media" ficam sempre em 0 e a aba de histórico, sempre vazia. Se a consulta falha, ele diz "Nenhuma pessoa na blacklist".
- Usuário percebe: Os números do painel acompanham o que a câmera reconheceu, e uma falha aparece como falha, não como lista vazia.
- Evidência: src/components/face-recognition/FaceWatchlistPanel.tsx:117, src/pages/FaceRecognitionPage.tsx:61, src/components/face-recognition/FaceWatchlistPanel.tsx:127, src/components/face-recognition/FaceWatchlistPanel.tsx:133, src/pages/FaceRecognitionPage.tsx:353, src/hooks/useFaceRecognitionAlerts.ts:121, src/hooks/useFaceRecognitionAlerts.ts:147, src/hooks/useFaceRecognitionAlerts.ts:193, src/hooks/useRealtimeRecognition.ts:309 (2 cópias do mesmo estado; 4 números e 1 aba que nunca mudam; 2 consultas sem tratamento de erro)
- Mudança: useFaceRecognitionAlerts passa a ser chamado uma vez, em FaceRecognitionPage, e o resultado vai para o painel por propriedade. Os 4 números e a aba de histórico aparecem só na aba Webcam, a única que registra esses eventos. loadBlacklist e loadVIPList leem o error da resposta; o painel mostra esqueleto ao carregar e EstadoErro com "Tentar novamente" ao falhar. Como a cópia única passa a ter as listas carregadas, sai o toast de useFaceRecognitionAlerts.ts:193, para não repetir o aviso que useRealtimeRecognition.ts:309 já dá. O toast de VIP (linha 205), que hoje nunca dispara porque a lista está vazia, passaria a sair a cada captura de 2 segundos: guardar em um useRef a hora do último aviso por pessoa e só avisar de novo depois de 60 segundos, com o texto "VIP: `{nome}` chegou", sem emoji.
- Arquivos: src/pages/FaceRecognitionPage.tsx, src/components/face-recognition/FaceWatchlistPanel.tsx, src/hooks/useFaceRecognitionAlerts.ts, `src/hooks/__tests__/useFaceRecognitionAlerts.test.tsx`
- Aceite: Na aba Webcam, um rosto reconhecido soma 1 em "Total analisado" e aparece no histórico; com a consulta em erro o painel mostra a falha e "Tentar novamente", nunca "Nenhuma pessoa"; pessoa bloqueada gera um único aviso por detecção; uma pessoa VIP parada diante da câmera gera no máximo um aviso por minuto; `rg -n "useFaceRecognitionAlerts\(\{" src/pages/FaceRecognitionPage.tsx src/components/face-recognition` deve dar 1 (hoje 2)
- Impacto: A · Esforço: M · Risco: M
- Depende de: E124, E126
- Status: [ ]

### E128 — Trocar o texto técnico de erro por frase em português

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: 37 trechos de tela e cerca de 115 avisos mostram a mensagem crua do banco ou da rede, em geral sem botão para tentar de novo.
- Usuário percebe: Em vez de "permission denied for table", a pessoa lê o que falhou e o que fazer.
- Evidência: src/pages/NvrsPage.tsx:79, src/pages/IncidentNotificationsPage.tsx:167, src/pages/CspReportsDashboardPage.tsx:118, src/pages/Auth.tsx:202, src/pages/AlarmSchemesPage.tsx:131, src/pages/UserManagementPage.tsx:116, src/pages/EvidenceExportsPage.tsx:91, src/pages/MonitoringCentersPage.tsx:137, src/pages/NightSuspiciousEventsPage.tsx:97, src/components/settings/InsightFaceMigrationBanner.tsx:59 e mais 4 pontos (37 trechos de tela; cerca de 115 avisos em 60 arquivos) · NÃO VERIFICADO VISUALMENTE
- Mudança: Criar mensagemDeErro(err, ação), que devolve "Não foi possível salvar o destinatário. Tente novamente.". No mesmo arquivo, criar a classe ErroParaUsuario, que estende Error: quando o erro é dela, mensagemDeErro devolve a própria frase. Os throw new Error com frase em português escrita pelo app ("Uma patrulha precisa de ao menos 2 paradas", "Duração inválida (5–1440 minutos)", "Sessão expirada") e os textos de useSaveAlarmScheme e useAlarmTreatment passam a usar ErroParaUsuario, para o aviso continuar dizendo o que corrigir. Em useCollabSilence, describeError passa a receber o erro inteiro e a devolver a frase traduzida ou, sem tradução, a de mensagemDeErro. Na tela, o EstadoErro da etapa E124 com essa frase + "Tentar novamente" e o texto técnico em "Detalhes técnicos" recolhido; no aviso, toast.error(err.message) → toast.error(mensagemDeErro(err, ação)), com o detalhe no log. No aviso de Metas (linha 184) o texto técnico vai para "Detalhes técnicos"; na Conferência de atestado (linha 160) a falha de conexão vira "Não conferida: falha de conexão" com "Conferir de novo".
- Arquivos: src/lib/mensagemDeErro.ts (novo), src/pages/NvrsPage.tsx, src/pages/IncidentNotificationsPage.tsx, src/pages/CspReportsDashboardPage.tsx, src/pages/Auth.tsx, src/pages/AlarmSchemesPage.tsx, src/pages/UserManagementPage.tsx, src/pages/EvidenceExportsPage.tsx, src/pages/MonitoringCentersPage.tsx, src/pages/NightSuspiciousEventsPage.tsx, src/pages/NvrDownloadHistoryPage.tsx, src/components/VideoStreamPlayer.tsx, src/components/settings/InsightFaceMigrationBanner.tsx, `src/components/admin/*Card.tsx`, src/components, src/hooks e src/pages: arquivos que o comando do aceite listar, src/pages/GoalsAlertsPage.tsx, src/pages/AttestationConferencePage.tsx
- Aceite: Com a busca forçada a falhar, a tela mostra frase em português e botão de repetir; criar patrulha com 1 parada continua mostrando "Uma patrulha precisa de ao menos 2 paradas"; `rg -nP '(toast\.\w+\(|description:).*(\berr|\berror|Error\)|[a-z]Err(or)?|\be)\)?\??\.message' src -g '!**/__tests__/**' | rg -v describeGovernanceError` deve dar 0
- Impacto: A · Esforço: G · Risco: B
- Depende de: E124
- Status: [ ]

### E129 — Dizer uma coisa só sobre a conexão

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Com o servidor fora, a tela mostra "Online" verde em 2 lugares, o menu mostra "0" e "Seguro" em verde e só a faixa avisa "Sem contato com o servidor".
- Usuário percebe: O sistema não dá duas respostas opostas sobre estar no ar.
- Evidência: src/components/Header.tsx:68, src/hooks/useSidebarStatus.ts:139, src/hooks/useOnlineStatus.ts:13, src/hooks/useSidebarStatus.ts:142, src/components/OfflineIndicator.tsx:143, src/components/sidebar/config/categories.ts:200, src/lib/systemStatus.ts:28, src/components/sidebar/config/categories.ts:201, src/components/sidebar/config/categories.ts:262 (3 indicadores de conexão, 7 contadores do menu)
- Mudança: Header: selo só quando sem internet; rodapé do menu: "Online" → "Internet ok"; contadores: alertsData || 0 → expor hasError e, com erro, "Sem dados" neutro sem contagem; a faixa de status é a fonte única sobre o servidor
- Arquivos: src/components/Header.tsx, src/components/OfflineIndicator.tsx, src/hooks/useSidebarStatus.ts, src/components/sidebar/hooks/useSidebarState.ts, src/components/sidebar/config/categories.ts
- Aceite: Com o servidor em erro, não há "Online" nem "Seguro" em verde e nenhum selo do menu mostra 0
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E130 — Tirar do Perfil o que não é verdade

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Quatro números fixos no código (12 câmeras, 47 alertas, 98%, 30 dias), o cargo "Administrador" para qualquer pessoa e 2 chaves que nunca são salvas aparecem como reais; e, se a busca falha, o nome aparece vazio e Salvar apaga o nome gravado.
- Usuário percebe: Cargo certo, nenhum número inventado e ninguém apaga o próprio nome por queda de conexão.
- Evidência: src/pages/ProfilePage.tsx:181, src/pages/ProfilePage.tsx:43, src/pages/ProfilePage.tsx:301, src/pages/ProfilePage.tsx:49, src/pages/ProfilePage.tsx:305, src/pages/ProfilePage.tsx:67, src/pages/ProfilePage.tsx:309, src/pages/ProfilePage.tsx:313, src/pages/ProfilePage.tsx:267, src/pages/ProfilePage.tsx:280 (4 números, 1 cargo, 2 chaves e 1 busca sem tratamento de erro)
- Mudança: "Estatísticas de Uso" → remover; "Administrador" → rótulo de useUserRole, com o mapa `ROLE_LABELS` de AcessoNegado.tsx, que passa para src/lib/rotulosDeCargo.ts e é importado pelas duas telas; o selo do cargo só aparece depois que o cargo e o perfil carregaram, porque useUserRole devolve "Visualizador" enquanto carrega ou quando falha; chaves → remover e, para gerente ou acima, link "Configurar notificações"; falha na busca → "Não foi possível carregar seu perfil" + "Tentar novamente", com campo e Salvar desligados até carregar e sem selo de cargo
- Arquivos: src/pages/ProfilePage.tsx, src/pages/AcessoNegado.tsx, src/lib/rotulosDeCargo.ts (novo)
- Aceite: `rg -n '>(12|47|98%|30)<|emailNotifications|pushNotifications' src/pages/ProfilePage.tsx` deve dar 0; operador vê "Operador"; com o servidor em erro o Salvar fica desligado e nenhum cargo aparece
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

## Onda 8 — Navegação e acessibilidade

10 etapas. Nome único de tela, teclado, foco e leitor de tela.

### E131 — Usar uma lista única de nomes de tela no menu, no caminho, no título e na aba

- Onda: 8 Navegação e acessibilidade
- Tipo: Padronização
- Problema: O nome das telas está copiado em 10 listas: 58 das 65 telas têm 2 ou mais nomes, 34 não mostram caminho e 17 de 27 mostram a categoria errada (16 delas nem existem no menu). Na aba do navegador, 25 telas repetem a marca duas vezes e /users e /notification-settings ficam sem nome nenhum, porque index.html:25 agora nasce vazio e o PageMeta delas só existe durante o carregamento.
- Usuário percebe: A mesma tela tem um nome só em todo lugar, e o topo sempre diz onde a pessoa está.
- Evidência: src/components/Breadcrumbs.tsx:12, src/components/sidebar/config/categories.ts:274, src/components/Breadcrumbs.tsx:144, index.html:25, src/components/PageMeta.tsx:24, src/pages/UserManagementPage.tsx:127, src/pages/NotificationSettingsPage.tsx:33, src/components/Breadcrumbs.tsx:65, src/components/ui/RouteAnnouncer.tsx:9, src/components/Breadcrumbs.tsx:26 e mais 16 pontos (10 listas; 58 de 65 telas com nomes diferentes; 34 sem caminho; 17 categorias erradas; 25 abas com a marca repetida; 2 telas sem nome na aba)
- Mudança: Criar um registro por rota (nome, nome curto para o celular, categoria do menu, descrição) cobrindo as 65 telas, inclusive as com :id; as 10 listas, o PageHeader e o PageMeta passam a ler dele. Regra do nome: vale o nome do menu de hoje, com os termos da tabela A9 do padrão; /people = "Colaboradores"; única exceção: "Dashboard" continua "Dashboard". Regra da categoria: tela do menu usa a categoria do menu; tela filha (/cameras/novo, /cameras/:id, /cameras/:id/status, /nvrs/:id) usa a da tela-mãe; /playback, /playback/downloads e /playback/downloads/history = Monitoramento; /profile, /help e as outras telas fora do menu ficam sem categoria, só com início e nome. Aba: "Nome da tela · VISÃO", com a marca uma vez só; tela com :id mantém o nome do item na frente ("Portaria · Status da câmera · VISÃO"); em página pública fora do registro, o PageMeta usa o título recebido e retira dele a marca antes de acrescentar "· VISÃO". No index.html, o título vazio passa a ser VISÃO. Em /users e /notification-settings o PageMeta sai do ramo de carregamento e vai para o retorno principal. Em Uso da API, Relatórios CSP, Fora da Área e Alertas Noturnos sai o título de aba escrito à mão com Helmet.
- Arquivos: src/config/rotas.ts (novo), src/components/Breadcrumbs.tsx, src/components/ui/RouteAnnouncer.tsx, src/contexts/HistoryContext.tsx, src/components/sidebar/config/categories.ts, src/components/navigation/bottomNavData.ts, src/components/search/searchHelpers.tsx, src/components/SwipeableView.tsx, src/components/widgets/QuickActionsWidget.tsx, src/hooks/useGlobalShortcuts.ts, src/pages/CLSReportPage.tsx, src/components/PageMeta.tsx, src/components/layout/PageHeader.tsx, index.html, src/pages/UserManagementPage.tsx, src/pages/NotificationSettingsPage.tsx, src/pages/ApiUsageDashboardPage.tsx, src/pages/CspReportsDashboardPage.tsx, src/pages/OutOfAreaEventsPage.tsx, src/pages/NightSuspiciousEventsPage.tsx
- Aceite: Mudar um nome no registro muda menu, caminho, título, aba e busca; toda tela interna, menos o Dashboard, mostra caminho; as telas do menu e suas filhas mostram uma das 5 categorias do menu, e as que estão fora dele (/profile, /help) mostram só início e nome; nenhuma aba fica sem nome nem repete a marca; `rg -n '<title>' src/pages -g '!{PricingPage,ApiDocsPage}.tsx'` deve dar 0 (hoje 4)
- Impacto: A · Esforço: G · Risco: M
- Depende de: E007, E047
- Status: [ ]

### E132 — Diferenciar os itens de menu que se confundem

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: 2 itens do menu se chamam "Notificações"; "Regras" abre uma tela chamada "Segurança"; "Automação" abre "Regras de Automação" e "Alertas de Evento" abre "Dashboard de Alertas".
- Usuário percebe: O usuário clica em "Regras" e encontra registros de auditoria.
- Evidência: src/components/sidebar/config/categories.ts:140, src/components/sidebar/config/categories.ts:393, src/components/sidebar/config/categories.ts:158, src/components/sidebar/config/categories.ts:166, src/pages/SecurityPage.tsx:123, src/pages/EventAlertsDashboardPage.tsx:181, src/pages/IncidentNotificationsPage.tsx:228, src/pages/NotificationSettingsPage.tsx:64, src/pages/AutomationRulesPage.tsx:27 (5 itens) · NÃO VERIFICADO VISUALMENTE
- Mudança: Menu: "Envios de alerta" (/notificacoes), "Canais de notificação" (/notification-settings), "Auditoria e acesso" (/security), "Regras de automação", "Alertas de evento"; o título da tela usa o mesmo texto.
- Arquivos: src/config/rotas.ts, src/components/sidebar/config/categories.ts, src/components/navigation/bottomNavData.ts, src/pages/SecurityPage.tsx, src/pages/EventAlertsDashboardPage.tsx, src/pages/IncidentNotificationsPage.tsx, src/pages/NotificationSettingsPage.tsx, src/pages/AutomationRulesPage.tsx
- Aceite: Nenhum par de itens tem o mesmo nome e o título da tela é igual ao item clicado nas 5 telas.
- Impacto: A · Esforço: P · Risco: M
- Depende de: E131
- Status: [ ]

### E133 — Deixar um título principal por página, no topo

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: /license-plate tem 2 títulos principais, /recordings traz o seu a 2.557px do topo e o da página 404 é só o número.
- Usuário percebe: Em Gravações é preciso rolar mais de 3 telas para chegar ao título e à lista.
- Evidência: src/pages/LicensePlatePage.tsx:61, src/components/ALPRDashboard.tsx:148, src/pages/RecordingsPage.tsx:357, src/pages/RecordingsPage.tsx:368, src/pages/NotFound.tsx:53 (3 telas)
- Mudança: Placas: segundo título vira h2 "Resumo". Gravações: título e filtros primeiro, retenção recolhida no fim. 404: h1 "Página não encontrada", número como enfeite.
- Arquivos: src/components/ALPRDashboard.tsx, src/pages/RecordingsPage.tsx, src/pages/NotFound.tsx
- Aceite: Um h1 por página, visível sem rolar em 1366×768.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E047
- Status: [ ]

### E134 — Dar nome aos 48 botões que só têm ícone

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: Cerca de 48 botões vivos têm só o ícone, sem aria-label nem dica; o axe conta botões sem nome em 34 de 78 rotas (201 nós em 1366, somando seletores e chaves).
- Usuário percebe: Leitor de tela anuncia apenas "botão", e quem usa mouse não descobre o que lápis, frasco ou cópia fazem.
- Evidência: src/components/automation/RuleCard.tsx:112, src/components/automation/RuleCard.tsx:115, src/components/ppe/PPEZonesTab.tsx:195, src/components/recognition-logs/RecognitionLogsTable.tsx:116, src/pages/LocalAgentsPage.tsx:255, src/pages/IncidentNotificationsPage.tsx:339, src/pages/BandwidthMonitorPage.tsx:75, src/components/CameraModal.tsx:131 (~48 botões)
- Mudança: Colocar aria-label com verbo + item ("Excluir regra Turno da Noite") e Tooltip com o mesmo texto em cada botão que só tem ícone dos arquivos listados.
- Arquivos: src/components/automation/RuleCard.tsx, src/components/automation/RuleFormDialog.tsx, src/components/RuleActionLogPanel.tsx, src/components/RuleExecutionHistory.tsx, src/components/CameraModal.tsx, src/components/AnalysisResultsOverlay.tsx, src/components/WebcamCapture.tsx, src/components/BottomNavigation.tsx, src/components/SearchInput.tsx, src/components/common/SearchInput.tsx, src/components/sidebar/components/SidebarFooter.tsx, src/components/widgets/WidgetCatalog.tsx, src/components/notification-settings/ChannelsTab.tsx, src/components/cameras/CameraDetailView.tsx, src/components/cameras/CameraDetectionRulesManager.tsx, src/components/cameras/EnhancedCameraGrid.tsx, src/components/ptz/PtzControlPanel.tsx, src/components/ptz/PtzPatrolsPanel.tsx, src/components/ptz/PtzSetupWizard.tsx, src/components/recognition-logs/RecognitionLogsTable.tsx, src/components/license-plate/PlateDetectionList.tsx, src/components/license-plate/PlateRegistrationForm.tsx, src/components/license-plate/VehiclesTab.tsx, src/components/ppe/PPEZonesTab.tsx, src/components/security/SecurityListsPanel.tsx, src/components/admin/CronWatchdogEscalationCard.tsx, src/components/admin/DefinerSearchPathCard.tsx, src/components/admin/DisabledTriggersCard.tsx, src/components/admin/InvalidIndexesCard.tsx, src/components/admin/MissingUpdatedAtTriggersCard.tsx, src/components/admin/PermissiveRlsCard.tsx, src/components/admin/UnvalidatedConstraintsCard.tsx, src/pages/TestModePage.tsx, src/pages/IncidentNotificationsPage.tsx, src/pages/LocalAgentsPage.tsx, src/pages/BandwidthMonitorPage.tsx, src/pages/ProfilePage.tsx, src/pages/ResetPasswordPage.tsx
- Aceite: axe button-name sem nenhum botão de ícone nas 78 rotas.
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

### E135 — Dar nome aos filtros, chaves e campos de busca

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: 82 seletores em 51 arquivos, 59 chaves, caixas e réguas em 31 e 63 campos em 39 não têm rótulo ligado: só aparece o valor escolhido.
- Usuário percebe: Sabe o que está filtrando, clica no texto para marcar, e o leitor de tela anuncia o campo.
- Evidência: src/pages/AlertsTimelinePage.tsx:183, src/pages/RecordingsPage.tsx:539, src/pages/AlertsPage.tsx:318, src/pages/AlertsTimelinePage.tsx:197, src/pages/RecordingsPage.tsx:543, src/pages/CamerasPage.tsx:348, src/components/heatmap/HeatmapHeader.tsx:53, src/components/automation/RuleCard.tsx:94, src/pages/PeoplePage.tsx:109, src/components/heatmap/HeatmapHeader.tsx:69 e mais 13 pontos (204 controles: 82 seletores, 59 chaves e caixas, 63 campos) · NÃO VERIFICADO VISUALMENTE
- Mudança: Seletor e busca → aria-label curto ("Filtrar por câmera", "Buscar câmera por nome ou local"); chave e caixa → Label com htmlFor no lugar do span; em formulário, ligar o Label existente com htmlFor/id; no Slider, repassar aria-label ao Thumb.
- Arquivos: src/components/ui/slider.tsx, src/pages/AlertsTimelinePage.tsx, src/pages/AlertsPage.tsx, src/pages/CamerasPage.tsx, src/pages/PeoplePage.tsx, src/pages/RecordingsPage.tsx, src/pages/NvrDownloadsPage.tsx, src/pages/BandwidthMonitorPage.tsx, src/components/ALPRDashboard.tsx, src/components/TelegramConfigPanel.tsx, src/components/heatmap/HeatmapHeader.tsx, src/components/security/AuditLogTable.tsx, src/components/automation/RuleCard.tsx, src/components/recordings/ClipCard.tsx, demais: `rg -l '<(SelectTrigger|Switch|Checkbox|Slider|Input)\b' src/pages src/components -g '*.tsx' (só os controles sem aria-label nem Label ligado)`
- Aceite: axe button-name, label e aria-input-field-name iguais a zero nas rotas com filtro; clicar no texto muda o controle
- Impacto: A · Esforço: G · Risco: B
- Depende de: —
- Status: [ ]

### E136 — Permitir abrir cartões e linhas pelo teclado

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: 26 cartões, linhas e etiquetas vivos respondem só ao clique do mouse (onClick em Card, div ou TableRow, sem foco nem Enter).
- Usuário percebe: Quem navega por Tab não consegue abrir alerta, pessoa, zona, gravação nem evento de pânico.
- Evidência: src/components/alerts/AlertItem.tsx:63, src/components/panic-events/PanicEventCard.tsx:48, src/components/people/PersonCard.tsx:26, src/components/people/PeopleListView.tsx:47, src/components/zones/ZoneCard.tsx:41, src/components/recordings/ClipCard.tsx:53, src/components/security/AuditLogTable.tsx:121, src/pages/RecordingsPage.tsx:611, src/components/widgets/AlertsListWidget.tsx:40 (26 pontos) · NÃO VERIFICADO VISUALMENTE
- Mudança: Transformar o título do cartão ou da linha em button type="button" com o mesmo visual e anel de foco (focus-visible:ring-2). O cartão continua com o seu onClick e o botão do título NÃO recebe onClick próprio: o clique e o Enter sobem do botão para o cartão, e a ação roda uma vez só. Não usar área esticada, para não cobrir a caixa de seleção e o menu de ações de dentro do cartão. Onde o clique não envolve o título (miniatura de gravação em ClipCard e na lista de RecordingsPage), o círculo de reproduzir vira o button, dentro da miniatura, com aria-label "Reproduzir gravação de `{câmera}`". Linha que já tem uma caixa de marcar dentro: a caixa é o ponto de teclado, sem botão extra. Nas etiquetas clicáveis, trocar o elemento por button, mantendo um único onClick.
- Arquivos: src/components/alerts/AlertItem.tsx, src/components/panic-events/PanicEventCard.tsx, src/components/people/PeopleListView.tsx, src/components/people/PersonCard.tsx, src/components/person-card/PersonCardCompact.tsx, src/components/zones/ZoneCard.tsx, src/components/cameras/CameraCard.tsx, src/components/cameras/AddCameraDialog.tsx, src/components/dashboard/CameraStreamCard.tsx, src/components/security/AuditLogTable.tsx, src/components/EventTimeline.tsx, src/components/widgets/AlertsListWidget.tsx, src/components/widgets/CamerasGridWidget.tsx, src/components/widgets/WidgetCatalog.tsx, src/components/recordings/ClipCard.tsx, src/components/recordings/RecordingsTimeline.tsx, src/pages/RecordingsPage.tsx, src/components/automation/RuleFormDialog.tsx, src/components/RuleTemplateSelector.tsx, src/components/MultiCameraRecognition.tsx, src/components/LicensePlateRecognition.tsx, src/components/SearchInput.tsx, src/components/FaceRecognitionOverlay.tsx, src/components/ptz/PtzSetupWizard.tsx, src/components/settings/NotificationSettingsTab.tsx
- Aceite: Em cada arquivo listado, com Tab e Enter (ou Espaço, nas caixas de marcar) é possível acionar o que hoje só o clique aciona, com anel de foco visível; cada clique ou Enter roda a ação uma única vez (marcar uma câmera na regra continua marcada); a caixa de seleção e o menu de ações do alerta continuam funcionando com o mouse sem abrir o alerta
- Impacto: A · Esforço: M · Risco: M
- Depende de: —
- Status: [ ]

### E137 — Fazer as três janelas feitas à mão fecharem com Esc e prenderem o foco

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: 3 janelas feitas à mão não prendem o foco; a da câmera e a gaveta também não fecham com Esc nem se anunciam como diálogo.
- Usuário percebe: Com Tab o foco anda atrás da janela aberta e, ao fechar, volta para o começo da página.
- Evidência: src/components/CameraModal.tsx:89, src/components/CameraModal.tsx:97, src/components/CameraModal.tsx:131, src/pages/NvrDetailPage.tsx:1254, src/pages/NvrDetailPage.tsx:560, src/components/BottomNavigation.tsx:70, src/components/BottomNavigation.tsx:87 (3 janelas: câmera ampliada, tela cheia e gaveta do celular)
- Mudança: Câmera ampliada e tela cheia do NVR: div fixed inset-0 → Dialog/DialogContent, com max-w-6xl, p-0, overflow-hidden e DialogTitle (visível na câmera, sr-only no NVR), mantendo o visual atual; o X próprio da câmera sai e fica o da base; o cabeçalho da câmera ganha pr-14 e os controles do canto direito do NVR vão de right-3 para right-14, para o X não cair em cima deles. No NVR, onOpenAutoFocus põe o foco na própria janela, para as teclas espaço, P, C e setas continuarem controlando o canal. Nas duas, guardar o elemento focado antes de abrir e devolver o foco a ele em onCloseAutoFocus (com preventDefault), porque o Dialog aberto por estado não devolve o foco sozinho. Gaveta do celular: continua a gaveta atual, sem Sheet, para a barra inferior seguir tocável com ela aberta; ganha role="dialog", aria-label com o nome da categoria, foco no primeiro item ao abrir, Esc para fechar, Tab que volta do último item para o primeiro e foco devolvido ao botão da barra que a abriu. z-50 → z-modal.
- Arquivos: src/components/CameraModal.tsx, src/pages/NvrDetailPage.tsx, src/components/BottomNavigation.tsx
- Aceite: Esc fecha as 3; Tab não sai da janela; ao fechar, o foco volta ao botão que abriu; no NVR, espaço, P, C e as setas continuam funcionando e o X não cobre nenhum controle; em 375 px, com a gaveta aberta, tocar em outra categoria da barra navega no primeiro toque; tests/e2e/mobile-drawer.spec.ts passa sem mudança
- Impacto: M · Esforço: M · Risco: M
- Depende de: E001, E045, E066, E071, E136
- Status: [ ]

### E138 — Abrir uma única busca no Ctrl+K

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: Ctrl+K tem 2 ouvintes ativos e abre 2 janelas de busca diferentes ao mesmo tempo.
- Usuário percebe: Aparecem duas buscas sobrepostas e é preciso fechar duas vezes.
- Evidência: src/components/sidebar/hooks/useSidebarState.ts:99, src/hooks/useGlobalShortcuts.ts:82, src/components/GlobalSearch.tsx:77, src/components/Sidebar.tsx:21, src/components/sidebar/components/QuickSearchDialog.tsx:21, src/components/search/searchHelpers.tsx:18 (2 buscas concorrentes)
- Mudança: Manter a GlobalSearch no Ctrl+K e fazer o botão "Buscar..." do menu disparar o mesmo evento (document.dispatchEvent(new CustomEvent('open-search'))). Em useSidebarState, tirar só o trecho do Ctrl+K e o estado searchOpen, mantendo o Ctrl+B. Apagar a QuickSearchDialog e, na GlobalSearch, trocar as 9 telas fixas por todas as telas do menu já filtradas pelo acesso da pessoa, sem o corte em 5 quando houver texto digitado.
- Arquivos: src/components/sidebar/hooks/useSidebarState.ts, src/components/sidebar/components/SidebarContent.tsx, src/components/sidebar/components/QuickSearchDialog.tsx (apagar), src/components/sidebar/components/index.ts, src/components/sidebar/index.ts, src/components/Sidebar.tsx, src/components/GlobalSearch.tsx, src/components/search/searchHelpers.tsx
- Aceite: Ctrl+K e o botão Buscar abrem a mesma janela, uma só, e Esc fecha tudo; Ctrl+B continua recolhendo o menu; digitar o nome de qualquer item do menu encontra a tela; `rg -n 'QuickSearchDialog' src` deve dar 0
- Impacto: M · Esforço: P · Risco: B
- Depende de: E131
- Status: [ ]

### E139 — Abrir cada tela no topo

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: A troca de tela rola a janela para o topo, mas quem rola é outro elemento (1 contêiner interno), então o comando não tem efeito.
- Usuário percebe: Depois de rolar uma lista longa, a tela seguinte pode abrir no meio.
- Evidência: src/components/PageMeta.tsx:44, src/components/layout/MainLayout.tsx:46, src/components/layout/MainLayout.tsx:67 (1 ponto)
- Mudança: Na troca de rota, rolar `[data-app-scroll]` para o topo, sem animação; nas páginas sem menu, onde esse elemento não existe (/precos, /auth), continuar rolando a janela para o topo, também sem animação.
- Arquivos: src/components/PageMeta.tsx
- Aceite: Rolar /cameras até o fim e clicar em Zonas abre Zonas no topo (`[data-app-scroll]` com scrollTop 0); rolar /precos até o fim e ir para a entrada abre /auth no topo.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E140 — Escurecer o texto do menu lateral no tema claro

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: text-sidebar-foreground/60 e /65 dão 3,47 e 3,96:1 no claro (4,80:1 ou mais no escuro).
- Usuário percebe: No modo claro, os itens do menu não selecionados parecem desabilitados.
- Evidência: src/components/sidebar/components/nav/NavItemLink.tsx:53, src/components/sidebar/components/nav/NavItemCollapsed.tsx:59, src/components/sidebar/components/SearchTrigger.tsx:26, src/components/sidebar/components/nav/CategoryItem.tsx:76 (4 ocorrências) · NÃO VERIFICADO VISUALMENTE
- Mudança: Unificar em text-sidebar-foreground/75 nos 4 pontos.
- Arquivos: src/components/sidebar/components/nav/NavItemLink.tsx, src/components/sidebar/components/nav/NavItemCollapsed.tsx, src/components/sidebar/components/SearchTrigger.tsx, src/components/sidebar/components/nav/CategoryItem.tsx
- Aceite: `rg -n 'sidebar-foreground/(60|65)' src/components/sidebar` deve dar 0
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

## Onda 9 — Responsivo, textos e formatos

7 etapas. Português, números, datas e toque no celular.

### E141 — Mostrar severidade e situação em português

- Onda: 9 Responsivo, textos e formatos
- Tipo: Correção
- Problema: 11 pontos imprimem o valor cru do banco: "low", "medium", "high", situação do clipe, da câmera, do canal e tipo do alerta.
- Usuário percebe: O operador lê "high" num selo de alerta em uma tela toda em português.
- Evidência: src/pages/NightSuspiciousEventsPage.tsx:272, src/components/recordings/ClipCard.tsx:81, src/pages/RecordingsPage.tsx:642, src/pages/IncidentNotificationsPage.tsx:313, src/components/widgets/AlertsListWidget.tsx:76, src/components/GlobalSearch.tsx:168, src/pages/DetachedMonitorPage.tsx:121, src/components/zones/ZoneViewDialog.tsx:218, src/pages/CameraStatusPage.tsx:363, src/components/settings/NotificationSettingsTab.tsx:173 e mais 1 pontos (11 pontos)
- Mudança: Um mapa único de rótulos em src/lib/rotulos.ts, usado por todos. Severidade: low Baixa, medium Média, high Alta, critical Crítica. Gravação: completed Pronta, recording Gravando, processing Processando, failed Falhou. Câmera: online Online, offline Offline, alert Em alerta, warning Atenção. Canal: email E-mail, whatsapp WhatsApp. Tipo do alerta: usar os rótulos que já existem em typeConfig (src/components/alerts/AlertTypes.ts: Segurança, Acesso, Ausência, Pânico e os demais). Evento de zona: enter Entrada, exit Saída, `cross_line` Linha cruzada, `dwell_time` Permanência excedida, occupancy Ocupação, `count_in` Contagem de entrada, `count_out` Contagem de saída, `crowd_density` Densidade alta, loitering Permanência suspeita, `wrong_direction` Direção incorreta, `ppe_violation` Violação de EPI. Só valor fora dessas listas vira "Não informado". Motivo do reinício, em Status da câmera: `manual:user_request` Pedido por um usuário. Nas duas telas de filtro de notificações (NotificationSettingsTab.tsx:173 e FiltersTab.tsx:53), as severidades usam o mesmo mapa.
- Arquivos: src/lib/rotulos.ts (novo), src/pages/NightSuspiciousEventsPage.tsx, src/components/recordings/ClipCard.tsx, src/pages/RecordingsPage.tsx, src/pages/IncidentNotificationsPage.tsx, src/components/widgets/AlertsListWidget.tsx, src/components/GlobalSearch.tsx, src/pages/DetachedMonitorPage.tsx, src/components/zones/ZoneViewDialog.tsx, src/pages/CameraStatusPage.tsx, src/components/settings/NotificationSettingsTab.tsx, src/components/notification-settings/FiltersTab.tsx
- Aceite: Nenhuma das 11 linhas mostra termo em inglês (fora Online e Offline) ou com sublinhado; os valores das listas acima nunca aparecem como "Não informado".
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E142 — Corrigir os textos sem acento e com letra trocada

- Onda: 9 Responsivo, textos e formatos
- Tipo: Correção
- Problema: 37 textos em 12 arquivos estão sem acento ("Retencao por camera"), 4 avisos de EPI saem com letra trocada ("SessÃ£o expirada") e 3 cartões dizem "Administradors", "Operadors" e "Visualizadors". O aviso de que as metas não foram salvas aparece com "?" no lugar das letras ("n?o est?o sendo salvas").
- Usuário percebe: Some erro de português do título, dos avisos e dos cartões.
- Evidência: src/components/recordings/RetentionSettingsPanel.tsx:94, src/components/face-recognition/FaceWatchlistPanel.tsx:173, src/components/face-recognition/FaceWatchlistPanel.tsx:144, src/pages/GoalsAlertsPage.tsx:180, src/components/recordings/RetentionSettingsPanel.tsx:43, src/hooks/usePPEDetection.ts:82, src/hooks/usePPEDetection.ts:427, src/hooks/usePPEDetection.ts:498, src/hooks/usePPEDetection.ts:538, src/pages/UserManagementPage.tsx:176 e mais 11 pontos (45 textos em 15 arquivos)
- Mudança: Reescrever com acento; "SessÃ£o" → "Sessão" (e os outros 3 avisos e 3 comentários com a mesma troca); `ROLE_LABELS[role]` + "s" → mapa `ROLE_LABELS_PLURAL` (Administradores, Gerentes, Operadores, Visualizadores). No aviso de metas, cada "?" volta a ser a letra certa ("não estão sendo salvas", "padrão", "você", "página", "técnico"). Nenhuma chave de código muda.
- Arquivos: src/components/face-recognition/FaceWatchlistPanel.tsx, src/components/recordings/RetentionSettingsPanel.tsx, src/pages/MonitoringCentersPage.tsx, src/hooks/useRecordingRetention.ts, src/hooks/useBiometricConsent.ts, src/components/analytics/AnalyticsComparison.tsx, src/components/widgets/PeopleCountWidget.tsx, src/components/video-player/VideoDetectionOverlay.tsx, src/pages/OutOfAreaEventsPage.tsx, src/components/CameraModal.tsx, src/components/people/PersonFormDialog.tsx, src/lib/analytics/comparacaoPeriodo.ts, src/hooks/usePPEDetection.ts, src/pages/UserManagementPage.tsx, src/pages/GoalsAlertsPage.tsx
- Aceite: `rg -n 'Ã[£§µ]' src` deve dar 0; `rg -n 'ROLE_LABELS\[role\]\}s' src` deve dar 0; nos 12 primeiros arquivos da lista, `rg -nP '^(?!\s*(//|\*|/\*|\{/\*)).*\b(Nao foi|Retencao|Sem configuracao|Comparacao com|no periodo|ultimas|[Uu]ltim[oa]s?|proxima tentativa|de seguranca|Codigo|sem codigo|Sessao expirada|as gravacoes|das gravacoes|da ocorrencia|a inferencia|dobrando ate|pagina da|Analises|biometrico antes|Salvar retencao|Observacao|observacoes|[Hh]istorico|Similaridade media|cameras processam)\b'` deve dar 0 (hoje 38); `rg -nP '[a-z]\?[a-z]' src/pages/GoalsAlertsPage.tsx` deve dar 0 (hoje 4)
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

### E143 — Mostrar o nome das abas no celular em Placas e EPI

- Onda: 9 Responsivo, textos e formatos
- Tipo: Correção
- Problema: Em 375px as 8 abas de 2 telas viram só ícones, sem nome visível nem para leitor de tela.
- Usuário percebe: Um carro, um escudo e um relógio não dizem "Detecção", "Veículos" e "Histórico".
- Evidência: src/pages/LicensePlatePage.tsx:89, src/pages/LicensePlatePage.tsx:93, src/pages/LicensePlatePage.tsx:97, src/pages/LicensePlatePage.tsx:101, src/pages/PPEPage.tsx:193, src/pages/PPEPage.tsx:197, src/pages/PPEPage.tsx:201, src/pages/PPEPage.tsx:205 (8 abas)
- Mudança: Mostrar sempre o texto e ocultar o ícone abaixo de sm; em Placas, trocar grid w-full grid-cols-4 por flex w-full sm:grid sm:grid-cols-4, para a barra de abas rolar na horizontal no celular em vez de espremer os nomes. Em Placas, juntar os 2 blocos Tabs em 1 para a aba apontar para o seu conteúdo.
- Arquivos: src/pages/LicensePlatePage.tsx, src/pages/PPEPage.tsx
- Aceite: Em 375px as 8 abas têm texto legível; axe button-name e aria-valid-attr-value zerados nas 2 rotas.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E016
- Status: [ ]

### E144 — Dar altura de toque aos botões do cabeçalho no celular

- Onda: 9 Responsivo, textos e formatos
- Tipo: Ajuste
- Problema: Os 7 botões do topo medem de 28 a 40px no celular: voltar 28, tema e som 32, atividade 36, menu, sino e perfil 40. Depois da primeira navegação aparece um oitavo, o histórico recente, também de 28.
- Usuário percebe: O dedo acerta o botão vizinho.
- Evidência: src/components/ui/BackButton.tsx:63, src/components/ui/BackButton.tsx:76, src/components/Header.tsx:44, src/components/Header.tsx:80, src/components/Header.tsx:103, src/components/AnalysisHistoryPanel.tsx:191, src/components/sidebar/components/SidebarMobile.tsx:29, src/components/NotificationsPanel.tsx:137 (7 botões em 65 rotas, mais o de histórico recente)
- Mudança: Abaixo de md: os 7 botões → h-11 w-10 (44 de altura, 40 de largura), encostados um no outro. Para caber em 375 px: cabeçalho px-4 → px-1, gap-4 → gap-1 e, no grupo da direita, gap-1 → gap-0; botão do menu de top-4 left-4 → top-1.5 left-1; bloco esquerdo pl-11 → pl-10 e gap-3 → gap-1; a moldura em volta do voltar perde borda e respiro (max-md:border-0 max-md:p-0). O botão "Ver histórico recente" sai do topo no celular (hidden md:inline-flex) e a mesma lista de telas entra no menu do perfil, visível só abaixo de md, para nada se perder. Assim 280 px ficam com os botões e sobram cerca de 80 para o nome da tela, com truncate. A partir de md nada muda, e nenhum dos 7 botões muda de ordem.
- Arquivos: src/components/Header.tsx, src/components/ui/BackButton.tsx, src/components/sidebar/components/SidebarMobile.tsx, src/components/NotificationsPanel.tsx, src/components/AnalysisHistoryPanel.tsx
- Aceite: Em 375 px, depois de visitar 3 telas, os 7 botões medem 40×44, ficam dentro da barra de 56 px, nada se sobrepõe nem rola para o lado e o nome da tela tem pelo menos 72 px de largura; o menu do perfil lista as telas recentes; em 1366 px o topo continua igual
- Impacto: A · Esforço: M · Risco: M
- Depende de: E007, E072
- Status: [ ]

### E145 — Usar vírgula decimal nos números

- Onda: 9 Responsivo, textos e formatos
- Tipo: Padronização
- Problema: 177 pontos em 65 arquivos mostram decimal com ponto ("12.50 GB"), por usar toFixed direto.
- Usuário percebe: Em português "1.234" é mil e duzentos; o ponto decimal confunde.
- Evidência: src/pages/BandwidthMonitorPage.tsx:88, src/pages/OperationsPage.tsx:110, src/pages/OperationsPage.tsx:111, src/components/ReportsPanel.tsx:164 (177 usos em 65 arquivos) · NÃO VERIFICADO VISUALMENTE
- Mudança: Criar formatarNumero(valor, casas), formatarPercentual e formatarBytes com Intl pt-BR em um arquivo e trocar os usos que aparecem na tela, começando pelos que têm %, GB, MB, KB ou TB. Não tocar em Number(x.toFixed(n)), em valor de campo de formulário nem em exportação CSV.
- Arquivos: src/lib/formatar.ts (novo), src/pages/BandwidthMonitorPage.tsx, src/pages/OperationsPage.tsx, src/pages/EvaluationPage.tsx, src/pages/CoveragePage.tsx, src/pages/NvrDownloadHistoryPage.tsx, src/components/ReportsPanel.tsx, src/components/ptz/PtzCalibrationPanel.tsx, src/pages e src/components: arquivos que o comando do aceite listar
- Aceite: /bandwidth-monitor mostra "12,50 GB" e /operations mostra "98,4%"; o CSV exportado de Placas e do NVR sai igual ao de hoje; `rg -nP 'toFixed\(\d*\)\}?\s?(%|GB|MB|KB|TB)' src/pages src/components -g '*.tsx' -g '!**/__tests__/**' | rg -v 'd\.plate|Disponibilidade'` deve dar 0 (as duas linhas excluídas são de exportação CSV)
- Impacto: M · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

### E146 — Usar um conjunto fechado de formatos de data

- Onda: 9 Responsivo, textos e formatos
- Tipo: Padronização
- Problema: Há 13 formatos de data e hora na tela, 5 usos com ano de 2 dígitos e 7 pontos que seguem o idioma do navegador.
- Usuário percebe: A mesma data aparece como "23/12/26", "23/12/2026" e "23/12 às 09:20" em telas vizinhas.
- Evidência: src/components/people/PeopleListView.tsx:71, src/pages/RecognitionLogsPage.tsx:192, src/components/ReportsPanel.tsx:129, src/components/ReportsPanel.tsx:175, src/components/security/AuditLogTable.tsx:130, src/pages/EventAlertsDashboardPage.tsx:396, src/pages/RecordingsPage.tsx:634, src/components/ptz/PtzLiveStatusPanel.tsx:181, src/components/ptz/PtzCalibrationPanel.tsx:1108, src/pages/AttestationConferencePage.tsx:410 (13 formatos; 5 usos com ano curto; 7 sem idioma; 1 data crua do servidor) · NÃO VERIFICADO VISUALMENTE
- Mudança: 5 formatos em src/lib/formatar.ts: data dd/MM/yyyy; data e hora dd/MM/yyyy HH:mm; com segundos dd/MM/yyyy HH:mm:ss (auditoria); só hora HH:mm:ss (leitura ao vivo); eixo de gráfico dd/MM. Trocar os 'dd/MM/yy', os 'dd/MM HH:mm' de tabelas e os toLocale sem idioma pelo formato correspondente; a linha do tempo de gravações mantém o rótulo curto. Na Conferência de atestado, "Emitido em" (linha 410) mostra hoje a data crua em horário de Londres: passa a data e hora com segundos, no horário local.
- Arquivos: src/lib/formatar.ts, src/components/people/PeopleListView.tsx, src/pages/RecognitionLogsPage.tsx, src/components/ReportsPanel.tsx, src/components/security/AuditLogTable.tsx, src/pages/RecordingsPage.tsx, src/pages/NvrDownloadHistoryPage.tsx, src/pages/EvaluationPage.tsx, src/pages/EventAlertsDashboardPage.tsx, src/components/license-plate/PlateDetectionList.tsx, src/components/ppe/PPEViolationsTab.tsx, src/components/alarms/AlarmTreatmentDialog.tsx, src/components/ptz/PtzLiveStatusPanel.tsx, src/components/ptz/PtzCalibrationPanel.tsx, src/pages/AttestationConferencePage.tsx
- Aceite: `rg -n 'dd/MM/yy\b' src -g '!**/__tests__/**'` deve dar 0; `rg -nP 'toLocale(Date|Time)?String\(\)' src -g '!**/__tests__/**' -g '!src/components/dev/**'` deve dar 0; `rg -n "'dd/MM HH:mm(:ss)?'" src -g '!**/__tests__/**' -g '!**/RecordingsTimeline.tsx'` deve dar 0; `rg -n '>\{soleDoc.issuance.issuedAtUtc\}<' src/pages/AttestationConferencePage.tsx` deve dar 0 (hoje 1)
- Impacto: M · Esforço: M · Risco: B
- Depende de: E145
- Status: [ ]

### E147 — Mostrar reproduzir e baixar sem depender do mouse

- Onda: 9 Responsivo, textos e formatos
- Tipo: Correção
- Problema: No cartão, a caixa de seleção e o botão de reproduzir só aparecem ao passar o mouse: no celular e no tablet não há sinal de que a gravação abre. Os textos ainda dizem "Download" e "clips".
- Usuário percebe: Em qualquer tela dá para ver onde tocar para assistir e baixar.
- Evidência: src/components/recordings/ClipCard.tsx:66, src/components/recordings/ClipCard.tsx:75, src/components/recordings/ClipCard.tsx:108, src/components/recordings/VideoPlayerDialog.tsx:191, src/pages/RecordingsPage.tsx:659, src/pages/RecordingsPage.tsx:370, src/pages/RecordingsPage.tsx:573, src/components/recordings/RecordingsTimeline.tsx:172 (todos os cartões de gravação; 3 textos "Download" e 10 com "clip")
- Mudança: opacity-0 group-hover → visível por padrão em telas de toque (`[@media(hover:none)]:opacity-100`) e com foco (group-focus-within:opacity-100); "Download" → "Baixar"; "clip" e "clips" nos textos → "gravação" e "gravações"; no estado vazio, ação "Limpar filtros"
- Arquivos: src/components/recordings/ClipCard.tsx, src/components/recordings/VideoPlayerDialog.tsx, src/components/recordings/RecordingsTimeline.tsx, src/pages/RecordingsPage.tsx
- Aceite: Em 375 px, em tela de toque, a caixa e o botão de reproduzir estão visíveis; `rg -nU '/>\s*Download\s*<' src/pages/RecordingsPage.tsx src/components/recordings` deve dar 0; `rg -nP '^(?!.*//).*(baixar o clip|excluir clips?|Atualizar clips|gerencie (os )?clips|novos clips|Abrir clip|Clip \$)' src/pages/RecordingsPage.tsx src/components/recordings` deve dar 0
- Impacto: A · Esforço: P · Risco: B
- Depende de: E126
- Status: [ ]

## Onda 10 — Blindagem

3 etapas. Trava automática para o padrão não se perder.

### E148 — Barrar automaticamente cor, letra e controle fora do padrão

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: Nada impede letra menor que 12 px (398 usos se acumularam em 127 arquivos), título de cartão com tamanho próprio nem botão de ícone sem nome; e a regra de cor atual tem 3 brechas.
- Usuário percebe: Sem trava, tudo o que as ondas anteriores corrigirem volta em poucas semanas.
- Evidência: src/components/ui/card.tsx:27, package.json:32, eslint-rules/no-hardcoded-colors.js:65, eslint-rules/no-hardcoded-colors.js:113, eslint-rules/no-hardcoded-colors.js:123 (0 verificações de tamanho; 3 brechas na regra de cor) · NÃO VERIFICADO VISUALMENTE
- Mudança: 4 regras em eslint-rules: texto arbitrário ou abaixo de 12 px; altura avulsa em Button; tamanho em CardTitle; Button size="icon" ou size="icon-xs" sem nome (vale aria-label, aria-labelledby ou texto sr-only dentro) e SelectTrigger sem nome (vale aria-label, aria-labelledby ou id, usado pelo Label com htmlFor da etapa E135). Na regra de cor: avaliar classe por classe, enxergar hover:/dark: e não pular o texto que contém "transparent" ou "var(--". Exceções numa lista congelada, dentro de eslint-rules/design-tokens.js, que só diminui.
- Arquivos: eslint-rules/index.js, eslint-rules/design-tokens.js (novo), eslint-rules/design-tokens.test.js (novo), eslint-rules/no-hardcoded-colors.js, eslint.config.js
- Aceite: `node --test eslint-rules/design-tokens.test.js` passa: recusa `text-[10px]`, h-7 em Button, "bg-transparent text-white", "hover:bg-red-500" e botão de ícone sem nome em size="icon" e size="icon-xs"; e aceita SelectTrigger com id e botão com texto sr-only; `npx eslint . --max-warnings=0` sai com 0
- Impacto: A · Esforço: M · Risco: B
- Depende de: E035, E051, E052, E053, E058, E060, E062, E069, E071, E072, E073, E074, E075, E134, E135
- Status: [ ]

### E149 — Criar a página de referência do design system

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: Não existe lugar que mostre os tokens e os componentes aprovados juntos; por isso cada tela nova recria botão, cartão e vazio (3 EmptyState, 7 famílias de cartão de número).
- Usuário percebe: Telas novas passam a sair iguais às que já existem.
- Evidência: src/App.tsx:1023, src/pages/LoadingStatesChecklistPage.tsx:1 (0 páginas de referência; 1 rota de desenvolvimento já existe como modelo) · NÃO VERIFICADO VISUALMENTE
- Mudança: nenhuma página → rota /dev/design-system, ao lado de /dev/loading-states e atrás de `DEV_ROUTES_ENABLED`, mostrando os 8 papéis de texto, cores com contraste por tema, espaços, raios, camadas, Button, Input, Select, Badge, Card, Table, StatsCard, EmptyState, ConfirmDialog e avisos, cada um em todos os estados.
- Arquivos: src/pages/DesignSystemPage.tsx (novo), src/App.tsx
- Aceite: A rota abre em desenvolvimento, mostra os 8 papéis e os componentes listados nos 6 temas, sem rolagem lateral em 375 px, e não existe no build de produção
- Impacto: M · Esforço: M · Risco: B
- Depende de: E035, E045, E060, E062, E065, E067, E068, E069, E126
- Status: [ ]

### E150 — Religar a verificação de estilo na integração (só o dono)

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: O passo do ESLint está comentado na integração, então nenhuma regra de design bloqueia uma entrega. O motivo anotado (TypeScript 7) não vale mais: o projeto usa a 6.0.3 e o ESLint passa sem erros.
- Usuário percebe: Uma entrega que foge do padrão visual é barrada antes de chegar às telas.
- Evidência: .github/workflows/ci.yml:78, .github/workflows/ci.yml:82, package.json:492, package.json:69 (1 passo) · NÃO VERIFICADO VISUALMENTE
- Mudança: Passo comentado "ESLint (zero warnings)" em ci.yml → passo ativo com o comando `npm run lint:ci. As regras da etapa E148 já entram por esse comando, sem mais nada a configurar. Apagar o comentário sobre TypeScript 7 e atualizar docs/agentes/github-ci.md e a linha do AGENTS.md que diz que o ESLint está desligado. A PR fica aberta para o dono aprovar.`
- Arquivos: .github/workflows/ci.yml, docs/agentes/github-ci.md, AGENTS.md
- Aceite: `npm run lint:ci` sai com 0 na branch; uma PR de teste com `text-[10px]` novo fica vermelha.
- Impacto: A · Esforço: P · Risco: M · só o dono aprova o merge (mexe na integração contínua)
- Depende de: E148
- Status: [ ]

## Backlog além das 150

225 achados reais, com evidência levantada, que ficaram abaixo da linha por impacto ou por estarem em tela menos usada. O código entre parênteses é a referência do achado na [AUDITORIA.md](./AUDITORIA.md#achados-por-tela).

**Quebras de design** (3)

- Prévia da mensagem do Telegram com título invisível — /telegram-settings (C23, impacto M)
- Alinhar o botão de menu do celular aos ícones do topo — * (P01, impacto M)
- Encolher o selo "Mais popular" e alinhar os três planos — /precos (P19, impacto M)

**Fundação** (12)

- Cor de destaque saturada apaga o texto ao passar o mouse — * (temas midnight, contrast, industrial) (C29, impacto M)
- Modo daltônico inútil no tema claro — * (claro + daltônico) (C30, impacto M)
- Tema Industrial anula o modo daltônico — * (industrial + daltônico) (C31, impacto M)
- Séries "Crítico" e "Alto" quase iguais no gráfico de tendência — /analytics, /alerts (C32, impacto M)
- Paleta de gráficos diz espelhar os tokens, mas diverge — /analytics, /license-plate, mapa de câmeras (C33, impacto M)
- Gráfico por câmera com duas barras do mesmo azul — /analytics (C34, impacto M)
- Pessoa, veículo e rosto com cores diferentes no vídeo e na foto exportada — /face-recognition, /license-plate, fotos anotadas (C35, impacto M)
- Avisar o navegador de que o tema é escuro — * (P10, impacto M)
- Azul padrão de zona e verde/vermelho de máscara fixos em 7 pontos — /zones, /motion-masks (C55, impacto B)
- Azul primário com duas luminosidades — * (C56, impacto B)
- Trocar sombra por estilo inline pela classe de sombra — /dashboard, /alerts, /analytics (K60, impacto B)
- Família de fonte definida em dois lugares — * (T48, impacto B)

**Fontes e proporções globais** (2)

- Ícone do título: 28 px, 24 px, em caixa ou ausente — /nvrs, /goals-alerts, /alerts-timeline, /collaborator-flow, /journey-reports, /evaluation, /admin/csp-reports, /license-plate (C41, impacto M)
- Sombras fora da escala — * (C57, impacto B)

**Componentes base** (17)

- Botão de fechar do toast com vermelho cru do Tailwind — * (C42, impacto M)
- Ícone do título em caixa invisível e hover que não muda nada — /people, /zones, /playback, /license-plate, /alerts (C43, impacto M)
- Tamanho de ícone sem efeito dentro do botão — * (C44, impacto M)
- Limitar largura e tirar corte do balão de ajuda — * (K40, impacto M)
- Parar a etiqueta de fingir que é clicável — * (K41, impacto M)
- Melhorar a leitura do aviso rápido — * (K42, impacto M)
- Ajustar a paginação ao celular e aos números grandes — /alerts, /recognition-logs, /dashboard (K43, impacto M)
- Dar versão de aviso, sucesso e informação ao bloco de alerta — * (K46, impacto M)
- Manter um só conjunto de esqueletos e giros — * (K49, impacto M)
- Manter uma só busca de lista — /dashboard, /alerts e outras (K52, impacto M)
- Unificar os cartões de câmera — /cameras, /dashboard (K53, impacto M)
- Trocar botões e seletores nativos pelos da base — várias (K54, impacto M)
- Trocar caixas de marcar nativas pela da base e ampliar o alvo — /playback/downloads, /recordings, /alerts, formulários de câmera (K55, impacto M)
- Dar estado de carregando ao botão base — * (K56, impacto M)
- Levar as 24 tabelas escritas à mão para a tabela base — administração, /schedules, /timelapse, /playback/downloads e outras (K57, impacto M)
- Entrelinha 1 em títulos que podem quebrar linha — * (T23, impacto M)
- Remover as cópias sem uso de balão, selo, cartão e linha do tempo — nenhuma (código sem tela) (K59, impacto B)

**Telas das tarefas frequentes** (15)

- Deixar claro quem recebe os avisos — /notification-settings (G26, impacto A)
- Mostrar os botões de avaliar sem rolar — /evaluation (I30, impacto A)
- Deixar claro onde se define uma meta e o que a seta diz — /goals-alerts (I39, impacto A)
- Contar as câmeras sem dados na Saúde da Frota — /cameras/frota (M08, impacto A)
- Escrever o horário do agendamento em português — /schedules (M14, impacto A)
- Paginar os incidentes de Manutenção e corrigir a contagem dos filtros — /manutencao (P40, impacto A)
- Explicar o que falta para criar a regra e limpar as opções — /automation-rules (S31, impacto A)
- Pílulas claras sobre o vídeo — /cameras, /face-recognition, /zones (C45, impacto M)
- Cartões que sobem e crescem ao passar o mouse — /dashboard, /alerts, /analytics, /cameras, /license-plate (C46, impacto M)
- Tornar legível a coluna de atendimento da planta — /planta-baixa (G08, impacto M)
- Alinhar os filtros da Busca de faces — /busca-de-faces (I12, impacto M)
- Trocar os ícones de grade repetidos por números — /cameras (M05, impacto M)
- Levar o Salvar para junto dos campos do Perfil — /profile (P27, impacto M)
- Compactar o topo de Notificações e deixar a fila em primeiro — /notificacoes (S18, impacto M)
- Ter um único botão claro para iniciar o teste — /test-mode (S34, impacto M)

**Demais telas** (49)

- Matriz de calor sem escala ordenada — /heatmap (C47, impacto M)
- Acertar o peso dos botões na rede colaborativa — /rede-colaborativa (G11, impacto M)
- Enxugar o topo e alinhar o formulário de convite — /rede-colaborativa (G12, impacto M)
- Explicar o que colar na conferência de atestado — /conferencia-atestado (G17, impacto M)
- Mostrar os usuários antes dos contadores — /users (G19, impacto M)
- Organizar a tabela de permissões extras — /users (G21, impacto M)
- Aproximar cada opção do seu controle em Configurações — /settings (G22, impacto M)
- Juntar os avisos de bloqueio do navegador — /notification-settings (G27, impacto M)
- Segurar nomes longos na lista de câmeras da transmissão — /stream-settings (G31, impacto M)
- Juntar os limites de alerta num formulário de uma tela — /stream-alert-thresholds (G33, impacto M)
- Arrumar título, largura e botão da tela do Telegram — /telegram-settings (G36, impacto M)
- Compactar a lista de agentes locais — /agentes-locais (G38, impacto M)
- Fechar os buracos da grade em Análises — /analytics (I01, impacto M)
- Compactar a lista de análises de comportamento — /behavior-detection (I08, impacto M)
- Tirar o título repetido e subir a matriz de calor — /heatmap (I22, impacto M)
- Pôr os gráficos antes de "Como é calculado" — /relatorio-semanal (I28, impacto M)
- Reequilibrar os cartões da situação da câmera — /cameras/:id/status (M18, impacto M)
- Recolher o rastro técnico no fim da Frota — /cameras/frota (M19, impacto M)
- Subir o arranjo de câmeras em Visualizações — /visualizacoes (M20, impacto M)
- Alinhar os favoritos em linhas iguais — /visualizacoes (M21, impacto M)
- Limpar a linha de download e os textos técnicos — /playback/downloads (M22, impacto M)
- Dar espaço à tabela do Histórico de downloads — /playback/downloads/history (M23, impacto M)
- Dizer de qual câmera é cada amostra de banda — /bandwidth-monitor (M24, impacto M)
- Enxugar a lista de máscaras e trocar o jargão — /motion-masks (M26, impacto M)
- Acabar com cortes e ícones enganosos na Saúde da Frota — /cameras/frota (M27, impacto M)
- Acertar respiro e texto da verificação em duas etapas — /auth (P14, impacto M)
- Dar à tela Nova senha a mesma cara da entrada — /reset-password (P17, impacto M)
- Refazer textos e tamanho da página não encontrada — /rota-inexistente (P22, impacto M)
- Encurtar o topo da Ajuda — /help (P29, impacto M)
- Esconder da Ajuda o que ainda não existe — /help (P30, impacto M)
- Distribuir e traduzir os números de Relatórios CSP — /admin/csp-reports (P35, impacto M)
- Usar verde e português para "deu certo" em Operações — /operations (P37, impacto M)
- Identificar o equipamento em Obediência ao comando — /manutencao (P42, impacto M)
- Compactar a lista de Feedback — /admin/feedback (P43, impacto M)
- Equilibrar a altura da lista e do detalhe na linha do tempo — /alerts-timeline (S06, impacto M)
- Alinhar os eventos do formulário e mostrar um erro só — /centrais-monitoramento (S25, impacto M)
- Trazer a fila de envios para perto do topo das Centrais — /centrais-monitoramento (S26, impacto M)
- Ler mais registros por tela na auditoria de Segurança — /security (S28, impacto M)
- Acertar cor e ícone da situação nos acessos — /security (S29, impacto M)
- Fazer caber os nomes dos EPIs e usar EPI no lugar de PPE — /ppe (S38, impacto M)
- Reduzir a faixa do topo e guiar quem ainda não tem câmera — /zones (S43, impacto M)
- Título "Regras de Automação" repetido com o mesmo tamanho — /automation-rules (T27, impacto M)
- Subtítulos de seção com 20 px em negrito — /telegram-settings, /heatmap, /license-plate, /stream-settings (T28, impacto M)
- Indicadores montados dentro das páginas com 24 ou 30 px — /goals-alerts, /collaborator-flow, /journey-reports, /behavior-detection, /esquemas-de-alarme, /recordings, /alerts-timeline, /cameras/frota, /bandwidth-monitor, /productivity (T29, impacto M)
- Números de 30 px sem algarismos alinhados — /relatorio-semanal, /event-alerts, /eventos/fora-de-area, /admin/csp-reports, /admin/api-usage, /cameras/:id/status, /zones (T30, impacto M)
- Fonte de código em colunas de número e hora — /journey-reports, /productivity, /timelapse, /operations, /nvrs/:id, /goals-alerts (T43, impacto M)
- Barra do navegador e prévias dos temas não batem com o tema aplicado — /settings, * (C58, impacto B)
- Emoji no lugar de ícone — /settings, /notification-settings (C59, impacto B)
- Limpar restos de acabamento no cartão de entrada — /auth (P15, impacto B)

**Estados e retorno** (59)

- Voltar para a página 1 quando a busca de colaboradores muda — /people (G05, impacto A)
- Não dizer que não há exportação quando a leitura falhou — /registro-probatorio (G15, impacto A)
- Dizer de quem e para quê a função mudou — /users (G20, impacto A)
- Avisar o que ainda não foi salvo e o que não carregou — /settings (G23, impacto A)
- Deixar digitar os limites sem o número pular — /stream-alert-thresholds (G32, impacto A)
- Avisar quando os limites mostrados não são os salvos — /stream-alert-thresholds (G34, impacto A)
- Mostrar nome, severidade e nota legíveis nas análises — /behavior-detection (I07, impacto A)
- Dizer o que cada busca faz e o que falta para começar — /busca-de-faces (I13, impacto A)
- Marcar o período escolhido em Relatórios — /reports (I25, impacto A)
- Separar "sem dado" de "nota zero" na avaliação — /evaluation (I32, impacto A)
- Levar da Produtividade à Jornada com um botão — /productivity (I33, impacto A)
- Trocar o "tudo certo" por erro nos cartões de saúde do banco — /operations e painéis de administração (K16, impacto A)
- Manter o quadro da câmera sem gravação e orientar o vazio — /playback (M37, impacto A)
- Não fechar o agendamento quando o salvar falha — /schedules (M40, impacto A)
- Mostrar o erro dentro da janela Recuperar senha — /auth (P12, impacto A)
- Manter na tela o motivo de a entrada ter falhado — /auth (P13, impacto A)
- Avisar quando o link de nova senha não vale mais — /reset-password (P16, impacto A)
- Dizer a quem recebeu a prova o que fazer quando o link falha — /share/evidence/:token (P24, impacto A)
- Não dizer "nenhum incidente" quando a Manutenção não carregou — /manutencao (P39, impacto A)
- Acertar erro, vazio e confirmação em Feedback — /admin/feedback (P44, impacto A)
- Avisar quando a lista fora da área falhou ou está carregando — /eventos/fora-de-area (S13, impacto A)
- Mostrar falha ao carregar despachos e destinatários — /notificacoes (S17, impacto A)
- Parar de mostrar zeros quando as métricas de Operações falham — /operations (A18, impacto M)
- Listas entram em cascata a cada carregamento — /alerts, /dashboard, * (C49, impacto M)
- Elementos que pulsam sem parar — * (C50, impacto M)
- Separar falha de planta não cadastrada — /planta-baixa (G09, impacto M)
- Distinguir falha de não participar de nenhuma rede — /rede-colaborativa (G13, impacto M)
- Dar saída quando as preferências de aviso não carregam — /notification-settings (G28, impacto M)
- Mostrar se o Telegram já está configurado — /telegram-settings (G37, impacto M)
- Não anunciar "Nenhuma descoberta" enquanto carrega ou falha — /agentes-locais (G39, impacto M)
- Deixar o campo de meta vazio enquanto se digita — /goals-alerts (G41, impacto M)
- Manter à vista o aviso de metas não salvas — /goals-alerts (G42, impacto M)
- Só limpar o formulário depois que o servidor aceitar — /rede-colaborativa (G43, impacto M)
- Mostrar o período inteiro e tirar o e-mail que não funciona — /analytics (I03, impacto M)
- Trocar cinco gráficos vazios por um aviso só — /recognition-analytics (I05, impacto M)
- Acertar eixos e vazio dos gráficos de placas — /license-plate (I20, impacto M)
- Orientar quando não há zona no Mapa de Calor — /heatmap (I23, impacto M)
- Tratar "Tempo por Zona" sem dado e com mais de 6 pessoas — /journey-reports (I34, impacto M)
- Mostrar erro ao excluir agente e ao remover personalização — /agentes-locais, /stream-alert-thresholds (K32, impacto M)
- Mostrar carregando e erro na busca geral — * (Ctrl+K) (K33, impacto M)
- Fazer o alerta reaparecer quando a exclusão falha — /alerts (K38, impacto M)
- Trocar as janelas do navegador pelo diálogo do sistema — várias (K47, impacto M)
- Trocar "Carregando…" em texto por esqueleto do conteúdo — /schedules, /timelapse, /motion-masks, /agentes-locais, /test-mode e cartões de administração (K48, impacto M)
- Separar lista vazia de falha em Dispositivos — /dispositivos (M31, impacto M)
- Dar saída à janela destacada quando a câmera não abre — /monitor/:id (M32, impacto M)
- Trocar "bridge" e pôr botão no vazio de NVRs — /nvrs (M33, impacto M)
- Tratar NVR não encontrado como tela, não como frase solta — /nvrs/:id (M35, impacto M)
- Não mostrar "0.0%" de sucesso em verde sem downloads — /playback/downloads/history (M38, impacto M)
- Explicar o botão apagado e o salvar do Timelapse — /timelapse (M39, impacto M)
- Avisar antes de descartar o arranjo de câmeras não salvo — /visualizacoes (M48, impacto M)
- Explicar a falha ao entrar por link e dar um botão — /auth/callback (P18, impacto M)
- Tirar a documentação da API do carregamento eterno — /docs/api (P23, impacto M)
- Fazer a busca da Ajuda responder em qualquer aba — /help (P31, impacto M)
- Mostrar "relatório ainda não publicado" em Cobertura — /coverage (P45, impacto M)
- Acertar o texto e o retorno de marcar alerta como lido — /alerts (S04, impacto M)
- Explicar a janela de tratativa do alerta — /event-alerts (S11, impacto M)
- Dar destaque aos números e carregar com esqueleto nos noturnos — /eventos/noturnos (S15, impacto M)
- Separar a lista de destinatários do formulário e avisar a troca — /notificacoes (S19, impacto M)
- Dar cor de perigo a Excluir e avisar falha nos esquemas — /esquemas-de-alarme (S47, impacto M)

**Navegação e acessibilidade** (23)

- Parar de repetir o nome da tela até 4 vezes no topo — 30 rotas com nome no cabeçalho; pior caso /automation-rules (A26, impacto M)
- Somar o contador de alertas ao título em vez de substituí-lo — Todas as telas internas (A29, impacto M)
- Destacar um item só no menu lateral — /cameras/frota (A30, impacto M)
- Acender a aba certa no menu inferior do celular — /productivity, /users, /planta-baixa, /busca-de-faces e subrotas (A31, impacto M)
- Tirar abreviações do menu do celular — Menu inferior em 375px (A32, impacto M)
- Dar nome aos itens do menu recolhido — Menu lateral recolhido, todas as telas (A34, impacto M)
- Deixar um só botão de voltar por tela — /notification-settings, /stream-settings, /recognition-analytics, /nvrs/:id, /playback/downloads/history (A35, impacto M)
- Guardar aba e filtros no endereço da página — /security, /settings, /license-plate, /ppe, /automation-rules, /evaluation, /alerts, /recordings (A36, impacto M)
- Corrigir a ordem dos títulos no componente de cartão — 57 de 78 rotas (A38, impacto M)
- Descrever as fotos de pessoas — /people, /recognition-logs, /face-recognition, /users (A39, impacto M)
- Aumentar os alvos menores que 24px — 65 rotas; principais: barra de status, caminho, seleção de gravações e alertas (A40, impacto M)
- Arrumar as tabelas para teclado e leitor de tela — /users, /security, /stream-health, /manutencao, /heatmap, /analytics e outras (A41, impacto M)
- Preferência "reduzir movimento" ignorada pelas animações em JavaScript — * (C53, impacto M)
- Polegar da barra de rolagem quase invisível — * (C54, impacto M)
- Transformar o envio de opinião em janela de verdade — * (K36, impacto M)
- Tornar a linha do tempo da câmera operável por teclado — /dashboard (detalhe da câmera) (K37, impacto M)
- Acertar foco, tamanho e efeitos do menu lateral — * (K51, impacto M)
- Rolar o menu lateral até a tela aberta — * (P02, impacto M)
- Fazer "Ver Tour" parecer tour e não recarregar a tela — * (P08, impacto M)
- Abrir a aba Criar conta quando a pessoa vem dos planos — /precos (P20, impacto M)
- Acertar os atalhos e nomes citados na Ajuda — /help (P32, impacto M)
- Dar uma só área principal a cada página — /alerts, /security, /stream-settings e 5 páginas fora do layout (A52, impacto B)
- Marca "VISÃO" vira título principal durante o carregamento — * (T53, impacto B)

**Responsivo, textos e formatos** (44)

- Corrigir os rótulos de período, tipo e câmera em Análises — /analytics (I02, impacto A)
- Mostrar as detecções recentes abaixo de 1024 px — /face-recognition (I11, impacto A)
- Usar uma só situação para a mesma placa — /license-plate (I19, impacto A)
- Escrever nomes e situações em português no PDF — /reports (I26, impacto A)
- Trocar siglas de avaliação por palavras — /evaluation (I31, impacto A)
- Tirar explicações de programador do Fluxo e da Produtividade — /collaborator-flow (I37, impacto A)
- Tornar clicáveis telefone e e-mail do pânico e conter o cartão — /panic-events (S22, impacto A)
- Tirar nomes internos e códigos em inglês das Centrais — /centrais-monitoramento (S24, impacto A)
- Impedir que botões de ícone sejam espremidos no celular — /cameras/frota, /heatmap, /notification-settings, /manutencao (A42, impacto M)
- Traduzir os textos padrão dos componentes — Todos os diálogos, gavetas e confirmações (A43, impacto M)
- Traduzir nomes de telas e abas em inglês — /analytics, /alerts-timeline, /playback, /recognition-logs, /recognition-analytics, /test-mode, /evaluation (A44, impacto M)
- Trocar Blacklist, Whitelist e Watchlist por termos em português — /people, /license-plate, /face-recognition, /security, busca global e alertas (A45, impacto M)
- Usar só a primeira maiúscula em títulos, botões e abas — Todo o sistema (A46, impacto M)
- Tirar o "(s)" e o "(ões)" dos contadores — /automation-rules, /centrais-monitoramento, /test-mode, /playback/downloads e outras (A47, impacto M)
- Mostrar Ctrl+K no Windows — Menu lateral e campo de busca do painel (A50, impacto M)
- Falar português claro no registro probatório — /registro-probatorio (G16, impacto M)
- Trocar termos técnicos das abas de Configurações — /settings (G25, impacto M)
- Usar nomes comuns nos limites de alerta — /stream-alert-thresholds (G35, impacto M)
- Facilitar a instalação e a leitura dos agentes — /agentes-locais (G40, impacto M)
- Caber os cartões no celular e usar contagem inteira nos eixos — /recognition-analytics (I04, impacto M)
- Conter os indicadores e a foto nos registros — /recognition-logs (I16, impacto M)
- Explicar a pizza e o tempo de resposta do Relatório Semanal — /relatorio-semanal (I29, impacto M)
- Alinhar os indicadores e nomear bem as ações da Jornada — /journey-reports (I35, impacto M)
- Escrever unidade e nome por extenso nos cartões de meta — /goals-alerts (I38, impacto M)
- Compactar os filtros de Câmeras no celular — /cameras (M41, impacto M)
- Empilhar o topo e subir o ranking de banda — /bandwidth-monitor (M45, impacto M)
- Acertar datas, topo e formulário do Timelapse — /timelapse (M46, impacto M)
- Caber Agendamentos no celular e agir no vazio — /schedules (M47, impacto M)
- Trocar "20 CSP anomalias" por um aviso que se entende — * (P05, impacto M)
- Dar informação útil à faixa de status — * (P07, impacto M)
- Corrigir as respostas da página de preços — /precos (P21, impacto M)
- Trocar nomes internos nos títulos de Operações — /operations (P38, impacto M)
- Trocar as metáforas da Manutenção por frases diretas — /manutencao (P41, impacto M)
- Acertar rótulos, filtros e vazio da linha do tempo — /alerts-timeline (S07, impacto M)
- Traduzir tipos de evento e abreviações do painel de alertas — /event-alerts (S09, impacto M)
- Traduzir ações dos modelos e severidade do histórico de regras — /automation-rules (S32, impacto M)
- Trocar termos técnicos e conter a lista de detecções do teste — /test-mode (S35, impacto M)
- Limpar códigos e textos internos dos esquemas de alarme — /esquemas-de-alarme (S46, impacto M)
- Trocar jargão técnico por palavras do dia a dia — /cameras/frota, /analytics, /bandwidth-monitor, /alerts, /timelapse, telas de PTZ (A53, impacto B)
- Escrever E-mail de um jeito só — /auth, /notificacoes, /notification-settings, /profile, /analytics (A54, impacto B)
- Traço do ícone engrossa no menu do celular — * (celular) (C60, impacto B)
- Escrever as opções de aviso em linguagem comum — /notification-settings (G29, impacto B)
- Tirar as reticências falsas e avisar que há mais resultados na busca — * (P09, impacto B)
- Cabeçalhos de tabela e rótulos em caixa alta — /playback/downloads, /playback/downloads/history, /admin/csp-reports, /reports e janelas de busca (T54, impacto B)

**Blindagem** (1)

- Tokens e classes de estilo sem uso — * (C61, impacto B)

## Propostas além do refinamento

Mudam estrutura, fluxo ou conteúdo, então não viraram etapa. Só títulos, para decisão do dono.

- Fundir os dois cabeçalhos de Placas em um só, com o período ao lado das ações
- Remover os cartões de número sem uso src/components/StatCard.tsx e src/components/analysis/StatCard.tsx
- Paleta categórica única para gráficos (6 cores distinguíveis para daltônicos, validada nos 6 temas) — cria identidade nova de cor, precisa de aprovação antes de aplicar
- Reduzir de 5 variantes de tema para 3 (Profissional, Centro de Operações, Alto Contraste): menos combinações para manter com contraste garantido
- Botão de pânico e balão de feedback flutuam sobre o conteúdo e cobrem dados em 1366 px (visto em Alertas, Zonas e NVRs): levar o feedback para o menu do usuário e deixar só o pânico flutuante
- Agrupar pânico e opinião em um único botão flutuante
- Mover o status do sistema da faixa para o cabeçalho e exibir faixa só em falha
- Substituir as bolinhas de deslize por nada no celular, já que a barra inferior cobre a navegação
- Permitir desfazer por alguns segundos em exclusões de baixo risco (notificação, visualização favorita)
- Remover do repositório ui/sidebar, carousel, drawer, pagination, breadcrumb e NotificationCenter, sem uso
- Menu do celular: incluir as 23 telas que hoje só abrem pela gaveta lateral (ex.: Usuários, Planta Baixa, NVRs, Busca de Faces) ou trocar o menu inferior por 4 atalhos + "Menu", que abre o menu completo
- Dar entrada no menu lateral a /playback e /playback/downloads
- Reduzir os 59 itens do menu lateral: mover API, CSP, Operações e Cobertura para uma área "Administração técnica" visível só ao administrador
- Gravações: levar "Retenção por câmera" para Configurações, em vez de só recolher no fim da tela
- Decidir se "Dashboard" vira "Painel" em todo o sistema (23 textos em 18 arquivos)
- Pôr "Ver ao vivo" na situação da câmera e no "Abrir" do canal do NVR
- Escolher data e hora na reprodução sincronizada
- Ligar Gravações à Reprodução sincronizada e aos Downloads
- Mostrar os alertas antes das câmeras no Dashboard do celular
- Unir Saúde da Frota e Saúde dos Streams em uma tela só
- Juntar "Personalizar", "Configurações" e "Painel personalizado" do Dashboard em um lugar
- Permitir editar uma configuração de timelapse já criada
- Mostrar os vídeos prontos antes das configurações no Timelapse
- Mostrar a imagem da câmera em cada posição das Visualizações
- Botão "Abrir câmera" e a reprodução do momento dentro da janela do alerta (/alerts), para triar sem trocar de tela
- Marcar como revisto, com responsável e observação, nas listas de noturnos e fora da área, como já existe na tratativa de /event-alerts
- Ação real de "marcar como não lido" em Alertas
- Confirmar o envio do WhatsApp ("Enviei" / "Não enviei") em vez de dar como enviado sozinho (/notificacoes)
- Editar zona de EPI já criada
- Campo de valor nas condições de regra (por exemplo, quantas pessoas)
- Escolher canais do esquema de alarme numa lista de câmeras, em vez de digitar "cam-01"
- Agenda semanal do esquema em uma grade única de 7 dias, com copiar para os outros dias
- Uma busca única de placa, reunindo as três listas (Dashboard, Detecção e Histórico)
- Juntar Análises, Análise de reconhecimento e Relatório Semanal em uma área só, com o mesmo seletor de período
- Abrir o registro de reconhecimento em painel lateral, para conferir vários sem fechar janela
- Avaliar detecções pelo teclado, com avanço automático para a próxima pendente
- Desenhar um mapa de verdade em "Mapa de Fluxo", ou renomear a tela para "Ocupação por zona"
- Esconder Produtividade do menu enquanto não houver medição
- Pedir confirmação antes de mudar a função de alguém, em especial para Administrador
- Busca por nome ou e-mail na lista de usuários
- Aceitar arquivo (não só texto colado) na Conferência de atestado, como já faz o bloco Conferir dossiê recebido
- Um só lugar para configurar quem recebe avisos
- Mostrar a câmera e buscar por data no Registro probatório
- Juntar Fila de atendimento e Tempo em atenção num painel só na Planta Baixa
- Pôr o formulário da câmera antes dos cartões de visão em Transmissões
- Pôr no topo de Operações um resumo "o que está falhando agora" com índice dos blocos
- Criar "Alterar senha" em Meu perfil
- Acrescentar "Ajuda" ao menu lateral, ao lado de "Ver Tour"
- Tirar "Cobertura" (ferramenta de programador) do menu Gestão
- Filtrar Feedback por situação e tipo, abrindo em "Novos"
- Em Uso da API, mostrar os números antes do formulário de chaves
- Subir "Rotinas de expurgo" e agrupar os 12 cartões da Manutenção por assunto
- Abrir o alerta de origem ao clicar numa notificação do sino
- Manter um só botão de tema

---

## Registro de limpeza — plano de 200 etapas, etapa E072 (2026-12-27)

Apagados por não terem uso vivo (o `/dashboard` usa `pages/DashboardV2.tsx` + `WidgetBoard`):

- `src/components/dashboard/DashboardAlerts.tsx`, `DashboardCameraGrid.tsx`, `DashboardControlsBar.tsx`,
  `DashboardSkeleton.tsx` (o vivo é `components/skeletons/DashboardSkeleton.tsx`), `DashboardStats.tsx` e
  `StreamCameraCard.tsx`;
- `src/components/cameras/CameraCard.tsx` da raiz (o vivo é `cameras/CameraCard.tsx`);
- `src/components/CameraLayoutControls.tsx`;
- `widgets/EnhancedWidgetCatalog.tsx`, `EnhancedWidgets.tsx`, `EnhancedWidgetWrapper.tsx`, `StatCard.tsx`,
  `MiniChart.tsx` e suas 3 stories;
- `cameras/EnhancedCameraGrid.tsx` e sua story.

Restaurados no mesmo dia, por serem trabalho não ligado e não cópia: `DashboardAlerts`, `DashboardCameraGrid`,
`DashboardControlsBar`, `StreamCameraCard`, `CameraCard` da raiz, `CameraLayoutControls` e `EnhancedCameraGrid`. Motivo e
o que falta em cada um: fim de `docs/estado/15-ORFAOS-2026-12-17.md`.

Linhas antigas deste plano que citam esses arquivos ficam como registro histórico.
