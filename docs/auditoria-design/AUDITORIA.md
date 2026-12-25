# AUDITORIA DE DESIGN — VISÃO V2

Auditoria completa da camada visual e de experiência do VISÃO, no commit `c6034bc` da `main`. Foram abertas e medidas **78 telas em celular (375 px), notebook (1366 px) e monitor grande (1920 px)**, com dados normais, vazios, com 1 item, com centenas de itens e nomes enormes, e com o servidor falhando. Além disso, foi lido o código de todos os componentes de base.

O que fazer com isto está no [PLANO-150.md](./PLANO-150.md) (150 etapas prontas para executar). Como cada coisa deve ficar está no [PADRAO-ALVO.md](./PADRAO-ALVO.md).

**Sumário:** [Resumo para o dono](#1-resumo-para-o-dono) · [O que importa neste sistema](#2-o-que-importa-neste-sistema) · [Inventário e linha de base](#3-inventário-e-linha-de-base) · [Espaços vazios e quebras](#4-espaços-vazios-e-quebras) · [Percurso das tarefas](#5-percurso-das-tarefas) · [Achados por tela](#achados-por-tela) · [Heurísticas de Nielsen](#6-heurísticas-de-nielsen) · [Cobertura](#7-cobertura) · [Fora de escopo](#8-fora-de-escopo) · [Não verificado](#9-não-verificado) · [Como foi medido](#10-como-foi-medido)

---

## 1. Resumo para o dono

O VISÃO tem uma base boa: a cor vem de um lugar só em 98% dos casos e 60 das 78 telas já usam o mesmo tamanho de título. O que cansa quem usa é outra coisa: **telas que dizem "está tudo bem" quando a consulta falhou, letra miúda, botões que saem da tela no celular e listas que só começam depois de rolar.**

### Notas

| Dimensão | Nota | Número que sustenta |
|---|---|---|
| Cor (uso do padrão) | 9 | 97,7% dos usos de cor já vêm do tema |
| Tamanhos e fontes | 5 | 2.106 textos abaixo de 12 px, em 68 das 78 telas; o título está certo em 60 de 78 |
| Contraste (dá para ler?) | 4 | 138 de 198 pares de cor passam (70%); no modo claro são 1.321 falhas em 67 telas |
| Espaços vazios | 5 | 20 de 78 telas com mais de 150 px mortos no monitor grande; 13 no notebook |
| Quebras de layout | 4 | 22 de 78 telas rolam para o lado no celular; o menu lateral tem 54 px cortados em 66 telas |
| Densidade de listas | 2 | só 2 de 23 telas com tabela mostram 8 linhas ou mais no notebook; 7 não mostram nenhuma |
| Componentes iguais entre si | 4 | 3 versões de "lista vazia", 7 famílias de cartão de número, 2 sistemas de aviso |
| Retorno ao usuário | 3 | com o servidor fora, 58 de 78 telas não dizem que falhou |
| Navegação e nomes | 4 | 58 de 65 telas têm nome diferente no menu, no topo e na aba; 34 não mostram onde a pessoa está |
| Acessibilidade | 3 | 2 de 78 telas sem nenhuma violação automática; 48 botões sem nome |
| Textos e formatos | 5 | 177 números com ponto no lugar da vírgula; mais de 13 formatos de data; 35 textos com erro de português |
| **Média** | **4,4** | |

### Os 10 piores problemas

1. **O sistema diz "tudo tranquilo" quando não conseguiu verificar.** Alertas, Dashboard e Pânico mostram vazio quando a consulta falha; frota e saúde dos streams também. (E112, E116)
2. **O Detalhe do NVR não abre.** Está assim agora na versão publicada: clicar em um NVR cai em tela de erro. (E001)
3. **O botão de pânico não mostra se o pedido saiu.** A janela fecha na hora e sucesso e falha usam o mesmo aviso vermelho. (E113)
4. **Zona, configuração, destinatário e lista de bloqueio "salvam" sem salvar.** O aviso de sucesso aparece mesmo quando o banco recusou. (E117, E118, E119)
5. **Alertas não mostra nenhum alerta ao abrir.** Os números aparecem duas vezes e empurram a lista para fora da tela do notebook. (E005)
6. **Ctrl+C troca de tela.** Copiar, selecionar tudo, imprimir e desfazer levam a pessoa para outra página. (E002)
7. **No celular, 22 telas escorregam para o lado** e em várias o botão principal (Cadastrar, Salvar, Analisar) some da tela. (E016, E017, E018, E019)
8. **Onze exclusões acontecem no primeiro clique,** entre elas apagar todas as gravações marcadas. (E120, E121, E122, E123)
9. **Letra miúda demais:** 2.106 textos abaixo de 12 px, muitos em vermelho escuro de baixo contraste. (E039, E051, E052, E074)
10. **O Dashboard espreme o que mais importa** e se apaga a cada 30 segundos: a coluna de alertas tem 247 px e corta a hora do alerta. (E004, E006)

### O que o usuário vai perceber depois

- Abre Alertas e já vê os alertas; abre Placas e já digita a placa; abre Downloads e já baixa.
- Quando algo falha, o sistema diz que falhou e oferece "Tentar novamente", em vez de mostrar zero ou "tudo tranquilo".
- Nenhuma tela escorrega para o lado no celular e nenhum botão some.
- Nenhuma letra exige aproximar o rosto da tela; o vermelho, o verde e o amarelo ficam legíveis nos seis temas.
- As telas param de "pular": mesmo título, mesma margem, mesmos cartões, mesmos nomes no menu e no topo.
- Nada se apaga num clique errado: toda exclusão pergunta antes, dizendo o nome do item.
- Nada muda de lugar no menu e nenhum fluxo precisa ser reaprendido.

---

## 2. O que importa neste sistema

### Para que serve e quem usa

O VISÃO é um sistema de gestão de câmeras com inteligência artificial (VMS): mostra câmeras ao vivo e gravadas, gera alertas, reconhece rostos e placas, controla zonas e EPI, guarda evidências e mede produtividade. Há quatro perfis, em escada (`src/hooks/useUserRole.ts`):

| Perfil | O que é | Onde usa | Ritmo |
|---|---|---|---|
| Visualizador (padrão) | quem só consulta | notebook e celular | eventual |
| Operador | quem fica na vigilância | monitor grande e notebook, sala escura, turno inteiro; celular na ronda | contínuo |
| Gerente | quem configura regras e cobra resultado | notebook de escritório | diário |
| Administrador | quem cuida de acesso e da saúde do sistema | notebook | diário, com picos em falha |

O tema escuro é o padrão e combina com a sala de vigilância. Por isso o peso maior foi para as telas do operador em 1366 e 1920 px, e depois para o celular.

### Tarefas mais frequentes por perfil

| Perfil | Tarefa | Passo a passo | Procura primeiro | Ação principal |
|---|---|---|---|---|
| Operador | Abrir o turno | Dashboard → alerta → câmera | alertas novos | abrir a câmera |
| Operador | Triar um alerta | Alertas → abrir → marcar como lido | o mais grave não lido | marcar como lido |
| Operador | Ver uma câmera ao vivo | Câmeras → buscar → Ver ao vivo | o nome da câmera | Ver ao vivo |
| Operador | Achar e baixar uma gravação | Gravações → filtrar → reproduzir ou baixar; Reprodução → Downloads | câmera e horário | reproduzir / baixar |
| Operador | Tratar um pânico | Pânico → falar com a pessoa → Resolver | quem pediu socorro | Resolver |
| Operador | Revisar a madrugada | Alertas Noturnos e Fora da Área → câmera | hora e câmera | abrir a câmera |
| Operador | Procurar pessoa ou placa | Busca de Faces ou Placas → resultado | o campo de busca | Buscar |
| Operador | Ver o alarme na planta | Planta Baixa → Ir para a planta → câmera | o ponto em alarme | Ir para a planta |
| Gerente | Cadastrar e editar colaborador | Colaboradores → Cadastrar → foto → Salvar | o nome | Cadastrar |
| Gerente | Criar zona | Zonas → Nova Zona → desenhar → Salvar | a imagem da câmera | Salvar |
| Gerente | Criar regra ou esquema de alarme | Automação ou Esquemas → Novo → Salvar | o que está ligado | Novo |
| Gerente | Tirar relatório | Relatórios ou Relatório Semanal → período → PDF | o período | Gerar PDF |
| Gerente | Validar e compartilhar evidência | Registro Probatório → Conferir → Compartilhar | a exportação do caso | Conferir |
| Gerente | Definir quem recebe aviso | Notificações → canal → destinatário → Salvar | quem está na lista | Salvar |
| Administrador | Ver o que está fora do ar | Saúde da Frota → câmera; NVRs → canais | o que falhou | abrir a câmera |
| Administrador | Ver a saúde do sistema | Operações → Manutenção → Reconhecer | o que falha agora | reconhecer o incidente |
| Administrador | Dar ou tirar acesso | Usuários → função; Agentes Locais → Revogar | a pessoa | mudar a função |
| Administrador | Acompanhar uso e segurança | Uso da API, Relatórios CSP, Segurança | o que fugiu do normal | mudar o período |
| Administrador | Ler feedbacks | Feedback → mudar situação | os novos | mudar a situação |
| Visualizador | Ver o estado geral | Dashboard | números do turno | abrir a câmera |
| Visualizador | Ver câmera ao vivo | Câmeras → câmera | o nome | Ver ao vivo |
| Visualizador | Consultar alertas | Alertas → abrir | o mais recente | abrir |
| Visualizador | Rever um momento | Gravações → reproduzir | câmera e hora | reproduzir |
| Visualizador | Cuidar da conta | Perfil → foto e nome; Ajuda | os próprios dados | Salvar |

O perfil de cima faz tudo o que o de baixo faz. O passo a passo com o que falha em cada um está em [Percurso das tarefas](#5-percurso-das-tarefas).

### Referências de proporção

| Produto | O que serve de referência aqui |
|---|---|
| [Verkada Grids](https://help.verkada.com/verkada-cameras/video-streaming-and-sharing/live-streaming/grids) | grade ao vivo com até 12 câmeras por página: o vídeo ocupa a tela e o nome fica num rótulo discreto |
| [Verkada Alert Inbox](https://help.verkada.com/verkada-cameras/analytics/alert-inbox-user-guide) | caixa de alertas com filtro no topo e situação sempre à vista; a lista vem primeiro, não os números |
| [Milestone XProtect Alarm Manager](https://doc.milestonesys.com/xprotect/xprotect-smart-client/2026r1/en/viewing-and-editing-details-of-an-alarm.html) | lista de alarmes ao lado da prévia do vídeo: do alarme à câmera sem trocar de tela |
| [Carbon, tabela de dados](https://www.carbondesignsystem.com/building-blocks/core/components/data-table) | alturas de linha de 24 a 64 px; o padrão compacto de 40 px sustenta a meta de 8 linhas no notebook |

---

## 3. Inventário e linha de base

### Reconhecimento técnico

| Item | Situação |
|---|---|
| Base | Vite 8, React 19, TypeScript, Tailwind 4, Radix (padrão shadcn), lucide-react, React Router, React Query, Supabase |
| Onde vivem os tokens | `src/index.css` (valores por tema) e `tailwind.config.ts` (nomes) |
| Temas | escuro (padrão), claro, SOC, Midnight, Alto Contraste, Industrial, mais o modo daltônico |
| Fontes | Inter e JetBrains Mono, carregadas do Google por `@import` em `src/index.css:1` |
| Rotas | 93 caminhos em `src/App.tsx`; 78 abertas e medidas |
| Componentes compartilhados | 64 em `src/components/ui/`, 80 na raiz de `src/components/`, o resto em pastas por assunto |

### Linha de base: quanto já está no padrão

É o número a repetir no fim de cada onda.

| Dimensão | Dentro do padrão | Fora | % hoje |
|---|---|---|---|
| Tamanho de texto (na escala) | 2.603 de 3.029 usos | 426, sendo 392 abaixo de 12 px | **86%** |
| Título de página em 24 px | 60 de 78 telas | 9 com 30 px, 2 com 20, 3 com 72, 1 com 48, 1 com 14, 1 com dois títulos, 1 sem | **77%** |
| Título de cartão sem tamanho avulso | 123 de 305 | 182 | **40%** |
| Pesos de fonte carregados e usados | 4 de 6 | 300 e 800 sem uso | **67%** |
| Cor pelo tema | 6.423 de cerca de 6.576 usos | cerca de 153 | **97,7%** |
| Contraste dos pares de cor (6 temas) | 138 de 198 | 60 | **70%** |
| Espaço na escala | 6.550 de 6.926 usos | cerca de 376 | **94,6%** |
| Raio de canto na escala | 837 de 1.072 | 235 | **78%** |
| Ícone na escala | 1.778 de 2.106 | 328 | **84%** |
| Duração de animação em 200 ms | 25 de 81 | 56 | **31%** |
| Tabela pelo componente base | 29 de 53 | 24 nativas | **55%** |
| Tela sem rolagem lateral em 375 px | 56 de 78 | 22 | **72%** |
| Tela sem área morta acima de 150 px (1366) | 65 de 78 | 13 | **83%** |
| Tela sem área morta acima de 150 px (1920) | 58 de 78 | 20 | **74%** |
| Tabela com 8 ou mais linhas visíveis (1366) | 2 de 23 | 21 | **9%** |
| Tabela com cabeçalho fixo | 1 de 23 | 22 | **4%** |
| Tela que avisa quando a consulta falha | 20 de 78 | 58 | **26%** |
| Tela com um nome só | 7 de 65 | 58 | **11%** |
| Tela sem violação automática de acessibilidade | 2 de 78 | 76 | **3%** |

As contagens de código variam um pouco entre as tabelas abaixo porque algumas olham todo o `src/` e outras só o que o aplicativo de fato carrega; cada uma diz qual é.

### 3.1 Texto, escala e proporção

#### Os 30 maiores textos do sistema

| # | px | Onde | Tela de trabalho | Alvo | Arquivo:linha |
|---|---|---|---|---|---|
| 1 | 72 | "404" da página não encontrada | não | fica (vitrine) | src/pages/NotFound.tsx:54 |
| 2 | 36 / 60 (≥768 px) | Marca d'água da evidência compartilhada | não | fica (marca d'água) | src/pages/EvidenceSharePage.tsx:165 |
| 3 | 36 / 48 (≥768 px) | Título de Preços | não | text-showcase 36 | src/pages/PricingPage.tsx:139 |
| 4 | 36 | Preço do plano | não | text-showcase 36 | src/pages/PricingPage.tsx:161 |
| 5 | 30 | Segundo título de Preços | não | text-page-title 24 | src/pages/PricingPage.tsx:187 |
| 6 | 30 | Título da página Relatório Semanal | sim | text-page-title 24 | src/pages/WeeklyReportPage.tsx:318 |
| 7 | 30 | Título da página NVRs cadastrados | sim | text-page-title 24 | src/pages/NvrsPage.tsx:52 |
| 8 | 30 | Título da página Nome do NVR | sim | text-page-title 24 | src/pages/NvrDetailPage.tsx:699 |
| 9 | 30 | Título da página Notificações de Incidentes | sim | text-page-title 24 | src/pages/IncidentNotificationsPage.tsx:226 |
| 10 | 30 | Título da página Consumo de Banda | sim | text-page-title 24 | src/pages/BandwidthMonitorPage.tsx:59 |
| 11 | 30 | Título da página Relatórios CSP | sim | text-page-title 24 | src/pages/CspReportsDashboardPage.tsx:72 |
| 12 | 30 | Título da página Centrais de Monitoramento | sim | text-page-title 24 | src/pages/MonitoringCentersPage.tsx:319 |
| 13 | 30 | Título da página Central de Ajuda | sim | text-page-title 24 | src/pages/HelpPage.tsx:43 |
| 14 | 30 | Título da página Uso da API | sim | text-page-title 24 | src/pages/ApiUsageDashboardPage.tsx:49 |
| 15 | 24 / 30 (≥640 px) | Valor dos cartões do Dashboard | sim | text-stat 30 | src/components/StatsCard.tsx:239 |
| 16 | 30 | Valor dos cartões de Analytics | sim | text-stat 30 | src/components/analytics/KPICard.tsx:85 |
| 17 | 30 | Indicadores de Comportamento | sim | text-stat 30 | src/pages/BehaviorDetectionPage.tsx:109 |
| 18 | 30 | Indicadores de Comportamento | sim | text-stat 30 | src/pages/BehaviorDetectionPage.tsx:119 |
| 19 | 30 | Indicadores de Comportamento | sim | text-stat 30 | src/pages/BehaviorDetectionPage.tsx:129 |
| 20 | 30 | Indicadores de Comportamento | sim | text-stat 30 | src/pages/BehaviorDetectionPage.tsx:139 |
| 21 | 30 | Indicadores de Comportamento | sim | text-stat 30 | src/pages/BehaviorDetectionPage.tsx:149 |
| 22 | 30 | Qualidade e falhas da câmera | sim | text-stat 30 | src/pages/CameraStatusPage.tsx:240 |
| 23 | 30 | Qualidade e falhas da câmera | sim | text-stat 30 | src/pages/CameraStatusPage.tsx:259 |
| 24 | 30 | Indicadores de Produtividade | sim | text-stat 30 | src/pages/ProductivityDashboardPage.tsx:301 |
| 25 | 30 | Indicadores de Produtividade | sim | text-stat 30 | src/pages/ProductivityDashboardPage.tsx:311 |
| 26 | 30 | Indicadores de Produtividade | sim | text-stat 30 | src/pages/ProductivityDashboardPage.tsx:320 |
| 27 | 30 | Indicadores de Produtividade | sim | text-stat 30 | src/pages/ProductivityDashboardPage.tsx:329 |
| 28 | 30 | Indicadores de Produtividade | sim | text-stat 30 | src/pages/ProductivityDashboardPage.tsx:338 |
| 29 | 30 | Usuários por papel e online | sim | text-stat 30 (sair de CardTitle) | src/pages/UserManagementPage.tsx:177 |
| 30 | 30 | Usuários por papel e online | sim | text-stat 30 (sair de CardTitle) | src/pages/UserManagementPage.tsx:187 |

CardTitle sem tamanho: 24 px herdados de src/components/ui/card.tsx:27 em 115 dos 305 usos.

#### Todo texto de 30 px ou mais em tela de trabalho

| px | Onde | Alvo | Arquivo:linha |
|---|---|---|---|
| 30 | Título da página Relatório Semanal | text-page-title 24 | src/pages/WeeklyReportPage.tsx:318 |
| 30 | Título da página NVRs cadastrados | text-page-title 24 | src/pages/NvrsPage.tsx:52 |
| 30 | Título da página Nome do NVR | text-page-title 24 | src/pages/NvrDetailPage.tsx:699 |
| 30 | Título da página Notificações de Incidentes | text-page-title 24 | src/pages/IncidentNotificationsPage.tsx:226 |
| 30 | Título da página Consumo de Banda | text-page-title 24 | src/pages/BandwidthMonitorPage.tsx:59 |
| 30 | Título da página Relatórios CSP | text-page-title 24 | src/pages/CspReportsDashboardPage.tsx:72 |
| 30 | Título da página Centrais de Monitoramento | text-page-title 24 | src/pages/MonitoringCentersPage.tsx:319 |
| 30 | Título da página Central de Ajuda | text-page-title 24 | src/pages/HelpPage.tsx:43 |
| 30 | Título da página Uso da API | text-page-title 24 | src/pages/ApiUsageDashboardPage.tsx:49 |
| 24 / 30 (≥640 px) | Valor dos cartões do Dashboard | text-stat 30 | src/components/StatsCard.tsx:239 |
| 30 | Valor dos cartões de Analytics | text-stat 30 | src/components/analytics/KPICard.tsx:85 |
| 30 | Indicadores de Comportamento | text-stat 30 | src/pages/BehaviorDetectionPage.tsx:109 |
| 30 | Indicadores de Comportamento | text-stat 30 | src/pages/BehaviorDetectionPage.tsx:119 |
| 30 | Indicadores de Comportamento | text-stat 30 | src/pages/BehaviorDetectionPage.tsx:129 |
| 30 | Indicadores de Comportamento | text-stat 30 | src/pages/BehaviorDetectionPage.tsx:139 |
| 30 | Indicadores de Comportamento | text-stat 30 | src/pages/BehaviorDetectionPage.tsx:149 |
| 30 | Qualidade e falhas da câmera | text-stat 30 | src/pages/CameraStatusPage.tsx:240 |
| 30 | Qualidade e falhas da câmera | text-stat 30 | src/pages/CameraStatusPage.tsx:259 |
| 30 | Indicadores de Produtividade | text-stat 30 | src/pages/ProductivityDashboardPage.tsx:301 |
| 30 | Indicadores de Produtividade | text-stat 30 | src/pages/ProductivityDashboardPage.tsx:311 |
| 30 | Indicadores de Produtividade | text-stat 30 | src/pages/ProductivityDashboardPage.tsx:320 |
| 30 | Indicadores de Produtividade | text-stat 30 | src/pages/ProductivityDashboardPage.tsx:329 |
| 30 | Indicadores de Produtividade | text-stat 30 | src/pages/ProductivityDashboardPage.tsx:338 |
| 30 | Usuários por papel e online | text-stat 30 (sair de CardTitle) | src/pages/UserManagementPage.tsx:177 |
| 30 | Usuários por papel e online | text-stat 30 (sair de CardTitle) | src/pages/UserManagementPage.tsx:187 |
| 30 | Câmeras do NVR | text-stat 30 (sair de CardTitle) | src/pages/NvrDetailPage.tsx:746 |
| 30 | Câmeras do NVR | text-stat 30 (sair de CardTitle) | src/pages/NvrDetailPage.tsx:754 |
| 30 | Câmeras do NVR | text-stat 30 (sair de CardTitle) | src/pages/NvrDetailPage.tsx:760 |
| 30 | Estatísticas do perfil | text-stat 30 | src/pages/ProfilePage.tsx:301 |
| 30 | Estatísticas do perfil | text-stat 30 | src/pages/ProfilePage.tsx:305 |
| 30 | Estatísticas do perfil | text-stat 30 | src/pages/ProfilePage.tsx:309 |
| 30 | Estatísticas do perfil | text-stat 30 | src/pages/ProfilePage.tsx:313 |
| 30 | Alertas por gravidade | text-stat 30 | src/pages/EventAlertsDashboardPage.tsx:268 |
| 30 | Ocorrências fora da área | text-stat 30 | src/pages/OutOfAreaEventsPage.tsx:214 |
| 30 | Ocorrências fora da área | text-stat 30 | src/pages/OutOfAreaEventsPage.tsx:222 |
| 30 | Totais CSP | text-stat 30 | src/pages/CspReportsDashboardPage.tsx:310 |
| 30 | Totais da API | text-stat 30 | src/pages/ApiUsageDashboardPage.tsx:180 |
| 30 | Totais do relatório semanal | text-stat 30 | src/pages/WeeklyReportPage.tsx:530 |
| 30 | Pessoas nas últimas 24 h (bloco) | text-stat 30 | src/components/widgets/PeopleCountWidget.tsx:45 |
| 30 | Janela da zona | text-stat 30 | src/components/zones/ZoneViewDialog.tsx:162 |
| 30 | Janela da zona | text-stat 30 | src/components/zones/ZoneViewDialog.tsx:168 |
| 30 | Janela da zona | text-stat 30 | src/components/zones/ZoneViewDialog.tsx:174 |
| 30 | Janela da zona | text-stat 30 | src/components/zones/ZoneViewDialog.tsx:180 |
| 30 | Cobertura | text-stat 30 (sair de CardTitle) | src/components/coverage/CoverageStatsCards.tsx:38 |

src/components/dashboard/DashboardAlerts.tsx:225 também usa text-3xl, mas o componente não é usado.

#### Título de cada página

| Rota | Classe do h1 | px | Peso | No padrão 24/700 | Arquivo:linha |
|---|---|---|---|---|---|
| / e /auth | `font-bold text-2xl tracking-tight` | 24 | 700 | sim | src/pages/Auth.tsx:254 |
| /reset-password | `font-bold text-2xl` | 24 | 700 | sim | src/pages/ResetPasswordPage.tsx:105 |
| /docs/api | `text-2xl font-bold` | 24 | 700 | sim | src/pages/ApiDocsPage.tsx:58 |
| /precos | `text-4xl font-bold md:text-5xl` | 36 / 48 | 700 | não se aplica | src/pages/PricingPage.tsx:139 |
| /share/evidence/:token | `text-2xl font-bold tracking-tight` | 24 | 700 | sim | src/pages/EvidenceSharePage.tsx:174 |
| /acesso-negado | `text-2xl font-bold` | 24 | 700 | sim | src/pages/AcessoNegado.tsx:50 |
| * (não encontrada) | `text-7xl font-bold` | 72 | 700 | não se aplica | src/pages/NotFound.tsx:53 |
| /dashboard | `text-xl sm:text-2xl font-bold` | 20 / 24 | 700 | não | src/pages/DashboardV2.tsx:188 |
| /dashboard (outro estado) | `text-xl sm:text-2xl font-bold` | 20 / 24 | 700 | não | src/pages/DashboardV2.tsx:210 |
| /cameras | `text-page-title` | 24 | 700 | sim | src/pages/CamerasPage.tsx:289 |
| /cameras/:id/status | `text-2xl font-bold` | 24 | 700 | sim | src/pages/CameraStatusPage.tsx:172 |
| /cameras/frota | `text-2xl font-bold` | 24 | 700 | sim | src/pages/CameraFleetHealthPage.tsx:276 |
| /visualizacoes | `text-2xl font-bold tracking-tight` | 24 | 700 | sim | src/pages/FavoriteViewsPage.tsx:141 |
| /dispositivos | `text-2xl font-bold` | 24 | 700 | sim | src/pages/DeviceRegistrationsPage.tsx:95 |
| /monitor/:cameraId | `text-sm font-semibold` | 14 | 600 | não se aplica | src/pages/DetachedMonitorPage.tsx:112 |
| /alerts | `text-2xl font-bold` | 24 | 700 | sim | src/pages/AlertsPage.tsx:255 |
| /alerts-timeline | `text-2xl font-bold` | 24 | 700 | sim | src/pages/AlertsTimelinePage.tsx:138 |
| /event-alerts | `text-2xl font-bold` | 24 | 700 | sim | src/pages/EventAlertsDashboardPage.tsx:181 |
| /eventos/fora-de-area | `text-2xl font-bold` | 24 | 700 | sim | src/pages/OutOfAreaEventsPage.tsx:171 |
| /eventos/noturnos | `text-2xl font-semibold` | 24 | 600 | não | src/pages/NightSuspiciousEventsPage.tsx:172 |
| /notificacoes | `text-3xl font-bold` | 30 | 700 | não | src/pages/IncidentNotificationsPage.tsx:226 |
| /centrais-monitoramento | `text-3xl font-bold` | 30 | 700 | não | src/pages/MonitoringCentersPage.tsx:319 |
| /relatorio-semanal | `text-3xl font-bold` | 30 | 700 | não | src/pages/WeeklyReportPage.tsx:318 |
| /evaluation | `text-2xl font-bold` | 24 | 700 | sim | src/pages/EvaluationPage.tsx:190 |
| /zones | `text-2xl font-bold` | 24 | 700 | sim | src/pages/zones/ZonesHeader.tsx:38 |
| /recordings | `text-2xl font-bold` | 24 | 700 | sim | src/pages/RecordingsPage.tsx:368 |
| /playback | `text-2xl font-semibold` | 24 | 600 | não | src/pages/SyncPlaybackPage.tsx:134 |
| /playback/downloads | `text-2xl font-semibold` | 24 | 600 | não | src/pages/NvrDownloadsPage.tsx:359 |
| /playback/downloads/history | `text-2xl font-semibold` | 24 | 600 | não | src/pages/NvrDownloadHistoryPage.tsx:291 |
| /analytics | `text-2xl font-bold` | 24 | 700 | sim | src/pages/AnalyticsPage.tsx:443 |
| /settings | `text-page-title` | 24 | 700 | sim | src/pages/SettingsPage.tsx:62 |
| /security | `text-2xl font-bold` | 24 | 700 | sim | src/pages/SecurityPage.tsx:123 |
| /face-recognition | `text-xl font-semibold` | 20 | 600 | não | src/pages/FaceRecognitionPage.tsx:135 |
| /busca-de-faces | `text-2xl font-bold tracking-tight` | 24 | 700 | sim | src/pages/FaceSearchPage.tsx:37 |
| /license-plate | `text-2xl font-bold` | 24 | 700 | sim | src/pages/LicensePlatePage.tsx:61 |
| /license-plate (segundo h1) | `text-2xl font-bold` | 24 | 700 | sim | src/components/ALPRDashboard.tsx:148 |
| /heatmap | `text-2xl font-bold` | 24 | 700 | sim | src/pages/HeatmapPage.tsx:30 |
| /reports | `text-2xl font-bold` | 24 | 700 | sim | src/components/ReportsPanel.tsx:54 |
| /ppe | `text-2xl font-bold` | 24 | 700 | sim | src/pages/PPEPage.tsx:105 |
| /people | `text-2xl font-bold` | 24 | 700 | sim | src/pages/PeoplePage.tsx:71 |
| /recognition-logs | `text-2xl font-bold` | 24 | 700 | sim | src/pages/RecognitionLogsPage.tsx:118 |
| /recognition-analytics | `text-2xl font-bold` | 24 | 700 | sim | src/pages/RecognitionAnalyticsPage.tsx:36 |
| /stream-settings | `text-xl font-bold` | 20 | 700 | não | src/pages/StreamSettingsPage.tsx:164 |
| /telegram-settings | `text-2xl font-bold` | 24 | 700 | sim | src/pages/TelegramSettingsPage.tsx:15 |
| /notification-settings | `text-2xl font-bold` | 24 | 700 | sim | src/pages/NotificationSettingsPage.tsx:68 |
| /stream-alert-thresholds | `text-2xl font-bold` | 24 | 700 | sim | src/pages/StreamAlertThresholdsPage.tsx:128 |
| /automation-rules | `text-2xl font-bold` | 24 | 700 | sim | src/pages/AutomationRulesPage.tsx:27 |
| /profile | `text-2xl font-bold` | 24 | 700 | sim | src/pages/ProfilePage.tsx:112 |
| /help | `text-3xl font-bold` | 30 | 700 | não | src/pages/HelpPage.tsx:43 |
| /panic-events | `text-2xl font-bold` | 24 | 700 | sim | src/pages/PanicEventsPage.tsx:105 |
| /schedules | `text-2xl font-semibold` | 24 | 600 | não | src/pages/SchedulesPage.tsx:51 |
| /timelapse | `text-2xl font-semibold` | 24 | 600 | não | src/pages/TimelapsePage.tsx:103 |
| /motion-masks | `text-2xl font-semibold` | 24 | 600 | não | src/pages/MotionMasksPage.tsx:88 |
| /stream-health | `text-2xl font-bold` | 24 | 700 | sim | src/pages/StreamHealthPage.tsx:33 |
| /bandwidth-monitor | `text-3xl font-bold tracking-tight` | 30 | 700 | não | src/pages/BandwidthMonitorPage.tsx:59 |
| /productivity | `text-2xl font-bold` | 24 | 700 | sim | src/pages/ProductivityDashboardPage.tsx:220 |
| /behavior-detection | `text-2xl font-bold` | 24 | 700 | sim | src/pages/BehaviorDetectionPage.tsx:54 |
| /journey-reports | `text-2xl font-bold` | 24 | 700 | sim | src/pages/JourneyReportsPage.tsx:57 |
| /collaborator-flow | `text-2xl font-bold` | 24 | 700 | sim | src/pages/CollaboratorFlowMapPage.tsx:106 |
| /goals-alerts | `text-2xl font-bold` | 24 | 700 | sim | src/pages/GoalsAlertsPage.tsx:147 |
| /users | `text-2xl font-bold` | 24 | 700 | sim | src/pages/UserManagementPage.tsx:158 |
| /admin/feedback | `text-2xl font-semibold` | 24 | 600 | não | src/pages/AdminFeedbackPage.tsx:107 |
| /coverage | `text-2xl font-bold tracking-tight` | 24 | 700 | sim | src/pages/CoveragePage.tsx:69 |
| /operations | `text-2xl font-bold` | 24 | 700 | sim | src/pages/OperationsPage.tsx:143 |
| /test-mode | `text-2xl font-bold` | 24 | 700 | sim | src/pages/TestModePage.tsx:432 |
| /agentes-locais | `text-2xl font-bold` | 24 | 700 | sim | src/pages/LocalAgentsPage.tsx:168 |
| /rede-colaborativa | `text-2xl font-bold tracking-tight` | 24 | 700 | sim | src/pages/CollabNetworkPage.tsx:95 |
| /manutencao | `text-2xl font-bold tracking-tight` | 24 | 700 | sim | src/pages/MaintenanceConsolePage.tsx:91 |
| /esquemas-de-alarme | `text-2xl font-bold tracking-tight` | 24 | 700 | sim | src/pages/AlarmSchemesPage.tsx:113 |
| /planta-baixa | `text-2xl font-bold` | 24 | 700 | sim | src/pages/SitePlanPage.tsx:310 |
| /conferencia-atestado | `text-2xl font-bold tracking-tight` | 24 | 700 | sim | src/pages/AttestationConferencePage.tsx:197 |
| /registro-probatorio | `text-2xl font-bold tracking-tight` | 24 | 700 | sim | src/pages/EvidenceExportsPage.tsx:58 |
| /nvrs | `text-3xl font-bold tracking-tight` | 30 | 700 | não | src/pages/NvrsPage.tsx:52 |
| /nvrs/:id | `text-3xl font-bold tracking-tight` | 30 | 700 | não | src/pages/NvrDetailPage.tsx:699 |
| /admin/api-usage | `text-3xl font-bold` | 30 | 700 | não | src/pages/ApiUsageDashboardPage.tsx:49 |
| /admin/csp-reports | `text-3xl font-bold` | 30 | 700 | não | src/pages/CspReportsDashboardPage.tsx:72 |
| /cls-report (desenvolvimento) | `text-2xl font-bold tracking-tight` | 24 | 700 | sim | src/pages/CLSReportPage.tsx:237 |
| /dev/loading-states (desenvolvimento) | `text-2xl font-semibold` | 24 | 600 | não | src/pages/LoadingStatesChecklistPage.tsx:122 |
| harness de prévia (desenvolvimento) | `text-lg font-semibold` | 18 | 600 | não se aplica | src/pages/dev/LivePreviewHarnessPage.tsx:152 |
| harness PTZ (desenvolvimento) | `text-lg font-semibold` | 18 | 600 | não se aplica | src/pages/dev/PtzCalibrationHarnessPage.tsx:154 |
| /auth/callback | sem h1 |  |  | não se aplica | src/pages/AuthCallback.tsx |

#### Fontes e pesos: carregados e usados

| Família | Peso | Carregado | Uso | Ação |
|---|---|---|---|---|
| Inter | 300 | sim | 0 | remover |
| Inter | 400 | sim | 5.836 textos medidos | manter |
| Inter | 500 | sim | 552 classes font-medium; 3.398 textos | manter |
| Inter | 600 | sim | 184 classes font-semibold; 2.281 textos | manter |
| Inter | 700 | sim | 228 classes font-bold; 759 textos | manter |
| Inter | 800 | sim | 0 | remover |
| JetBrains Mono | 400 e 500 | sim | 266 usos de font-mono em todos os pesos | manter |
| JetBrains Mono | 600 | não | RelayReliabilityCard.tsx:82 | trocar por 700 |
| JetBrains Mono | 700 | não | StatsCard.tsx:238, KPICard.tsx:85, AlertStatsCards.tsx:98, DashboardV2.tsx:555, .text-stat | carregar |

Origem: src/index.css:1, @import do Google Fonts com display=swap.

#### Textos abaixo de 12 px por valor

| Valor | Usos |
|---|---|
| 10px | 243 |
| 11px | 125 |
| 9px | 20 |
| 8px | 2 |
| 0.65rem | 1 |
| 0.7rem | 1 |

A busca encontra 393; um deles (src/components/ui/calendar.tsx:31, 0.8rem) equivale a 12,8 px, então o total real é 392 em 126 arquivos.

#### Textos abaixo de 12 px por arquivo

| Arquivo | Usos | Linhas |
|---|---|---|
| src/components/ptz/PtzCalibrationPanel.tsx | 21 | 1027, 1032, 1037, 1042, 1064, 1070, 1110, 1184, 1224, 1228, 1391, 1414, 1432, 1457, 1459, 1464, 1470, 1484, 1508, 1564, 1615 |
| src/components/AnalysisResultsOverlay.tsx | 16 | 84, 103, 124, 130, 167, 171, 174, 190, 196, 216, 234, 244, 250, 299, 310, 342 |
| src/components/cameras/AddCameraDialog.tsx | 15 | 1147, 1159, 1177, 1185, 1195, 1201, 1242, 1246, 1325, 1341, 1360, 1381, 1394, 1427, 1743 |
| src/components/ptz/PtzMultiAxisPreflightDialog.tsx | 14 | 617, 624, 631, 638, 643, 744, 783, 787, 791, 796, 800, 806, 844, 848 |
| src/components/ptz/PtzSetupWizard.tsx | 11 | 422, 435, 440, 534, 590, 596, 603, 609, 640, 795, 804 |
| src/components/ptz/PtzPreflightHistory.tsx | 11 | 47, 54, 61, 68, 74, 135, 147, 158, 167, 175, 181 |
| src/pages/CLSReportPage.tsx | 10 | 90, 146, 152, 158, 170, 196, 281, 290, 296, 302 |
| src/pages/CollaboratorFlowMapPage.tsx | 9 | 137, 152, 163, 176, 220, 269, 296, 309, 314 |
| src/components/ptz/PtzLiveStatusPanel.tsx | 9 | 134, 139, 144, 162, 177, 185, 201, 222, 243 |
| src/components/cameras/RtspVariantBenchmarkCard.tsx | 9 | 77, 83, 108, 129, 136, 141, 147, 162, 172 |
| src/components/behavior/BehaviorResultCard.tsx | 8 | 38, 51, 54, 82, 83, 90, 102, 103 |
| src/components/admin/CronWatchdogEscalationCard.tsx | 8 | 168, 172, 178, 182, 229, 234, 248, 271 |
| src/components/zones/ZoneCard.tsx | 7 | 139, 143, 147, 155, 159, 166, 172 |
| src/components/cameras/CameraTestHistoryCard.tsx | 7 | 167, 168, 278, 284, 293, 309, 325 |
| src/pages/evaluation/ThresholdCard.tsx | 6 | 73, 115, 139, 149, 153, 168 |
| src/components/vision/VisionMetricsAuditCard.tsx | 6 | 97, 105, 109, 116, 119, 127 |
| src/components/ptz/PtzLimitPreflightDialog.tsx | 6 | 402, 408, 414, 419, 550, 554 |
| src/components/nvr-downloads/NvrDownloadJobRow.tsx | 6 | 180, 187, 195, 205, 210, 237 |
| src/components/AnalysisHistoryPanel.tsx | 6 | 92, 99, 104, 112, 118, 199 |
| src/components/journey/JourneyTable.tsx | 5 | 17, 23, 29, 34, 41 |
| src/components/dashboard/CameraStreamCard.tsx | 5 | 100, 118, 124, 133, 143 |
| src/components/OfflineIndicator.tsx | 5 | 75, 204, 208, 212, 218 |
| src/pages/ProductivityDashboardPage.tsx | 4 | 194, 200, 205, 339 |
| src/pages/JourneyReportsPage.tsx | 4 | 135, 146, 161, 176 |
| src/pages/GoalsAlertsPage.tsx | 4 | 171, 184, 195, 206 |
| src/pages/FaceRecognitionPage.tsx | 4 | 185, 192, 201, 210 |
| src/pages/BehaviorDetectionPage.tsx | 4 | 110, 120, 130, 140 |
| src/components/sidebar/components/QuickSearchDialog.tsx | 4 | 190, 191, 195, 200 |
| src/components/cameras/FirmwareAutodetectCard.tsx | 4 | 108, 178, 182, 208 |
| src/components/alerts/AlertItem.tsx | 4 | 116, 120, 211, 215 |
| src/components/admin/LegalHoldManagerCard.tsx | 4 | 195, 200, 205, 213 |
| src/components/AlertCard.tsx | 4 | 196, 218, 232, 264 |
| src/pages/goals-alerts/CollaboratorKPICard.tsx | 3 | 24, 30, 45 |
| src/pages/AlertsTimelinePage.tsx | 3 | 270, 276, 396 |
| src/components/widgets/CamerasGridWidget.tsx | 3 | 62, 77, 78 |
| src/components/widgets/AlertsListWidget.tsx | 3 | 64, 65, 75 |
| src/components/vision/VisionPipelineFleetCard.tsx | 3 | 86, 96, 99 |
| src/components/ui/PasswordStrength.tsx | 3 | 70, 80, 98 |
| src/components/testMode/DryRunReportCard.tsx | 3 | 383, 409, 414 |
| src/components/ptz/RelayHealthWatchdog.tsx | 3 | 60, 66, 71 |
| src/components/local-agents/RelayReliabilityCard.tsx | 3 | 54, 86, 109 |
| src/components/dashboard/StreamCameraCard.tsx | 3 | 118, 129, 138 |
| src/components/cameras/PrivateHostBlockedWizard.tsx | 3 | 137, 188, 192 |
| src/components/admin/StorageTierCostsCard.tsx | 3 | 146, 154, 165 |
| src/components/ZoneOverlay.tsx | 3 | 42, 51, 207 |
| src/components/StatsCard.tsx | 3 | 222, 246, 250 |
| src/components/GlobalSearch.tsx | 3 | 309, 311, 315 |
| src/components/BottomNavigation.tsx | 3 | 118, 177, 204 |
| src/pages/evaluation/KpiCard.tsx | 2 | 27, 46 |
| src/pages/NvrDownloadHistoryPage.tsx | 2 | 436, 479 |
| src/components/widgets/WidgetCatalog.tsx | 2 | 185, 191 |
| src/components/sidebar/components/nav/CollapsedCategory.tsx | 2 | 54, 76 |
| src/components/sidebar/components/CategoryStatusIndicator.tsx | 2 | 67, 88 |
| src/components/recordings/RecordingsTimeline.tsx | 2 | 135, 183 |
| src/components/ptz/RelayAgentSelector.tsx | 2 | 82, 92 |
| src/components/ptz/QuickPtzBar.tsx | 2 | 267, 272 |
| src/components/ptz/PtzControlPanel.tsx | 2 | 145, 365 |
| src/components/ptz/PtzCalibratedPresetsPanel.tsx | 2 | 240, 250 |
| src/components/ptz/PtzAxisRangeVisualizer.tsx | 2 | 178, 189 |
| src/components/people/PersonFormDialog.tsx | 2 | 362, 450 |
| src/components/favorite-views/FavoriteViewsBar.tsx | 2 | 63, 66 |
| src/components/dev/MobileMenuChecklist.tsx | 2 | 201, 207 |
| src/components/debug/CLSBadge.tsx | 2 | 72, 85 |
| src/components/cameras/LivePreviewPlayer.tsx | 2 | 392, 406 |
| src/components/analytics/KPICard.tsx | 2 | 92, 114 |
| src/components/analysis-history/AnalysisHistoryFilters.tsx | 2 | 46, 68 |
| src/components/admin/StorageTieringSloCard.tsx | 2 | 125, 134 |
| src/components/admin/GlacierStuckAlertsCard.tsx | 2 | 101, 118 |
| src/components/admin/GlacierRestoreMonitorCard.tsx | 2 | 122, 131 |
| src/components/admin/CspAnomalyBadge.tsx | 2 | 67, 91 |
| src/components/admin/CronJobRunsCard.tsx | 2 | 151, 156 |
| src/components/StatusIndicator.tsx | 2 | 52, 57 |
| src/components/FaceRecognitionOverlay.tsx | 2 | 107, 143 |
| src/components/CameraMap.tsx | 2 | 184, 189 |
| src/pages/goals-alerts/GoalsSettingsPanel.tsx | 1 | 52 |
| src/pages/dev/LivePreviewHarnessPage.tsx | 1 | 187 |
| src/pages/NvrDownloadsPage.tsx | 1 | 465 |
| src/pages/NvrDetailPage.tsx | 1 | 1227 |
| src/pages/NotFound.tsx | 1 | 120 |
| src/pages/EventAlertsDashboardPage.tsx | 1 | 389 |
| src/pages/EvaluationPage.tsx | 1 | 333 |
| src/pages/AnalyticsPage.tsx | 1 | 753 |
| src/components/widgets/SystemHealthWidget.tsx | 1 | 97 |
| src/components/widgets/StatsWidget.tsx | 1 | 71 |
| src/components/widgets/QuickActionsWidget.tsx | 1 | 33 |
| src/components/widgets/PeopleCountWidget.tsx | 1 | 31 |
| src/components/widgets/ActivityFeedWidget.tsx | 1 | 66 |
| src/components/ui/SearchInput.tsx | 1 | 184 |
| src/components/ui/Notifications.tsx | 1 | 145 |
| src/components/ui/BackButton.tsx | 1 | 101 |
| src/components/sidebar/components/nav/NavItemLink.tsx | 1 | 102 |
| src/components/sidebar/components/nav/NavItemCollapsed.tsx | 1 | 101 |
| src/components/sidebar/components/SidebarHeader.tsx | 1 | 35 |
| src/components/sidebar/components/SearchTrigger.tsx | 1 | 36 |
| src/components/schedules/ScheduleForm.tsx | 1 | 269 |
| src/components/ptz/PtzPresetImportPanel.tsx | 1 | 190 |
| src/components/maintenance/MaintenanceAlertsCard.tsx | 1 | 141 |
| src/components/maintenance/DeviceSilenceCard.tsx | 1 | 158 |
| src/components/local-agents/RelayCameraTestCard.tsx | 1 | 316 |
| src/components/layout/SectionErrorBoundary.tsx | 1 | 95 |
| src/components/favorite-views/DetachedMonitorsBar.tsx | 1 | 55 |
| src/components/events/AnnotatedSnapshot.tsx | 1 | 62 |
| src/components/emap/ShiftHandoffCard.tsx | 1 | 179 |
| src/components/emap/PlanSwitcher.tsx | 1 | 57 |
| src/components/debug/CLSShiftOverlay.tsx | 1 | 131 |
| src/components/dashboard/WidgetLayoutConfig.tsx | 1 | 88 |
| src/components/cameras/RtspValidationPanel.tsx | 1 | 31 |
| src/components/cameras/FirstCameraEmptyState.tsx | 1 | 83 |
| src/components/cameras/CameraPlaceholder.tsx | 1 | 86 |
| src/components/cameras/CameraDetailView.tsx | 1 | 261 |
| src/components/cameras/CameraCard.tsx | 1 | 75 |
| src/components/analytics/SimpleBarChart.tsx | 1 | 37 |
| src/components/analytics/HourlyHeatmap.tsx | 1 | 17 |
| src/components/analytics/AnalyticsComparison.tsx | 1 | 101 |
| src/components/alerts/AlertSeveritySummary.tsx | 1 | 100 |
| src/components/alerts-timeline/AlertReplayPlayer.tsx | 1 | 238 |
| src/components/admin/SeqScanHotspotsCard.tsx | 1 | 109 |
| src/components/admin/PreviewTelemetryCard.tsx | 1 | 323 |
| src/components/admin/OnlineUsersBadge.tsx | 1 | 27 |
| src/components/admin/EdgeErrorsAuditCard.tsx | 1 | 216 |
| src/components/admin/CronStaleBadge.tsx | 1 | 33 |
| src/components/admin/BgWriterStatsCard.tsx | 1 | 172 |
| src/components/admin/ArbiterInvariantsCard.tsx | 1 | 129 |
| src/components/SearchInput.tsx | 1 | 144 |
| src/components/LiveFaceRecognition.tsx | 1 | 190 |
| src/components/Header.tsx | 1 | 56 |

#### Tamanho fixo em gráficos e mapas

| px | Usos | Onde |
|---|---|---|
| 9 | 2 | src/pages/GoalsAlertsPage.tsx:316; src/pages/ProductivityDashboardPage.tsx:456 |
| 10 | 8 | GoalsAlertsPage.tsx:312; ProductivityDashboardPage.tsx:359, 420, 421, 455; alpr/ALPRCharts.tsx:121; widgets/AlertsChartWidget.tsx:63, 68 |
| 11 | 22 | GoalsAlertsPage.tsx:292, 237; ProductivityDashboardPage.tsx:358, 423; EventAlertsDashboardPage.tsx:304, 302; alpr/ALPRCharts.tsx:158; behavior/BehaviorCharts.tsx:62, 63; AlertsByCameraChart.tsx:206, 214, 255; AlertTrendsChart.tsx:224, 229, 245, 265, 270, 286; admin/PreviewTelemetryTimeline.tsx:81, 88; zone-editor/ZoneShapeRenderer.tsx:97; cameraMapPopup.ts:93 |
| 12 | 9 | alpr/ALPRCharts.tsx:40, 41, 125, 154; dicas de AlertsChartWidget, AlertTrendsChart e PreviewTelemetryTimeline; cameraMapPopup.ts:85 |
| 14 | 1 | cameraMapPopup.ts:80 |

O PDF de conferência PTZ (src/components/ptz/ptzPreflightPdf.ts:148, 9 pt) é impresso e fica fora.

#### Entrelinha, espaçamento, caixa alta e fonte mono

| Classe | Usos | Onde | Regra |
|---|---|---|---|
| leading-none | 9 | card.tsx:27, dialog.tsx:74, drawer.tsx:71, alert.tsx:34, label.tsx:8, StatsCard.tsx:222 e 238, SidebarHeader.tsx:35, AlertSeveritySummary.tsx:97 | só no valor de indicador |
| leading-tight / snug / relaxed | 15 / 7 / 3 | espalhados | a entrelinha passa a vir do papel |
| tracking-tight | 19 | títulos de página e CardTitle | embutido nos papéis de título |
| tracking-wide / wider / widest | 22 / 17 / 5 | rótulos em caixa alta, trilha, marca | remover dos rótulos; manter só na marca |
| uppercase | cerca de 50 | rótulos de indicador, 4 cabeçalhos de tabela, 5 rótulos de campo, selos | só na marca |
| font-mono | 266 | endereços, identificadores, código e também horas e quantidades em tabela | código, IP, identificador e número em destaque |

### 3.2 Cor, espaço, forma e movimento

Contagens feitas só no código alcançável a partir de src/main.tsx, sem testes, stories nem componentes órfãos.

#### Contraste por par e tema (falha em **negrito**)

Texto: mínimo 4,5:1. Borda e campo: 3:1. Falhas por tema, em 33 pares medidos: escuro 9, claro 13, soc 9, midnight 11, contraste 7, industrial 11.

| Par | escuro | claro | soc | midnight | contraste | industrial |
|---|---|---|---|---|---|---|
| muted-foreground / card | 5,52 | 5,24 | 5,04 | 4,62 | 8,71 | **4,31** |
| muted-foreground / muted | 5,07 | 4,67 | 4,51 | **4,13** | 7,41 | **3,82** |
| primary-foreground / primary | 5,95 | 4,75 | 8,38 | **3,36** | 19,56 | 7,27 |
| destructive / card | **3,68** | 4,80 | **3,61** | **3,52** | 5,35 | **3,43** |
| destructive / background | **3,92** | 4,58 | **3,91** | **3,80** | 5,77 | **3,79** |
| destructive / destructive-10 | **3,45** | **4,11** | **3,40** | **3,30** | 4,96 | **3,20** |
| destructive-soft / card (alvo) | 6,40 | 6,95 | 6,51 | 6,56 | 7,24 | 6,18 |
| destructive-foreground / destructive | 4,80 | 4,80 | 4,94 | 5,05 | **3,64** | 4,94 |
| success / card | 7,68 | **2,89** | 7,68 | 6,23 | 11,37 | 5,36 |
| success-foreground / success | **2,30** | **2,89** | **2,32** | **2,85** | **1,71** | **3,16** |
| warning / card | 8,25 | **2,14** | 10,38 | 8,44 | 11,80 | 9,45 |
| severity-critical / card | **3,72** | 5,41 | **3,76** | **3,75** | **4,11** | **3,57** |
| severity-high / card | 5,54 | **3,68** | passa | passa | passa | passa |
| severity-medium / card | 8,64 | **2,69** | passa | passa | passa | passa |
| primary / primary-10 | 4,89 | **4,14** | 6,58 | 4,69 | 14,51 | 5,46 |
| border / card (3:1) | **1,20** | **1,24** | **1,23** | **1,27** | **1,66** | **1,30** |
| input / background (3:1) | **1,16** | **1,18** | **1,21** | **1,21** | **1,54** | **1,25** |
| input / card (3:1) | **1,08** | **1,24** | **1,12** | **1,12** | **1,43** | **1,13** |
| foreground / accent (hover sem accent-foreground) | 12,27 | 16,39 | 12,63 | 4,63 | **1,25** | **1,43** |
| warning-foreground / warning-20 | **1,51** | 15,77 | **1,59** | **1,51** | **1,43** | **1,69** |

A borda de cartão é decorativa e pode seguir abaixo de 3:1; a de campo, não.

#### Opacidade em texto: contraste resultante sobre o card

| Classe | Usos | escuro | claro | soc | midnight | contraste | industrial |
|---|---|---|---|---|---|---|---|
| text-muted-foreground/30 | 9 | 1,61 | 1,50 | 1,55 | 1,51 | 1,79 | 1,50 |
| text-muted-foreground/40 | 3 | 1,94 | 1,74 | 1,85 | 1,78 | 2,30 | 1,75 |
| text-muted-foreground/50 | 16 | 2,34 | 2,04 | 2,20 | 2,10 | 2,96 | 2,05 |
| text-muted-foreground/60 | 8 | 2,81 | 2,41 | 2,63 | 2,48 | 3,77 | 2,40 |
| text-muted-foreground/70 | 6 | 3,37 | 2,88 | 3,12 | 2,92 | 4,74 | 2,80 |
| text-muted-foreground/80 | 3 | 4,00 | 3,48 | 3,68 | 3,42 | 5,89 | 3,25 |
| cartão com opacity-60 (texto secundário) | 2 | 2,81 | 2,41 | 2,63 | 2,48 | 3,77 | 2,40 |
| cartão com opacity-70 (texto secundário) | 2 | 3,37 | 2,88 | 3,12 | 2,92 | 4,74 | 2,80 |
| text-sidebar-foreground/60 | 3 | 4,80 | 3,47 | 6,01 | 5,37 | 7,31 | 5,44 |
| text-sidebar-foreground/65 | 1 | 5,45 | 3,96 | 6,90 | 6,15 | 8,48 | 6,22 |

Há também 5 usos de /90 e 3 de /10 (marca-d'água intencional em EvidenceSharePage.tsx:165).

#### Cores literais x tokens

| Onde | Literal | Token correspondente | Situação |
|---|---|---|---|
| chartColors.ts:10 sucesso | 142 76% 36% | --success 142 71% 45% | diverge |
| chartColors.ts:11 aviso | 42 80% 52% | --warning 38 92% 50% | diverge (é o severity-medium) |
| chartColors.ts:12 erro | 350 65% 52% | --destructive 0 72% 51% | diverge |
| chartColors.ts:16 azul | 217 91% 60% | --primary 217 91% 64% | diverge |
| chartColors.ts:20 vermelho | 0 84% 60% | --destructive 0 72% 51% | diverge |
| AlertTrendsChart.tsx:51-53, 57-60 | 7 literais | severity-* | sem token |
| AlertsByCameraChart.tsx:36-42 | 7 literais | nenhum | paleta própria |
| GoalsAlerts, RecognitionAnalytics, ALPRCharts | --chart-1..4 | inexistentes | renderiza preto |
| WeeklyReport, IncidentNotifications, ActivityFeed | --info | inexistente | preto ou sem fundo |
| heatmapTypes.ts:63-81 | RGB puro, 3 paletas | nenhum | só a "thermal" é usada; rainbow e grayscale não têm seletor na tela |
| HeatmapMatrixTab.tsx:18-23 | tokens com opacidade | 4 matizes misturadas | sem ordem visual |
| ZoneCard, ZoneViewDialog, ZoneEditor | 217 91% 60% | --primary 64% | 6 repetições |
| MotionMaskEditor.tsx:158, useMotionMasks.ts:195 | #22c55e, #ef4444 | success, destructive | literais |
| snapshotAnnotator.ts:33-38 | 6 cores | DETECTION_COLORS | diverge (rosto roxo x verde) |
| toast.tsx:77 | red-50/300/400/600 | destructive-foreground | Tailwind cru |

#### Mapas de severidade divergentes

| Arquivo | Baixa | Média | Alta | Crítica |
|---|---|---|---|---|
| alerts/AlertTypes.ts (referência) | severity-low | severity-medium | severity-high | severity-critical |
| AlertCard.tsx | cinza | warning | destructive | destructive |
| EventAlertsDashboardPage.tsx | cinza | primary | warning | destructive |
| AlertsTimelinePage.tsx | primary | warning | destructive | destructive |
| BehaviorResultCard.tsx | success | warning | destructive | destructive |
| AnalysisResultsOverlay.tsx | success | warning | warning | destructive |
| AnalysisHistoryPanel.tsx | cinza | warning | warning | destructive |
| AlertsListWidget.tsx | cinza | warning/80 | warning | destructive |
| RuleTemplateSelector.tsx | cinza | primary | warning | destructive |
| NightSuspiciousEventsPage.tsx | cinza | primary | warning | destructive |
| IncidentNotificationsPage.tsx | cinza | info (inexistente) | warning | destructive |
| WeeklyReportPage.tsx | cinza | info (inexistente) | warning | destructive |

#### Tokens e classes órfãos (busca em src, sem testes)

| Tipo | Nomes |
|---|---|
| Variáveis sem uso | --gradient-danger, --gradient-dark, --gradient-glow, --gradient-surface, --gradient-warning, --sidebar-primary-foreground, --surface-default, --surface-raised, --surface-overlay |
| Variáveis usadas só por classe órfã | --gradient-primary, --shadow-glow, --shadow-alert |
| Classes com 0 usos a apagar | animate-fade-in-delay-3, animate-pulse-subtle, backdrop-blur-safe, camera-grid, glass-card-elevated, glass-effect, glow-effect, hover-scale, page-container, status-indicator, text-gradient, text-responsive-truncate, text-stat-label |
| Classes com 0 usos a adotar | text-stat, text-section-title |
| Animações sem uso | sidebar-ripple, animate-pulse-glow |
| Usados, mas não declarados | --chart-1 a --chart-4, --info |

#### Espaçamento (6.565 usos em código alcançável pelo app)

| Fora da escala | Usos | Vira |
|---|---|---|
| 1.5 (6 px) | 238 | 2 |
| 2.5 (10 px) | 55 | 3 |
| 3.5 (14 px) | 3 | 4 |
| 5 (20 px) | 18 | 6 |
| 9, 10, 11, 7 | 33 | 8 ou 12 |
| 0.5 (2 px) | 172 | manter só em selo |

#### Raio, sombra e camada

| Item | Contagem | Alvo |
|---|---|---|
| rounded-lg / full / md / sm | 268 / 223 / 231 / 29 | manter |
| rounded (4 px) | 141 | sm |
| rounded-xl (12 px, igual a lg) | 58 | lg |
| rounded-2xl e 3xl | 9 | lg |
| shadow-lg / md / sm | 41 / 18 / 13 | manter |
| shadow-xl e 2xl | 6 | lg |
| shadow-[...] | 16 | remover ou md |
| z-50 / 10 / 40 / 20 / 30 | 26 / 19 / 5 / 6 / 3 | z nomeado |
| z-[60], [100], [200], [9998], [9999] | 8 | z-toast; depuração fica fora |

#### Movimento

| Item | Contagem | Alvo |
|---|---|---|
| duration-300 | 37 | 200 |
| duration-500 e 700 | 8 | 200 (painel 250) |
| duration-200 | 20 | manter |
| transition-all | 78 | transition-colors ou transform |
| animate-pulse / ping / bounce | 71 / 7 / 1 | pulse só em esqueleto e ponto de estado |
| hover sobe / cresce | 8 / 13 | remover |
| atraso por índice (animationDelay) | 4 | remover |
| arquivos com framer-motion | 26 | MotionConfig reducedMotion="user" |

#### Contêiner e largura redeclarados

| Padrão | Páginas |
|---|---|
| container ou p-* no PageContent | NvrsPage, NvrDetailPage, WeeklyReportPage, OperationsPage, FaceSearchPage, SitePlanPage, SchedulesPage, MonitoringCentersPage, CspReportsDashboardPage, MotionMasksPage, CollabNetworkPage, MaintenanceConsolePage, TimelapsePage, AttestationConferencePage, IncidentNotificationsPage, LocalAgentsPage, AlarmSchemesPage, EvidenceExportsPage, BandwidthMonitorPage, ApiUsageDashboardPage, OutOfAreaEventsPage, NightSuspiciousEventsPage (22) |
| container interno | Recordings, LicensePlate, Heatmap, PPE, People, Analytics, Zones, StreamSettings (8) |
| margem negativa | Heatmap, PPE, StreamSettings (3) |
| maxWidth xl | GoalsAlerts, BehaviorDetection, CollaboratorFlowMap, JourneyReports, ProductivityDashboard (5) |
| maxWidth lg, md e max-w-4xl manual | Help, Profile, NotificationSettings |

Borda esquerda do conteúdo em 1366, com menu aberto: 280 px em 59 rotas; 256 px em /heatmap, /ppe e /stream-settings. O recuo interno extra não entra nessa medição.

#### Ícones

| Item | Contagem | Alvo |
|---|---|---|
| 16 px (h-4) | maioria | padrão ao lado de texto |
| 14 px (3.5) | 169 | 16 ou 12 em selo |
| 10 px (2.5) | 13 ícones | 12 em selo |
| 28 px no título | 9 telas | 24 |
| 32 a 80 px em estado vazio | 8 telas | 48 (40 em widget) |
| margem extra dentro de Button | 354 | 0 |
| tamanho sem efeito dentro de Button | 199 | apagar |
| traço | 2 (lucide); 2,5 só no menu inferior | 2 |

### 3.3 Componentes e estados

#### Duplicatas e quem importa cada uma

Reexportação em `index.ts` não conta como uso. O único consumidor de `@/components` é `src/pages/ZonesPage.tsx:29`.

| Papel | Versão | Usos reais | Destino |
|---|---|---|---|
| Estado vazio | `src/components/ui/EmptyState.tsx` | 0 (sem uso real) | Fica (simplificar) |
|  | `src/components/EmptyState.tsx` | 5: cameras/CameraSetupWizard, dashboard/DashboardAlerts, AlertsPage, CamerasPage, TestModePage | Migrar e apagar |
|  | `src/components/common/EmptyState.tsx` | 1: ZonesPage (via @/components) | Migrar e apagar |
| Giro de carregando | `src/components/LoadingSpinner.tsx` | 2: App, Index | Fica como Spinner em ui/ |
|  | `src/components/common/LoadingSpinner.tsx` | 0 (sem uso real) | Apagar |
|  | `src/components/ui/LoadingSpinner.tsx` | 0 (sem uso real) | Apagar |
|  | `src/components/ui/LoadingState.tsx` | 2: dashboard/DashboardSkeleton, AlertsPage | Fundir com ui/skeleton |
| Campo de busca | `src/components/SearchInput.tsx` | 3: dashboard/DashboardAlerts, dashboard/DashboardControlsBar, DashboardV2 | Mover para ui/ |
|  | `src/components/common/SearchInput.tsx` | 0 (sem uso real) | Apagar |
|  | `src/components/ui/SearchInput.tsx` | 0 (sem uso real) | Substituir |
| Selo de estado | `src/components/StatusIndicator.tsx` | 2: CameraCard, CameraModal | Fica |
|  | `src/components/StatusBadge.tsx` | 0 (sem uso real) | Apagar |
|  | `src/components/common/StatusBadge.tsx` | 0 (sem uso real) | Apagar |
|  | `src/components/video-player/VideoStatusBadge.tsx` | via video-player/index: VideoStreamPlayer | Fica (só do player) |
| Balão de ajuda | `src/components/ui/tooltip.tsx` | 30: App, AlertCard, AlertFilters, ArmDisarmControl, CameraLayoutControls, DigitalZoomOverlay +24 | Fica |
|  | `src/components/Tooltip.tsx` | 0 (sem uso real) | Apagar |
|  | `src/components/common/Tooltip.tsx` | 0 (sem uso real) | Apagar |
|  | `src/components/tooltip/Tooltip.tsx` | 0 (sem uso real) | Apagar |
| Confirmação | `src/components/ui/ConfirmDialog.tsx` | 1: MonitoringCentersPage | Fica (refazer sobre AlertDialog) |
|  | `src/components/ConfirmDialog.tsx` | 2: security/CameraVaultAuditCard, providers/FilterPersistenceProvider | Migrar e apagar |
| Linha do tempo | `src/components/EventTimeline.tsx` | 1: CameraModal | Fica (teclado) |
|  | `src/components/ui/EventTimeline.tsx` | 0 (sem uso real) | Apagar |
| Cartão de câmera | `src/components/cameras/CameraCard.tsx` | via cameras/index: CamerasPage, CameraSetupWizard | Fica |
|  | `src/components/dashboard/StreamCameraCard.tsx` | 2: dashboard/DashboardCameraGrid, dashboard/index | Mesma moldura |
|  | `src/components/dashboard/CameraStreamCard.tsx` | 1: DashboardV2 | Mesma moldura |
|  | `src/components/CameraCard.tsx` | 0 (sem uso real) | Apagar |
| Cartão de número | `src/components/StatsCard.tsx` | 2: dashboard/DashboardStats, DashboardV2 | Fica como ui/StatCard |
|  | `src/components/StatCard.tsx` | 0 (sem uso real) | Apagar |
|  | `src/components/analysis/StatCard.tsx` | 0 (sem uso real) | Apagar |
|  | `src/components/widgets/StatCard.tsx` | 1: widgets/EnhancedWidgets | Apagar (só histórias) |
|  | `src/components/analytics/KPICard.tsx` | 1: AnalyticsPage | Migrar |
|  | `src/components/alerts/AlertStatsCards.tsx` | 1: AlertsPage | Migrar |
|  | `src/components/panic-events/PanicStatsCards.tsx` | 1: PanicEventsPage | Migrar |
|  | `src/components/recognition/RecognitionStatsCards.tsx` | 1: RecognitionAnalytics | Migrar |
|  | `src/components/recognition-logs/RecognitionStatsCards.tsx` | 1: RecognitionLogsPage | Migrar |
| Aviso rápido | `sonner` | 140 arquivos | Fica |
|  | `use-toast` | 18 consumidores: Auth, ResetPassword, UserManagement, NvrDetail, MaintenanceConsole, EvidenceExports, OAuthButtons, VideoStreamPlayer, MaintenanceEscalationCard, AlarmSchemeFormDialog, ApiKeysPanel, DetectionsHistoryTab, useLicensePlateData, CapabilityGrantsCard, InsightFaceMigrationBanner, useArmDisarm, useImageAnalysis, usePanicButton | Migrar e apagar |

**Elementos nativos fora de `ui/`**

| Elemento | Quantidade | Onde concentra | Destino |
|---|---|---|---|
| `<button>` | 70 | NvrDetailPage 6, AddCameraDialog 2, AlertCard 2, CameraDetectionRulesManager 2, ChannelsTab 2, NotificationSettingsTab 2 | Button, exceto cartão inteiro clicável |
| `<input>` | 18 | 7 arquivo, 7 checkbox, 1 rádio, 3 faixa | Checkbox, RadioGroup, Slider; arquivo fica |
| `<select>` | 4 | EvidenceShareDialog 210 e 225, FaceSearchFilters 99, PersonFormDialog 471 | Select |
| `<textarea>` | 0 | — | — |
| `<table>` | 24 | components/admin 10; SchedulesPage, TimelapsePage 2, NvrDownloadsPage, NvrDownloadHistoryPage, OperationsPage e outras | Table |

#### Matriz componente × estado

Sim = existe e serve · Ajustar = existe com defeito · Não = falta · — = não se aplica.

| Componente | hover | focus-visible | active | disabled | loading | erro |
|---|---|---|---|---|---|---|
| Button | Sim | Sim | Sim (escala 0,97) | Sim (opacidade 50%) | **Não** | — |
| Input | Não | Sim | — | Sim | Não | **Não** (sem aria-invalid) |
| Textarea | Não | Sim | — | Sim | Não | **Não** |
| Select (gatilho) | Não | **Ajustar** (usa focus:) | — | Sim | Não | **Não** |
| Checkbox / Radio | Não | Sim | — | Sim | — | Não |
| Switch | Não | Sim | — | Sim | Não | — (desligado com 1,16:1) |
| Tabs | **Não** na inativa | Sim | — | Sim | — | — |
| Badge | **Ajustar** (reage sem ser clicável) | **Ajustar** (anel sem foco) | — | — | — | — |
| Card | — | — | — | — | Skeleton à parte | — |
| Table | Sim (linha) | Não (linha clicável) | — | — | Não | Não |
| Dialog / Sheet (fechar) | Sim | **Ajustar** (usa focus:) | — | Sim | — | — |
| ConfirmDialog | Sim | Sim | Sim | Não | **Não** | **Não** |
| Accordion | Sim (sublinhado) | **Não** próprio | — | Sim | — | — |
| DropdownMenu (item) | Sim | Sim (fundo) | — | Sim | — | — |
| Toast (Radix) | Fechar só no hover | Ajustar | — | — | — | Sim |
| Tooltip | Sim | Sim | — | — | — | — |
| PaginationControls | Sim | Sim | Sim | Sim | Não | — |
| SearchInput (raiz) | Sim | Sim | — | — | Não | Não |
| CategoryItem (menu) | Sim | **Não** | Sim | — | Sim | — |
| PanicButton | Sim | Sim | Sim | Sim | **Ajustar** (janela fecha antes) | **Ajustar** (só mensagem) |

**Consultas e gravações (contagem pelo código)**

| Medida | Total | Sem tratamento |
|---|---|---|
| useQuery em componente ou página | 79 | 37 não leem erro |
| useQuery em hook | 76 | 26 não devolvem erro |
| queryFn que descarta o erro do supabase | 155 | 18 |
| useMutation | 51 | 17 sem onError no hook; 2 sem nenhum aviso de falha confirmado |
| insert/update/upsert/delete com await | 176 | 41 ignoram o resultado |
| Rotas com servidor em erro (captura) | 78 | 58 sem mensagem na própria área |

#### !important reais e estilo inline fixo

A contagem de 2.005 em static.txt é falsa: soma negações de JavaScript. Os reais são:

| Tipo | Quantidade | Onde | Ação |
|---|---|---|---|
| Prefixo `!` do Tailwind | 2 linhas | `src/components/ui/sidebar.tsx:494` e `:505` | Sai com a remoção do componente sem uso |
| `!important` em CSS | 12 | `src/index.css` 370, 371, 820 a 823, 831, 835, 838, 841, 844, 857 | Manter: movimento reduzido, alto contraste e troca de tema |
| `style` inline | 112 | 42 com algum valor fixo, 30 só com valor fixo | Ver abaixo |
| `boxShadow: var(--shadow-card)` | 18 | AnalyticsPage 5, AlertItem 2, KPICard 2, AlertCard, StatsCard, CameraCard, AlertStatsCards, DashboardAlerts, StreamCameraCard, RecordingsTimeline, AnalyticsComparison, DashboardV2 | Trocar por classe |
| Outros fixos | 12 | LoadingSpinner 25, 30, 49, 56, 61, 78; OnboardingTour 87; BottomNavigation 80; LoadingState 119; StreamCameraCard 110; SkeletonFallback 81; ZoneShapeRenderer 100 | Classe quando for cor ou medida; animação pode ficar |

### 3.4 Acessibilidade e textos

#### Violações do axe por regra

78 rotas medidas em cada largura. Zoom automático do iPhone por letra pequena em campo: só 3 campos em 375px (FaceSearchFilters.tsx:99, CollabInvitesCard.tsx:165, ui/textarea.tsx:10).

| Regra | O que significa | Rotas 1366 | Nós 1366 | Rotas 375 | Nós 375 | Origem principal |
|---|---|---|---|---|---|---|
| color-contrast | contraste baixo | 70 | 430 | 24 | 215 | CspAnomalyBadge.tsx:63 (65 rotas em 1366); MaintenanceAlertsCard.tsx:234; AlarmSchemeTable.tsx:158 (detalhe no tema de cores) |
| button-name | botão, seletor ou chave sem nome | 34 | 201 | 34 | 210 | RecognitionLogsTable.tsx:116; ClipCard.tsx:78; PPEZonesTab.tsx:195; RuleCard.tsx:94,112,115 |
| heading-order | título pula nível | 57 | 57 | 57 | 57 | ui/card.tsx:25 |
| region | conteúdo fora de área marcada | 9 | 60 | 9 | 60 | DeviceRegistrationsPage.tsx:163; NotFound.tsx:53; Auth.tsx:253 |
| landmark-one-main | sem área principal | 8 | 8 | 8 | 8 | /dispositivos e páginas públicas |
| landmark-no-duplicate-main / main-is-top-level | duas áreas principais | 3 | 3 | 3 | 3 | AlertsPage.tsx:246; SecurityPage.tsx:116; StreamSettingsPage.tsx:170 |
| image-alt | imagem sem descrição | 2 | 17 | 2 | 17 | RecognitionLogsTable.tsx:69; PersonCard.tsx:33 |
| target-size | alvo menor que 24px | 2 | 6 | 27 | 33 | Breadcrumbs.tsx:168; PaginationControls.tsx:121,187; AlertCard.tsx:250 |
| scrollable-region-focusable | rolagem sem foco | 0 | 0 | 11 | 14 | ui/table.tsx:7 (8); HeatmapMatrixTab.tsx:52; JourneyTable.tsx:75; MonitoringCentersPage.tsx:552; RetentionOverviewCard.tsx:69; AdmissionPurgeHistoryCard.tsx:124; CspReportsDashboardPage.tsx:232 |
| empty-table-header | coluna sem título | 4 | 5 | 4 | 5 | CapabilityGrantsCard.tsx:252; AlarmSchemeTable.tsx:107; SchedulesPage.tsx:88; TimelapsePage.tsx:139,204 |
| label | campo sem rótulo | 2 | 3 | 2 | 3 | NvrDownloadsPage.tsx:100; ReferenceFaceMatchCard.tsx:92 |
| page-has-heading-one | sem título principal | 3 | 3 | 3 | 3 | /auth/callback; /nvrs/:id e /operations foram medidas na tela de erro do banco simulado (não é defeito) |
| aria-prohibited-attr | rótulo em elemento sem papel | 1 | 6 | 1 | 6 | AnalyticsComparison.tsx:64,69 |
| aria-input-field-name | régua sem nome | 1 | 2 | 1 | 2 | ui/slider.tsx:18 em /busca-de-faces |
| aria-valid-attr-value | aba aponta para conteúdo inexistente | 1 | 1 | 1 | 1 | LicensePlatePage.tsx:87 |

#### Botões só com ícone, sem nome (varredura do código vivo)

| Área | Arquivo:linhas |
|---|---|
| Regras e testes | automation/RuleCard.tsx:112,115; automation/RuleFormDialog.tsx:249; RuleActionLogPanel.tsx:88; RuleExecutionHistory.tsx:233; pages/TestModePage.tsx:694 (só title) |
| Câmeras e vídeo | CameraModal.tsx:131; AnalysisResultsOverlay.tsx:128; cameras/CameraDetailView.tsx:171; CameraDetectionRulesManager.tsx:493,501; EnhancedCameraGrid.tsx:163; WebcamCapture.tsx:107 (só title) |
| PTZ | ptz/PtzControlPanel.tsx:260,268; PtzPatrolsPanel.tsx:233; PtzSetupWizard.tsx:663,667,670,673,676,679,682 |
| Reconhecimento, placas e EPI | RecognitionLogsTable.tsx:116; license-plate/PlateDetectionList.tsx:141; PlateRegistrationForm.tsx:187; VehiclesTab.tsx:114,117; ppe/PPEZonesTab.tsx:195; SecurityListsPanel.tsx:163 |
| Navegação e painel | BottomNavigation.tsx:87; SidebarFooter.tsx:90 (recolhido); SearchInput.tsx:182; common/SearchInput.tsx:29; WidgetCatalog.tsx:197 |
| Notificações, agentes e conta | ChannelsTab.tsx:58,66; IncidentNotificationsPage.tsx:339,492; LocalAgentsPage.tsx:255; BandwidthMonitorPage.tsx:75; ProfilePage.tsx:151; ResetPasswordPage.tsx:135 |
| Administração | CronWatchdogEscalationCard.tsx:117; DefinerSearchPathCard.tsx:58; DisabledTriggersCard.tsx:56; InvalidIndexesCard.tsx:57; MissingUpdatedAtTriggersCard.tsx:53; PermissiveRlsCard.tsx:58; UnvalidatedConstraintsCard.tsx:57 |

#### Campos sem rótulo

| Tipo | Quantidade | Onde (amostra) |
|---|---|---|
| Campo de texto e busca | 63 em 39 arquivos; 16 medidos em 14 rotas | CameraFleetHealthPage.tsx:330; AlertsPage.tsx:318; EvaluationPage.tsx:248; AuditLogTable.tsx:60; HelpPage.tsx:52; AlertsTimelinePage.tsx:175; ZonesPage.tsx:122; PanicEventsPage.tsx:121; CamerasPage.tsx:348; RecordingsPage.tsx:435; ALPRVehicleHistory.tsx:92; PeoplePage.tsx:109; TelegramConfigPanel.tsx:91,104; NvrDownloadsPage.tsx:100 |
| Seletor (SelectTrigger) | 82 em 51 arquivos | AlertsTimelinePage.tsx:183,197; AnalyticsPage.tsx:451; EventAlertsDashboardPage.tsx:197,210,224,238; JourneyReportsPage.tsx:82,93,106; NvrDownloadHistoryPage.tsx:333,349; RecognitionLogsPage.tsx:151,165,179; RecordingsPage.tsx:457,474; SyncPlaybackPage.tsx:175,195; TestModePage.tsx:557,573,589; CapabilityGrantsCard.tsx:142,160,176,189 |
| Chave, caixa e régua | 59 em 31 arquivos | RuleCard.tsx:94; TelegramConfigPanel.tsx:71,121; RecordingsPage.tsx:539,606; ClipCard.tsx:78; AnalysisSettingsTab.tsx:29,59,73,80; FaceSettingsTab.tsx:24,35,53,67,76,85; RuleFormDialog.tsx:280,324,412; ZoneEditorSheet.tsx:359,374 |

#### Alvos pequenos

| Elemento | Tamanho | Rotas | Largura |
|---|---|---|---|
| SystemStatusBar.tsx:77 "Verificar" | 76×20 | 65 | as duas |
| Breadcrumbs.tsx:157 início | 18×18 | 30 | as duas |
| Breadcrumbs.tsx:168 categoria | 89×16 | 27 | as duas |
| BackButton.tsx:53 voltar | 28×28 | 64 | 375 (meta 44) |
| Header.tsx:77 e :100 tema e som | 32×32 | 65 | 375 (meta 44) |
| AnalysisHistoryPanel.tsx:191 | 36×36 | 65 | 375 (meta 44) |
| SidebarMobile.tsx:21, NotificationsPanel.tsx:137, Header.tsx:123 | 40×40 | 65 | 375 (meta 44) |
| ClipCard.tsx:78, AlertItem.tsx:77, RecordingsPage.tsx:539, AlertsPage.tsx:426 | 16×16 | 1 cada | as duas |
| VideoStreamPlayer.tsx:600 reproduzir | 16×36 | /cameras | 375 |
| HeatmapHeader.tsx:79, AgentHealingTrailCard.tsx:61, DispatchDeliverabilityCard.tsx:75, NotificationSettingsPage.tsx:64 | 16 a 23×40 | 1 cada | 375 |

#### Clicáveis sem teclado

| Tipo | Arquivo:linha |
|---|---|
| Cartão ou linha que abre detalhe | alerts/AlertItem.tsx:63,181; PanicEventCard.tsx:48; PeopleListView.tsx:47; PersonCard.tsx:26; PersonCardCompact.tsx:28; ZoneCard.tsx:41; cameras/CameraCard.tsx:84; CameraStreamCard.tsx:54; AuditLogTable.tsx:121; EventTimeline.tsx:79; AlertsListWidget.tsx:40; CamerasGridWidget.tsx:31 |
| Miniatura que toca o vídeo | ClipCard.tsx:53; RecordingsPage.tsx:611; RecordingsTimeline.tsx:150 |
| Escolha em formulário | RuleFormDialog.tsx:270,314; RuleTemplateSelector.tsx:103; MultiCameraRecognition.tsx:138; WidgetCatalog.tsx:167; LicensePlateRecognition.tsx:181; SearchInput.tsx:173; FaceRecognitionOverlay.tsx:39 |
| Etiqueta clicável | AddCameraDialog.tsx:1363; PtzSetupWizard.tsx:727; NotificationSettingsTab.tsx:160 |

#### Títulos fora de ordem e áreas principais

| Problema | Rotas | Origem |
|---|---|---|
| h1 seguido de h3 | 57 | ui/card.tsx:25; EmptyState.tsx:97; HelpPage.tsx:97; AuthForms.tsx:42 |
| Dois h1 | /license-plate | LicensePlatePage.tsx:61; ALPRDashboard.tsx:148 |
| h1 a 2.557px do topo, depois dos cartões | /recordings | RecordingsPage.tsx:357,368 |
| h1 é só o número 404 | página não encontrada | NotFound.tsx:53 |
| Área principal duplicada | /alerts, /security, /stream-settings | AlertsPage.tsx:246; SecurityPage.tsx:116; StreamSettingsPage.tsx:170 |
| Sem área principal | /dispositivos, /auth/callback, /docs/api, /reset-password, /share/evidence/:token, 404 | páginas fora do MainLayout |

#### Categoria no caminho × categoria no menu

| Rota | Caminho (Breadcrumbs.tsx:46) | Menu lateral |
|---|---|---|
| /zones | Monitoramento | Gestão |
| /users, /coverage | Administração | Gestão |
| /settings, /stream-settings, /telegram-settings, /notification-settings | Sistema | Configurações |
| /security, /automation-rules | Sistema | Segurança |
| /reports, /analytics, /recognition-analytics, /recognition-logs | Análise | Inteligência |
| /productivity, /journey-reports, /collaborator-flow, /goals-alerts | Análise | Gestão |

#### Nome de cada tela em seis lugares

58 de 65 telas têm mais de um nome (sem diferenciar maiúsculas; abreviação do celular e marca repetida na aba contam). "—" = não existe naquele lugar.

| Rota | Menu lateral | Menu do celular | Caminho e cabeçalho | Anúncio ao leitor de tela | Título da página | Aba do navegador (sem o sufixo) | Nomes diferentes |
|---|---|---|---|---|---|---|---|
| /admin/api-usage | Uso da API | API | — | — | Uso da API REST v1 | API Usage — VISÃO Admin | 4 |
| /admin/csp-reports | Relatórios CSP | CSP | — | — | Relatórios CSP | Relatórios CSP — VISÃO Admin | 3 |
| /admin/feedback | Feedback | — | Feedback | Feedback | Feedback | Feedback | 1 |
| /agentes-locais | Agentes Locais | Agentes | — | — | Agentes Locais | Agentes Locais — VISÃO | 3 |
| /alerts | Alertas | Alertas | Alertas | Alertas | Alertas | Alertas | 1 |
| /alerts-timeline | Timeline de Alertas | Timeline | — | — | Timeline de Alertas | Timeline de Alertas · VISÃO | 3 |
| /analytics | Analytics | Analytics | Analytics | Analytics | Analytics | Analytics | 1 |
| /automation-rules | Automação | Autom. | Automação | Automação | Regras de Automação | Regras de Automação | 3 |
| /bandwidth-monitor | Consumo de Banda | Banda | — | — | Consumo de Banda | genérico (sem nome) | 3 |
| /behavior-detection | Comportamento | — | Comportamento | Detecção de Comportamento | Detecção de Padrões Comportamentais | Detecção de Comportamento | 3 |
| /busca-de-faces | Busca de Faces | — | — | — | Busca de faces | Busca de faces · VISÃO | 2 |
| /cameras | Câmeras | Câmeras | Câmeras | Câmeras | Câmeras | Câmeras | 1 |
| /cameras/:id/status | — | — | — | — | Portaria Principal | Status — Portaria Principal · VISÃO | 2 |
| /cameras/frota | Saúde da Frota | — | — | — | Painel de Saúde da Frota | Painel de Saúde da Frota · VISÃO | 3 |
| /centrais-monitoramento | Centrais | Centrais | — | — | Centrais de Monitoramento | Centrais de Monitoramento | 2 |
| /collaborator-flow | Fluxo | — | Fluxo de Colaboradores | Fluxo de Colaboradores | Mapa de Fluxo de Colaboradores | Fluxo de Colaboradores | 3 |
| /conferencia-atestado | Conferência de Atestado | — | — | — | Conferência de atestado | Conferência de atestado · VISÃO | 2 |
| /coverage | Cobertura | — | Cobertura de Testes | Cobertura de Testes | Cobertura de Testes | Cobertura de Testes | 2 |
| /dashboard | Dashboard | Dashboard | Dashboard | Dashboard | Dashboard | Dashboard | 1 |
| /dispositivos | Conexão por Registro | — | — | — | Conexão por Registro | Conexão por Registro · VISÃO | 2 |
| /esquemas-de-alarme | Esquemas de alarme | — | — | — | Esquemas de alarme | Esquemas de alarme · VISÃO | 2 |
| /evaluation | Avaliação de Detecções | Avaliação | — | — | Avaliação de Detecções | Avaliação de Detecções · VISÃO | 3 |
| /event-alerts | Alertas de Evento | Eventos | — | — | Dashboard de Alertas | genérico (sem nome) | 4 |
| /eventos/fora-de-area | Fora da Área | — | — | — | Pessoas Fora da Área Permitida | Pessoas Fora da Área Permitida — VISÃO | 3 |
| /eventos/noturnos | Alertas Noturnos | — | — | — | Alertas Noturnos | Alertas Noturnos — VISÃO | 2 |
| /face-recognition | Reconhecimento | Facial | Reconhecimento Facial | Reconhecimento Facial | Reconhecimento Facial | Reconhecimento Facial | 3 |
| /goals-alerts | Metas & KPIs | — | Metas e Alertas | Metas e Alertas | Metas e Alertas Inteligentes | Metas e Alertas | 3 |
| /heatmap | Mapa de Calor | Calor | Mapa de Calor | Mapa de Calor | Mapa de Calor | Mapa de Calor | 2 |
| /help | — | — | Ajuda | Ajuda | Central de Ajuda | Ajuda | 2 |
| /journey-reports | Jornada | — | Jornada | Relatórios de Jornada | Relatórios de Jornada | Relatórios de Jornada | 2 |
| /license-plate | Placas | Placas | Placas | Placas | Reconhecimento de Placas / Dashboard ALPR | Placas Veiculares | 3 |
| /manutencao | Manutenção | Manut. | — | — | Console de manutenção | Console de manutenção · VISÃO | 4 |
| /motion-masks | Máscaras de Movimento | Máscaras | — | — | Máscaras de Movimento | Máscaras de Movimento · VISÃO | 3 |
| /notificacoes | Notificações | — | — | — | Notificações de Incidentes | Notificações de Incidentes | 2 |
| /notification-settings | Notificações | Notif. | Notificações | Notificações | Configurações de Notificação | genérico (sem nome) | 4 |
| /nvrs | NVRs | — | — | — | NVRs cadastrados | NVRs — VISÃO | 3 |
| /operations | Operações | Operações | — | — | Operações (código) | Operações — VISÃO (código) | 2 |
| /panic-events | Pânico | Pânico | Eventos de Pânico | Eventos de Pânico | Eventos de Pânico | Eventos de Pânico | 2 |
| /people | Colaboradores | Pessoas | Pessoas | Pessoas | Colaboradores | Colaboradores | 2 |
| /planta-baixa | Planta Baixa | — | — | — | Planta Baixa | Planta Baixa — VISÃO | 2 |
| /playback | — | — | — | — | Playback Sincronizado | Playback Sincronizado · VISÃO | 2 |
| /playback/downloads | — | — | — | — | Downloads de Gravações | Downloads de Gravações · VISÃO | 2 |
| /playback/downloads/history | — | — | — | — | Histórico de Downloads | Histórico de Downloads NVR · VISÃO | 2 |
| /ppe | EPIs | EPIs | EPI | EPI | Detecção de EPIs | Detecção de EPI | 4 |
| /productivity | Produtividade | — | Produtividade | Produtividade | Produtividade por Colaborador | Produtividade | 2 |
| /profile | — | — | Perfil | Perfil | Meu Perfil | Perfil | 2 |
| /recognition-analytics | Reconhec. Analytics | Rec. IA | Analytics de Reconhecimento | Analytics de Reconhecimento | Analytics de Reconhecimento | Analytics de Reconhecimento | 3 |
| /recognition-logs | Logs Reconhec. | — | Logs de Reconhecimento | Logs de Reconhecimento | Logs de Reconhecimento | Logs de Reconhecimento | 2 |
| /recordings | Gravações | Gravações | Gravações | Gravações | Gravações | Gravações | 1 |
| /rede-colaborativa | Rede Colaborativa | Rede | — | — | Rede colaborativa | Rede colaborativa · VISÃO | 3 |
| /registro-probatorio | Registro Probatório | — | — | — | Registro probatório | Registro probatório · VISÃO | 2 |
| /relatorio-semanal | Relatório Semanal | — | — | — | Relatório Semanal | Relatório Semanal | 1 |
| /reports | Relatórios | Relat. | Relatórios | Relatórios | Relatórios | Relatórios | 2 |
| /schedules | Agendamentos | Agenda | — | — | Agendamentos | Agendamentos · VISÃO | 3 |
| /security | Regras | Regras | Segurança | Segurança | Segurança | Segurança | 2 |
| /settings | Geral | Geral | Configurações | Configurações | Configurações | genérico (sem nome) | 3 |
| /stream-alert-thresholds | Limites de Alerta | Limites | — | — | Parâmetros de Alerta de Stream | Parâmetros de Alerta de Stream | 3 |
| /stream-health | Saúde dos Streams | Saúde | — | — | Saúde dos Streams | Saúde dos Streams — VISÃO | 3 |
| /stream-settings | Streams | Streams | Config. de Stream | Configurações de Stream | Configuração de Streams | Configuração de Streams | 4 |
| /telegram-settings | Telegram | Telegram | Config. Telegram | Configurações Telegram | Configurações Telegram | Configurações Telegram | 3 |
| /test-mode | Modo Teste | — | — | — | Modo Teste (Dry-Run) | Modo Teste | 2 |
| /timelapse | Timelapse | Timelapse | — | — | Timelapse | Timelapse · VISÃO | 2 |
| /users | Usuários | — | Gestão de Usuários | Gestão de Usuários | Gerenciamento de Usuários | genérico (sem nome) | 4 |
| /visualizacoes | Visualizações | — | — | — | Visualizações favoritas | Visualizações favoritas · VISÃO | 3 |
| /zones | Zonas | Zonas | Zonas | Zonas | Zonas de Interesse | Zonas | 2 |

#### Maiúsculas

Contagem por expressão regular nos componentes vivos; só textos com 2 ou mais palavras relevantes.

| Onde | Frase normal | Maiúsculas Iniciais | Misto |
|---|---|---|---|
| Títulos | 245 | 166 | 10 |
| Botões | ~200 | ~37 | 8 |
| Rótulos de campo | 133 | 29 | 2 |
| Abas | 7 | 14 | 2 |
| Colunas de tabela | 6 | 9 | 0 |

#### Termos em inglês na tela

| Termo | Textos | Arquivos | Trocar por |
|---|---|---|---|
| Dashboard | 23 | 18 | manter (termo do produto) |
| Blacklist · Whitelist · Watchlist | 21 · 4 · 2 | 16 · 4 · 2 | Bloqueado · Autorizado · Em observação |
| Snapshot | 21 | 13 | Imagem |
| Replay | 19 | 3 | Reprodução |
| Timeline | ~14 | 8 | Linha do tempo |
| Analytics | 15 | 11 | Análises |
| Logs | 16 | 9 | Histórico / Registros |
| Dry-run | 11 | 5 | Simulação / Modo teste |
| Silence | 7 | 1 | Silenciamento |
| Threshold | ~5 | 5 | Limite |
| Playback | 6 | 3 | Reprodução |
| Uptime | 4 | 3 | Disponibilidade |
| Bitrate | 3 | 1 | Taxa de dados |
| Email (contra 8 "E-mail") | 24 | 10 | E-mail |
| Confirm, Cancel, Close, Breadcrumb, Search | 6 | 5 | Confirmar, Cancelar, Fechar, Caminho da página, Buscar |

#### Datas e números

| Item | Usos | Observação |
|---|---|---|
| dd/MM | 13 | eixo de gráfico: manter |
| dd/MM HH:mm | 8 | falta o ano |
| dd/MM/yyyy HH:mm | 6 | padrão proposto |
| dd/MM/yyyy 'às' HH:mm | 6 | unificar |
| dd/MM/yyyy | 6 | padrão proposto |
| dd/MM/yyyy HH:mm:ss | 5 | só auditoria |
| dd/MM HH:mm:ss | 5 | unificar |
| dd/MM/yy e dd/MM/yy HH:mm | 5 | ano curto: PeopleListView.tsx:71; RecognitionLogsPage.tsx:192 |
| toLocale sem pt-BR | 7 | PtzLiveStatusPanel.tsx:181,215; PtzCalibrationPanel.tsx:1067,1103,1108,1461,1584 |
| toFixed com casas (ponto decimal) | 177 em 65 arquivos | PtzCalibrationPanel 35; PtzLimitPreflightDialog 13; PtzMultiAxisPreflightDialog 12; CoveragePage 8; BandwidthMonitorPage 8 |

#### O que a trava atual barra e o que falta

| Situação | Hoje | Falta |
|---|---|---|
| Cor hexadecimal | barra | — |
| rgb() e hsl() com número | barra; há 146 linhas em 24 arquivos com hsl( em texto, parte com exceção justificada | reduzir as exceções |
| Classe de cor do Tailwind | barra só quando está solta | variantes hover:, dark: e textos com transparent ou var(-- |
| Letra menor que 12px (text-[8..11px]) | não barra | 379 linhas em 118 arquivos |
| Botão com h-7 ou h-8 manual | não barra | 122 usos (h-8 76, h-7 46) |
| CardTitle com tamanho próprio | não barra | 175 de 296 |
| Botão de ícone ou seletor sem nome | não barra | ~48 + 82 |
| Bloqueio na integração | desligado (ci.yml:79) | decisão do dono |

---

## 4. Espaços vazios e quebras

### Medição por tela e largura

"Sobra lateral" é quantos pixels a página rola para o lado (0 = certo). "Área morta" é o vazio no fim da tela. "Linhas" é quantas linhas de tabela aparecem sem rolar em 1366×768.

| Tela | Sobra 375 | Sobra 1366 | Sobra 1920 | Sobra com conteúdo extremo (375 / 1366 / 1920) | Área morta 1366 | Área morta 1920 | Linhas visíveis | Textos < 12 px |
|---|---|---|---|---|---|---|---|---|
| / | 0 | 0 | 0 | 0 / 0 / 0 | 35 | **191** | — | 0 |
| /acesso-negado | 0 | 0 | 0 | 0 / 0 / 0 | **219** | **375** | — | 0 |
| /admin/api-usage | 0 | 0 | 0 | 3 / 0 / 0 | 0 | 0 | — | 13 |
| /admin/csp-reports | **273** | 0 | 0 | 273 / 0 / 0 | 0 | 0 | 0 de 12 | 13 |
| /admin/feedback | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 15 |
| /agentes-locais | **302** | 0 | 0 | 321 / 0 / 0 | 0 | 56 | 4 de 8 | 15 |
| /alerts | **230** | 0 | 0 | 230 / 0 / 0 | 0 | 0 | — | 42 |
| /alerts-timeline | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 58 |
| /analytics | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 53 |
| /auth | 0 | 0 | 0 | 0 / 0 / 0 | 35 | **191** | — | 0 |
| /auth/callback | 0 | 0 | 0 | 0 / 0 / 0 | **338** | **494** | — | 0 |
| /automation-rules | **112** | 0 | 0 | 399 / 0 / 0 | 0 | 0 | — | 14 |
| /bandwidth-monitor | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 4 de 32 | 13 |
| /behavior-detection | **89** | 0 | 0 | 89 / 0 / 0 | 0 | 0 | — | 64 |
| /busca-de-faces | 0 | 0 | 0 | 0 / 0 / 0 | 79 | **447** | — | 12 |
| /cameras | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 45 |
| /cameras/:id/status | 0 | 0 | 0 | 0 / 0 / 0 | 0 | **221** | 1 de 3 | 5 |
| /cameras/frota | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 17 |
| /centrais-monitoramento | **59** | 0 | 0 | 59 / 0 / 0 | 0 | 0 | 0 de 24 | 14 |
| /cls-report | 0 | 0 | 0 | 0 / 0 / 0 | **172** | **328** | — | 1 |
| /collaborator-flow | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 91 |
| /conferencia-atestado | 0 | 0 | 0 | 0 / 0 / 0 | **193** | **525** | — | 15 |
| /coverage | 0 | 0 | 0 | 0 / 0 / 0 | **457** | **769** | — | 15 |
| /dashboard | 0 | **11** | 0 | 0 / 18 / 0 | 0 | 0 | — | 166 |
| /dev/loading-states | 0 | 0 | 0 | 0 / 0 / 0 | **172** | **328** | — | 1 |
| /dispositivos | **68** | 0 | 0 | 68 / 0 / 0 | 0 | 0 | — | 0 |
| /docs/api | 0 | 0 | 0 | 0 / 0 / 0 | **579** | **891** | — | 0 |
| /esquemas-de-alarme | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 0 de 24 | 13 |
| /evaluation | **11** | 0 | 0 | 11 / 0 / 0 | 0 | 0 | — | 165 |
| /event-alerts | 0 | 0 | 0 | 405 / 0 / 0 | 0 | 0 | — | 38 |
| /eventos/fora-de-area | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 38 |
| /eventos/noturnos | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 14 |
| /face-recognition | **211** | 0 | 0 | 211 / 0 / 0 | **280** | **592** | — | 4 |
| /goals-alerts | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 180 |
| /heatmap | 0 | 0 | 0 | 754 / 815 / 611 | 0 | 0 | 3 de 24 | 12 |
| /help | 0 | 0 | 0 | 0 / 0 / 0 | 0 | **245** | — | 5 |
| /journey-reports | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 5 de 8 | 27 |
| /license-plate | **185** | 0 | 0 | 185 / 0 / 0 | 0 | 0 | — | 13 |
| /manutencao | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 0 de 18 | 23 |
| /monitor/:id | 0 | 0 | 0 | 0 / 0 / 0 | 8 | 8 | — | 0 |
| /motion-masks | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 13 |
| /notificacoes | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 6 |
| /notification-settings | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 13 |
| /nvrs | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 116 | 5 de 8 | 13 |
| /nvrs/:id | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 2 de 24 | 13 |
| /operations | **165** | 0 | 0 | 165 / 0 / 0 | 0 | 0 | 6 de 70 | 202 |
| /panic-events | 0 | 0 | 0 | 302 / 0 / 0 | 0 | 0 | — | 14 |
| /people | **82** | 0 | 0 | 82 / 0 / 0 | 0 | **214** | — | 15 |
| /planta-baixa | **124** | 0 | 0 | 526 / 0 / 0 | 0 | 0 | — | 24 |
| /playback | **15** | 0 | 0 | 15 / 0 / 0 | **177** | **489** | — | 13 |
| /playback/downloads | **63** | 0 | 0 | 359 / 0 / 0 | 0 | 0 | 0 de 24 | 153 |
| /playback/downloads/history | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 1 de 24 | 61 |
| /ppe | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 2 de 24 | 14 |
| /precos | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 0 |
| /productivity | 0 | 0 | 0 | 0 / 0 / 0 | **321** | **633** | — | 15 |
| /profile | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 5 |
| /recognition-analytics | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 12 |
| /recognition-logs | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 3 de 20 | 12 |
| /recordings | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 13 |
| /rede-colaborativa | **102** | 0 | 0 | 102 / 0 / 0 | 0 | 0 | 0 de 96 | 15 |
| /registro-probatorio | **119** | 0 | 0 | 119 / 0 / 0 | 0 | 0 | 1 de 24 | 15 |
| /relatorio-semanal | **109** | 0 | 0 | 109 / 0 / 0 | 0 | 0 | — | 12 |
| /reports | 0 | 0 | 0 | 0 / 0 / 0 | 0 | **281** | — | 12 |
| /reset-password | 0 | 0 | 0 | 0 / 0 / 0 | **154** | **310** | — | 0 |
| /rota-inexistente | 0 | 0 | 0 | 0 / 0 / 0 | **172** | **328** | — | 1 |
| /schedules | **24** | 0 | 0 | 24 / 0 / 0 | 0 | 0 | 9 de 24 | 13 |
| /security | **362** | 0 | 0 | 362 / 0 / 0 | 0 | 0 | 5 de 24 | 14 |
| /settings | **93** | 0 | 0 | 93 / 0 / 0 | 0 | 0 | — | 13 |
| /share/evidence/:token | 0 | 0 | 0 | 0 / 0 / 0 | **562** | **874** | — | 0 |
| /stream-alert-thresholds | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 104 | — | 13 |
| /stream-health | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 6 de 32 | 13 |
| /stream-settings | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 13 |
| /telegram-settings | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 5 |
| /test-mode | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | — | 30 |
| /timelapse | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 9 de 48 | 13 |
| /users | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 0 | 0 de 24 | 15 |
| /visualizacoes | 0 | 0 | 0 | 0 / 0 / 0 | 0 | 120 | — | 29 |
| /zones | **56** | 0 | 0 | 56 / 0 / 0 | 0 | 0 | — | 55 |

Em 66 das 78 telas, a 1366 e a 1920, o menu lateral também perde 54 px na borda direita (`src/components/ui/scroll-area.tsx:15`).

### O que se vê em cada tela

"Já coberto" quer dizer que o defeito vem de um componente comum e é corrigido por etapa própria.

#### Entrada, conta e administração

| Rota | 375 | 1366 | 1920 | Conteúdo extremo | Vazio | Erro |
|---|---|---|---|---|---|---|
| Casca | botão de menu 8 px mais baixo; botões flutuantes colados | nomes e selos do menu cortados; item ativo fora da vista | ok | selos encostam no nome | ok | "0 Seguro" verde e "Online" com servidor fora |
| /operations | 65.897 px de altura; "0 falhas" em 2 linhas | 40.628 px; cartão curto esticado ao lado do longo | 38.757 px | 101.467 px a 1366 | não avaliado (simulador) | não avaliado (simulador) |
| /manutencao | 16.685 px; código do aparelho cortado | 9.873 px; expurgo só em 7.721 px | mais estreita que a faixa de status | 47.421 px a 1366 | ok | diz "Nenhum incidente" junto do erro |
| /admin/api-usage | gráfico sem barras | gráfico sem barras; calendário invisível | gráfico sem barras | número vaza 96 px do cartão | ok | mensagem crua, sem repetir |
| /admin/csp-reports | rola 273 px para o lado | rótulos quebram; números 20 px desalinhados | gráfico sem barras | número vaza 141 px | ok | mensagem crua, sem repetir |
| /admin/feedback | 5.181 px; seletor sob o pânico | 3.933 px com 24 itens | cartões muito largos para 1 linha | 31.389 px com 200 | ok | erro e vazio juntos |
| /coverage | mensagem técnica | mensagem técnica; resto vazio | igual | igual | aviso certo nunca aparece | mensagem técnica |
| /profile | descrição em 4 linhas ao lado do botão | círculo branco no lugar da foto | ok | ok | números falsos | números falsos e nome em branco |
| /help | abas só em 740 px | 1ª resposta em 640 px | muito respiro em volta do título | ok (conteúdo fixo) | busca sem resultado sem saída | não se aplica |
| / e /auth | ok | ok | ok | não visto | não se aplica | aviso passageiro (lido no código) |
| /reset-password | ok | sem o fundo da entrada | ok | não se aplica | não se aplica | formulário aparece sem link válido |
| /auth/callback | texto solto | tela quase toda vazia | tela quase toda vazia | não se aplica | não se aplica | some em 2 s |
| /precos | 150 px vazios no plano grátis | Pro 32 px abaixo; botões na dobra | ok | não se aplica | não se aplica | não se aplica |
| /acesso-negado | ok | ok | ok | não se aplica | não se aplica | não se aplica |
| /rota-inexistente | ok | "404" de 72 px | ok | não se aplica | não se aplica | não se aplica |
| /docs/api | carregamento eterno | 579 px vazios | carregamento eterno | não visto | não visto | sem aviso |
| /share/evidence/tok123 | ok | 562 px vazios embaixo | vazio embaixo | não visto | não visto | erro cru do navegador |
| /cls-report e /dev/loading-states | não visto | não visto | não visto | não visto | não visto | não visto |

#### Monitoramento

| rota | 375 | 1366 | 1920 | conteúdo extremo | vazio | erro |
|---|---|---|---|---|---|---|
| /dashboard | alertas só depois de todas as câmeras; 2 de 5 cartões | rola 11 px; horário cortado 221 px | horário cortado 117 px | rola 18 px; blocos de 185 a 2.829 px | "Todas as Câmeras 0" sem orientação | cerca de 7 s de esqueleto e depois "Tudo tranquilo" |
| /cameras | filtros em 4 fileiras; 1ª câmera a 513 px | 2 câmeras inteiras; selo sobre o nome | cartões de ~800 px | nome cortado sem dica | ok, com jargão de criptografia | pede para cadastrar (já coberto) |
| /cameras/:id/status | tabela a 1.026 px, 0 linhas | 1 linha de reinício | sobra 221 px embaixo | linha de 353 px em 375 | sobra 243 px | igual ao vazio: "Tudo em ordem" |
| /cameras/frota | filtros colados nas bordas | nomes cortados | ok | latência passa 23 px do cartão | mesma frase do filtro sem resultado | zeros e sincronização falsa |
| /visualizacoes | tempo quebra "há 3 / h" | arranjo só a ~607 px | sobra 120 px | nome em 5 linhas | texto sem botão | igual ao vazio |
| /dispositivos | rola 68 px | conteúdo colado em 0 px (já coberto) | idem | rola 68 px | sobra 380 px | igual ao vazio |
| /monitor/:id | ok | ok | ok | ok | uma frase, sem ação | igual ao vazio |
| /nvrs | tabela de 727 px | 5 de 8 linhas | sobra 116 px | linha de 417 px em 375 | manda usar "o botão acima" | sobra 383 px |
| /nvrs/:id | 0 linhas (977 px) | 2 de 24 canais | 6 canais | linha de 273 px em 375 | frase solta, sobra 531 px | duas mensagens juntas |
| /recordings | seleção e reproduzir invisíveis no toque | sobra 507 px ao lado dos indicadores | sobra 676 px | ok | sem "Limpar filtros" | igual ao vazio (já coberto) |
| /playback | rola 15 px | sobra 177 px | sobra 489 px | ok | caixa de 256 px só com texto | igual ao vazio |
| /playback/downloads | rola 63 px; tabela de 918 px | botão a 1.520 px, tabela a 1.690 px | tabela a 1.638 px | rola 359 px; tabela a 11.328 px | tabela de uma linha só | igual ao vazio |
| /playback/downloads/history | tabela de 949 px | 1 linha | 6 linhas | linha de 279 px | "0.0%" em verde | igual ao vazio |
| /stream-health | situação e ação fora da vista | 6 linhas de 69 px | 8 linhas | ok | sobra 235 px | igual ao vazio |
| /bandwidth-monitor | título espremido; 0 linhas | 4 linhas | 8 linhas | números de 13 dígitos sem separador | pede para configurar agente | zeros e mesmo pedido |
| /motion-masks | texto do vazio à esquerda | Salvar a ~1.010 px | quadro ainda mais alto | nome cortado sem dica | sobra 449 px | igual ao vazio |
| /timelapse | botão encosta no texto; tabela de 639 px | ok, 9 linhas | ok, 16 linhas | ok | botão apagado sem motivo | igual ao vazio (já coberto) |
| /schedules | rola 24 px; ações fora da vista | ok, 9 linhas | ok, 16 linhas | linha de 77 px | frase sem botão, sobra 353 px | igual ao vazio (já coberto) |

#### Segurança

| rota | 375 | 1366 | 1920 | conteúdo extremo | vazio | erro |
|---|---|---|---|---|---|---|
| /alerts | rola 230 px de lado | lista começa em y ~755 | mesma repetição de números | títulos cortados sem dica | abaixo da dobra | já coberto |
| /alerts-timeline | ok | 230 px vazios à direita | 230 px vazios à direita | detalhe cortado; passa 277 px em 375 | culpa os filtros | parece vazio |
| /event-alerts | filtros desiguais | gráfico vazio (305 px) | gráfico vazio (305 px) | rola 405 px em 375; passa 203 px em 1366 | ok | já coberto |
| /eventos/fora-de-area | ~760 px antes da lista | ok | ok | ok | ok | diz "nenhuma ocorrência" |
| /eventos/noturnos | ok | ok | margem dupla (já coberto) | data em 2 linhas | aparece ao carregar | mensagem sem repetir |
| /notificacoes | aviso de 235 px; aba cortada | aviso de 95 px | ok | texto passa 4 px | frase incompleta em "Todos" | diz "nenhum despacho" |
| /panic-events | números ocupam ~300 px | Resolver sob o flutuante | Resolver sob o flutuante | rola 302 px em 375 | ok | já coberto |
| /centrais-monitoramento | rola 59 px de lado | fila abaixo de y 3100 | fila em y 3108 | fila em y 24824 | ok | três mensagens juntas |
| /security | rola 362 px de lado | 5 linhas visíveis | 10 linhas visíveis | ok | ok | já coberto |
| /automation-rules | rola 112 px de lado | ok | ok | rola 399 px em 375 | ok | já coberto |
| /test-mode | linha corta até 168 px | vazio de ~455 px | vazio de ~455 px | página de 18091 px | botão repetido | já coberto |
| /ppe | ícone fora do cartão | 2 linhas visíveis | 6 linhas visíveis | linha de 273 px em 375 | diz "PPE" | já coberto |
| /zones | rola 56 px de lado | selo vaza na 4ª coluna | ok | cartões com 238 px vazios | sem saída se não há câmera | já coberto |
| /esquemas-de-alarme | tabela de 830 px | 171 px vazios; 0 linhas | 227 px vazios; 2 linhas | passa 230 px em 1366 | não visto | zeros e tabela vazia |

#### Inteligência

| rota | 375 | 1366 | 1920 | conteúdo extremo | vazio | erro |
|---|---|---|---|---|---|---|
| /analytics | 2 rótulos vazam (24 e 6 px) | 261 px vazios no cartão por hora; quinto cartão órfão | igual a 1366 | 341 px vazios | zeros, sem aviso | zeros + aviso passageiro |
| /recognition-analytics | 2 rótulos fora do cartão | ok | ok | 187 px vazios no cartão da rosca | gráficos em branco | "Sem dados suficientes" |
| /behavior-detection | rola 89 px | ok | conteúdo estreito | 17.687 px de altura (375) | ok, com botão | igual ao vazio |
| /face-recognition | rola 211 px | 280 px mortos | 592 px mortos | não visto com câmeras ativas | sem botão | igual ao vazio |
| /busca-de-faces | ok, 1.253 px | 79 px mortos; filtros desalinhados | 447 px mortos | não visto (resultado) | sem instrução | "0 cadastros" |
| /recognition-logs | 1ª linha a 992 px; 3 textos vazam | 3 linhas visíveis | 7 linhas | linha de 113 px, 1 visível | ok, sem ação | igual ao vazio |
| /license-plate | rola 185 px | "Sem dados" com 141 px vazios | ok | ok nas abas vistas | "Sem dados" | zeros + aviso passageiro |
| /heatmap | período cortado em "24…" | 3 zonas visíveis | ok | rola 815 px (1366) e 754 px (375) | sem ação; 2 abas em branco | igual ao vazio |
| /reports | descrição cortada | botão a 831 px, abaixo da dobra | 281 px mortos; botão de ~890 px | não se aplica | ok | não visto |
| /relatorio-semanal | rola 109 px | cabeçalho de 180 px | ok | 4.837 px de altura (375) | zeros | zeros |
| /evaluation | rola 11 px; quinto cartão órfão | ação a ~890 px | imagem vazia de 580 px | texto cortado sem reticências | cita filtros que não existem | igual ao vazio |
| /productivity | ok | 321 px mortos | 633 px mortos | igual ao vazio | sem botão | "Nenhum colaborador cadastrado" |
| /journey-reports | 1ª linha a 906 px | 5 linhas visíveis | ok | linha de 205 px (375) | ok, sem ação | igual ao vazio |
| /collaborator-flow | 23.100 px no extremo | 1.790 px de altura | ok | 9.512 px | bloco só com título | igual ao vazio |
| /goals-alerts | 3.184 px de altura | 8 cartões em 3 colunas, 1 buraco | ok | nome encosta na nota; 6.668 px | ok, sem botão | "Nenhum colaborador cadastrado" |

A falha mostrada como vazio é corrigida na etapa "Tratar erro de busca nas telas de análise e gestão" e não foi repetida, salvo a galeria de rostos, que ficou fora daquela lista.

#### Gestão e configuração

| rota | 375 | 1366 | 1920 | conteúdo extremo | vazio | erro |
|---|---|---|---|---|---|---|
| /people | Cadastrar cortado (82 px), nome some, ícones ovais | 2 fileiras na primeira tela | nome ainda corta; laterais vazias | departamento em 4 linhas | ok | diz "Nenhuma pessoa cadastrada" (já coberto) |
| /planta-baixa | 124 px de rolagem lateral, alarme "Entrad…" | mapa começa em 495 | ~1.300 px vazios sob o mapa | 60 plantas escondem o mapa | sem botão no bloco | erro e vazio juntos |
| /rede-colaborativa | 102 px de rolagem lateral | rótulos 8 px desencontrados | coluna central | 800 linhas somando as tabelas, sem páginas | manda criar rede sem haver onde | diz "Nenhuma rede" |
| /registro-probatorio | Conferir todas cortado (119 px) | linha de 155 px, Compartilhar cortado | linha de 91 px, 6 visíveis | 200 linhas sem páginas | ok | diz "Nenhuma exportação" |
| /conferencia-atestado | ok (213 px vazios) | 193 px vazios | 525 px vazios, largura total | não se aplica | é o estado inicial | não visto |
| /users | 5 cartões antes da lista; prazo escondido | lista em 520 | ok | 200 exceções = 22.957 px | ok | "Nenhum usuário" (já coberto) |
| /settings | Salvar cortado (93 px); abas sobrepostas (já coberto) | chave a ~900 px do texto | pior | ok | ok | não avisa; mostra valores de fábrica |
| /notification-settings | abas sobrepostas (já coberto) | ok | ok (896 px central) | ok | ok | só uma frase, sem botão |
| /stream-settings | painel só depois da lista toda | 1.600 px vazios à direita | idem | 43.930 px; ícone vira ponto | ok | "Nenhuma câmera" (já coberto) |
| /stream-alert-thresholds | seletor com texto cortado | Salvar fora da primeira tela | campos de até 840 px | ok | mostra padrão | mostra padrão sem avisar |
| /telegram-settings | título e descrição em 2 colunas | botão de ~890 px | botão de ~1.500 px | ok | ok | não avisa |
| /agentes-locais | abas arrastam a página 302 px e as duas últimas parecem em branco (já coberto) | 4 linhas visíveis | ok | ações em 2 linhas | ok | fica em "Carregando…" (já coberto) |

O botão vermelho de pânico e o azul de comentário cobrem controles em /settings (chaves e teste "Crítica"), /telegram-settings (Enviar fotos), /stream-alert-thresholds (Perda máxima) e /rede-colaborativa (Enviar convite): resolvido na etapa do botão de pânico.

Pontos a incluir ao executar as etapas comuns: severidade em inglês em src/components/settings/NotificationSettingsTab.tsx:173 e src/components/notification-settings/FiltersTab.tsx:53; nível Alta pintado com a cor da média em src/components/notification-settings/types.ts:24; revogar consentimento sem confirmação em src/components/people/PersonDetailsDialog.tsx:228; janela de cadastro sem limite de altura em src/components/people/PersonFormDialog.tsx:246 (título e botões fora da tela em 1366 e 375).

---

## 5. Percurso das tarefas

Cada passo foi feito na cadeira do usuário, com quatro perguntas: sabe o que fazer, enxerga onde clicar, entende o controle, vê que deu certo. "Não" traz a causa e a linha do código.

### Entrada, conta e administração

**Entrar e recuperar a senha (todos)**
1. Abrir `/`: sabe o que fazer, enxerga o botão Entrar. Sim.
2. Errar a senha: vê o motivo? **Não de forma durável**: só um aviso passageiro, às vezes em inglês (`src/pages/Auth.tsx:109`).
3. Achar "Esqueceu a senha?": enxerga? **Não de imediato**: é o último item do cartão (`src/pages/auth/AuthForms.tsx:111`).
4. Janela Recuperar senha, enviar vazio: vê o que houve? **Não**: o erro vai para o campo atrás da janela (`src/pages/Auth.tsx:194`).
5. Enviar com e-mail: vê que deu certo? **Em parte**: a mensagem não diz o endereço nem cita o spam (`src/pages/Auth.tsx:351`).
6. Abrir o link em `/reset-password`: entende o controle? Sim, com link válido. Com link vencido, **não**: o formulário aparece igual (`src/pages/ResetPasswordPage.tsx:37`).
7. Entrar por link mágico vencido: entende? **Não**: some em 2 s (`src/pages/AuthCallback.tsx:92`).

**Trocar foto e senha no perfil (todos)**
1. Clicar no círculo "U" e em "Meu perfil": enxerga? **Em parte**: o "U" é igual para todos (`src/components/Header.tsx:129`).
2. Clicar em "Alterar" foto: sabe o que fazer? Sim, há botão e regra de formato e tamanho.
3. Ver a foto nova: vê que deu certo? **Só na tela do Perfil**: o topo continua "U" (`src/components/UserAvatar.tsx:13`).
4. Trocar a senha: **não existe no Perfil**; o único caminho é sair e pedir recuperação (única gravação em `src/pages/ResetPasswordPage.tsx:63`). Registrado como proposta.
5. Mudar o nome e salvar: **botão longe do campo**, no alto e sempre aceso (`src/pages/ProfilePage.tsx:117`).

**Achar ajuda (todos)**
1. Procurar "?" na tela: **engana**: o único "?" é "Ver Tour", que recarrega a página (`src/components/sidebar/components/SidebarFooter.tsx:69`).
2. Achar "Ajuda" dentro do círculo do topo: **não enxerga** (`src/components/Header.tsx:137`).
3. Ler a primeira resposta: **só rolando**, por causa do topo alto (`src/pages/HelpPage.tsx:39`).
4. Buscar em outra aba: **nada muda** (`src/pages/HelpPage.tsx:120`).
5. Falar com o suporte: o e-mail funciona; chat e recursos estão desligados (`src/pages/HelpPage.tsx:246`).

**Ver a saúde da operação e agir (administrador)**
1. Achar "Operações" no menu: **fora da vista** a 1366×768 (`src/components/sidebar/components/SidebarNav.tsx:43`).
2. Saber o que está ruim: **não**: não há resumo, e a página tem 53 telas de altura (`src/pages/OperationsPage.tsx:423`).
3. Separar sucesso de falha: **em parte**: sucesso é azul e em inglês (`src/pages/OperationsPage.tsx:281`).
4. Abrir Manutenção e filtrar: **confunde**: "Todos 0" acima de 24 itens (`src/components/maintenance/MaintenanceAlertsCard.tsx:149`).
5. Entender o incidente: **não**: "escada retomada", "fura o silêncio" (`src/components/maintenance/MaintenanceAlertsCard.tsx:109`).
6. Reconhecer: enxerga o botão e recebe confirmação. Sim.
7. Com o servidor fora: **leva a erro**: "Nenhum incidente registrado" (`src/components/maintenance/MaintenanceAlertsCard.tsx:86`).

**Ler feedbacks (administrador)**
1. Abrir Feedback: o item do menu fica **fora da vista** (`src/components/sidebar/components/SidebarNav.tsx:43`).
2. Achar os novos: **em parte**: há a contagem, mas não há filtro e cada item ocupa 144 px (`src/pages/AdminFeedbackPage.tsx:141`).
3. Mudar a situação: entende o seletor. Sim, embora repetida no selo (`src/pages/AdminFeedbackPage.tsx:146`).
4. Ver que salvou: **não**: nada confirma (`src/pages/AdminFeedbackPage.tsx:96`).

### Monitoramento

1. **Abrir o turno no Dashboard.** Sabe o que fazer? Em parte: os alertas ficam na coluna mais estreita (src/pages/DashboardV2.tsx:378). Enxerga onde clicar? Não: o cartão tem cursor de clique e não faz nada (src/pages/DashboardV2.tsx:499). Entende o controle? Não: um dos 3 modos não tem efeito (src/pages/DashboardV2.tsx:230). Vê que deu certo? Não: "Dados atualizados" aparece antes de os dados chegarem (src/pages/DashboardV2.tsx:178) e a tela some a cada 30 s (src/pages/DashboardV2.tsx:181).
2. **Localizar uma câmera e ver ao vivo.** Sabe? Sim, a busca é clara. Enxerga onde clicar? Não: clicar só seleciona (src/components/cameras/CameraCard.tsx:91) e o botão de abrir só aparece com o mouse em cima (src/components/cameras/CameraCard.tsx:173). Entende? Não: ícones de grade repetidos (src/pages/CamerasPage.tsx:384 e :386). Vê que deu certo? Sim quando há vídeo; pelo Dashboard, câmera em alerta abre como "Offline" (src/components/CameraModal.tsx:145).
3. **Buscar uma gravação e baixar ou reproduzir.** Sabe? Não: a tela abre na retenção (src/pages/RecordingsPage.tsx:356, já coberto). Enxerga onde clicar? Não no toque: reproduzir só com o mouse em cima (src/components/recordings/ClipCard.tsx:66). Entende? Em parte: filtros cortados (src/pages/RecordingsPage.tsx:457). Em Downloads, o botão está abaixo de todos os NVRs (src/pages/NvrDownloadsPage.tsx:475) e o período padrão falha no primeiro clique (src/pages/NvrDownloadsPage.tsx:121). Vê que deu certo? Não: a lista de andamento começa em 1.690 px (src/pages/NvrDownloadsPage.tsx:486).
4. **Comparar câmeras no playback sincronizado.** Sabe chegar? Não: não há item de menu nem link em Gravações; só Downloads aponta para lá (src/pages/NvrDownloadsPage.tsx:370). Enxerga onde clicar? Sim, "Adicionar câmera". Entende? Não: não há data nem hora em nenhum quadro (src/components/playback/SyncPlaybackGrid.tsx:164). Vê que deu certo? Não: câmera sem gravação some da grade (src/pages/SyncPlaybackPage.tsx:98).
5. **Descobrir o que está fora do ar.** Sabe onde olhar? Não: Saúde da Frota e Saúde dos Streams respondem coisas diferentes. Entende? Não: 18 de 24 câmeras não entram na conta (src/pages/CameraFleetHealthPage.tsx:301) e a outra tela mostra código no lugar do nome (src/pages/StreamHealthPage.tsx:69). Vê a verdade? Não: 3 falhas em 3 aparecem como "OK" (src/pages/StreamHealthPage.tsx:80).
6. **Abrir um NVR e conferir canais.** Enxerga onde clicar? Em parte: só o nome é link (src/pages/NvrsPage.tsx:108). Entende? Não: "3 / 1" sem legenda (src/pages/NvrsPage.tsx:122). Vê que deu certo? Não: a tela quebra em produção (src/pages/NvrDetailPage.tsx:123); consertada, "Abrir" leva à situação da câmera e não ao vídeo (src/pages/NvrDetailPage.tsx:897, src/App.tsx:282).

### Segurança

**Operador 1 — triar um alerta**
1. Abrir Alertas e achar o mais novo. NÃO enxerga: a lista fica abaixo de dois blocos repetidos (src/pages/AlertsPage.tsx:300).
2. Abrir o alerta. Sim: a linha é clicável.
3. Ver a câmera. NÃO sabe como: a janela só escreve o nome (src/components/alerts/AlertDetailsDialog.tsx:61).
4. Marcar como lido. NÃO enxerga pela linha: o menu só surge com o mouse (src/components/alerts/AlertItem.tsx:130).
5. Ver que deu certo. NÃO: sem aviso, e o botão passa a oferecer "não lido", que não funciona (src/components/alerts/AlertDetailsDialog.tsx:84).

**Operador 2 — tratar um pânico até resolver**
1. Achar o pânico ativo. NÃO de imediato: o primeiro cartão pode ser um resolvido (src/pages/PanicEventsPage.tsx:37).
2. Falar com a pessoa. NÃO: o telefone não é link (src/components/panic-events/PanicEventCard.tsx:81).
3. Clicar em Resolver. NÃO com segurança: está sob o botão flutuante de pânico (src/components/PanicButton.tsx:38).
4. Escrever observação e confirmar. Sim.
5. Ver que deu certo. NÃO em caso de falha: a janela fecha e o texto se perde (src/pages/PanicEventsPage.tsx:75).

**Operador 3 — revisar noturnos e fora da área**
1. Saber quantos houve. NÃO em fora da área: o número conta pessoas (src/pages/OutOfAreaEventsPage.tsx:153). Nos noturnos o número é pequeno (src/pages/NightSuspiciousEventsPage.tsx:216).
2. Ler a lista. Sim, com data quebrando no texto longo (src/pages/NightSuspiciousEventsPage.tsx:285).
3. Abrir a câmera. NÃO: nenhuma das duas linhas tem ação (src/pages/OutOfAreaEventsPage.tsx:249, src/pages/NightSuspiciousEventsPage.tsx:261).
4. Dar o evento como revisto. NÃO existe esse passo (vira proposta).

**Gestor 4 — criar ou editar uma zona**
1. Achar "Nova Zona". Sim em 1366; cortado em 375 (src/pages/zones/ZonesHeader.tsx:32).
2. Desenhar. NÃO sabe como: não há instrução (src/components/zones/ZoneEditorSheet.tsx:192).
3. Salvar. NÃO entende por que está apagado (src/components/zones/ZoneEditorSheet.tsx:385).
4. Ver que deu certo. NÃO em falha: diz "Zona criada" junto com o erro (src/components/zones/ZoneEditorSheet.tsx:174).
5. Editar depois. NÃO enxerga: o menu só surge com o mouse (src/components/zones/ZoneCard.tsx:77).

**Gestor 5 — ajustar esquema de alarme e regra**
1. Achar o esquema. NÃO: a tabela começa em y 840 (src/pages/AlarmSchemesPage.tsx:135).
2. Preencher. NÃO entende tudo: há textos internos (src/components/alarms/AlarmSchemeFormDialog.tsx:164).
3. Salvar. NÃO enxerga: o rodapé rola junto (src/components/alarms/AlarmSchemeFormDialog.tsx:119).
4. Criar regra. NÃO entende o botão apagado (src/components/automation/RuleFormDialog.tsx:487) e vê condições repetidas (src/components/automation/constants.ts:39).
5. Ligar ou desligar a regra. Sim: a chave é clara.

**Gestor 6 — encerrar o modo teste** (pelo código; sessão ativa não capturada)
1. Saber que há teste ativo. Sim: há faixa em todas as telas (src/components/testMode/TestModeBanner.tsx:49).
2. Clicar em encerrar. NÃO é o mais visível: o destaque é "Promover sessão" (src/pages/TestModePage.tsx:462).
3. Ver que deu certo. Sim: aviso "Modo teste encerrado" (src/hooks/useTestMode.ts:150).

### Inteligência

**Operador — procurar uma pessoa por rosto (/busca-de-faces)**
1. Abrir a tela. Sabe o que fazer: **não por inteiro** — o segundo bloco não tem título (src/components/faces/FaceSearchFilters.tsx:60).
2. Clicar em "Escolher imagem". Enxerga: sim. A comparação começa sozinha ao escolher (src/components/faces/ReferenceFaceMatchCard.tsx:61).
3. Ajustar a semelhança. Entende: **não** — duas réguas com o mesmo nome (ReferenceFaceMatchCard.tsx:131 e FaceSearchFilters.tsx:83), com a bolinha sobre o rótulo (src/components/ui/slider.tsx:12).
4. Ver o resultado. Vê que deu certo: sim pelo código, com veredito e motivo por pessoa (ReferenceFaceMatchCard.tsx:172); resultado não visto em captura.

**Operador — conferir um registro de reconhecimento (/recognition-logs)**
1. Abrir a tela e achar a passagem. Enxerga: **não** — 3 linhas na primeira tela (src/components/recognition-logs/RecognitionLogsTable.tsx:57).
2. Filtrar por pessoa e data. Entende: **não** — dois "Todas as…" cortados e período escrito "De" (src/pages/RecognitionLogsPage.tsx:139 e :192).
3. Abrir o detalhe no ícone de olho. Enxerga: em parte — ícone sem nome, já coberto (RecognitionLogsTable.tsx:116).
4. Conferir foto, hora e confiança. Vê que deu certo: sim pelo código (RecognitionLogsTable.tsx:121); janela não vista.

**Operador — consultar uma placa (/license-plate)**
1. Abrir a tela. Sabe o que fazer: **não** — abre em gráficos (src/pages/LicensePlatePage.tsx:20).
2. Achar a busca. Enxerga: **não** — fica a ~1.340 px (src/components/ALPRDashboard.tsx:166), ou em outra aba, sem nome no celular (já coberto).
3. Digitar a placa. Enxerga no celular: **não** — campo de ~30 px (src/components/license-plate/DetectionsHistoryTab.tsx:69).
4. Ler a situação. Entende: **não** — "Desconhecido" numa aba e "Normal" na outra (PlateDetectionList.tsx:65 e DetectionsHistoryTab.tsx:125).

**Gestor — gerar relatório de alertas do período (/reports)**
1. Escolher "Relatório de Alertas". Sabe e enxerga: sim — já vem marcado (src/components/ReportsPanel.tsx:20).
2. Escolher o período. Entende: **não** — nenhum atalho fica marcado (src/components/reports/ReportDateSelector.tsx:39).
3. Clicar em "Gerar e Baixar PDF". Enxerga: **não** em 1366×768 — botão abaixo da dobra (ReportsPanel.tsx:66).
4. Vê que deu certo: sim — aviso e item no histórico (ReportsPanel.tsx:41). O histórico some ao sair da tela.

**Gestor — ler o relatório semanal (/relatorio-semanal)**
1. Abrir e ler os indicadores. Entende: **não** em "MTTA (min)" (src/pages/WeeklyReportPage.tsx:380).
2. Ver os gráficos. Enxerga: **não** — a explicação do cálculo vem antes (WeeklyReportPage.tsx:395).
3. Ler a severidade. Entende: **não** — pizza sem legenda (WeeklyReportPage.tsx:447).
4. Exportar. Enxerga: sim em 1366; **não** em 375 (WeeklyReportPage.tsx:331). Retorno: aviso "Relatório exportado em PDF" (:299).

**Gestor — ver a jornada de um colaborador (/journey-reports, /productivity)**
1. Abrir Produtividade. Sabe o que fazer: **não** — o aviso cita um nome que não está no menu e não tem botão (src/pages/ProductivityDashboardPage.tsx:287).
2. Ir a Jornada e escolher a pessoa. Enxerga e entende: sim (src/pages/JourneyReportsPage.tsx:92).
3. Ler entrada e saída. Entende: **não** em 7 ou 30 dias — hora sem data (src/components/journey/useJourneyData.ts:221).
4. Ver o tempo por zona. Vê resultado: **não** — caixas só com o nome (src/components/journey/ZoneBreakdown.tsx:25).

**Gestor — definir uma meta (/goals-alerts)**
1. Achar onde se define. Enxerga: **não** — botão "Metas" em contorno (src/pages/GoalsAlertsPage.tsx:168).
2. Mudar o número. Entende: em parte — "↑ Maior melhor" (src/pages/goals-alerts/GoalsSettingsPanel.tsx:72).
3. Vê que deu certo: **não** — não há salvar nem confirmação, e a meta vive só na memória da página (GoalsAlertsPage.tsx:41); é regra, está em fora do escopo.

### Gestão e configuração

**Operador: cadastrar um colaborador com foto**
1. Abrir Colaboradores e clicar em Cadastrar: sim em 1366. No celular **não**, o botão está cortado (src/pages/PeoplePage.tsx:65).
2. Pôr a foto: **em parte**, "Upload" parece link e "Webcam" parece o único botão (src/components/people/PersonFormDialog.tsx:313 e :326).
3. Preencher e aceitar o termo: **não** vê o título nem os botões da janela em 1366 (src/components/people/PersonFormDialog.tsx:246, já coberto) e rótulo e campo ficam colados (:398).
4. Salvar: **não** entende por que o botão diz "Foto obrigatória" (:164); a falta de nome ou de termo só aparece em aviso passageiro (:170, :187).
5. Ver que deu certo: aviso "Pessoa cadastrada" sim; no cartão novo **não** se lê o nome (src/components/people/PersonCard.tsx:45).

**Operador: achar um colaborador e editar**
1. Buscar: o campo é claro. A partir da página 2 **não** funciona, fica em branco (src/components/people/usePeopleData.ts:63).
2. Reconhecer a pessoa: **não**, nome com 1 letra (src/components/people/PersonCard.tsx:45).
3. Abrir Editar: **não** enxerga o menu sem passar o mouse; no toque ele não aparece (src/components/people/PersonCard.tsx:82). Pelo cartão → detalhes → Editar funciona (src/components/people/PersonDetailsDialog.tsx:305).
4. Salvar: mesmo formulário da tarefa 1.

**Operador: ver na planta onde está o alarme**
1. Abrir Planta Baixa: a faixa vermelha avisa em 1366; no celular **não** se lê qual planta (src/components/emap/CrossFloorAttentionBanner.tsx:45).
2. Clicar em "Ir para a planta": a planta muda, mas o mapa está abaixo e pela metade: **não** vê o resultado (src/pages/SitePlanPage.tsx:338).
3. Achar a câmera pela fila: **não** entende a seta nem o visto (src/components/emap/TriageQueuePanel.tsx:227 e :237), e o nome está cortado (:185).
4. Clicar na seta com a página rolada: **não** vê o mapa, que ficou no topo (src/pages/SitePlanPage.tsx:369).

**Gestor: exportar e validar uma evidência**
1. Abrir Registro probatório e achar a exportação: **não** de imediato, 1 linha por tela e a lista não diz a câmera (src/components/evidence/EvidenceExportsTable.tsx:119).
2. Selar nova: a janela é boa, com resultado claro; o aviso que sobe junto está em inglês (src/pages/EvidenceExportsPage.tsx:148).
3. Conferir: funciona e o selo muda na linha.
4. Compartilhar: **não** enxerga em 1366, está cortado à direita (src/components/evidence/EvidenceExportsTable.tsx:124).
5. Validar o recebido: há dois lugares, o bloco no fim da lista (src/pages/EvidenceExportsPage.tsx:154) aceita arquivo e a tela Conferência de atestado só aceita colar texto (src/pages/AttestationConferencePage.tsx:212): **não** sabe qual usar.

**Gestor: mudar preferências e salvar**
1. Abrir Configurações e achar a opção: sim, abas claras em 1366.
2. Mudar: **em parte**, a chave fica a ~900 px do texto (src/components/settings/SettingsSection.tsx:39).
3. Saber que falta salvar: **não**, o botão não muda (src/pages/SettingsPage.tsx:73); no celular ele está cortado (:64).
4. Ver que deu certo: aviso aparece, mas também quando o banco recusa (já coberto).

**Gestor: configurar quem recebe aviso**
1. Achar o lugar: **não** é óbvio, há a aba Notificações em Configurações e a tela Notificações, gravando na mesma configuração (src/pages/SettingsPage.tsx:107).
2. Informar o e-mail: **não** vê o campo antes de ligar o canal (src/components/notification-settings/ChannelsTab.tsx:114).
3. Adicionar: botão "+" sem texto (:59) e e-mail inválido aceito (:36).
4. Salvar: **em parte**, o botão está só no topo e nada lembra que falta salvar (src/pages/NotificationSettingsPage.tsx:72).
5. Testar: funciona, com aviso usando o código do canal (src/components/notification-settings/useNotificationConfig.ts:130).

**Admin: mudar a função de um usuário**
1. Abrir Usuários e achar a pessoa: **em parte**, a lista começa em 520 e não há busca (src/pages/UserManagementPage.tsx:170).
2. Entender onde mudar: "Clique na role" **não** diz nada a quem não programa (:204).
3. Escolher: muda na hora, até para Administrador, sem perguntar (:258).
4. Ver que deu certo: **não** por completo, o aviso não cita a pessoa e chama rebaixamento de promoção (:111).

### Achados por tela

Nota de 0 a 10 dada à tela como está hoje. "Etapas" são as do [PLANO-150.md](./PLANO-150.md) que citam a tela; "Backlog" são as referências que ficaram para depois. Etapas que valem para todas as telas (fonte, cor, cartão, tabela, menu) não se repetem aqui.

#### Entrada, conta e administração

| Tela | Tipo | Classe | Procura primeiro | Ação principal | O que salta hoje | Nota | Etapas | Backlog |
|---|---|---|---|---|---|---|---|---|
| Casca (menu, topo, faixa, botões flutuantes) | navegação | trabalho | onde estou e se há problema | trocar de tela | contadores vermelhos do menu e botão de pânico | 5 | — | — |
| /operations | painel | trabalho | o que está falhando agora | agir na falha | dezenas de cartões iguais, sem resumo | 3 | E017, E050, E053, E111, E128, E145 | T43, K16, A05, A18, P37, P38 |
| /manutencao | painel e lista | trabalho | incidentes abertos | reconhecer incidente | frases vermelhas repetidas | 4 | E050, E053, E131 | A41, A42, P39, P40, P41, P42 |
| /admin/api-usage | painel | trabalho | volume e erros | criar ou revogar chave | formulário de chave; gráfico sem barras | 5 | E034, E048 | T30 |
| /admin/csp-reports | painel | trabalho | o que foi bloqueado e quando | mudar o período | 6 números desalinhados; gráfico sem barras | 4 | E028, E048, E128 | T30, T54, C41, P35 |
| /admin/feedback | lista | trabalho | mensagens novas | mudar a situação | cartões altos com a situação em dobro | 5 | E048 | P43, P44 |
| /coverage | painel | trabalho | percentual de testes | nenhuma | mensagem técnica vermelha | 2 | E049 | P45 |
| /profile | configuração | trabalho | nome, foto e senha | salvar | círculo branco no lugar da foto | 4 | E106, E119, E130 | A54, P27 |
| /help | detalhe | trabalho | resposta à dúvida | buscar | ícone e título centralizados | 5 | E048, E050 | P29, P30, P31, P32 |
| / | formulário (entrada) | vitrine | campo de e-mail | Entrar | marca e botão Entrar | 7 | — | — |
| /auth | formulário (entrada) | vitrine | campo de e-mail | Entrar | marca e botão Entrar | 7 | E053, E105 | A54, P12, P13, P14, P15 |
| /reset-password | formulário | vitrine | campo Nova senha | salvar a senha | cartão correto, sem a cara da entrada | 5 | E053 | P16, P17 |
| /auth/callback | passagem | vitrine | saber se entrou | nenhuma | texto vermelho solto em tela vazia | 3 | — | P18 |
| /precos | vitrine | vitrine | preço de cada plano | Começar grátis | barra "Mais popular" | 6 | — | P19, P20, P21 |
| /acesso-negado | aviso | vitrine | por que não posso entrar | voltar | ícone e título claros | 8 | — | — |
| /rota-inexistente | aviso | vitrine | como voltar | ir para o painel | "404" de 72 px | 6 | — | P22 |
| /docs/api | detalhe | trabalho | lista de chamadas | testar chamada | "Carregando documentação…" | 3 | — | P23 |
| /share/evidence/:token | detalhe | trabalho | a prova e se ela é íntegra | baixar | erro técnico no topo | 4 | — | P24 |
| /cls-report | painel | trabalho | não visto | não visto | página não encontrada (só existe em desenvolvimento) | não avaliada | E041 | — |
| /dev/loading-states | vitrine interna | trabalho | não visto | não visto | página não encontrada (só existe em desenvolvimento) | não avaliada | — | — |

#### Monitoramento

| Tela | Tipo | Classe | Procura primeiro | Ação principal | O que salta hoje | Nota | Etapas | Backlog |
|---|---|---|---|---|---|---|---|---|
| /dashboard | painel | trabalho | alertas que exigem ação | abrir o alerta / a câmera | cartões de número altos; alertas espremidos à direita | 5 | E004, E006, E014, E036, E044, E048, E052, E069, E075, E076, E077, E078, E080, E112, E115, E136, E137, E141, E142 | C46, C49, K37, K43, K52, K53, K60 |
| /cameras | lista | trabalho | a câmera pelo nome | ver ao vivo | 4 fileiras de filtros e só 2 câmeras inteiras | 5 | E042, E051, E076, E078, E081, E082, E115, E121, E122, E135 | C45, C46, K53, M05, M41 |
| /cameras/:id/status | detalhe | trabalho | está no ar ou não | reiniciar transmissão | três números de tamanhos diferentes | 5 | E116 | T30, M18 |
| /cameras/frota | painel | trabalho | quais estão fora | abrir a câmera com problema | conta que não fecha (6 de 24) e lista técnica no fim | 5 | E040, E116, E131 | T29, A30, A42, A53, M08, M19, M27 |
| /visualizacoes | configuração | trabalho | o arranjo salvo | salvar no favorito | "Janelas destacadas" antes do arranjo | 5 | E052, E121 | M20, M21 |
| /dispositivos | configuração | trabalho | dispositivo pelo nome | inscrever dispositivo | vários "Revogar" em vermelho cheio | 4 | E026, E032 | M31 |
| /monitor/:id | detalhe | trabalho | a imagem | nenhuma (só assistir) | o vídeo, como deve ser | 7 | E141 | M32 |
| /nvrs | lista | trabalho | NVR com canal caído | abrir o NVR | "3 / 1" sem legenda e "Bridge" | 5 | E048, E050, E090, E128, E131 | C41, A27, M33 |
| /nvrs/:id | detalhe | trabalho | canais fora do ar | abrir o canal | tela de erro em produção | 1 | E001, E048, E049, E050, E053, E089, E123, E127, E137 | T43, A35, M35 |
| /recordings | lista | trabalho | gravação por câmera e data | reproduzir / baixar | retenção de 24 câmeras antes do título (h1 a 2.557 px) | 3 | E052, E086, E121, E126, E133, E135, E136, E141, E142, E147 | T29, K55, A36 |
| /playback | painel | trabalho | mesma hora em várias câmeras | escolher câmeras | caixa vazia de 256 px | 4 | E017, E048, E050, E087, E127 | C43, A27, A44, M37 |
| /playback/downloads | formulário | trabalho | período e câmeras | baixar gravações | lista longa de NVRs; botão a 1.520 px | 3 | E017, E048, E052, E088 | T54, K55, K57, A47, M22 |
| /playback/downloads/history | lista | trabalho | downloads que falharam | filtrar | filtros e cartões; 1 linha de tabela | 4 | E048, E052, E145 | T54, A35, M23, M38 |
| /stream-health | lista | trabalho | o que está fora do ar | reiniciar | códigos "00000001…" no lugar do nome | 3 | E011, E091, E116 | A41 |
| /bandwidth-monitor | painel | trabalho | quem consome mais | atualizar | 3 cartões grandes | 5 | E048, E145 | T29, A28, A53, M24, M45 |
| /motion-masks | configuração | trabalho | a imagem da câmera | desenhar e salvar | quadro cinza de 541 px sem imagem | 4 | E048, E107, E121 | C55, K48, M26 |
| /timelapse | configuração | trabalho | vídeos prontos | baixar vídeo | tabela de configurações | 6 | E048, E121, E126 | T43, K48, K57, A27, A53, M39, M46 |
| /schedules | configuração | trabalho | o que roda e quando | novo agendamento | código "0 8 * * 1-5" | 5 | E017, E048, E052, E121, E126 | K48, K57, M14, M40, M47 |

#### Segurança

| Tela | Tipo | Classe | Procura primeiro | Ação principal | O que salta hoje | Nota | Etapas | Backlog |
|---|---|---|---|---|---|---|---|---|
| /alerts | lista | trabalho | alerta novo mais grave | abrir e marcar como lido | duas fileiras iguais de números | 4 | E005, E007, E018, E036, E041, E044, E069, E075, E077, E079, E112, E120, E135, E136 | C32, C43, C46, C49, K38, K43, K52, K55, K60, A36, A52, A53, S04 |
| /alerts-timeline | detalhe | trabalho | o que houve num horário | ver o vídeo do alerta | bloco escuro "sem gravação" | 5 | E044, E051, E052, E069, E084, E135 | T29, C41, A44, S06, S07 |
| /event-alerts | painel | trabalho | riscos críticos | registrar tratativa | retângulo cinza sem gráfico | 4 | E012, E029, E039, E041, E044, E052, E069, E132 | T30, A28, S09, S11 |
| /eventos/fora-de-area | lista | trabalho | quem está fora agora | abrir a câmera (não existe) | número 0 grande com lista cheia | 4 | E085, E142 | T30, S13 |
| /eventos/noturnos | lista | trabalho | o que houve na madrugada | abrir a câmera (não existe) | selos coloridos repetidos | 5 | E044, E048, E085, E128, E131, E141 | S15 |
| /notificacoes | lista | trabalho | mensagens a enviar | enviar | aviso "Como funciona" | 5 | E014, E048, E119, E132, E134, E141 | A05, A54, S17, S18, S19 |
| /panic-events | lista | trabalho | pânico ativo | resolver | botão vermelho flutuante sobre "Resolver" | 5 | E069, E083, E112, E114, E136 | S22 |
| /centrais-monitoramento | configuração | trabalho | envio parado na fila | testar e cadastrar central | aviso com nomes internos | 3 | E017, E048, E101, E142 | A47, S24, S25, S26 |
| /security | lista | trabalho | quem fez o quê | filtrar e exportar | seis números com rótulo quebrado | 5 | E016, E020, E069, E119, E126, E132, E135, E136 | A36, A41, A45, A52, S28, S29 |
| /automation-rules | configuração | trabalho | regra ligada ou desligada | nova regra | abas azuis e título repetido | 5 | E021, E044, E077, E126, E131, E132, E134, E135 | T27, A26, A36, A47, S31, S32 |
| /test-mode | configuração | trabalho | há teste ativo? | iniciar ou encerrar | vazio grande com botão apagado | 4 | E015, E049, E053, E102 | K48, A44, A47, S34, S35 |
| /ppe | painel | trabalho | violações agora | iniciar detecção | 100% ao lado de 24 violações | 3 | E007, E033, E050, E069, E103, E121, E126, E134, E142, E143 | A05, A36, S38 |
| /zones | configuração | trabalho | zona de uma câmera | nova zona | faixa alta do topo | 5 | E017, E050, E051, E052, E069, E077, E100, E108, E117, E126, E131, E136 | T30, C43, C45, C55, S43 |
| /esquemas-de-alarme | configuração | trabalho | esquema que não dispara | novo esquema | números e auditoria; tabela fora da vista | 3 | E040, E104, E128 | T29, S46, S47 |

#### Inteligência

| Tela | Tipo | Classe | Procura primeiro | Ação principal | O que salta hoje | Nota | Etapas | Backlog |
|---|---|---|---|---|---|---|---|---|
| /analytics | painel | trabalho | total de alertas e se subiu | trocar o período | quinto indicador sozinho e quadro por hora vazio | 5 | E036, E050, E052, E069, E142 | C32, C33, C34, C46, K60, A41, A44, A53, A54, I01, I02, I03 |
| /recognition-analytics | painel | trabalho | quantos foram reconhecidos | trocar o período | gráficos grandes, eixo com fração | 5 | E013, E069 | A35, A44, I04, I05 |
| /behavior-detection | painel | trabalho | última análise e gravidade | Analisar agora | "undefined" na rosca | 4 | E024, E040, E044, E050, E052 | T29, I07, I08 |
| /face-recognition | painel | trabalho | câmera ao vivo com nomes | Selecionar câmeras | câmera cinza no meio de um vazio | 4 | E010, E022, E048, E051, E052, E092 | C35, C45, A39, A45, I11 |
| /busca-de-faces | formulário | trabalho | onde pôr a foto | Escolher imagem / Buscar | filtros desalinhados | 5 | E135 | A31, I12, I13 |
| /recognition-logs | lista | trabalho | última passagem de alguém | abrir o detalhe | indicadores e filtros; só 3 linhas | 5 | E069, E093, E134, E146 | K43, A39, A44, I16 |
| /license-plate | lista + painel | trabalho | digitar a placa | Buscar placa | gráficos antes da busca | 4 | E007, E013, E023, E036, E050, E052, E069, E094, E121, E133, E143 | T28, C33, C35, C41, C43, C46, A36, A45, I19, I20 |
| /heatmap | painel | trabalho | zona mais movimentada | trocar câmera e período | título duas vezes | 5 | E030, E033, E050, E069, E127, E135 | T28, C47, A41, A42, I22, I23 |
| /reports | formulário | trabalho | tipo e período | Gerar e baixar PDF | selo "PDF Export" que não clica | 6 | E095, E131, E135 | T54, I25, I26 |
| /relatorio-semanal | painel | trabalho | como foi a semana | Exportar PDF | bloco "Como é calculado" | 6 | E014, E025, E044, E048, E050 | T30, I28, I29 |
| /evaluation | lista + detalhe | trabalho | próxima detecção pendente | Marcar avaliação | quadro preto sem imagem | 5 | E052, E069, E145 | C41, A36, A44, I30, I31, I32 |
| /productivity | painel | trabalho | quem produziu quanto | nenhuma (sem medição) | aviso no meio de tela vazia | 4 | E050, E052 | T29, T43, A31, I33 |
| /journey-reports | lista | trabalho | entrada e saída da pessoa | escolher o colaborador | emojis e traços | 5 | E050, E052 | T29, T43, C41, I34, I35 |
| /collaborator-flow | painel | trabalho | onde há gente agora | trocar a janela de tempo | 24 cartões "Sem evento" | 3 | E050, E052, E109 | T29, C41, I37 |
| /goals-alerts | painel + configuração | trabalho | quem está fora da meta | definir metas | muito vermelho sem medição | 4 | E013, E050, E052 | T29, T43, C41, I38, I39 |

#### Gestão e configuração

| Tela | Tipo | Classe | Procura primeiro | Ação principal | O que salta hoje | Nota | Etapas | Backlog |
|---|---|---|---|---|---|---|---|---|
| /people | lista | trabalho | o nome da pessoa | Cadastrar / Editar | selos azuis Ativo e Watchlist; o nome é 1 letra | 4 | E019, E031, E050, E052, E069, E097, E098, E126, E127, E131, E135, E136, E146 | C43, A39, A45, G05 |
| /planta-baixa | painel | trabalho | onde está o alarme no desenho | Ir para a planta / Ciente | faixa vermelha e botões de planta; o mapa vem depois | 4 | E027, E052, E096 | A31, G08, G09 |
| /rede-colaborativa | lista | trabalho | convites em aberto | Enviar convite | botões vermelhos Revogar repetidos | 5 | E017, E122 | G11, G12, G13 |
| /registro-probatorio | lista | trabalho | a exportação do incidente | Conferir / Compartilhar | a mesma frase cinza em todas as linhas | 4 | E019, E040, E099, E128 | G15, G16 |
| /conferencia-atestado | formulário | trabalho | onde colocar o arquivo recebido | Conferir | caixa preta com código de exemplo | 5 | — | G17 |
| /users | lista | trabalho | a pessoa e a função dela | mudar a função | cinco números grandes; "Administradors" | 5 | E049, E122, E126, E131, E142 | A28, A31, A39, A41, G19, G20, G21 |
| /settings | configuração | trabalho | a opção a mudar | Salvar | cartões de tema; chaves longe do texto | 6 | E016, E019, E118, E122, E124, E135 | C58, C59, A28, A36, G22, G23, G25 |
| /notification-settings | configuração | trabalho | quem recebe e por onde | Salvar | duas faixas vermelhas iguais | 5 | E016, E050, E132 | C59, A28, A35, A42, A54, G26, G27, G28, G29 |
| /stream-settings | configuração | trabalho | a câmera | Salvar transmissão | lista enorme e área vazia à direita | 4 | E033, E045, E048, E050, E110, E127 | T28, A35, A52, G31 |
| /stream-alert-thresholds | formulário | trabalho | o limite a ajustar | Salvar parâmetros | três cartões altos quase vazios | 5 | — | K32, G32, G33, G34, G35 |
| /telegram-settings | configuração | trabalho | está ligado? está funcionando? | Salvar / Testar | dois títulos e um botão azul enorme | 5 | E135 | T28, C23, G36, G37 |
| /agentes-locais | lista | trabalho | agente fora do ar | Adicionar agente | selos vermelhos Revogado | 5 | E016, E053, E122, E134 | K32, K48, A05, G38, G39, G40 |

Média das 77 notas: **4,6**.

---

## 6. Heurísticas de Nielsen

| Heurística | Nota | O que pesa | Etapas |
|---|---|---|---|
| 1. Estado do sistema visível | 3 | falha aparece como zero ou "tudo tranquilo"; pânico não mostra que está enviando | E112, E113, E116, E125, E129 |
| 2. Linguagem do usuário | 5 | "bridge", "MTTA", código interno no lugar do nome, severidade em inglês | E141, E142, E128, E011, E090 |
| 3. Controle e liberdade | 4 | atalhos do navegador sequestrados; janelas que não fecham com Esc | E002, E137, E066 |
| 4. Consistência e padrões | 4 | 7 famílias de cartão, 3 vazios, 9 listas de nomes, 12 mapas de severidade | E069, E127, E131, E044, E068 |
| 5. Prevenção de erro | 3 | 11 exclusões e 1 desarme geral no primeiro clique; período de download que nasce inválido | E121, E122, E120, E123, E088 |
| 6. Reconhecer em vez de lembrar | 4 | menus que só aparecem com o mouse; 48 botões sem nome; filtros sem rótulo | E079, E108, E134, E135 |
| 7. Eficiência de uso | 4 | a lista começa abaixo da dobra; alerta não leva à câmera | E005, E080, E093, E104, E067 |
| 8. Estética e minimalismo | 5 | números repetidos, respiro de 24 px, listas técnicas de 40 mil px de altura | E059, E111, E047, E050 |
| 9. Ajudar a sair do erro | 3 | 35 trechos de tela mostram texto técnico; botão apagado sem dizer o que falta | E128, E126, E100, E088 |
| 10. Ajuda e documentação | 5 | não há explicação de como desenhar zona; a ajuda existe, mas só dentro do menu da conta | E100, E092, E149 |

---

## 7. Cobertura

### Rotas

`src/App.tsx` declara 93 caminhos: 13 só redirecionam e os demais são telas. Todas as telas foram abertas; menos duas de desenvolvimento e duas de teste automatizado, que não existem na versão publicada.

| Rota | Tela medida | 375 | 1366 | 1920 | Extremo | Vazio | Erro | Tema claro | Auditada |
|---|---|---|---|---|---|---|---|---|---|
| * | /rota-inexistente | sim | sim | sim | sim | sim | sim | sim | sim |
| / | / | sim | sim | sim | sim | sim | sim | sim | sim |
| /__test/live-preview | só para teste automatizado | — | — | — | — | — | — | — | sim (código) |
| /__test/ptz-calibration | só para teste automatizado | — | — | — | — | — | — | — | sim (código) |
| /acesso-negado | /acesso-negado | sim | sim | sim | sim | sim | sim | sim | sim |
| /admin/api-usage | /admin/api-usage | sim | sim | sim | sim | sim | sim | sim | sim |
| /admin/csp-reports | /admin/csp-reports | sim | sim | sim | sim | sim | sim | sim | sim |
| /admin/feedback | /admin/feedback | sim | sim | sim | sim | sim | sim | sim | sim |
| /agentes-locais | /agentes-locais | sim | sim | sim | sim | sim | sim | sim | sim |
| /alarm-schemes | redireciona | — | — | — | — | — | — | — | sim (código) |
| /alerts | /alerts | sim | sim | sim | sim | sim | sim | sim | sim |
| /alerts-timeline | /alerts-timeline | sim | sim | sim | sim | sim | sim | sim | sim |
| /analytics | /analytics | sim | sim | sim | sim | sim | sim | sim | sim |
| /auth | /auth | sim | sim | sim | sim | sim | sim | sim | sim |
| /auth/callback | /auth/callback | sim | sim | sim | sim | sim | sim | sim | sim |
| /automation-rules | /automation-rules | sim | sim | sim | sim | sim | sim | sim | sim |
| /bandwidth-monitor | /bandwidth-monitor | sim | sim | sim | sim | sim | sim | sim | sim |
| /behavior-detection | /behavior-detection | sim | sim | sim | sim | sim | sim | sim | sim |
| /busca-de-faces | /busca-de-faces | sim | sim | sim | sim | sim | sim | sim | sim |
| /cameras | /cameras | sim | sim | sim | sim | sim | sim | sim | sim |
| /cameras/:id | redireciona | — | — | — | — | — | — | — | sim (código) |
| /cameras/:id/status | /cameras/:id/status | sim | sim | sim | sim | sim | sim | sim | sim |
| /cameras/frota | /cameras/frota | sim | sim | sim | sim | sim | sim | sim | sim |
| /cameras/novo | redireciona | — | — | — | — | — | — | — | sim (código) |
| /centrais-monitoramento | /centrais-monitoramento | sim | sim | sim | sim | sim | sim | sim | sim |
| /cls-report | só em desenvolvimento | — | — | — | — | — | — | — | sim (código); NÃO VERIFICADO VISUALMENTE |
| /collaborator-flow | /collaborator-flow | sim | sim | sim | sim | sim | sim | sim | sim |
| /conferencia-atestado | /conferencia-atestado | sim | sim | sim | sim | sim | sim | sim | sim |
| /coverage | /coverage | sim | sim | sim | sim | sim | sim | sim | sim |
| /dashboard | /dashboard | sim | sim | sim | sim | sim | sim | sim | sim |
| /dev/loading-states | só em desenvolvimento | — | — | — | — | — | — | — | sim (código); NÃO VERIFICADO VISUALMENTE |
| /dispositivos | /dispositivos | sim | sim | sim | sim | sim | sim | sim | sim |
| /docs/api | /docs/api | sim | sim | sim | sim | sim | sim | sim | sim |
| /esquemas-de-alarme | /esquemas-de-alarme | sim | sim | sim | sim | sim | sim | sim | sim |
| /evaluation | /evaluation | sim | sim | sim | sim | sim | sim | sim | sim |
| /event-alerts | /event-alerts | sim | sim | sim | sim | sim | sim | sim | sim |
| /eventos/fora-de-area | /eventos/fora-de-area | sim | sim | sim | sim | sim | sim | sim | sim |
| /eventos/noturnos | /eventos/noturnos | sim | sim | sim | sim | sim | sim | sim | sim |
| /face-recognition | /face-recognition | sim | sim | sim | sim | sim | sim | sim | sim |
| /face-search | redireciona | — | — | — | — | — | — | — | sim (código) |
| /favoritos | redireciona | — | — | — | — | — | — | — | sim (código) |
| /frota | redireciona | — | — | — | — | — | — | — | sim (código) |
| /goals-alerts | /goals-alerts | sim | sim | sim | sim | sim | sim | sim | sim |
| /heatmap | /heatmap | sim | sim | sim | sim | sim | sim | sim | sim |
| /help | /help | sim | sim | sim | sim | sim | sim | sim | sim |
| /journey-reports | /journey-reports | sim | sim | sim | sim | sim | sim | sim | sim |
| /license-plate | /license-plate | sim | sim | sim | sim | sim | sim | sim | sim |
| /login | redireciona | — | — | — | — | — | — | — | sim (código) |
| /maintenance | redireciona | — | — | — | — | — | — | — | sim (código) |
| /manutencao | /manutencao | sim | sim | sim | sim | sim | sim | sim | sim |
| /monitor/:cameraId | /monitor/:id | sim | sim | sim | sim | sim | sim | sim | sim |
| /motion-masks | /motion-masks | sim | sim | sim | sim | sim | sim | sim | sim |
| /notificacoes | /notificacoes | sim | sim | sim | sim | sim | sim | sim | sim |
| /notification-settings | /notification-settings | sim | sim | sim | sim | sim | sim | sim | sim |
| /nvr-downloads | redireciona | — | — | — | — | — | — | — | sim (código) |
| /nvrs | /nvrs | sim | sim | sim | sim | sim | sim | sim | sim |
| /nvrs/:id | /nvrs/:id | sim | sim | sim | sim | sim | sim | sim | sim |
| /operations | /operations | sim | sim | sim | sim | sim | sim | sim | sim |
| /panic-events | /panic-events | sim | sim | sim | sim | sim | sim | sim | sim |
| /people | /people | sim | sim | sim | sim | sim | sim | sim | sim |
| /persons | redireciona | — | — | — | — | — | — | — | sim (código) |
| /planta-baixa | /planta-baixa | sim | sim | sim | sim | sim | sim | sim | sim |
| /playback | /playback | sim | sim | sim | sim | sim | sim | sim | sim |
| /playback/downloads | /playback/downloads | sim | sim | sim | sim | sim | sim | sim | sim |
| /playback/downloads/history | /playback/downloads/history | sim | sim | sim | sim | sim | sim | sim | sim |
| /ppe | /ppe | sim | sim | sim | sim | sim | sim | sim | sim |
| /precos | /precos | sim | sim | sim | sim | sim | sim | sim | sim |
| /pricing | redireciona | — | — | — | — | — | — | — | sim (código) |
| /productivity | /productivity | sim | sim | sim | sim | sim | sim | sim | sim |
| /profile | /profile | sim | sim | sim | sim | sim | sim | sim | sim |
| /recognition-analytics | /recognition-analytics | sim | sim | sim | sim | sim | sim | sim | sim |
| /recognition-logs | /recognition-logs | sim | sim | sim | sim | sim | sim | sim | sim |
| /recordings | /recordings | sim | sim | sim | sim | sim | sim | sim | sim |
| /rede-colaborativa | /rede-colaborativa | sim | sim | sim | sim | sim | sim | sim | sim |
| /register | redireciona | — | — | — | — | — | — | — | sim (código) |
| /registro-probatorio | /registro-probatorio | sim | sim | sim | sim | sim | sim | sim | sim |
| /relatorio-semanal | /relatorio-semanal | sim | sim | sim | sim | sim | sim | sim | sim |
| /reports | /reports | sim | sim | sim | sim | sim | sim | sim | sim |
| /reset-password | /reset-password | sim | sim | sim | sim | sim | sim | sim | sim |
| /schedules | /schedules | sim | sim | sim | sim | sim | sim | sim | sim |
| /security | /security | sim | sim | sim | sim | sim | sim | sim | sim |
| /settings | /settings | sim | sim | sim | sim | sim | sim | sim | sim |
| /share/evidence/:token | /share/evidence/:token | sim | sim | sim | sim | sim | sim | sim | sim |
| /stream-alert-thresholds | /stream-alert-thresholds | sim | sim | sim | sim | sim | sim | sim | sim |
| /stream-health | /stream-health | sim | sim | sim | sim | sim | sim | sim | sim |
| /stream-settings | /stream-settings | sim | sim | sim | sim | sim | sim | sim | sim |
| /telegram-settings | /telegram-settings | sim | sim | sim | sim | sim | sim | sim | sim |
| /test-mode | /test-mode | sim | sim | sim | sim | sim | sim | sim | sim |
| /timelapse | /timelapse | sim | sim | sim | sim | sim | sim | sim | sim |
| /users | /users | sim | sim | sim | sim | sim | sim | sim | sim |
| /vehicles | redireciona | — | — | — | — | — | — | — | sim (código) |
| /visualizacoes | /visualizacoes | sim | sim | sim | sim | sim | sim | sim | sim |
| /zones | /zones | sim | sim | sim | sim | sim | sim | sim | sim |

### Componentes compartilhados

"Lido" = código lido e nota escrita à mão. "Varrido" = auditado por medição automática (texto < 12 px, botão pequeno, nativo, vermelho puro, raio), sem leitura linha a linha.

**`src/components/ui/`**

| Componente | Usos | Auditado | Nota |
|---|---|---|---|
| BackButton.tsx | 1 | Lido | 28 px no celular; texto 10 px |
| BottomSheet.tsx | 2 | Lido | Usado só por versões sem tela própria |
| ConfirmDialog.tsx | 1 | Lido | Inglês; fecha antes do fim |
| EmptyState.tsx | 0 | Lido | Padrão escolhido, 0 usos; simplificar |
| EventTimeline.tsx | 0 | Lido | Sem uso; apagar |
| LoadingSpinner.tsx | 0 | Lido | Sem uso; "Loading" |
| LoadingState.tsx | 2 | Lido | Faixa branca fixa; papel status aninhado |
| MobileInteractions.tsx | 1 | Lido | Reexporta PullToRefresh e Carousel |
| NavigationProgress.tsx | 1 | Lido | Progresso simulado; z-[60] |
| NotificationCenter.tsx | 0 | Lido | Sem uso |
| Notifications.tsx | 1 | Lido | Só reexportado |
| PageTransition.tsx | 1 | Lido | Desfoque e escala de 300 ms |
| PasswordStrength.tsx | 2 | Lido | Textos de 10 e 11 px; emoji |
| RouteAnnouncer.tsx | 1 | Lido | Mapa de rotas duplicado |
| SearchInput.tsx | 0 | Lido | Sem uso; anel duplo |
| accordion.tsx | 5 | Lido | Foco sem anel próprio |
| alert-dialog.tsx | 15 | Lido | Sem altura máxima; botão Cancelar com mt-2 |
| alert.tsx | 54 | Lido | Só neutro e vermelho; vermelho com 3,68:1 |
| avatar.tsx | 11 | Lido | Sem ressalva |
| badge.tsx | 258 | Lido | Hover e foco indevidos; pulso infinito |
| bottom-sheet/ActionSheet.tsx | 1 | Lido | Só via BottomSheet |
| bottom-sheet/FilterBottomSheet.tsx | 1 | Lido | Só via BottomSheet; faixa nativa |
| breadcrumb.tsx | 0 | Lido | Sem uso; manter fora do escopo |
| button.tsx | 309 | Lido | Falta 32 px e loading; força ícone de 16 px |
| calendar.tsx | 5 | Lido | Navegação 28 px; dias 36 px; texto 12,8 px |
| card.tsx | 251 | Lido | Respiro 24 e título 24 px |
| carousel.tsx | 0 | Lido | Sem uso |
| checkbox.tsx | 18 | Lido | Alvo 16 px |
| collapsible.tsx | 3 | Lido | Sem ressalva |
| command.tsx | 1 | Lido | Campo com 14 px no celular |
| dialog.tsx | 47 | Lido | Sem altura máxima; fechar 16 px em inglês |
| drawer.tsx | 0 | Lido | Sem uso; raio 10 px à mão |
| dropdown-menu.tsx | 17 | Lido | Item com cerca de 32 px; subir a 44 no celular |
| index.ts | 0 | Lido | Reexporta; 0 usos |
| input.tsx | 91 | Lido | Borda fraca; sem estado de erro |
| label.tsx | 86 | Lido | Sem ressalva |
| mobile/Carousel.tsx | 1 | Lido | Só via MobileInteractions |
| mobile/PullToRefresh.tsx | 1 | Lido | Só via MobileInteractions |
| mobile/useSwipe.ts | 1 | Lido | Lógica, sem visual |
| motion/motionVariants.ts | 0 | Lido | Sem uso |
| notifications/NotificationCenter.tsx | 1 | Lido | Só via NotificationCenter |
| pagination.tsx | 0 | Lido | Sem uso; textos em inglês |
| popover.tsx | 12 | Lido | Respiro 16 px, sem ressalva |
| progress.tsx | 18 | Lido | Altura 16 px, sobrescrita nos usos |
| radio-group.tsx | 4 | Lido | Alvo 16 px |
| scroll-area.tsx | 47 | Lido | Sem ressalva |
| segmented-control.tsx | 3 | Lido | 36 px ao lado de abas de 40 |
| select.tsx | 80 | Lido | focus: no lugar de focus-visible; 14 px no celular |
| separator.tsx | 22 | Lido | Sem ressalva |
| sheet.tsx | 8 | Lido | Fechar 16 px em inglês; 300 a 500 ms |
| sidebar.tsx | 0 | Lido | 737 linhas sem uso; 2 !important |
| skeleton.tsx | 122 | Lido | Base correta; raio rounded-xl no cartão |
| slider.tsx | 21 | Lido | Botão de 20 px; toque pequeno |
| sonner.tsx | 1 | Lido | Translúcido; descrição 12 px |
| switch.tsx | 40 | Lido | Desligado invisível; toque 24 px |
| table.tsx | 24 | Lido | Linha alta; cabeçalho solto |
| tabs.tsx | 25 | Lido | Não rola no celular |
| textarea.tsx | 9 | Lido | 14 px no celular |
| toast.tsx | 2 | Lido | Fechar só aparece no hover; sair |
| toaster.tsx | 1 | Lido | Sai junto com toast |
| toggle-group.tsx | 3 | Lido | Sem ressalva |
| toggle.tsx | 1 | Lido | Sem ressalva |
| tooltip.tsx | 30 | Lido | Sem Portal nem largura máxima |
| use-toast.ts | 1 | Lido | Sai na unificação |

**Raiz de `src/components/`**

| Componente | Usos | Auditado | Nota |
|---|---|---|---|
| ALPRDashboard.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| AlertCard.tsx | 2 | Lido | Texto 10 e 11 px; sombra inline; foco presente |
| AlertFilters.tsx | 2 | Lido | 1 botão nativo; limpar com 28 px |
| AlertTrendsChart.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| AlertsByCameraChart.tsx | 1 | Varrido | 1 vermelho(s) puro(s) |
| AnalysisHistoryPanel.tsx | 1 | Lido | 36 px no cabeçalho; textos 10 e 11 px |
| AnalysisResultsOverlay.tsx | 1 | Varrido | 16 texto(s) < 12 px; 1 button nativo(s); 4 vermelho(s) puro(s) |
| ArmDisarmControl.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| AutomationRulesManager.tsx | 1 | Lido | Vazio enquanto carrega; exclusão com Dialog comum sem citar a regra |
| BottomNavigation.tsx | 1 | Lido | 9 e 10 px; X sem nome |
| Breadcrumbs.tsx | 1 | Lido | 31 rotas; alvo 18 px; colide no celular |
| CameraCard.tsx | 0 | Lido | Sem uso; apagar |
| CameraLayoutControls.tsx | 2 | Varrido | Nenhuma ocorrência nas medidas |
| CameraMap.tsx | 1 | Varrido | 2 texto(s) < 12 px |
| CameraMapSkeleton.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| CameraModal.tsx | 1 | Lido | Janela caseira; X sem nome |
| ClipRecorderControls.tsx | 3 | Varrido | Nenhuma ocorrência nas medidas |
| ConfirmDialog.tsx | 2 | Lido | Fundir em ui/ |
| DigitalZoomOverlay.tsx | 1 | Varrido | 3 botão(ões) < 32 px |
| DynamicTitleManager.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| EmptyState.tsx | 5 | Lido | Fundir em ui/ |
| ErrorBoundary.tsx | 1 | Varrido | 2 vermelho(s) puro(s) |
| EventTimeline.tsx | 1 | Lido | Evento sem teclado |
| ExportMenu.tsx | 6 | Varrido | Nenhuma ocorrência nas medidas |
| FaceRecognitionOverlay.tsx | 6 | Varrido | 2 texto(s) < 12 px |
| FeedbackWidget.tsx | 1 | Lido | Janela sem Esc; emojis |
| GlobalSearch.tsx | 1 | Lido | Sem carregando nem erro |
| Header.tsx | 1 | Lido | 3 tamanhos de ícone; 11 px |
| HeatmapVisualization.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| HighlightText.tsx | 2 | Varrido | Nenhuma ocorrência nas medidas |
| IdleRoutePrefetcher.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| InstallBanner.tsx | 1 | Lido | z-50 no rodapé; cobre a barra inferior no celular |
| LazyCameraMap.tsx | 2 | Varrido | Nenhuma ocorrência nas medidas |
| LicensePlateRecognition.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| LiveFaceRecognition.tsx | 1 | Varrido | 1 texto(s) < 12 px |
| LiveRegion.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| LoadingSpinner.tsx | 2 | Lido | Estilo inline; vira Spinner |
| MultiCameraRecognition.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| NotificationBell.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| NotificationConfig.tsx | 1 | Lido | Só os tipos são usados |
| NotificationsPanel.tsx | 1 | Lido | Lixeira 28 px sem confirmar |
| OAuthButtons.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| OfflineIndicator.tsx | 1 | Lido | Textos de 10 px |
| OnboardingTour.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| PWAMigrationBanner.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| PageMeta.tsx | 69 | Varrido | Nenhuma ocorrência nas medidas |
| PageSkeletons.tsx | 1 | Lido | Usado por ProtectedRoute, sem ressalva |
| PaginationControls.tsx | 4 | Lido | Não quebra linha; 28 e 32 px |
| PanicButton.tsx | 1 | Lido | Pulso infinito; ícone encolhido; fecha antes |
| ProtectedRoute.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| RecognitionAnalytics.tsx | 1 | Lido | Erro de busca vira vazio |
| ReportsPanel.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| RouteErrorBoundary.tsx | 1 | Varrido | 2 vermelho(s) puro(s) |
| RuleActionLogPanel.tsx | 1 | Varrido | 2 vermelho(s) puro(s) |
| RuleExecutionHistory.tsx | 1 | Varrido | 4 vermelho(s) puro(s) |
| RuleTemplateSelector.tsx | 1 | Varrido | 2 vermelho(s) puro(s) |
| SearchInput.tsx | 3 | Lido | Disputa Ctrl+K; histórico sem teclado |
| SessionIdleGuard.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| SessionIdleWarningDialog.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| ShortcutsHelpDialog.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| Sidebar.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| StatCard.tsx | 0 | Lido | Sem uso; apagar |
| StatsCard.tsx | 2 | Lido | Raio, 10 e 11 px; reage sem clique |
| StatusBadge.tsx | 0 | Lido | Sem uso; apagar |
| StatusIndicator.tsx | 2 | Lido | 9 e 10 px; vermelho puro |
| StreamConfigPanel.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| StreamPlayer.tsx | 1 | Varrido | 1 vermelho(s) puro(s) |
| SwipeableView.tsx | 1 | Lido | Bolinhas de 44 px no celular |
| SystemStatusBar.tsx | 1 | Lido | 52 px sempre; botão 20 px |
| TableSkeleton.tsx | 0 | Lido | Sem uso; apagar |
| TelegramConfigPanel.tsx | 1 | Varrido | 1 vermelho(s) puro(s) |
| TimeAgo.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| Tooltip.tsx | 0 | Lido | Sem uso; apagar |
| TraceIdManager.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| UserAvatar.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| VideoStreamPlayer.tsx | 8 | Varrido | 1 vermelho(s) puro(s); 1 raio(s) xl+ |
| WebcamCapture.tsx | 1 | Varrido | 1 vermelho(s) puro(s) |
| ZoneEditor.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |
| ZoneOverlay.tsx | 3 | Varrido | 3 texto(s) < 12 px; 3 vermelho(s) puro(s) |
| withRouteErrorBoundary.tsx | 1 | Varrido | Nenhuma ocorrência nas medidas |

### Componentes por assunto

Pastas de `src/components/` usadas pelas telas. Todas passaram pela varredura automática (tamanho, cor, espaço, controle, estado); "citados" é em quantos arquivos algum achado aponta linha.

| Pasta | Arquivos | Citados em achados | Auditado |
|---|---|---|---|
| admin | 63 | 34 | sim |
| alarms | 8 | 7 | sim |
| alerts | 4 | 4 | sim |
| alerts-timeline | 1 | 1 | sim |
| alpr | 3 | 3 | sim |
| analysis | 1 | 1 | sim |
| analysis-history | 1 | 1 | sim |
| analytics | 5 | 4 | sim |
| api-keys | 1 | 1 | sim |
| automation | 2 | 2 | sim |
| behavior | 2 | 2 | sim |
| cameras | 19 | 13 | sim |
| clip-recorder | 2 | 0 | sim |
| clips | 1 | 0 | sim |
| collab | 5 | 4 | sim |
| common | 8 | 5 | sim |
| coverage | 2 | 1 | sim |
| dashboard | 11 | 5 | sim |
| debug | 2 | 2 | sim |
| dev | 3 | 1 | sim |
| devices | 1 | 0 | sim |
| emap | 10 | 7 | sim |
| events | 1 | 1 | sim |
| evidence | 4 | 3 | sim |
| face-recognition | 1 | 0 | sim |
| faces | 6 | 2 | sim |
| favorite-views | 3 | 3 | sim |
| heatmap | 3 | 3 | sim |
| journey | 2 | 2 | sim |
| layout | 2 | 2 | sim |
| license-plate | 5 | 4 | sim |
| live-face | 1 | 1 | sim |
| local-agents | 3 | 2 | sim |
| maintenance | 12 | 5 | sim |
| monitor-groups | 2 | 1 | sim |
| motion | 1 | 1 | sim |
| notification-settings | 4 | 2 | sim |
| nvr-downloads | 2 | 1 | sim |
| panic-events | 3 | 3 | sim |
| people | 5 | 5 | sim |
| permissions | 2 | 1 | sim |
| person-card | 1 | 1 | sim |
| playback | 1 | 1 | sim |
| ppe | 6 | 3 | sim |
| provenance | 1 | 0 | sim |
| ptz | 16 | 14 | sim |
| recognition | 3 | 3 | sim |
| recognition-logs | 2 | 2 | sim |
| recordings | 5 | 4 | sim |
| reports | 5 | 4 | sim |
| scanner | 4 | 1 | sim |
| schedules | 1 | 1 | sim |
| search | 1 | 1 | sim |
| security | 10 | 7 | sim |
| settings | 10 | 8 | sim |
| sidebar | 13 | 12 | sim |
| skeleton | 1 | 0 | sim |
| skeletons | 12 | 0 | sim |
| stream | 3 | 0 | sim |
| switch | 1 | 0 | sim |
| tabs | 1 | 0 | sim |
| telegram | 1 | 0 | sim |
| testMode | 4 | 3 | sim |
| textarea | 1 | 0 | sim |
| thumbnail | 1 | 0 | sim |
| timeago | 1 | 0 | sim |
| tooltip | 1 | 1 | sim |
| video-player | 4 | 2 | sim |
| vision | 4 | 2 | sim |
| widgets | 18 | 11 | sim |
| zone-editor | 3 | 1 | sim |
| zones | 3 | 3 | sim |

Páginas: 87 arquivos em `src/pages/`, com 86 citados.

---

## 8. Fora de escopo

Defeitos de regra, dado ou servidor encontrados no caminho. Não viraram etapa; ficam aqui para decisão.

| O que acontece | Onde |
|---|---|
| Observação do reconhecimento é gravada mesmo quando a pessoa cancela a janela | `src/components/admin/CronWatchdogEscalationCard.tsx:250` |
| Limpar notificações apaga registros da tabela de alertas, não só os avisos | `src/hooks/useNotifications.ts:180` |
| Marcar alerta lido ainda oferece "Marcar como não lido", mas a ação chama markAsRead | `src/components/alerts/AlertItem.tsx:154` |
| Cor do navegador no celular usa valor inválido em meta tag (hsl(var(--background)) não é resolvido) | `src/components/PageMeta.tsx:57` |
| Métricas de Operações escondem erro de permissão devolvendo dados vazios; a parte visual está nos achados, a regra de acesso é do banco | `src/pages/OperationsPage.tsx:120` |
| Variação de Produtividade é inventada por fórmula, não medida | `src/pages/DashboardV2.tsx:541` |
| Resolução, quadros e protocolo da janela da câmera são fixos no código | `src/components/CameraModal.tsx:200` |
| Nome da câmera no download é achado só pelo número do canal, ignorando o NVR | `src/pages/NvrDownloadsPage.tsx:200` |
| Nova tentativa de download tem o mesmo erro de canal sem NVR | `src/pages/NvrDownloadsPage.tsx:313` |
| Credencial do NVR pode ser pedida duas vezes seguidas | `src/pages/NvrDownloadsPage.tsx:309` |
| Agendamento de meia-noite reabre como 08:00 na edição | `src/components/schedules/ScheduleForm.tsx:71` |
| Regra de saúde só acusa problema depois de 6 verificações | `src/hooks/useStreamHealth.ts:89` |
| "Reiniciar" apenas registra o pedido; não há prova na tela de que reiniciou | `src/hooks/useStreamHealth.ts:94` |
| Editor de máscara nunca recebe a imagem da câmera | `src/pages/MotionMasksPage.tsx:127` |
| Marcar como não lido grava sempre como lido | `src/hooks/useAlerts.ts:62` |
| WhatsApp marcado como enviado 800 ms após abrir, sem confirmação | `src/pages/IncidentNotificationsPage.tsx:209` |
| Modelos de regra usam a ação "record", que o motor recusa | `src/data/ruleTemplates.ts:40` |
| Situação da zona de EPI é sempre "Ativo", sem ler o banco | `src/components/ppe/PPEZonesTab.tsx:192` |
| useInView não observa elemento que aparece depois da montagem (vale para qualquer uso futuro) | `src/hooks/usePerformance.ts:33` |
| Indicador de meta usa valor fixo 0 e gera nota e "Alertas Críticos" sem medição | `src/pages/goals-alerts/goalsTypes.ts:107` |
| "Todas as Câmeras" analisa só a primeira câmera da lista | `src/pages/BehaviorDetectionPage.tsx:86` |
| Bloco de câmeras chamado "Top 5" pega as 5 primeiras, sem ordenar por alertas | `src/pages/AnalyticsPage.tsx:349` |
| Relatório em PDF ignora erro do banco: gera documento com 0 alertas e diz "sucesso" | `src/components/ReportsPanel.tsx:98` |
| Mudar a régua de semelhança depois de enviar a foto não refaz a comparação | `src/components/faces/ReferenceFaceMatchCard.tsx:139` |
| Zona só é "produtiva" se o nome contiver "produção" ou "escritório" | `src/components/journey/useJourneyData.ts:204` |
| Histórico de relatórios gerados some ao sair da tela | `src/components/ReportsPanel.tsx:23` |
| Aba Sistema mostra números inventados e fixos no código: 45% de 100 GB, 128 MB e 7d 4h 32m | `src/components/settings/useSettingsData.ts:140` |
| Preferências gerais e de análise são gravadas só neste navegador, embora o aviso diga que foram salvas | `src/components/settings/useSettingsData.ts:204` |
| Remover a foto no formulário apaga o arquivo antes de clicar em Salvar; cancelar não desfaz | `src/components/people/PersonFormDialog.tsx:236` |
| Código do robô do Telegram guardado em texto puro no navegador | `src/components/telegram/useTelegramConfig.ts:83` |
| Não dá para desligar o Telegram em outro computador sem redigitar o código: o servidor recusa código vazio | `supabase/functions/telegram-config/index.ts:81` |
| A tela de entrada promete "Protegido com criptografia de ponta a ponta"; confirmar se é verdade ou trocar a frase | `src/pages/Auth.tsx:335` e `src/pages/help/helpData.ts:71` |
| O pedido de pânico espera até 5 s pela localização antes de gravar | `src/hooks/usePanicButton.ts:50` |
| O plano escolhido (?plan=pro) é ignorado no cadastro | `src/pages/PricingPage.tsx:55` |
| O relatório de cobertura não é gerado nem publicado no site | `src/pages/CoveragePage.tsx:22` |
| Preferências de notificação por pessoa não têm onde ser gravadas | `src/pages/ProfilePage.tsx:35` |
| public/_headers não libera unpkg.com, usado pela documentação da API; vercel.json libera | `public/_headers:11` |

**Código sem uso na tela**, que pode sair em limpeza própria: versões repetidas de vazio, busca, selo, balão e cartão listadas em [3.3](#33-componentes-e-estados), mais `src/components/ui/sidebar.tsx`, `src/components/ui/BottomSheet.tsx`, `src/components/cameras/EnhancedCameraGrid.tsx`, `src/components/dashboard/StreamCameraCard.tsx` e `src/components/widgets/EnhancedWidgetCatalog.tsx`.

---

## 9. Não verificado

O que não foi possível ver ou provar nesta rodada. Nas etapas, isso aparece como **NÃO VERIFICADO VISUALMENTE**.

- **Dados reais de produção.** As telas foram abertas com o código que está no ar e um servidor simulado, porque não havia credencial de teste. O conteúdo é fictício; tamanhos, cores e quebras são reais.
- **Vídeo ao vivo de verdade.** O simulador não tem sinal de câmera: cores e textos sobre o vídeo foram conferidos no código e pelo cálculo de contraste.
- **Telas que precisam de interação para aparecer:** editor de zona aberto, janela de resolver pânico, sessão de teste ativa, painel PTZ, definição de metas, resultado da busca de faces, detalhe do registro de reconhecimento, código em duas etapas do login, janela "Recuperar senha", editar colaborador, compartilhar evidência. Avaliadas pelo código.
- **Prova compartilhada com link válido** e **documentação da API carregada**: só a versão com erro ou carregando foi vista.
- **Operações:** o desenho foi visto, mas vários cartões aparecem em erro por falta de dado no simulador. Altura e densidade podem variar.
- **Detalhe do NVR:** a quebra foi comprovada na versão publicada; o desenho da tela foi visto com a quebra contornada só na cópia de medição.
- **Temas SOC, Midnight, Alto Contraste e Industrial:** vistos em 8 telas principais; o contraste foi calculado para todos os pares. O tema claro foi visto nas 78.
- **Contraste automático em 1920 px:** medido só em 375 e 1366.
- **iPhone real:** o zoom ao tocar em campo foi deduzido do tamanho da letra.
- **Leitor de tela real:** não usado; os nomes e papéis foram conferidos pela ferramenta automática e pelo código.
- **`/cls-report` e `/dev/loading-states`:** só existem no ambiente de desenvolvimento; no ar caem na página 404.
- **Contagens por busca no código** (botões sem nome, filtros sem rótulo, textos sem acento, ícones com espaço em dobro) são piso: componente que recebe o ícone por parâmetro pode ter escapado.

---

## 10. Como foi medido

- O código do commit `c6034bc` foi compilado e aberto num navegador automatizado, com todas as consultas ao banco respondidas por dados simulados. Nada foi gravado nem lido no banco de produção.
- Cada tela foi aberta em 375×812, 1366×768 e 1920×1080 com dados normais; em 375, 1366 e 1920 com conteúdo extremo (nome de 80 caracteres, número de 9 dígitos, centenas de itens); em 1366 vazia, com 1 item e com o servidor em erro; e em 1366 no tema claro.
- Em cada uma foram medidos: tamanho de cada texto, altura de botões e campos, sobra na largura, corte, área morta, linhas de tabela visíveis, tamanho de ícones, alvos de toque e campos sem rótulo. A ferramenta axe-core rodou em 375 e 1366.
- Oito comportamentos foram testados no navegador: atalhos de teclado, busca dupla no Ctrl+K, rolagem ao trocar de tela, Esc na janela da câmera, título da aba, item ativo do menu, tamanho do botão de pânico e a correção do corte do menu.
- O contraste foi calculado pela fórmula da WCAG para cada par de cor nos 6 temas.
- Cada `arquivo:linha` citado foi conferido por script: o arquivo existe e a linha não está vazia. Depois, revisores independentes tentaram derrubar cada uma das 150 etapas contra o código.
- O Vercel foi usado para confirmar qual versão está no ar e que a quebra do NVR está nela.

---

## Anexo: todos os achados

451 achados com evidência. "Destino" diz a etapa que resolve ou "backlog". Letra da referência: T texto, C cor e forma, K componentes e estados, A acessibilidade e textos, M monitoramento, S segurança, I inteligência, G gestão, P entrada e administração, X transversal.

| Ref. | Achado | Medida | Evidência | Destino |
|---|---|---|---|---|
| T01 | Criar os oito papéis de texto e registrá-los no cn() | 4 papéis definidos; 0 usos de text-stat, text-stat-label e text-section-title; 2 usos de text-page-title | src/index.css:610, src/index.css:615, src/index.css:623 +4 | E035 |
| T02 | Fonte carregada por @import bloqueia a primeira pintura | 1 @import, 2 famílias | src/index.css:1 | E036 |
| T03 | Nove títulos de página com 30 px | 9 h1 | src/pages/WeeklyReportPage.tsx:318, src/pages/NvrsPage.tsx:52, src/pages/NvrDetailPage.tsx:699 +6 | E048 |
| T04 | Títulos de página com 20 px | 4 h1 em 3 arquivos | src/pages/FaceRecognitionPage.tsx:135, src/pages/StreamSettingsPage.tsx:160, src/pages/DashboardV2.tsx:188 +1 | E048 |
| T05 | CardTitle sem tamanho nasce com 24 px | 115 de 305 <CardTitle em 80 arquivos (114 visíveis, 1 só para leitor de tela) | src/components/ui/card.tsx:27, src/pages/StreamSettingsPage.tsx:176, src/pages/StreamAlertThresholdsPage.tsx:140 +5 | E058 |
| T06 | Badge não tem tamanho pequeno e é encolhido à mão | 115 usos em 46 arquivos | src/components/ui/badge.tsx:7, src/components/journey/JourneyTable.tsx:17, src/components/journey/JourneyTable.tsx:23 +3 | E060 |
| T07 | Cartão de indicador do Dashboard e de Analytics com cinco tamanhos de texto | 2 componentes, 8 linhas | src/components/StatsCard.tsx:222, src/components/StatsCard.tsx:239, src/components/StatsCard.tsx:246 +5 | E069 |
| T08 | Menu lateral com selos e atalhos de 9 a 11 px | 8 usos em 6 arquivo(s) | src/components/sidebar/components/CategoryStatusIndicator.tsx:67, src/components/sidebar/components/nav/NavItemLink.tsx:102, src/components/sidebar/components/nav/NavItemCollapsed.tsx:101 +5 | E074 |
| T09 | Cartões e linhas de alerta com 10 e 11 px | 9 usos em 3 arquivo(s) | src/components/AlertCard.tsx:196, src/components/alerts/AlertItem.tsx:116, src/components/alerts/AlertSeveritySummary.tsx:100 +5 | E075 |
| T10 | Cartões de câmera com 9 a 11 px | 13 usos em 6 arquivo(s) | src/components/dashboard/CameraStreamCard.tsx:100, src/components/dashboard/StreamCameraCard.tsx:118, src/components/cameras/CameraCard.tsx:75 +5 | E076 |
| T11 | Textos desenhados sobre o vídeo com 9 e 10 px | 24 usos em 6 arquivo(s) | src/components/AnalysisResultsOverlay.tsx:84, src/components/ZoneOverlay.tsx:42, src/components/FaceRecognitionOverlay.tsx:107 +5 | E051 |
| T12 | Cadastro de câmera com ajuda de 10 e 11 px | 15 usos em 1 arquivo(s) | src/components/cameras/AddCameraDialog.tsx:1147, src/components/cameras/AddCameraDialog.tsx:1159, src/components/cameras/AddCameraDialog.tsx:1177 +5 | E051 |
| T13 | Downloads de gravação com 10 e 11 px | 9 usos em 3 arquivo(s) | src/components/nvr-downloads/NvrDownloadJobRow.tsx:180, src/pages/NvrDownloadsPage.tsx:465, src/pages/NvrDownloadHistoryPage.tsx:436 +5 | E052 |
| T14 | Blocos do Dashboard com 8 a 10 px | 14 usos em 9 arquivo(s) | src/components/widgets/CamerasGridWidget.tsx:62, src/components/widgets/SystemHealthWidget.tsx:97, src/components/widgets/AlertsListWidget.tsx:64 +5 | E052 |
| T15 | Dez faixas de indicador feitas à mão, cada uma com seu rótulo | 10 componentes | src/components/alerts/AlertStatsCards.tsx:98, src/components/security/SecurityStatsCards.tsx:64, src/components/heatmap/HeatmapStatsCards.tsx:57 +7 | E069 |
| T16 | Metas por colaborador com 9 e 10 px | 8 usos em 3 arquivo(s) | src/pages/GoalsAlertsPage.tsx:199, src/pages/goals-alerts/CollaboratorKPICard.tsx:24, src/pages/goals-alerts/GoalsSettingsPanel.tsx:71 +5 | E052 |
| T17 | Barra inferior do celular com 9 e 10 px | 3 usos em 1 arquivo(s) | src/components/BottomNavigation.tsx:118, src/components/BottomNavigation.tsx:177, src/components/BottomNavigation.tsx:204 | E071 |
| T18 | Números em destaque com negrito artificial | JetBrains 400;500 carregada; 600 e 700 usados | src/index.css:1, src/components/StatsCard.tsx:238, src/components/analytics/KPICard.tsx:85 +3 | E036 |
| T19 | Títulos de página em peso 600 | 9 h1 (8 em telas do menu, 1 só de desenvolvimento) | src/pages/NightSuspiciousEventsPage.tsx:172, src/pages/SyncPlaybackPage.tsx:134, src/pages/NvrDownloadsPage.tsx:359 +6 | E048 |
| T20 | Demais títulos de página com a classe escrita à mão | 53 h1 | src/pages/AcessoNegado.tsx:50, src/pages/AlarmSchemesPage.tsx:113, src/pages/AlertsPage.tsx:255 +9 | E047 |
| T21 | Dois títulos principais em Placas | 2 h1 na mesma tela | src/components/ALPRDashboard.tsx:148, src/pages/LicensePlatePage.tsx:61 | E133 |
| T22 | Tirar os tamanhos avulsos dos CardTitle | 182 usos: 122 text-base, 40 text-sm, 19 text-lg, 1 text-xs | src/pages/BandwidthMonitorPage.tsx:84, src/pages/BandwidthMonitorPage.tsx:96, src/pages/BandwidthMonitorPage.tsx:106 +3 | E058 |
| T23 | Entrelinha 1 em títulos que podem quebrar linha | 5 componentes | src/components/ui/card.tsx:27, src/components/ui/dialog.tsx:74, src/components/ui/drawer.tsx:71 +2 | backlog |
| T24 | Selos do cabeçalho com 10 e 11 px | 6 usos em 5 arquivo(s) | src/components/Header.tsx:56, src/components/admin/CspAnomalyBadge.tsx:67, src/components/admin/CronStaleBadge.tsx:33 +3 | E072 |
| T25 | Contadores sobre ícones com 9 e 10 px | 8 usos em 3 arquivo(s) | src/components/ui/Notifications.tsx:145, src/components/OfflineIndicator.tsx:75, src/components/StatusIndicator.tsx:52 +5 | E052 |
| T26 | Cartão de zona com rótulos de 10 px | 7 usos em 1 arquivo(s) | src/components/zones/ZoneCard.tsx:139, src/components/zones/ZoneCard.tsx:143, src/components/zones/ZoneCard.tsx:147 +4 | E052 |
| T27 | Título "Regras de Automação" repetido com o mesmo tamanho | 1 título e 1 descrição repetidos | src/components/AutomationRulesManager.tsx:153, src/components/AutomationRulesManager.tsx:155, src/pages/AutomationRulesPage.tsx:27 | backlog |
| T28 | Subtítulos de seção com 20 px em negrito | 4 h2 | src/components/TelegramConfigPanel.tsx:44, src/components/heatmap/HeatmapHeader.tsx:47, src/components/LicensePlateRecognition.tsx:101 +1 | backlog |
| T29 | Indicadores montados dentro das páginas com 24 ou 30 px | 10 páginas | src/pages/GoalsAlertsPage.tsx:198, src/pages/GoalsAlertsPage.tsx:209, src/pages/CollaboratorFlowMapPage.tsx:136 +11 | backlog |
| T30 | Números de 30 px sem algarismos alinhados | 13 valores em 8 arquivos | src/pages/WeeklyReportPage.tsx:530, src/pages/EventAlertsDashboardPage.tsx:268, src/pages/OutOfAreaEventsPage.tsx:214 +10 | backlog |
| T31 | Valor de indicador marcado como título de cartão | 6 com text-3xl + os indicadores de /test-mode | src/pages/NvrDetailPage.tsx:746, src/pages/NvrDetailPage.tsx:754, src/pages/NvrDetailPage.tsx:760 +3 | E049 |
| T32 | Rótulos de indicador em sete estilos | 10 linhas em caixa alta em 8 arquivos | src/components/StatsCard.tsx:222, src/components/analytics/KPICard.tsx:75, src/components/alerts/AlertStatsCards.tsx:93 +7 | E069 |
| T33 | Diagnóstico de conexão da câmera com 9 a 11 px | 27 usos em 7 arquivo(s) | src/components/cameras/RtspVariantBenchmarkCard.tsx:77, src/components/cameras/CameraTestHistoryCard.tsx:167, src/components/cameras/FirmwareAutodetectCard.tsx:108 +5 | E051 |
| T34 | Calibração e assistente PTZ com 10 e 11 px | 37 usos em 5 arquivo(s) | src/components/ptz/PtzCalibrationPanel.tsx:1027, src/components/ptz/PtzSetupWizard.tsx:422, src/components/ptz/PtzCalibratedPresetsPanel.tsx:240 +5 | E051 |
| T35 | Conferência de limites PTZ com 9 e 10 px | 31 usos em 3 arquivo(s) | src/components/ptz/PtzMultiAxisPreflightDialog.tsx:617, src/components/ptz/PtzLimitPreflightDialog.tsx:402, src/components/ptz/PtzPreflightHistory.tsx:47 +5 | E051 |
| T36 | Estado e controle PTZ ao vivo com 9 a 11 px | 18 usos em 5 arquivo(s) | src/components/ptz/PtzLiveStatusPanel.tsx:134, src/components/ptz/PtzControlPanel.tsx:145, src/components/ptz/QuickPtzBar.tsx:267 +5 | E051 |
| T37 | Avaliação de detecções com 10 e 11 px | 9 usos em 3 arquivo(s) | src/pages/EvaluationPage.tsx:333, src/pages/evaluation/KpiCard.tsx:27, src/pages/evaluation/ThresholdCard.tsx:73 +5 | E052 |
| T38 | Fluxo e jornada de colaboradores com 9 a 11 px | 22 usos em 4 arquivo(s) | src/pages/CollaboratorFlowMapPage.tsx:137, src/pages/JourneyReportsPage.tsx:135, src/components/journey/JourneyTable.tsx:17 +5 | E052 |
| T39 | Comportamento e reconhecimento facial com 10 px | 16 usos em 3 arquivo(s) | src/pages/BehaviorDetectionPage.tsx:110, src/components/behavior/BehaviorResultCard.tsx:38, src/pages/FaceRecognitionPage.tsx:227 +5 | E052 |
| T40 | Linha do tempo, gravações e planta com 9 a 11 px | 14 usos em 9 arquivo(s) | src/pages/AlertsTimelinePage.tsx:270, src/components/recordings/RecordingsTimeline.tsx:135, src/pages/EventAlertsDashboardPage.tsx:394 +5 | E052 |
| T41 | Gráficos feitos em HTML com 9 e 10 px | 4 usos em 4 arquivo(s) | src/components/analytics/SimpleBarChart.tsx:37, src/components/analytics/HourlyHeatmap.tsx:17, src/components/analytics/AnalyticsComparison.tsx:101 +1 | E052 |
| T42 | Eixos e legendas de gráfico com 9, 10 e 11 px | 32 de 42 usos de fontSize (22 de 11 px, 8 de 10, 2 de 9) | src/pages/GoalsAlertsPage.tsx:316, src/pages/GoalsAlertsPage.tsx:312, src/pages/GoalsAlertsPage.tsx:292 +12 | E052 |
| T43 | Fonte de código em colunas de número e hora | 8 arquivos com pelo menos 10 colunas | src/components/journey/JourneyTable.tsx:100, src/components/journey/JourneyTable.tsx:101, src/pages/ProductivityDashboardPage.tsx:508 +7 | backlog |
| T44 | Força da senha e aviso de erro de seção com 10 e 11 px | 4 usos em 2 arquivo(s) | src/components/ui/PasswordStrength.tsx:70, src/components/layout/SectionErrorBoundary.tsx:95, src/components/ui/PasswordStrength.tsx:80 +1 | E053 |
| T45 | Nome da tela aparece três vezes no topo | 30 rotas com nome cadastrado (o Dashboard já é exceção) | src/components/Breadcrumbs.tsx:233, src/components/Breadcrumbs.tsx:234, src/components/Header.tsx:50 | backlog |
| T46 | Trava contra texto fora da escala | 0 verificações de tamanho de texto | package.json:32 | E148 |
| T47 | Pesos 300 e 800 da Inter baixados sem uso | 2 pesos de 6 | src/index.css:1 | E036 |
| T48 | Família de fonte definida em dois lugares | 3 redefinições, 1 texto fora da Inter | src/index.css:386, src/index.css:390, src/index.css:619 +2 | backlog |
| T49 | Teclas de atalho com 10 px | 10 usos em 5 arquivo(s) | src/components/SearchInput.tsx:144, src/components/ui/SearchInput.tsx:184, src/components/GlobalSearch.tsx:309 +5 | E053 |
| T50 | Histórico de análises com 10 e 11 px | 8 usos em 2 arquivo(s) | src/components/AnalysisHistoryPanel.tsx:92, src/components/analysis-history/AnalysisHistoryFilters.tsx:46, src/components/AnalysisHistoryPanel.tsx:99 +5 | E053 |
| T51 | Cartões de administração com 10 e 11 px | 30 usos em 14 arquivo(s) | src/components/admin/CronWatchdogEscalationCard.tsx:168, src/components/admin/LegalHoldManagerCard.tsx:195, src/components/admin/StorageTierCostsCard.tsx:146 +5 | E053 |
| T52 | Cartões de visão, agente local e modo teste com 10 e 11 px | 17 usos em 6 arquivo(s) | src/components/vision/VisionMetricsAuditCard.tsx:97, src/components/vision/VisionPipelineFleetCard.tsx:86, src/components/local-agents/RelayReliabilityCard.tsx:54 +5 | E053 |
| T53 | Marca "VISÃO" vira título principal durante o carregamento | 1 | src/components/LoadingSpinner.tsx:68, src/components/LoadingSpinner.tsx:69 | backlog |
| T54 | Cabeçalhos de tabela e rótulos em caixa alta | 12 linhas em 8 arquivos | src/pages/NvrDownloadHistoryPage.tsx:413, src/pages/NvrDownloadsPage.tsx:491, src/pages/CspReportsDashboardPage.tsx:237 +9 | backlog |
| T55 | Ferramentas internas com 9 a 11 px | 16 usos em 5 arquivo(s) | src/pages/CLSReportPage.tsx:90, src/components/dev/MobileMenuChecklist.tsx:201, src/components/debug/CLSBadge.tsx:72 +5 | E053 |
| C01 | Gráficos pintados de preto: tokens --chart-1 a --chart-4 não existem | 11 | src/pages/GoalsAlertsPage.tsx:106, src/pages/GoalsAlertsPage.tsx:109, src/pages/GoalsAlertsPage.tsx:324 +5 | E013 |
| C02 | Token --info inexistente deixa a severidade "Média" sem cor | 4 | src/pages/WeeklyReportPage.tsx:59, src/pages/IncidentNotificationsPage.tsx:68, src/components/widgets/ActivityFeedWidget.tsx:22 | E014 |
| C03 | Texto quase preto sobre âmbar translúcido (Modo Teste e watchdog PTZ) | 5 | src/components/testMode/TestModeBanner.tsx:24, src/components/testMode/TestModeBanner.tsx:29, src/pages/TestModePage.tsx:645 +2 | E015 |
| C04 | Resultado da IA sobre o vídeo: texto claro em pílula clara | 14 | src/components/AnalysisResultsOverlay.tsx:282, src/components/AnalysisResultsOverlay.tsx:313, src/components/AnalysisResultsOverlay.tsx:314 +3 | E010 |
| C05 | Erro do player e da webcam com texto da mesma cor do fundo | 4 | src/components/VideoStreamPlayer.tsx:401, src/components/VideoStreamPlayer.tsx:404, src/components/VideoStreamPlayer.tsx:405 +6 | E009 |
| C06 | Área de vídeo quase branca no tema escuro (bg-foreground no lugar de preto) | 11 | src/components/VideoStreamPlayer.tsx:326, src/components/StreamPlayer.tsx:203, src/components/cameras/CameraDetailView.tsx:84 +8 | E009 |
| C07 | Resumo de alertas renderizado duas vezes | 2 | src/pages/AlertsPage.tsx:283, src/pages/AlertsPage.tsx:289, src/pages/AlertsPage.tsx:300 +1 | E005 |
| C08 | Cabeçalho da página cobre a faixa "Sistema operando" | 3 | src/pages/HeatmapPage.tsx:19, src/pages/PPEPage.tsx:90, src/pages/StreamSettingsPage.tsx:145 | E033 |
| C09 | Texto vermelho abaixo do contraste mínimo | 376 | src/pages/NvrsPage.tsx:78, src/pages/NvrsPage.tsx:128, src/pages/NvrDetailPage.tsx:686 +6 | E039 |
| C10 | Vermelho sobre vermelho translúcido em selos e etiquetas | 106 | src/components/admin/CspAnomalyBadge.tsx:68, src/components/behavior/BehaviorResultCard.tsx:34, src/components/behavior/BehaviorResultCard.tsx:35 +4 | E040 |
| C11 | Texto branco sobre verde de sucesso | 6 | src/index.css:36, src/components/ui/button.tsx:20, src/components/WebcamCapture.tsx:101 +4 | E038 |
| C12 | Contorno de campos e botões invisível | 6 | src/index.css:40, src/index.css:112, src/index.css:175 +7 | E037 |
| C13 | Selo de estado do player com a mesma letra clara em 5 cores de fundo | 8 | src/components/video-player/VideoStatusBadge.tsx:10, src/components/video-player/VideoStatusBadge.tsx:11, src/components/video-player/VideoStatusBadge.tsx:13 +1 | E042 |
| C14 | Verde e âmbar ilegíveis como texto no tema claro | 400 | src/index.css:106, src/index.css:109, src/components/ui/badge.tsx:17 +1 | E041 |
| C15 | Mesma severidade com cores diferentes em cada tela | 11 | src/components/alerts/AlertTypes.ts:40, src/components/AlertCard.tsx:113, src/components/AlertCard.tsx:119 +9 | E044 |
| C16 | Texto secundário apagado com opacidade | 53 | src/components/cameras/CameraPlaceholder.tsx:86, src/components/scanner/detected-risks/RiskRow.tsx:27, src/components/scanner/detected-risks/RiskRow.tsx:42 +7 | E043 |
| C17 | Ícone longe do texto nos botões (espaço em dobro) | 354 | src/components/ui/button.tsx:8, src/components/VideoStreamPlayer.tsx:408, src/components/WebcamCapture.tsx:87 +3 | E061 |
| C18 | Cartão com 24 px de respiro por padrão e dezenas de exceções | 183 | src/components/ui/card.tsx:18, src/components/ui/card.tsx:44, src/components/ui/card.tsx:51 +2 | E059 |
| C19 | Cartão inteiro apagado para indicar lido ou inativo | 4 | src/components/alerts/AlertItem.tsx:71, src/components/alerts/AlertItem.tsx:188, src/components/zones/ZoneCard.tsx:44 +1 | E077 |
| C20 | Nome da câmera some sobre o vídeo no tema claro | 8 | src/components/VideoStreamPlayer.tsx:460, src/components/VideoStreamPlayer.tsx:461, src/components/cameras/CameraDetailView.tsx:89 +5 | E078 |
| C21 | 22 páginas somam um segundo respiro ao do layout | 22 | src/components/layout/MainLayout.tsx:10, src/components/layout/MainLayout.tsx:73, src/pages/NvrsPage.tsx:44 +21 | E050 |
| C22 | Contêiner dentro do contêiner: 32 px perdidos de cada lado | 17 | src/pages/RecordingsPage.tsx:361, src/pages/RecordingsPage.tsx:431, src/pages/LicensePlatePage.tsx:54 +13 | E050 |
| C23 | Prévia da mensagem do Telegram com título invisível | 1 | src/components/TelegramConfigPanel.tsx:188, src/components/TelegramConfigPanel.tsx:192, src/components/TelegramConfigPanel.tsx:195 +1 | backlog |
| C24 | Severidade alta e média ilegíveis no tema claro | 10 | src/index.css:122, src/index.css:123, src/components/alerts/AlertSeveritySummary.tsx:29 +5 | E041 |
| C25 | Texto "crítico" usa o tom de preenchimento em vez do tom de texto | 1 | src/components/scanner/detected-risks/types.ts:44, src/components/scanner/detected-risks/RiskRow.tsx:113 | E039 |
| C26 | Tema Azul Noturno: botão primário e texto secundário fracos | 2 | src/index.css:201, src/index.css:205 | E046 |
| C27 | Tema Industrial: texto secundário abaixo do mínimo | 1 | src/index.css:301 | E046 |
| C28 | Alto Contraste: botão destrutivo com letra branca em 3,64:1 | 1 | src/index.css:245, src/index.css:247 | E046 |
| C29 | Cor de destaque saturada apaga o texto ao passar o mouse | 5 | src/index.css:206, src/index.css:243, src/components/ui/dropdown-menu.tsx:28 +4 | backlog |
| C30 | Modo daltônico inútil no tema claro | 1 | src/index.css:271, src/index.css:273, src/index.css:275 +2 | backlog |
| C31 | Tema Industrial anula o modo daltônico | 4 | src/index.css:271, src/index.css:304, src/index.css:310 +2 | backlog |
| C32 | Séries "Crítico" e "Alto" quase iguais no gráfico de tendência | 4 | src/components/AlertTrendsChart.tsx:50, src/components/AlertTrendsChart.tsx:51, src/components/AlertTrendsChart.tsx:52 +1 | backlog |
| C33 | Paleta de gráficos diz espelhar os tokens, mas diverge | 6 | src/constants/chartColors.ts:5, src/constants/chartColors.ts:10, src/constants/chartColors.ts:11 +3 | backlog |
| C34 | Gráfico por câmera com duas barras do mesmo azul | 2 | src/components/AlertsByCameraChart.tsx:35, src/components/AlertsByCameraChart.tsx:36 | backlog |
| C35 | Pessoa, veículo e rosto com cores diferentes no vídeo e na foto exportada | 2 | src/constants/chartColors.ts:46, src/constants/chartColors.ts:47, src/lib/snapshotAnnotator.ts:33 +1 | backlog |
| C36 | Camadas (z-index) sem nome e em conflito | 26 | src/pages/StreamSettingsPage.tsx:151, src/components/Header.tsx:38, src/components/BottomNavigation.tsx:135 +5 | E045 |
| C37 | Espaçamentos em meio degrau | 314 | src/components/AnalysisResultsOverlay.tsx:119, src/components/AnalysisResultsOverlay.tsx:282, src/components/ui/card.tsx:18 +3 | E054 |
| C38 | Três raios de canto para o mesmo cartão | 208 | src/components/heatmap/HeatmapMatrixTab.tsx:72, src/components/AnalysisResultsOverlay.tsx:103, src/components/analytics/HourlyHeatmap.tsx:17 +7 | E055 |
| C39 | Transições de 300, 500 e 700 ms em toda parte | 123 | src/components/ui/sheet.tsx:33, src/pages/DashboardV2.tsx:573, src/components/alerts/AlertSeveritySummary.tsx:128 +5 | E056 |
| C40 | Ícones de 14 px e 10 px fora da escala | 182 | src/components/testMode/TestModeBanner.tsx:31, src/components/AnalysisResultsOverlay.tsx:319, src/components/widgets/AlertsListWidget.tsx:66 +5 | E057 |
| C41 | Ícone do título: 28 px, 24 px, em caixa ou ausente | 9 | src/pages/NvrsPage.tsx:53, src/pages/NvrDetailPage.tsx:700, src/pages/GoalsAlertsPage.tsx:145 +6 | backlog |
| C42 | Botão de fechar do toast com vermelho cru do Tailwind | 4 | src/components/ui/toast.tsx:77 | backlog |
| C43 | Ícone do título em caixa invisível e hover que não muda nada | 5 | src/pages/PeoplePage.tsx:67, src/pages/LicensePlatePage.tsx:57, src/pages/RecordingsPage.tsx:364 +2 | backlog |
| C44 | Tamanho de ícone sem efeito dentro do botão | 199 | src/components/ui/button.tsx:8, src/components/PanicButton.tsx:51, src/components/AlertFilters.tsx:99 +3 | backlog |
| C45 | Pílulas claras sobre o vídeo | 16 | src/components/DigitalZoomOverlay.tsx:24, src/components/VideoStreamPlayer.tsx:424, src/components/VideoStreamPlayer.tsx:466 +11 | backlog |
| C46 | Cartões que sobem e crescem ao passar o mouse | 21 | src/components/AlertCard.tsx:148, src/components/StatsCard.tsx:174, src/components/alerts/AlertItem.tsx:185 +7 | backlog |
| C47 | Matriz de calor sem escala ordenada | 6 | src/components/heatmap/HeatmapMatrixTab.tsx:18, src/components/heatmap/HeatmapMatrixTab.tsx:19, src/components/heatmap/HeatmapMatrixTab.tsx:20 +3 | backlog |
| C48 | Largura máxima da página sem critério | 7 | src/pages/GoalsAlertsPage.tsx:137, src/pages/BehaviorDetectionPage.tsx:44, src/pages/CollaboratorFlowMapPage.tsx:97 +4 | E050 |
| C49 | Listas entram em cascata a cada carregamento | 6 | src/pages/AlertsPage.tsx:463, src/components/StatsCard.tsx:179, src/components/EventTimeline.tsx:82 +3 | backlog |
| C50 | Elementos que pulsam sem parar | 9 | src/components/PanicButton.tsx:38, src/components/ui/badge.tsx:21, src/components/alarms/ArmedNowBadge.tsx:63 +3 | backlog |
| C51 | Ícone de estado vazio de 32 a 80 px e 3 opacidades | 8 | src/pages/NvrDetailPage.tsx:1269, src/pages/PeoplePage.tsx:182, src/pages/RecordingsPage.tsx:570 +5 | E127 |
| C52 | Menu lateral com texto a 60-65% de opacidade | 4 | src/components/sidebar/components/nav/NavItemLink.tsx:53, src/components/sidebar/components/nav/NavItemCollapsed.tsx:59, src/components/sidebar/components/SearchTrigger.tsx:26 +1 | E140 |
| C53 | Preferência "reduzir movimento" ignorada pelas animações em JavaScript | 25 | src/components/ui/PageTransition.tsx:52, src/index.css:816, src/pages/NotFound.tsx:47 +2 | backlog |
| C54 | Polegar da barra de rolagem quase invisível | 2 | src/index.css:394, src/index.css:403 | backlog |
| C55 | Azul padrão de zona e verde/vermelho de máscara fixos em 7 pontos | 8 | src/components/zones/ZoneCard.tsx:55, src/components/zones/ZoneViewDialog.tsx:68, src/components/zones/ZoneViewDialog.tsx:123 +4 | backlog |
| C56 | Azul primário com duas luminosidades | 5 | src/index.css:17, src/index.css:41, src/index.css:60 +2 | backlog |
| C57 | Sombras fora da escala | 22 | src/components/StatsCard.tsx:44, src/components/AlertCard.tsx:148, src/components/sidebar/components/nav/NavItemLink.tsx:59 +5 | backlog |
| C58 | Barra do navegador e prévias dos temas não batem com o tema aplicado | 6 | src/contexts/ThemeProvider.tsx:173, src/types/themes.ts:25, src/types/themes.ts:26 +3 | backlog |
| C59 | Emoji no lugar de ícone | 6 | src/types/themes.ts:23, src/types/themes.ts:34, src/types/themes.ts:45 +4 | backlog |
| C60 | Traço do ícone engrossa no menu do celular | 1 | src/components/BottomNavigation.tsx:166, src/components/BottomNavigation.tsx:169 | backlog |
| C61 | Tokens e classes de estilo sem uso | 22 | src/index.css:61, src/index.css:62, src/index.css:63 +6 | backlog |
| K01 | Remover os cartões de resumo repetidos em Alertas | 2 blocos duplicados (AlertStatsCards e AlertSeveritySummary, 2 usos cada) | src/pages/AlertsPage.tsx:283, src/pages/AlertsPage.tsx:289, src/pages/AlertsPage.tsx:300 +1 | E005 |
| K02 | Desfazer as bolinhas de página gigantes no celular | 1 componente presente em todas as rotas de deslize; visto em /alerts, /dashboard, /settings e /people a 375 px | src/components/SwipeableView.tsx:155, src/index.css:577 | E008 |
| K03 | Separar trilha e ícones do cabeçalho no celular | 1 componente, todas as telas com trilha a 375 px (vista em 7 telas) | src/components/Header.tsx:47, src/components/Header.tsx:49, src/components/Breadcrumbs.tsx:151 +1 | E007 |
| K04 | Parar de avisar "salvo" quando o banco recusou nas Configurações | 6 gravações sem conferência | src/components/settings/useSettingsData.ts:176, src/components/settings/useSettingsData.ts:191, src/components/settings/useSettingsData.ts:206 +4 | E118 |
| K05 | Mostrar falha ao criar, editar ou excluir zona | 3 gravações com sucesso falso | src/hooks/zone-detection/useZoneCRUD.ts:50, src/hooks/zone-detection/useZoneCRUD.ts:60, src/hooks/zone-detection/useZoneCRUD.ts:83 +3 | E117 |
| K06 | Mostrar falha ao ler, excluir ou limpar notificações | 4 gravações sem conferência em 1 arquivo | src/hooks/useNotifications.ts:136, src/hooks/useNotifications.ts:153, src/hooks/useNotifications.ts:161 +3 | E119 |
| K07 | Mostrar falha ao remover pessoa, destinatário e foto | 5 gravações; na varredura completa 41 de 176 escritas ignoram o resultado (o restante é telemetria ou gravação | src/components/security/SecurityListsPanel.tsx:89, src/components/security/SecurityListsPanel.tsx:91, src/pages/IncidentNotificationsPage.tsx:182 +5 | E119 |
| K08 | Trocar "Seu sistema está tranquilo!" por erro quando Alertas não carrega | 1 tela de uso diário | src/hooks/useAlerts.ts:33, src/pages/AlertsPage.tsx:84, src/pages/AlertsPage.tsx:483 +1 | E112 |
| K09 | Trocar o vazio por erro em Pânico | 1 hook, 2 consumidores (PanicEventsPage e PanicButton) | src/hooks/usePanicButton.ts:27, src/pages/PanicEventsPage.tsx:35, src/pages/PanicEventsPage.tsx:142 +1 | E112 |
| K10 | Pedir confirmação ao excluir alertas | 3 caminhos de exclusão | src/pages/AlertsPage.tsx:414, src/pages/AlertsPage.tsx:471, src/pages/AlertsPage.tsx:512 +1 | E120 |
| K11 | Dar altura máxima, rolagem e margem às janelas | 47 importadores de Dialog; max-h escrito à mão em 13 linhas, com 80, 85 e 90vh | src/components/ui/dialog.tsx:40, src/components/ui/dialog.tsx:62, src/components/ui/alert-dialog.tsx:38 | E066 |
| K12 | Deixar as abas rolarem no celular | 24 TabsList em uso, 5 com grid-cols-5 e só 1 com overflow-x-auto | src/components/ui/tabs.tsx:15, src/components/ui/tabs.tsx:30, src/pages/SettingsPage.tsx:81 +4 | E016 |
| K13 | Desligar pulso, reduzir e realinhar o botão de pânico | 2 botões flutuantes sobrepostos em todas as rotas autenticadas | src/components/PanicButton.tsx:38, src/components/PanicButton.tsx:51, src/components/ui/button.tsx:8 +1 | E070 |
| K14 | Mostrar "Enviando…" ao acionar o pânico | 1 componente crítico | src/components/PanicButton.tsx:23, src/components/PanicButton.tsx:24, src/components/PanicButton.tsx:85 +1 | E113 |
| K15 | Subir textos e toque da barra inferior | 1 componente em todas as telas no celular | src/components/BottomNavigation.tsx:87, src/components/BottomNavigation.tsx:160, src/components/BottomNavigation.tsx:177 +3 | E071 |
| K16 | Trocar o "tudo certo" por erro nos cartões de saúde do banco | 6 cartões | src/components/admin/PermissiveRlsCard.tsx:22, src/components/admin/PermissiveRlsCard.tsx:67, src/components/admin/InvalidIndexesCard.tsx:23 +9 | backlog |
| K17 | Parar de pedir "Cadastre sua primeira câmera" quando a busca falha | 1 hook; 5 telas em que a lista de câmeras é o conteúdo ou o filtro principal | src/hooks/useCameras.ts:142, src/pages/CamerasPage.tsx:423, src/pages/CamerasPage.tsx:152 +4 | E115 |
| K18 | Pedir confirmação ao excluir itens de configuração | 10 ações | src/pages/SchedulesPage.tsx:132, src/pages/TimelapsePage.tsx:170, src/pages/MotionMasksPage.tsx:200 +7 | E121 |
| K19 | Pedir confirmação ao revogar acessos e chaves | 7 ações | src/pages/LocalAgentsPage.tsx:250, src/components/collab/CollabInvitesCard.tsx:271, src/components/permissions/CapabilityGrantsCard.tsx:289 +4 | E122 |
| K20 | Usar a janela base no detalhe da câmera | 1 componente | src/components/CameraModal.tsx:89, src/components/CameraModal.tsx:97, src/components/CameraModal.tsx:131 +1 | E137 |
| K21 | Trocar texto vermelho puro por vermelho legível | 384 linhas com text-destructive puro, parte delas ícones (que só exigem 3:1) | src/components/ui/alert.tsx:13, src/components/ui/PasswordStrength.tsx:71, src/components/PanicButton.tsx:65 +3 | E039 |
| K22 | Tratar erro de busca nas telas de análise e gestão | 37 de 79 useQuery em componentes e 26 de 76 em hooks não expõem erro (contagem por AST; inclui listas auxiliar | src/pages/WeeklyReportPage.tsx:109, src/pages/WeeklyReportPage.tsx:125, src/pages/WeeklyReportPage.tsx:139 +11 | E125 |
| K23 | Mostrar erro nas telas que só avisam por mensagem passageira | 9 telas; na medição com servidor em erro, 58 das 78 rotas não mostram mensagem na própria área (o número inclu | src/pages/SchedulesPage.tsx:73, src/pages/TimelapsePage.tsx:125, src/components/AutomationRulesManager.tsx:171 +8 | E126 |
| K24 | Clarear o contorno e o foco de campo e seletor | 3 componentes base; 337 linhas com SelectTrigger em 81 arquivos | src/components/ui/input.tsx:11, src/components/ui/select.tsx:20, src/components/ui/textarea.tsx:12 | E063 |
| K25 | Tornar visível a chave desligada e aumentar seu toque | 40 arquivos importam a chave | src/components/ui/switch.tsx:12 | E064 |
| K26 | Fixar o cabeçalho e compactar a tabela base | 29 tabelas usam a base; linha medida de 55 px em /security, 73 em /recognition-logs e /ppe, 69 em /nvrs | src/components/ui/table.tsx:7, src/components/ui/table.tsx:18, src/components/ui/table.tsx:63 +2 | E067 |
| K27 | Unificar os avisos rápidos em um sistema só | 18 consumidores de use-toast; TOAST_LIMIT = 1 faz o segundo aviso apagar o primeiro | src/App.tsx:191, src/App.tsx:192, src/hooks/use-toast.ts:5 +3 | E068 |
| K28 | Adotar um único estado vazio | 3 versões; 6 telas ou componentes migram; 75 vazios em <p> em 64 arquivos entram por tela | src/components/ui/EmptyState.tsx:36, src/components/ui/EmptyState.tsx:212, src/components/ui/EmptyState.tsx:255 +5 | E127 |
| K29 | Unificar a janela de confirmação | ui/: 1 uso; raiz: 2 usos; outras telas remontam o AlertDialog à mão | src/components/ui/ConfirmDialog.tsx:29, src/components/ui/ConfirmDialog.tsx:30, src/components/ui/ConfirmDialog.tsx:41 +5 | E065 |
| K30 | Criar os tamanhos 32 px no botão base | 599 usos de size; 166 com altura sobrescrita; 342 botões de 28 px somados nas 78 capturas a 1366 px | src/components/ui/button.tsx:23, src/components/ui/button.tsx:26, src/components/Header.tsx:80 +2 | E062 |
| K31 | Reduzir o respiro e o título do cartão base | 246 sobrescritas de respiro; 182 de 305 CardTitle com tamanho próprio (60%) | src/components/ui/card.tsx:18, src/components/ui/card.tsx:27, src/components/ui/card.tsx:44 +3 | E059 |
| K32 | Mostrar erro ao excluir agente e ao remover personalização | 2 de 51 useMutation confirmadas; outras 15 não têm onError no próprio hook: AlarmSchemes, ApiKeys e Manutenção | src/pages/LocalAgentsPage.tsx:142, src/pages/StreamAlertThresholdsPage.tsx:99 | backlog |
| K33 | Mostrar carregando e erro na busca geral | 4 consultas, 1 componente global | src/components/GlobalSearch.tsx:29, src/components/GlobalSearch.tsx:40, src/components/GlobalSearch.tsx:52 +2 | backlog |
| K34 | Subir para 16 px o texto de área de texto e seletor no celular | 10 usos de Textarea, 1 campo de busca global e 337 linhas com SelectTrigger | src/components/ui/textarea.tsx:12, src/components/ui/select.tsx:20, src/components/ui/command.tsx:47 | E063 |
| K35 | Ampliar e traduzir o botão de fechar das janelas | 2 componentes base, em todas as janelas e painéis laterais | src/components/ui/dialog.tsx:46, src/components/ui/dialog.tsx:48, src/components/ui/sheet.tsx:64 +1 | E066 |
| K36 | Transformar o envio de opinião em janela de verdade | 1 componente global | src/components/FeedbackWidget.tsx:83, src/components/FeedbackWidget.tsx:84, src/components/FeedbackWidget.tsx:96 +2 | backlog |
| K37 | Tornar a linha do tempo da câmera operável por teclado | 1 componente, 1 importador (CameraModal) | src/components/EventTimeline.tsx:83 | backlog |
| K38 | Fazer o alerta reaparecer quando a exclusão falha | 1 função usada pelos 3 caminhos de exclusão | src/pages/AlertsPage.tsx:162, src/pages/AlertsPage.tsx:164, src/pages/AlertsPage.tsx:461 +1 | backlog |
| K39 | Fazer a consulta falhar de verdade quando o banco devolve erro | 18 consultas em 12 arquivos (GlobalSearch 4, useJourneyData 3, CollaboratorFlowMap 2 e 9 com 1) | src/components/GlobalSearch.tsx:32, src/components/GlobalSearch.tsx:43, src/components/GlobalSearch.tsx:55 +3 | E125 |
| K40 | Limitar largura e tirar corte do balão de ajuda | 30 arquivos importam; AlertCard já define largura máxima em 3 pontos por conta própria | src/components/ui/tooltip.tsx:16, src/components/ui/tooltip.tsx:20, src/components/AlertCard.tsx:206 +1 | backlog |
| K41 | Parar a etiqueta de fingir que é clicável | 258 arquivos importam | src/components/ui/badge.tsx:7, src/components/ui/badge.tsx:11, src/components/ui/badge.tsx:15 +4 | backlog |
| K42 | Melhorar a leitura do aviso rápido | 1 componente, 140 arquivos chamam | src/components/ui/sonner.tsx:21, src/components/ui/sonner.tsx:22 | backlog |
| K43 | Ajustar a paginação ao celular e aos números grandes | 4 importadores | src/components/PaginationControls.tsx:47, src/components/PaginationControls.tsx:53, src/components/PaginationControls.tsx:66 +3 | backlog |
| K44 | Ajustar tamanhos e textos do cabeçalho | 5 botões com 3 tamanhos em 65 telas medidas a 375 px | src/components/Header.tsx:56, src/components/Header.tsx:80, src/components/Header.tsx:94 +2 | E072 |
| K45 | Compactar a faixa de status do sistema | presente em 65 de 78 telas medidas; botão de 76×20 px em todas | src/components/SystemStatusBar.tsx:65, src/components/SystemStatusBar.tsx:72, src/components/SystemStatusBar.tsx:81 +1 | E073 |
| K46 | Dar versão de aviso, sucesso e informação ao bloco de alerta | 54 importadores | src/components/ui/alert.tsx:13 | backlog |
| K47 | Trocar as janelas do navegador pelo diálogo do sistema | 5 confirm + 1 prompt | src/pages/IncidentNotificationsPage.tsx:187, src/pages/LocalAgentsPage.tsx:260, src/components/license-plate/useLicensePlateData.ts:137 +3 | backlog |
| K48 | Trocar "Carregando…" em texto por esqueleto do conteúdo | 28 parágrafos em 26 arquivos (10 páginas, 14 cartões de administração, painel PTZ e comandos remotos) | src/pages/SchedulesPage.tsx:72, src/pages/TimelapsePage.tsx:122, src/pages/MotionMasksPage.tsx:141 +5 | backlog |
| K49 | Manter um só conjunto de esqueletos e giros | LoadingSpinner: raiz com 2 usos (App e Index), common e ui com 0; TableSkeleton da raiz com 0 | src/components/ui/skeleton.tsx:25, src/components/ui/LoadingState.tsx:74, src/components/ui/LoadingSpinner.tsx:24 +3 | backlog |
| K50 | Completar a trilha e parar de repetir o título | 31 rotas mapeadas para 69 componentes com PageMeta; alvo do Início de 18×18 px em 30 telas medidas | src/components/Breadcrumbs.tsx:12, src/components/Breadcrumbs.tsx:144, src/components/Breadcrumbs.tsx:159 +5 | backlog |
| K51 | Acertar foco, tamanho e efeitos do menu lateral | 4 arquivos do menu | src/components/sidebar/components/nav/CategoryItem.tsx:68, src/components/sidebar/components/nav/CategoryItem.tsx:74, src/components/sidebar/components/nav/CategoryItem.tsx:75 +6 | backlog |
| K52 | Manter uma só busca de lista | 3 versões: raiz com 3 usos, common e ui com 0 | src/components/SearchInput.tsx:73, src/components/SearchInput.tsx:130, src/components/SearchInput.tsx:137 +5 | backlog |
| K53 | Unificar os cartões de câmera | 3 versões em uso (cameras/, StreamCameraCard, CameraStreamCard); a da raiz é órfã | src/components/cameras/CameraCard.tsx:92, src/components/dashboard/StreamCameraCard.tsx:75, src/components/dashboard/StreamCameraCard.tsx:110 +1 | backlog |
| K54 | Trocar botões e seletores nativos pelos da base | 70 button, 4 select; dos 18 input nativos, 7 são de arquivo, 8 de marcação ou rádio e 3 de faixa (tratados em  | src/components/evidence/EvidenceShareDialog.tsx:210, src/components/evidence/EvidenceShareDialog.tsx:225, src/components/faces/FaceSearchFilters.tsx:99 +6 | backlog |
| K55 | Trocar caixas de marcar nativas pela da base e ampliar o alvo | 46 caixas de 16 px medidas em /playback/downloads, /recordings e /alerts a 1366 px, ao menos 32 sem nome; 7 na | src/components/ui/checkbox.tsx:14, src/components/ui/radio-group.tsx:23, src/pages/NvrDownloadsPage.tsx:460 +4 | backlog |
| K56 | Dar estado de carregando ao botão base | 64 ícones giratórios escritos à mão em componentes e páginas; 124 disabled por estado de gravação | src/components/ui/button.tsx:38, src/components/ui/button.tsx:42, src/pages/SettingsPage.tsx:75 +2 | backlog |
| K57 | Levar as 24 tabelas escritas à mão para a tabela base | 24 tabelas em 23 arquivos (10 em components/admin); o mapa de calor pode ficar como exceção | src/pages/SchedulesPage.tsx:79, src/pages/TimelapsePage.tsx:129, src/pages/TimelapsePage.tsx:196 +9 | backlog |
| K58 | Unificar os cartões de número | 7 famílias em uso | src/components/StatsCard.tsx:172, src/components/StatsCard.tsx:174, src/components/StatsCard.tsx:222 +4 | E069 |
| K59 | Remover as cópias sem uso de balão, selo, cartão e linha do tempo | 10 arquivos (widgets/StatCard aparece só em histórias do Storybook) | src/components/Tooltip.tsx:1, src/components/common/Tooltip.tsx:1, src/components/tooltip/Tooltip.tsx:1 +7 | backlog |
| K60 | Trocar sombra por estilo inline pela classe de sombra | 18 ocorrências em 11 arquivos | src/components/AlertCard.tsx:157, src/components/StatsCard.tsx:179, src/components/cameras/CameraCard.tsx:92 +8 | backlog |
| A01 | Devolver o menu e o cabeçalho à tela Conexão por Registro | 1 rota | src/App.tsx:329, src/pages/DeviceRegistrationsPage.tsx:95 | E032 |
| A02 | Impedir que o caminho de navegação cubra os ícones do topo no celular | 27 rotas em 375px | src/components/Header.tsx:47, src/components/Breadcrumbs.tsx:168 | E007 |
| A03 | Parar de sequestrar Ctrl+C, Ctrl+A, Ctrl+R, Ctrl+P, Ctrl+Z e Ctrl+F | 8 atalhos | src/hooks/useGlobalShortcuts.ts:30, src/hooks/useGlobalShortcuts.ts:37, src/hooks/useGlobalShortcuts.ts:44 +2 | E002 |
| A04 | Trocar mensagem técnica por aviso com "Tentar novamente" | 35 linhas (cerca de 18 em cartões de administração) | src/pages/NvrsPage.tsx:79, src/pages/CspReportsDashboardPage.tsx:118, src/pages/AlarmSchemesPage.tsx:131 +4 | E128 |
| A05 | Confirmar exclusões sempre com o diálogo do sistema | 4 pontos | src/components/ppe/PPEZonesTab.tsx:195, src/pages/IncidentNotificationsPage.tsx:187, src/pages/LocalAgentsPage.tsx:260 +1 | backlog |
| A06 | Dar nome aos 48 botões que só têm ícone | ~48 botões | src/components/automation/RuleCard.tsx:112, src/components/automation/RuleCard.tsx:115, src/components/ppe/PPEZonesTab.tsx:195 +5 | E134 |
| A07 | Permitir abrir cartões e linhas pelo teclado | 26 pontos | src/components/alerts/AlertItem.tsx:63, src/components/panic-events/PanicEventCard.tsx:48, src/components/people/PersonCard.tsx:26 +6 | E136 |
| A08 | Usar uma lista única de nomes de tela | 9 listas; 58 de 65 telas divergentes (tabela 8) | src/components/Breadcrumbs.tsx:12, src/components/ui/RouteAnnouncer.tsx:9, src/contexts/HistoryContext.tsx:23 +6 | E131 |
| A09 | Diferenciar os itens de menu que se confundem | 5 itens | src/components/sidebar/config/categories.ts:140, src/components/sidebar/config/categories.ts:393, src/components/sidebar/config/categories.ts:158 +3 | E132 |
| A10 | Deixar um título principal por página, no topo | 3 telas | src/pages/LicensePlatePage.tsx:61, src/components/ALPRDashboard.tsx:148, src/pages/RecordingsPage.tsx:357 +2 | E133 |
| A11 | Mostrar severidade e situação em português | 8 pontos | src/pages/NightSuspiciousEventsPage.tsx:272, src/components/recordings/ClipCard.tsx:81, src/pages/RecordingsPage.tsx:642 +5 | E141 |
| A12 | Corrigir os textos sem acento | 29 textos em 12 arquivos (varredura por lista de palavras; é piso) | src/components/recordings/RetentionSettingsPanel.tsx:94, src/components/recordings/RetentionSettingsPanel.tsx:43, src/pages/MonitoringCentersPage.tsx:361 +6 | E142 |
| A13 | Mostrar o nome das abas no celular em Placas e EPI | 8 abas | src/pages/LicensePlatePage.tsx:89, src/pages/LicensePlatePage.tsx:93, src/pages/LicensePlatePage.tsx:97 +5 | E143 |
| A14 | Dar 44px aos botões do cabeçalho no celular | 7 botões em 65 rotas | src/components/ui/BackButton.tsx:63, src/components/Header.tsx:80, src/components/Header.tsx:103 +3 | E144 |
| A15 | Criar regra para tamanho de letra, controle e título de cartão | 379 linhas em 118 arquivos; 175 de 296 CardTitle | src/components/ui/card.tsx:27 | E148 |
| A16 | Religar a verificação de estilo na integração (só o dono) | 1 passo | .github/workflows/ci.yml:79, eslint.config.js:83 | E150 |
| A17 | Padronizar os avisos rápidos de erro | ~130 usos de mensagem crua em avisos | src/pages/IncidentNotificationsPage.tsx:167, src/pages/Auth.tsx:202, src/pages/UserManagementPage.tsx:116 +2 | E128 |
| A18 | Parar de mostrar zeros quando as métricas de Operações falham | 1 tela | src/pages/OperationsPage.tsx:120, src/pages/OperationsPage.tsx:160 | backlog |
| A19 | Abrir uma única busca no Ctrl+K | 2 buscas concorrentes | src/components/sidebar/hooks/useSidebarState.ts:99, src/hooks/useGlobalShortcuts.ts:82, src/components/layout/MainLayout.tsx:65 | E138 |
| A20 | Dar nome aos 82 seletores de filtro | 82 seletores em 51 arquivos | src/pages/AlertsTimelinePage.tsx:183, src/pages/AlertsTimelinePage.tsx:197, src/components/heatmap/HeatmapHeader.tsx:53 +5 | E135 |
| A21 | Ligar o texto às chaves, caixas de seleção e réguas | 59 controles em 31 arquivos | src/pages/RecordingsPage.tsx:539, src/pages/RecordingsPage.tsx:543, src/components/automation/RuleCard.tsx:94 +4 | E135 |
| A22 | Rotular os campos de busca e os campos sem label ligado | 16 medidos; 63 no código | src/pages/AlertsPage.tsx:318, src/pages/CamerasPage.tsx:348, src/pages/PeoplePage.tsx:109 +5 | E135 |
| A23 | Chamar /people pelo mesmo nome em todo lugar | 9 pontos com "Pessoas" | src/components/sidebar/config/categories.ts:274, src/components/Breadcrumbs.tsx:26, src/components/navigation/bottomNavData.ts:128 +3 | E131 |
| A24 | Completar o caminho de navegação nas 34 telas que não têm | 34 de 65 telas (tabela 8) | src/components/Breadcrumbs.tsx:144, src/components/Breadcrumbs.tsx:219, src/components/ui/RouteAnnouncer.tsx:9 | E131 |
| A25 | Usar no caminho a mesma categoria do menu | 17 de 27 rotas com categoria | src/components/Breadcrumbs.tsx:65, src/components/Breadcrumbs.tsx:61, src/components/Breadcrumbs.tsx:48 +2 | E131 |
| A26 | Parar de repetir o nome da tela até 4 vezes no topo | 30 rotas | src/components/Header.tsx:49, src/components/Header.tsx:50, src/components/Breadcrumbs.tsx:233 +2 | backlog |
| A27 | Tirar a marca duplicada do título da aba | 23 rotas medidas | src/components/PageMeta.tsx:24, src/pages/NvrsPage.tsx:46, src/pages/AlertsTimelinePage.tsx:132 +3 | backlog |
| A28 | Dar título de aba às 5 telas que não têm | 5 telas | src/pages/NotificationSettingsPage.tsx:33, src/pages/SettingsPage.tsx:39, src/pages/UserManagementPage.tsx:127 +2 | backlog |
| A29 | Somar o contador de alertas ao título em vez de substituí-lo | 1 ponto | src/components/DynamicTitleManager.tsx:16, src/components/DynamicTitleManager.tsx:24 | backlog |
| A30 | Destacar um item só no menu lateral | 1 rota | src/components/sidebar/hooks/useSidebarState.ts:20, src/components/sidebar/config/categories.ts:72, src/components/sidebar/hooks/useSidebarState.ts:88 | backlog |
| A31 | Acender a aba certa no menu inferior do celular | 19 rotas do menu lateral + subrotas | src/components/BottomNavigation.tsx:33, src/components/BottomNavigation.tsx:35, src/components/BottomNavigation.tsx:99 | backlog |
| A32 | Tirar abreviações do menu do celular | 9 rótulos | src/components/navigation/bottomNavData.ts:85, src/components/navigation/bottomNavData.ts:104, src/components/navigation/bottomNavData.ts:111 +5 | backlog |
| A33 | Fazer as janelas próprias prenderem e devolverem o foco | 3 janelas | src/components/CameraModal.tsx:89, src/pages/NvrDetailPage.tsx:1254, src/components/BottomNavigation.tsx:70 +1 | E137 |
| A34 | Dar nome aos itens do menu recolhido | 4 componentes | src/components/sidebar/components/nav/NavItemCollapsed.tsx:49, src/components/sidebar/components/nav/CollapsedCategory.tsx:30, src/components/sidebar/components/SearchTrigger.tsx:22 +1 | backlog |
| A35 | Deixar um só botão de voltar por tela | 5 telas | src/components/ui/BackButton.tsx:60, src/pages/NotificationSettingsPage.tsx:60, src/pages/StreamSettingsPage.tsx:154 +3 | backlog |
| A36 | Guardar aba e filtros no endereço da página | 11 páginas com abas | src/pages/CamerasPage.tsx:123, src/pages/SettingsPage.tsx:33, src/pages/SecurityPage.tsx:143 +5 | backlog |
| A37 | Abrir cada tela no topo | 1 ponto | src/components/PageMeta.tsx:44, src/components/layout/MainLayout.tsx:46, src/components/layout/MainLayout.tsx:67 | E139 |
| A38 | Corrigir a ordem dos títulos no componente de cartão | 57 rotas | src/components/ui/card.tsx:25, src/components/EmptyState.tsx:97 | backlog |
| A39 | Descrever as fotos de pessoas | 8 pontos | src/components/recognition-logs/RecognitionLogsTable.tsx:69, src/components/people/PersonCard.tsx:33, src/components/people/PeopleListView.tsx:51 +5 | backlog |
| A40 | Aumentar os alvos menores que 24px | 190 alvos (tabela 4) | src/components/SystemStatusBar.tsx:77, src/components/Breadcrumbs.tsx:157, src/components/Breadcrumbs.tsx:168 +4 | backlog |
| A41 | Arrumar as tabelas para teclado e leitor de tela | 14 + 5 + 6 nós | src/components/ui/table.tsx:7, src/components/heatmap/HeatmapMatrixTab.tsx:52, src/pages/SchedulesPage.tsx:88 +4 | backlog |
| A42 | Impedir que botões de ícone sejam espremidos no celular | 4 medidos; vale para todo size="icon" | src/components/admin/AgentHealingTrailCard.tsx:61, src/components/heatmap/HeatmapHeader.tsx:79, src/pages/NotificationSettingsPage.tsx:60 +1 | backlog |
| A43 | Traduzir os textos padrão dos componentes | 6 textos | src/components/ui/ConfirmDialog.tsx:29, src/components/ui/ConfirmDialog.tsx:30, src/components/security/CameraVaultAuditCard.tsx:103 +4 | backlog |
| A44 | Traduzir nomes de telas e abas em inglês | 7 telas | src/components/sidebar/config/categories.ts:211, src/components/sidebar/config/categories.ts:214, src/components/sidebar/config/categories.ts:187 +5 | backlog |
| A45 | Trocar Blacklist, Whitelist e Watchlist por termos em português | 27 textos (21 Blacklist, 4 Whitelist, 2 Watchlist) | src/components/people/PersonCard.tsx:55, src/components/people/PersonCard.tsx:57, src/components/people/PersonCard.tsx:58 +4 | backlog |
| A46 | Usar só a primeira maiúscula em títulos, botões e abas | ~166 títulos, ~37 botões, ~29 rótulos (contagem por expressão regular) | src/components/AutomationRulesManager.tsx:165, src/components/AutomationRulesManager.tsx:182, src/pages/LicensePlatePage.tsx:80 +3 | backlog |
| A47 | Tirar o "(s)" e o "(ões)" dos contadores | 141 linhas na varredura (inclui alguns falsos positivos) | src/components/automation/RuleCard.tsx:73, src/components/automation/RuleCard.tsx:76, src/components/automation/RuleCard.tsx:80 +3 | backlog |
| A48 | Usar vírgula decimal nos números | 177 usos em 65 arquivos | src/pages/BandwidthMonitorPage.tsx:88, src/pages/OperationsPage.tsx:110, src/pages/OperationsPage.tsx:111 +1 | E145 |
| A49 | Usar um conjunto fechado de formatos de data | 13 formatos; 5 usos com ano curto; 7 sem idioma | src/components/people/PeopleListView.tsx:71, src/pages/RecognitionLogsPage.tsx:192, src/components/security/AuditLogTable.tsx:130 +4 | E146 |
| A50 | Mostrar Ctrl+K no Windows | 3 pontos + 2 símbolos na ajuda | src/components/sidebar/components/SearchTrigger.tsx:37, src/components/sidebar/components/SearchTrigger.tsx:45, src/components/SearchInput.tsx:145 +2 | backlog |
| A51 | Fechar as brechas da regra de cores | 3 brechas; hoje 3 linhas com variante e 17 linhas com preto ou branco fixo | eslint-rules/no-hardcoded-colors.js:65, eslint-rules/no-hardcoded-colors.js:113, eslint-rules/no-hardcoded-colors.js:123 | E148 |
| A52 | Dar uma só área principal a cada página | 3 duplicadas + 5 ausentes | src/pages/AlertsPage.tsx:246, src/pages/SecurityPage.tsx:116, src/pages/StreamSettingsPage.tsx:170 +1 | backlog |
| A53 | Trocar jargão técnico por palavras do dia a dia | ~60 textos | src/pages/CameraFleetHealthPage.tsx:311, src/pages/AnalyticsPage.tsx:735, src/pages/BandwidthMonitorPage.tsx:96 +3 | backlog |
| A54 | Escrever E-mail de um jeito só | 24 contra 8 | src/pages/auth/AuthForms.tsx:48, src/pages/auth/AuthForms.tsx:160, src/pages/Auth.tsx:34 +3 | backlog |
| M01 | Parar de apagar o Dashboard a cada atualização automática | 1 tela; a cada 30.000 ms e a cada clique em Atualizar | src/pages/DashboardV2.tsx:119, src/pages/DashboardV2.tsx:181, src/hooks/useAlerts.ts:22 +3 | E004 |
| M02 | Mostrar o nome da câmera em Saúde dos Streams | 2 colunas; 8 câmeras e 24 reinícios na captura | src/pages/StreamHealthPage.tsx:69, src/pages/StreamHealthPage.tsx:125 | E011 |
| M03 | Consertar o Detalhe do NVR, que não abre em produção | 1 tela inteira fora do ar | src/pages/NvrDetailPage.tsx:123, src/pages/NvrDetailPage.tsx:124, src/pages/NvrDetailPage.tsx:259 +1 | E001 |
| M04 | Reequilibrar as colunas do Dashboard para os alertas caberem | 1 coluna de alertas, 5 cartões de resumo, 9 tipos de bloco | src/pages/DashboardV2.tsx:378, src/pages/DashboardV2.tsx:463, src/components/AlertCard.tsx:189 +9 | E006 |
| M05 | Trocar os ícones de grade repetidos por números | 5 botões só-ícone, 2 com ícone idêntico | src/pages/CamerasPage.tsx:384, src/pages/CamerasPage.tsx:386, src/pages/CamerasPage.tsx:385 +1 | backlog |
| M06 | Tirar o selo de cima do nome da câmera e corrigir a orientação | todo cartão com player; 1 texto errado | src/components/cameras/CameraCard.tsx:134, src/components/VideoStreamPlayer.tsx:460, src/components/VideoStreamPlayer.tsx:385 +3 | E082 |
| M07 | Mostrar câmera falhando como falha em Saúde dos Streams | 2 estados possíveis; linhas de 69 px, 6 visíveis em 1366 | src/pages/StreamHealthPage.tsx:80, src/pages/StreamHealthPage.tsx:77, src/hooks/useStreamHealth.ts:89 +5 | E091 |
| M08 | Contar as câmeras sem dados na Saúde da Frota | 18 de 24 câmeras fora da conta | src/pages/CameraFleetHealthPage.tsx:301, src/pages/CameraFleetHealthPage.tsx:309, src/pages/CameraFleetHealthPage.tsx:366 +2 | backlog |
| M09 | Explicar a coluna "3 / 1" e abrir o NVR pela linha | 1 tabela, 7 colunas | src/pages/NvrsPage.tsx:122, src/pages/NvrsPage.tsx:123, src/pages/NvrsPage.tsx:98 +3 | E090 |
| M10 | Ajustar números, filtros e duração em Gravações | 2 cartões, 2 seletores, todos os cartões de gravação | src/pages/RecordingsPage.tsx:398, src/pages/RecordingsPage.tsx:457, src/pages/RecordingsPage.tsx:474 +2 | E086 |
| M11 | Mostrar de quando é cada vídeo na reprodução sincronizada | até 4 quadros | src/components/playback/SyncPlaybackGrid.tsx:164, src/components/playback/SyncPlaybackGrid.tsx:33, src/pages/SyncPlaybackPage.tsx:65 | E087 |
| M12 | Abrir Downloads com um período que funciona | 2 campos; toda primeira tentativa feita depois de 1h da manhã | src/pages/NvrDownloadsPage.tsx:116, src/pages/NvrDownloadsPage.tsx:121, src/pages/NvrDownloadsPage.tsx:232 +1 | E088 |
| M13 | Deixar o botão de baixar e os downloads recentes à vista | 1 botão, 1 tabela | src/pages/NvrDownloadsPage.tsx:475, src/pages/NvrDownloadsPage.tsx:486, src/pages/NvrDownloadsPage.tsx:466 +1 | E088 |
| M14 | Escrever o horário do agendamento em português | 1 coluna, 1 ícone, 1 formulário | src/pages/SchedulesPage.tsx:85, src/pages/SchedulesPage.tsx:101, src/pages/SchedulesPage.tsx:104 +2 | backlog |
| M15 | Fazer o alerta do Dashboard levar ao vídeo da câmera | 2 cliques sem resposta por alerta, 2 condições na janela, 1 botão sem efeito e 1 filtro sem saída | src/pages/DashboardV2.tsx:499, src/components/AlertCard.tsx:163, src/components/AlertCard.tsx:251 +6 | E080 |
| M16 | Pôr "Ver ao vivo" visível no cartão e tirar botões mortos | 3 ações mortas e 1 ação principal escondida por cartão × 24 câmeras | src/components/cameras/CameraCard.tsx:91, src/components/cameras/CameraCard.tsx:173, src/components/cameras/CameraCard.tsx:184 +4 | E081 |
| M17 | Mostrar todos os canais do NVR com situação clara | 12 de 24 canais fora da conta; 1 seletor sem efeito na aba Lista | src/pages/NvrDetailPage.tsx:91, src/pages/NvrDetailPage.tsx:143, src/pages/NvrDetailPage.tsx:144 +5 | E089 |
| M18 | Reequilibrar os cartões da situação da câmera | 3 cartões, 2 blocos | src/pages/CameraStatusPage.tsx:217, src/pages/CameraStatusPage.tsx:240, src/pages/CameraStatusPage.tsx:268 +4 | backlog |
| M19 | Recolher o rastro técnico no fim da Frota | 1 lista sem limite | src/components/admin/AgentHealingTrailCard.tsx:118, src/components/admin/AgentHealingTrailCard.tsx:153, src/components/admin/AgentHealingTrailCard.tsx:155 +1 | backlog |
| M20 | Subir o arranjo de câmeras em Visualizações | 1 tela, 2 blocos trocados | src/pages/FavoriteViewsPage.tsx:165, src/pages/FavoriteViewsPage.tsx:189, src/pages/FavoriteViewsPage.tsx:207 +1 | backlog |
| M21 | Alinhar os favoritos em linhas iguais | 1 lista e as células do arranjo | src/components/favorite-views/FavoriteViewsBar.tsx:41, src/components/favorite-views/FavoriteViewsBar.tsx:59, src/components/favorite-views/FavoriteViewsBar.tsx:62 +2 | backlog |
| M22 | Limpar a linha de download e os textos técnicos | 24 linhas; 4 textos | src/components/nvr-downloads/NvrDownloadJobRow.tsx:186, src/components/nvr-downloads/NvrDownloadJobRow.tsx:248, src/components/nvr-downloads/NvrDownloadJobRow.tsx:57 +3 | backlog |
| M23 | Dar espaço à tabela do Histórico de downloads | 1 tabela, 24 linhas | src/pages/NvrDownloadHistoryPage.tsx:323, src/pages/NvrDownloadHistoryPage.tsx:430, src/pages/NvrDownloadHistoryPage.tsx:412 +1 | backlog |
| M24 | Dizer de qual câmera é cada amostra de banda | 1 tabela, até 50 linhas | src/pages/BandwidthMonitorPage.tsx:170, src/pages/BandwidthMonitorPage.tsx:187, src/pages/BandwidthMonitorPage.tsx:178 +1 | backlog |
| M25 | Caber o editor de máscara e o botão Salvar na mesma tela | 1 editor | src/components/motion/MotionMaskEditor.tsx:93, src/components/motion/MotionMaskEditor.tsx:131, src/components/motion/MotionMaskEditor.tsx:139 +2 | E107 |
| M26 | Enxugar a lista de máscaras e trocar o jargão | 3 sinais repetidos por linha | src/pages/MotionMasksPage.tsx:91, src/pages/MotionMasksPage.tsx:160, src/pages/MotionMasksPage.tsx:173 +2 | backlog |
| M27 | Acabar com cortes e ícones enganosos na Saúde da Frota | 24 cartões, 1 barra de filtros, 1 bloco técnico | src/pages/CameraFleetHealthPage.tsx:439, src/pages/CameraFleetHealthPage.tsx:433, src/pages/CameraFleetHealthPage.tsx:441 +5 | backlog |
| M28 | Separar "tudo tranquilo" de busca vazia e de falha | 3 situações com a mesma mensagem | src/pages/DashboardV2.tsx:505, src/pages/DashboardV2.tsx:515, src/pages/DashboardV2.tsx:101 +1 | E112 |
| M29 | Não dizer "tudo em ordem" quando a verificação falhou | 2 telas, 3 consultas sem tratamento de erro | src/hooks/useStreamHealth.ts:49, src/pages/CameraStatusPage.tsx:122, src/pages/CameraStatusPage.tsx:174 +3 | E116 |
| M30 | Não mostrar a frota zerada quando a busca falha | 3 situações com 1 mensagem; horário de sincronização inventado na abertura | src/pages/CameraFleetHealthPage.tsx:134, src/pages/CameraFleetHealthPage.tsx:108, src/pages/CameraFleetHealthPage.tsx:377 +1 | E116 |
| M31 | Separar lista vazia de falha em Dispositivos | 1 tela, 2 situações com a mesma frase | src/pages/DeviceRegistrationsPage.tsx:155, src/pages/DeviceRegistrationsPage.tsx:97, src/pages/DeviceRegistrationsPage.tsx:174 | backlog |
| M32 | Dar saída à janela destacada quando a câmera não abre | 1 tela, 3 situações com 1 frase | src/pages/DetachedMonitorPage.tsx:44, src/pages/DetachedMonitorPage.tsx:132, src/pages/DetachedMonitorPage.tsx:139 +2 | backlog |
| M33 | Trocar "bridge" e pôr botão no vazio de NVRs | 3 textos e 1 estado vazio | src/pages/NvrsPage.tsx:31, src/pages/NvrsPage.tsx:57, src/pages/NvrsPage.tsx:100 +1 | backlog |
| M34 | Pedir confirmação ao armar ou desarmar todos os canais | 2 botões; 24 canais por clique | src/pages/NvrDetailPage.tsx:625, src/pages/NvrDetailPage.tsx:712, src/pages/NvrDetailPage.tsx:725 +2 | E123 |
| M35 | Tratar NVR não encontrado como tela, não como frase solta | 3 estados | src/pages/NvrDetailPage.tsx:685, src/pages/NvrDetailPage.tsx:690, src/pages/NvrDetailPage.tsx:684 +1 | backlog |
| M36 | Confirmar a exclusão de várias gravações | 1 botão; até a página inteira de gravações | src/pages/RecordingsPage.tsx:389, src/pages/RecordingsPage.tsx:720, src/pages/RecordingsPage.tsx:540 | E121 |
| M37 | Manter o quadro da câmera sem gravação e orientar o vazio | 1 grade, 1 vazio | src/pages/SyncPlaybackPage.tsx:77, src/pages/SyncPlaybackPage.tsx:98, src/components/playback/SyncPlaybackGrid.tsx:132 +2 | backlog |
| M38 | Não mostrar "0.0%" de sucesso em verde sem downloads | 1 cartão, 4 rótulos | src/pages/NvrDownloadHistoryPage.tsx:277, src/pages/NvrDownloadHistoryPage.tsx:374, src/pages/NvrDownloadHistoryPage.tsx:367 +2 | backlog |
| M39 | Explicar o botão apagado e o salvar do Timelapse | 2 botões | src/pages/TimelapsePage.tsx:111, src/pages/TimelapsePage.tsx:330 | backlog |
| M40 | Não fechar o agendamento quando o salvar falha | 1 formulário | src/components/schedules/ScheduleForm.tsx:107, src/components/schedules/ScheduleForm.tsx:117, src/components/schedules/ScheduleForm.tsx:292 | backlog |
| M41 | Compactar os filtros de Câmeras no celular | 4 fileiras de filtro; 1 contador ausente | src/pages/CamerasPage.tsx:345, src/pages/CamerasPage.tsx:346, src/pages/CamerasPage.tsx:357 +1 | backlog |
| M42 | Caber a linha de dispositivo no celular e acalmar o "Revogar" | 1 lista; 1 botão vermelho cheio por linha | src/pages/DeviceRegistrationsPage.tsx:180, src/pages/DeviceRegistrationsPage.tsx:207, src/pages/DeviceRegistrationsPage.tsx:240 +3 | E026 |
| M43 | Mostrar reproduzir e baixar sem depender do mouse | todos os cartões de gravação | src/components/recordings/ClipCard.tsx:66, src/components/recordings/ClipCard.tsx:75, src/components/recordings/ClipCard.tsx:108 +2 | E147 |
| M44 | Quebrar os botões do topo nas telas de reprodução | 2 telas, 3 fileiras | src/pages/SyncPlaybackPage.tsx:142, src/pages/NvrDownloadsPage.tsx:368, src/pages/NvrDownloadsPage.tsx:101 | E017 |
| M45 | Empilhar o topo e subir o ranking de banda | 1 topo, 3 cartões, 1 estado | src/pages/BandwidthMonitorPage.tsx:57, src/pages/BandwidthMonitorPage.tsx:118, src/pages/BandwidthMonitorPage.tsx:123 +1 | backlog |
| M46 | Acertar datas, topo e formulário do Timelapse | 1 coluna, 1 topo, 1 formulário | src/pages/TimelapsePage.tsx:210, src/pages/TimelapsePage.tsx:101, src/pages/TimelapsePage.tsx:288 +1 | backlog |
| M47 | Caber Agendamentos no celular e agir no vazio | 1 topo, 1 tabela, 1 vazio | src/pages/SchedulesPage.tsx:49, src/pages/SchedulesPage.tsx:75, src/pages/SchedulesPage.tsx:97 | backlog |
| S01 | Trazer a lista de alertas para a primeira tela | 2 blocos repetidos 2 vezes cada | src/pages/AlertsPage.tsx:283, src/pages/AlertsPage.tsx:289, src/pages/AlertsPage.tsx:300 +1 | E005 |
| S02 | Quebrar o cabeçalho e os filtros de Alertas no celular | 1 cabeçalho e 3 seletores | src/pages/AlertsPage.tsx:253, src/pages/AlertsPage.tsx:332, src/pages/AlertsPage.tsx:336 +3 | E018 |
| S03 | Alinhar a linha do alerta e mostrar sempre o menu de ações | Todas as linhas da lista (24 na captura) | src/components/alerts/AlertItem.tsx:130, src/components/alerts/AlertItem.tsx:83, src/components/alerts/AlertItem.tsx:96 +1 | E079 |
| S04 | Acertar o texto e o retorno de marcar alerta como lido | 2 pontos | src/components/alerts/AlertItem.tsx:154, src/components/alerts/AlertDetailsDialog.tsx:84, src/components/alerts/AlertDetailsDialog.tsx:80 | backlog |
| S05 | Mostrar ações no detalhe do alerta da linha do tempo | 1 painel, 0 ações | src/pages/AlertsTimelinePage.tsx:301, src/pages/AlertsTimelinePage.tsx:323, src/pages/AlertsTimelinePage.tsx:333 +1 | E084 |
| S06 | Equilibrar a altura da lista e do detalhe na linha do tempo | 647 px contra 417 px em 1366 e em 1920 | src/pages/AlertsTimelinePage.tsx:223, src/pages/AlertsTimelinePage.tsx:229, src/components/alerts-timeline/AlertReplayPlayer.tsx:150 | backlog |
| S07 | Acertar rótulos, filtros e vazio da linha do tempo | 5 pontos | src/pages/AlertsTimelinePage.tsx:140, src/pages/AlertsTimelinePage.tsx:166, src/pages/AlertsTimelinePage.tsx:197 +2 | backlog |
| S08 | Fazer o gráfico de alertas por período aparecer | 1 cartão de 354 px com 305 px vazios em todas as larguras | src/pages/EventAlertsDashboardPage.tsx:111, src/pages/EventAlertsDashboardPage.tsx:297, src/pages/EventAlertsDashboardPage.tsx:298 +2 | E012 |
| S09 | Traduzir tipos de evento e abreviações do painel de alertas | 4 pontos | src/pages/EventAlertsDashboardPage.tsx:387, src/pages/EventAlertsDashboardPage.tsx:350, src/pages/EventAlertsDashboardPage.tsx:181 +1 | backlog |
| S10 | Conter as linhas longas e igualar os filtros do painel de alertas | 4 filtros e as linhas de Top câmeras e Alertas recentes | src/pages/EventAlertsDashboardPage.tsx:331, src/pages/EventAlertsDashboardPage.tsx:347, src/pages/EventAlertsDashboardPage.tsx:197 +4 | E029 |
| S11 | Explicar a janela de tratativa do alerta | 4 ações e 4 situações em minúsculas | src/components/alarms/AlarmTreatmentDialog.tsx:166, src/components/alarms/AlarmTreatmentDialog.tsx:189, src/components/alarms/AlarmTreatmentDialog.tsx:239 +2 | backlog |
| S12 | Corrigir a contagem de ocorrências fora da área | 1 de 3 cartões | src/pages/OutOfAreaEventsPage.tsx:153, src/pages/OutOfAreaEventsPage.tsx:210, src/pages/OutOfAreaEventsPage.tsx:214 +1 | E085 |
| S13 | Avisar quando a lista fora da área falhou ou está carregando | 2 consultas sem leitura de erro | src/pages/OutOfAreaEventsPage.tsx:83, src/pages/OutOfAreaEventsPage.tsx:86, src/pages/OutOfAreaEventsPage.tsx:245 | backlog |
| S14 | Dar próximo passo à linha de ocorrência fora da área | Todas as linhas da lista | src/pages/OutOfAreaEventsPage.tsx:249, src/pages/OutOfAreaEventsPage.tsx:257, src/pages/OutOfAreaEventsPage.tsx:172 | E085 |
| S15 | Dar destaque aos números e carregar com esqueleto nos noturnos | 3 cartões | src/pages/NightSuspiciousEventsPage.tsx:211, src/pages/NightSuspiciousEventsPage.tsx:216, src/pages/NightSuspiciousEventsPage.tsx:222 +1 | backlog |
| S16 | Fixar a data e abrir a câmera na linha do alerta noturno | Todas as linhas da lista | src/pages/NightSuspiciousEventsPage.tsx:261, src/pages/NightSuspiciousEventsPage.tsx:274, src/pages/NightSuspiciousEventsPage.tsx:285 | E085 |
| S17 | Mostrar falha ao carregar despachos e destinatários | 2 listas | src/pages/IncidentNotificationsPage.tsx:103, src/pages/IncidentNotificationsPage.tsx:290, src/pages/IncidentNotificationsPage.tsx:457 | backlog |
| S18 | Compactar o topo de Notificações e deixar a fila em primeiro | 1 aviso fixo | src/pages/IncidentNotificationsPage.tsx:245, src/pages/IncidentNotificationsPage.tsx:246, src/pages/IncidentNotificationsPage.tsx:264 +1 | backlog |
| S19 | Separar a lista de destinatários do formulário e avisar a troca | 24 destinatários na captura | src/pages/IncidentNotificationsPage.tsx:181, src/pages/IncidentNotificationsPage.tsx:452, src/pages/IncidentNotificationsPage.tsx:470 +2 | backlog |
| S20 | Pôr pânicos ativos no topo e afastar Resolver do botão vermelho | 16 ativos entre 24 eventos | src/pages/PanicEventsPage.tsx:37, src/pages/PanicEventsPage.tsx:43, src/components/panic-events/PanicEventCard.tsx:115 +1 | E083 |
| S21 | Manter a janela aberta até a resolução do pânico ser gravada | 1 fluxo | src/pages/PanicEventsPage.tsx:74, src/pages/PanicEventsPage.tsx:75, src/pages/PanicEventsPage.tsx:77 | E114 |
| S22 | Tornar clicáveis telefone e e-mail do pânico e conter o cartão | 2 telas (cartão e janela) | src/components/panic-events/PanicEventCard.tsx:75, src/components/panic-events/PanicEventCard.tsx:81, src/components/panic-events/PanicEventDetailDialog.tsx:70 +3 | backlog |
| S23 | Levar ao teste ao clicar em Testar na central | 1 botão por central (24 na captura) | src/pages/MonitoringCentersPage.tsx:429, src/pages/MonitoringCentersPage.tsx:434, src/pages/MonitoringCentersPage.tsx:420 +1 | E101 |
| S24 | Tirar nomes internos e códigos em inglês das Centrais | 3 avisos e 3 listas de eventos | src/pages/MonitoringCentersPage.tsx:349, src/pages/MonitoringCentersPage.tsx:350, src/pages/MonitoringCentersPage.tsx:363 +1 | backlog |
| S25 | Alinhar os eventos do formulário e mostrar um erro só | 2 campos repetidos e 3 mensagens de erro | src/pages/MonitoringCentersPage.tsx:690, src/pages/MonitoringCentersPage.tsx:619, src/pages/MonitoringCentersPage.tsx:659 +2 | backlog |
| S26 | Trazer a fila de envios para perto do topo das Centrais | 24 linhas antes da fila; 200 no caso extremo | src/pages/MonitoringCentersPage.tsx:328, src/pages/MonitoringCentersPage.tsx:392, src/pages/MonitoringCentersPage.tsx:553 | backlog |
| S27 | Quebrar o cabeçalho e os números de Segurança no celular | 1 cabeçalho e 6 cartões | src/pages/SecurityPage.tsx:121, src/pages/SecurityPage.tsx:104, src/components/security/SecurityStatsCards.tsx:56 +1 | E020 |
| S28 | Ler mais registros por tela na auditoria de Segurança | 24 linhas, 5 visíveis | src/components/security/AuditLogTable.tsx:148, src/components/security/AuditLogTable.tsx:68, src/components/security/AuditLogTable.tsx:81 +1 | backlog |
| S29 | Acertar cor e ícone da situação nos acessos | 3 situações, 2 com cor errada | src/components/security/AccessEventsList.tsx:42, src/components/security/AccessEventsList.tsx:43 | backlog |
| S30 | Quebrar cabeçalho, selos e histórico da Automação no celular | 3 blocos | src/components/AutomationRulesManager.tsx:151, src/components/AutomationRulesManager.tsx:165, src/components/automation/RuleCard.tsx:62 +1 | E021 |
| S31 | Explicar o que falta para criar a regra e limpar as opções | 2 condições repetidas e 2 severidades iguais | src/components/automation/RuleFormDialog.tsx:487, src/components/automation/constants.ts:22, src/components/automation/constants.ts:39 +4 | backlog |
| S32 | Traduzir ações dos modelos e severidade do histórico de regras | 3 telas da mesma área | src/components/RuleTemplateSelector.tsx:131, src/components/RuleTemplateSelector.tsx:150, src/components/RuleTemplateSelector.tsx:157 +2 | backlog |
| S33 | Fazer de Encerrar a ação principal da sessão de teste | 3 ações sem confirmação (promover sessão, promover uma, descartar) | src/pages/TestModePage.tsx:463, src/pages/TestModePage.tsx:462, src/pages/TestModePage.tsx:470 +3 | E102 |
| S34 | Ter um único botão claro para iniciar o teste | 2 botões iguais | src/components/testMode/TestModeDialog.tsx:73, src/pages/TestModePage.tsx:512, src/pages/TestModePage.tsx:447 +1 | backlog |
| S35 | Trocar termos técnicos e conter a lista de detecções do teste | 9 pontos | src/pages/TestModePage.tsx:432, src/pages/TestModePage.tsx:523, src/pages/TestModePage.tsx:537 +6 | backlog |
| S36 | Mostrar a taxa de EPI só quando houver dado | 1 cartão principal | src/hooks/usePPEDetection.ts:60, src/pages/PPEPage.tsx:184, src/components/ppe/ComplianceCard.tsx:47 | E103 |
| S37 | Corrigir acentos quebrados nos avisos de EPI | 3 mensagens | src/hooks/usePPEDetection.ts:427, src/hooks/usePPEDetection.ts:498, src/hooks/usePPEDetection.ts:538 | E142 |
| S38 | Fazer caber os nomes dos EPIs e usar EPI no lugar de PPE | 1 grade de botões e pelo menos 4 textos com PPE | src/components/ppe/PPEZonesTab.tsx:107, src/components/ppe/PPEZonesTab.tsx:114, src/components/ppe/PPEZonesTab.tsx:91 +3 | backlog |
| S39 | Trocar código de câmera por nome e explicar o Iniciar em EPI | Todas as violações listadas | src/components/ppe/PPEViolationsTab.tsx:57, src/pages/PPEPage.tsx:125, src/components/ppe/ComplianceCard.tsx:30 +1 | E103 |
| S40 | Não dizer que a zona foi salva quando a gravação falha | 1 fluxo (criar e editar) | src/components/zones/ZoneEditorSheet.tsx:173, src/components/zones/ZoneEditorSheet.tsx:174, src/pages/ZonesPage.tsx:86 | E117 |
| S41 | Orientar o desenho da zona e dizer o que falta | 3 formas e 1 botão | src/components/zones/ZoneEditorSheet.tsx:269, src/components/zones/ZoneEditorSheet.tsx:385, src/components/zones/ZoneEditorSheet.tsx:192 | E100 |
| S42 | Deixar visível o menu da zona e conter selos no cartão | Todos os cartões de zona (24) | src/components/zones/ZoneCard.tsx:77, src/components/zones/ZoneCard.tsx:59, src/components/zones/ZoneCard.tsx:53 +3 | E108 |
| S43 | Reduzir a faixa do topo e guiar quem ainda não tem câmera | 1 cabeçalho e 1 vazio | src/pages/zones/ZonesHeader.tsx:31, src/pages/zones/ZonesHeader.tsx:32, src/pages/ZonesPage.tsx:247 +2 | backlog |
| S44 | Trazer a tabela de esquemas para a primeira tela | 24 linhas, 0 visíveis | src/pages/AlarmSchemesPage.tsx:135, src/pages/AlarmSchemesPage.tsx:111, src/components/alarms/AlarmSchemeTable.tsx:102 +1 | E104 |
| S45 | Deixar Salvar esquema sempre à vista no formulário | 7 blocos de dia de cerca de 52 px | src/components/alarms/AlarmSchemeFormDialog.tsx:119, src/components/alarms/AlarmSchemeFormDialog.tsx:339, src/components/alarms/AlarmSchemeFormDialog.tsx:306 +2 | E104 |
| S46 | Limpar códigos e textos internos dos esquemas de alarme | 5 pontos | src/components/alarms/AlarmSchemeFormDialog.tsx:164, src/components/alarms/AlarmSchemeFormDialog.tsx:125, src/components/alarms/AdmissionCoverageCard.tsx:93 +2 | backlog |
| S47 | Dar cor de perigo a Excluir e avisar falha nos esquemas | 1 botão e 1 estado de erro | src/pages/AlarmSchemesPage.tsx:210, src/pages/AlarmSchemesPage.tsx:128, src/pages/AlarmSchemesPage.tsx:135 +1 | backlog |
| I01 | Fechar os buracos da grade em Análises | 1 fileira de 5 indicadores; 1 cartão com 261 px vazios em 1366 (341 com dados extremos) | src/pages/AnalyticsPage.tsx:541, src/pages/AnalyticsPage.tsx:543, src/pages/AnalyticsPage.tsx:614 +1 | backlog |
| I02 | Corrigir os rótulos de período, tipo e câmera em Análises | 1 período invertido, 1 legenda sem tradução, 1 barra sem rótulo | src/pages/AnalyticsPage.tsx:552, src/pages/AnalyticsPage.tsx:553, src/pages/AnalyticsPage.tsx:600 +3 | backlog |
| I03 | Mostrar o período inteiro e tirar o e-mail que não funciona | 1 seletor cortado; 1 opção de menu sem função | src/pages/AnalyticsPage.tsx:451, src/pages/AnalyticsPage.tsx:484, src/pages/AnalyticsPage.tsx:522 +1 | backlog |
| I04 | Caber os cartões no celular e usar contagem inteira nos eixos | 2 rótulos vazando; 3 eixos com decimal | src/components/recognition/RecognitionStatsCards.tsx:21, src/components/recognition/RecognitionStatsCards.tsx:41, src/components/recognition/RecognitionStatsCards.tsx:42 +4 | backlog |
| I05 | Trocar cinco gráficos vazios por um aviso só | 5 cartões vazios; 2 "picos" inventados pelo primeiro item da lista | src/components/RecognitionAnalytics.tsx:73, src/components/RecognitionAnalytics.tsx:163, src/components/RecognitionAnalytics.tsx:200 +2 | backlog |
| I06 | Fazer "Analisar agora" caber no celular | 89 px de rolagem lateral; 1 cartão órfão | src/pages/BehaviorDetectionPage.tsx:62, src/pages/BehaviorDetectionPage.tsx:64, src/pages/BehaviorDetectionPage.tsx:80 +1 | E024 |
| I07 | Mostrar nome, severidade e nota legíveis nas análises | 4 saídas cruas na mesma tela | src/components/behavior/useBehaviorAnalysis.ts:368, src/components/behavior/useBehaviorAnalysis.ts:385, src/components/behavior/BehaviorCharts.tsx:40 +3 | backlog |
| I08 | Compactar a lista de análises de comportamento | lista inteira em cartões de ~116 px, sem limite | src/pages/BehaviorDetectionPage.tsx:195, src/pages/BehaviorDetectionPage.tsx:196, src/components/behavior/BehaviorResultCard.tsx:45 | backlog |
| I09 | Quebrar as duas barras de botões do Reconhecimento Facial | 211 px de rolagem lateral; 3 botões cortados | src/pages/FaceRecognitionPage.tsx:142, src/components/MultiCameraRecognition.tsx:61, src/components/MultiCameraRecognition.tsx:79 +2 | E022 |
| I10 | Dar botão e destaque ao primeiro passo do reconhecimento | 1 vazio sem ação; 3 opções "Grid"; 1 "feeds" | src/components/MultiCameraRecognition.tsx:126, src/components/MultiCameraRecognition.tsx:173, src/components/MultiCameraRecognition.tsx:185 +3 | E092 |
| I11 | Mostrar as detecções recentes abaixo de 1024 px | 1 painel, único lugar com a lista de nomes nesta aba | src/components/recognition/DetectionSidebar.tsx:20, src/components/MultiCameraRecognition.tsx:182, src/components/MultiCameraRecognition.tsx:212 | backlog |
| I12 | Alinhar os filtros da Busca de faces | 8 blocos em 2 fileiras com 3 alturas; 2 réguas cobrindo o rótulo | src/components/faces/FaceSearchFilters.tsx:61, src/components/faces/FaceSearchFilters.tsx:82, src/components/faces/FaceSearchFilters.tsx:92 +5 | backlog |
| I13 | Dizer o que cada busca faz e o que falta para começar | 2 réguas com nome igual; 0 estado inicial; 1 falha exibida como zero | src/components/faces/ReferenceFaceMatchCard.tsx:73, src/components/faces/ReferenceFaceMatchCard.tsx:76, src/components/faces/ReferenceFaceMatchCard.tsx:131 +5 | backlog |
| I14 | Mostrar pelo menos 8 registros na primeira tela | 3 linhas visíveis (meta 8); 73 px por linha (meta 40 a 44) | src/pages/RecognitionLogsPage.tsx:132, src/pages/RecognitionLogsPage.tsx:139, src/components/recognition-logs/RecognitionLogsTable.tsx:57 +3 | E093 |
| I15 | Deixar os filtros de registros legíveis | 2 seletores ambíguos; 1 período escondido | src/pages/RecognitionLogsPage.tsx:139, src/pages/RecognitionLogsPage.tsx:156, src/pages/RecognitionLogsPage.tsx:170 +2 | E093 |
| I16 | Conter os indicadores e a foto nos registros | 3 textos vazando; 1 foto achatada por linha | src/components/recognition-logs/RecognitionStatsCards.tsx:52, src/components/recognition-logs/RecognitionStatsCards.tsx:63, src/components/recognition-logs/RecognitionStatsCards.tsx:64 +3 | backlog |
| I17 | Devolver o cadastro e a busca de placa ao celular | 185 px de rolagem lateral; 5 barras sem quebra | src/pages/LicensePlatePage.tsx:55, src/pages/LicensePlatePage.tsx:78, src/components/license-plate/VehiclesTab.tsx:63 +6 | E023 |
| I18 | Subir a busca de placa para o topo da primeira aba | busca a ~1.340 px; meta: primeira tela de 768 px | src/components/ALPRDashboard.tsx:164, src/components/ALPRDashboard.tsx:165, src/components/ALPRDashboard.tsx:166 +3 | E094 |
| I19 | Usar uma só situação para a mesma placa | 4 mapas de situação em 4 arquivos; 1 promessa sem função | src/components/alpr/ALPRVehicleHistory.tsx:44, src/components/alpr/ALPRVehicleHistory.tsx:58, src/components/license-plate/PlateDetectionList.tsx:51 +7 | backlog |
| I20 | Acertar eixos e vazio dos gráficos de placas | 3 eixos com fração; 2 dias sem rótulo; 2 vazios sem explicação | src/components/alpr/ALPRCharts.tsx:40, src/components/alpr/ALPRCharts.tsx:41, src/components/alpr/ALPRCharts.tsx:125 +3 | backlog |
| I21 | Impedir que nome de zona longo estoure o Mapa de Calor | 815 px de rolagem em 1366; 754 px em 375 | src/components/heatmap/HeatmapStatsCards.tsx:56, src/components/heatmap/HeatmapStatsCards.tsx:57, src/components/heatmap/HeatmapMatrixTab.tsx:67 | E030 |
| I22 | Tirar o título repetido e subir a matriz de calor | 2 títulos iguais; matriz a 649 px; 3 linhas visíveis | src/pages/HeatmapPage.tsx:30, src/components/heatmap/HeatmapHeader.tsx:47, src/components/heatmap/HeatmapHeader.tsx:48 +4 | backlog |
| I23 | Orientar quando não há zona no Mapa de Calor | 3 abas: 1 vazio sem ação e 2 sem vazio | src/components/heatmap/HeatmapMatrixTab.tsx:46, src/components/heatmap/HeatmapMatrixTab.tsx:49, src/components/HeatmapVisualization.tsx:255 +1 | backlog |
| I24 | Trazer "Gerar e baixar PDF" para a primeira tela | 1 ação principal fora da tela; colunas de 234 e 618 px | src/components/ReportsPanel.tsx:62, src/components/ReportsPanel.tsx:63, src/components/ReportsPanel.tsx:66 +2 | E095 |
| I25 | Marcar o período escolhido em Relatórios | 4 atalhos sem estado ativo; 1 selo que parece botão | src/components/reports/ReportDateSelector.tsx:36, src/components/reports/ReportDateSelector.tsx:39, src/components/ReportsPanel.tsx:57 +1 | backlog |
| I26 | Escrever nomes e situações em português no PDF | 3 colunas em 3 dos 4 relatórios | src/components/ReportsPanel.tsx:132, src/components/ReportsPanel.tsx:176, src/components/ReportsPanel.tsx:212 | backlog |
| I27 | Fazer "Exportar PDF" caber no Relatório Semanal | 109 px de rolagem lateral | src/pages/WeeklyReportPage.tsx:316, src/pages/WeeklyReportPage.tsx:331, src/pages/WeeklyReportPage.tsx:341 +1 | E025 |
| I28 | Pôr os gráficos antes de "Como é calculado" | 1 bloco de ~390 px antes do conteúdo principal; página de 1.933 px | src/pages/WeeklyReportPage.tsx:395, src/pages/WeeklyReportPage.tsx:398, src/components/reports/KpiMethodologyCard.tsx:160 +1 | backlog |
| I29 | Explicar a pizza e o tempo de resposta do Relatório Semanal | 1 gráfico sem legenda; 1 sigla; 1 zero sem medição | src/pages/WeeklyReportPage.tsx:226, src/pages/WeeklyReportPage.tsx:379, src/pages/WeeklyReportPage.tsx:380 +3 | backlog |
| I30 | Mostrar os botões de avaliar sem rolar | ação principal a ~890 px; dobra em 768 px | src/pages/EvaluationPage.tsx:295, src/pages/EvaluationPage.tsx:360, src/pages/EvaluationPage.tsx:371 +2 | backlog |
| I31 | Trocar siglas de avaliação por palavras | 7 rótulos técnicos em uma tela | src/pages/EvaluationPage.tsx:227, src/pages/EvaluationPage.tsx:273, src/pages/EvaluationPage.tsx:275 +4 | backlog |
| I32 | Separar "sem dado" de "nota zero" na avaliação | 2 indicadores vermelhos sem medição; 1 vazio com causa errada | src/pages/EvaluationPage.tsx:175, src/pages/EvaluationPage.tsx:176, src/pages/EvaluationPage.tsx:200 +3 | backlog |
| I33 | Levar da Produtividade à Jornada com um botão | 2 vazios sem botão; 2 filtros desligados | src/pages/ProductivityDashboardPage.tsx:230, src/pages/ProductivityDashboardPage.tsx:247, src/pages/ProductivityDashboardPage.tsx:273 +3 | backlog |
| I34 | Tratar "Tempo por Zona" sem dado e com mais de 6 pessoas | 6 caixas vazias; 2 de 8 pessoas omitidas na captura | src/components/journey/ZoneBreakdown.tsx:22, src/components/journey/ZoneBreakdown.tsx:23, src/components/journey/ZoneBreakdown.tsx:25 +1 | backlog |
| I35 | Alinhar os indicadores e nomear bem as ações da Jornada | 3 rótulos que viram frase; 2 ações sem trava; 2 horas sem data | src/pages/JourneyReportsPage.tsx:68, src/pages/JourneyReportsPage.tsx:72, src/pages/JourneyReportsPage.tsx:74 +6 | backlog |
| I36 | Encolher as zonas sem movimento no Fluxo | 24 mensagens repetidas; 9.512 px em 1366 e 23.100 px em 375 no extremo | src/pages/CollaboratorFlowMapPage.tsx:247, src/pages/CollaboratorFlowMapPage.tsx:248, src/pages/CollaboratorFlowMapPage.tsx:258 +2 | E109 |
| I37 | Tirar explicações de programador do Fluxo e da Produtividade | 5 textos em Fluxo e 1 em Produtividade | src/pages/CollaboratorFlowMapPage.tsx:164, src/pages/CollaboratorFlowMapPage.tsx:177, src/pages/CollaboratorFlowMapPage.tsx:315 +4 | backlog |
| I38 | Escrever unidade e nome por extenso nos cartões de meta | 2 unidades coladas; 2 nomes de meta cortados em 6 | src/pages/GoalsAlertsPage.tsx:132, src/pages/GoalsAlertsPage.tsx:317, src/pages/goals-alerts/CollaboratorKPICard.tsx:21 +4 | backlog |
| I39 | Deixar claro onde se define uma meta e o que a seta diz | 1 ação principal escondida; 6 setas ambíguas por cartão | src/pages/GoalsAlertsPage.tsx:167, src/pages/GoalsAlertsPage.tsx:168, src/pages/goals-alerts/CollaboratorKPICard.tsx:66 +4 | backlog |
| G01 | Trazer de volta o botão principal que sai da tela no celular | 3 telas, 5 linhas | src/pages/PeoplePage.tsx:65, src/pages/PeoplePage.tsx:77, src/pages/SettingsPage.tsx:60 +2 | E019 |
| G02 | Mostrar o nome inteiro no cartão do colaborador | 6 de 8 nomes medidos com 94 a 152 px cortados em 1366; no conteúdo extremo, 670 px | src/components/people/PersonCard.tsx:45, src/components/people/PersonCard.tsx:46, src/components/people/PersonCard.tsx:82 +1 | E031 |
| G03 | Subir a lista de colaboradores para a primeira tela | 1 faixa de cabeçalho + 3 contadores | src/pages/PeoplePage.tsx:63, src/pages/PeoplePage.tsx:99, src/components/people/PeopleStatsBar.tsx:10 +3 | E097 |
| G04 | Dar ordem e retorno ao formulário de cadastro com foto | 2 botões de foto com pesos diferentes, 2 erros só em aviso passageiro, 5 grupos sem respiro entre rótulo e cam | src/components/people/PersonFormDialog.tsx:313, src/components/people/PersonFormDialog.tsx:326, src/components/people/PersonFormDialog.tsx:170 +5 | E098 |
| G05 | Voltar para a página 1 quando a busca de colaboradores muda | 2 filtros (busca e Apenas ativos) e 2 modos (12 por grade, 10 por lista) | src/components/people/usePeopleData.ts:63, src/components/people/usePeopleData.ts:28, src/pages/PeoplePage.tsx:179 +2 | backlog |
| G06 | Encaixar a planta baixa na largura do celular | 1 grade sem coluna definida no celular; 284 px de texto cortado na faixa | src/pages/SitePlanPage.tsx:368, src/components/emap/CrossFloorAttentionBanner.tsx:45 | E027 |
| G07 | Colocar o mapa na primeira tela da planta baixa | 2 controles para a mesma escolha; 8 plantas = 2 fileiras em 1366 e 7 em 375 | src/pages/SitePlanPage.tsx:308, src/pages/SitePlanPage.tsx:321, src/pages/SitePlanPage.tsx:338 +3 | E096 |
| G08 | Tornar legível a coluna de atendimento da planta | até 6 itens na fila + 6 em Tempo em atenção, a mesma câmera repetida nos dois; 3 textos de regra interna | src/components/emap/TriageQueuePanel.tsx:185, src/components/emap/TriageQueuePanel.tsx:213, src/components/emap/TriageQueuePanel.tsx:227 +4 | backlog |
| G09 | Separar falha de planta não cadastrada | 2 mensagens contraditórias; 1 vazio sem botão; 1 campo de arquivo com texto do navegador | src/pages/SitePlanPage.tsx:346, src/pages/SitePlanPage.tsx:357, src/pages/SitePlanPage.tsx:362 +3 | backlog |
| G10 | Encaixar o cartão Avisos da rede no celular | 102 px de sobra medidos; 1 cabeçalho sem quebra; 4 ou mais origens cortadas em 12 a 68 px | src/components/collab/CollabNotificationsCard.tsx:74, src/components/collab/CollabNotificationsCard.tsx:94, src/components/collab/CollabNotificationsCard.tsx:126 | E017 |
| G11 | Acertar o peso dos botões na rede colaborativa | 2 botões vermelhos cheios por linha de tabela, 2 confirmações azuis, 2 "Sem ações" | src/components/collab/CollabInvitesCard.tsx:269, src/components/collab/CollabMembersCard.tsx:160, src/components/collab/CollabMembersCard.tsx:195 +4 | backlog |
| G12 | Enxugar o topo e alinhar o formulário de convite | 1 cartão para 1 seletor; 3 campos em 2 alturas; página de 9.384 px no normal e 68.490 px no extremo | src/pages/CollabNetworkPage.tsx:116, src/pages/CollabNetworkPage.tsx:120, src/pages/CollabNetworkPage.tsx:127 +3 | backlog |
| G13 | Distinguir falha de não participar de nenhuma rede | 1 falso vazio, 1 instrução sem ação, 1 frase sobre "lista do banco" | src/pages/CollabNetworkPage.tsx:106, src/pages/CollabNetworkPage.tsx:108, src/pages/CollabNetworkPage.tsx:110 +2 | backlog |
| G14 | Caber mais evidências por tela no registro probatório | 24 linhas de 155 px no normal (4.425 px de página) e 200 no extremo (31.705 px), sem páginas | src/components/evidence/EvidenceExportsTable.tsx:119, src/components/evidence/EvidenceExportsTable.tsx:116, src/components/evidence/EvidenceExportsTable.tsx:124 +3 | E099 |
| G15 | Não dizer que não há exportação quando a leitura falhou | 2 falsos vazios em 1 tela | src/pages/EvidenceExportsPage.tsx:88, src/pages/EvidenceExportsPage.tsx:98, src/pages/EvidenceExportsPage.tsx:125 +1 | backlog |
| G16 | Falar português claro no registro probatório | 2 nomes para 1 resultado, 1 palavra em inglês, 4 termos técnicos | src/pages/EvidenceExportsPage.tsx:148, src/components/evidence/EvidenceSealDialog.tsx:73, src/lib/evidence/exportRegistryView.ts:216 +3 | backlog |
| G17 | Explicar o que colar na conferência de atestado | 1 formulário; 193 px vazios em 1366 e 525 px em 1920 | src/pages/AttestationConferencePage.tsx:215, src/pages/AttestationConferencePage.tsx:216, src/pages/AttestationConferencePage.tsx:220 +2 | backlog |
| G18 | Corrigir "Administradors" e "Operadors" | 3 rótulos errados em 4 | src/pages/UserManagementPage.tsx:176, src/pages/UserManagementPage.tsx:47 | E142 |
| G19 | Mostrar os usuários antes dos contadores | 5 cartões para 5 números; cartões com 24 px em cima e 8 px embaixo | src/pages/UserManagementPage.tsx:170, src/pages/UserManagementPage.tsx:175, src/pages/UserManagementPage.tsx:184 +2 | backlog |
| G20 | Dizer de quem e para quê a função mudou | 5 textos com "role", 1 aviso errado em rebaixamento | src/pages/UserManagementPage.tsx:110, src/pages/UserManagementPage.tsx:111, src/pages/UserManagementPage.tsx:115 +4 | backlog |
| G21 | Organizar a tabela de permissões extras | 24 linhas sem limite; 1 coluna essencial escondida; 3 frases de regra interna | src/components/permissions/CapabilityGrantsCard.tsx:129, src/components/permissions/CapabilityGrantsCard.tsx:132, src/components/permissions/CapabilityGrantsCard.tsx:122 +3 | backlog |
| G22 | Aproximar cada opção do seu controle em Configurações | 5 abas usam o mesmo SettingRow; 4 valores repetidos na descrição e no controle | src/pages/SettingsPage.tsx:54, src/pages/SettingsPage.tsx:38, src/components/settings/SettingsSection.tsx:39 +4 | backlog |
| G23 | Avisar o que ainda não foi salvo e o que não carregou | 1 falha silenciosa, 2 consultas sem checar erro, 2 botões sem estado | src/components/settings/useSettingsData.ts:150, src/components/settings/useSettingsData.ts:85, src/components/settings/useSettingsData.ts:108 +2 | backlog |
| G24 | Dizer o que vai ser apagado na limpeza de dados | 3 ações, 1 texto genérico | src/pages/SettingsPage.tsx:145, src/pages/SettingsPage.tsx:147, src/pages/SettingsPage.tsx:156 +1 | E124 |
| G25 | Trocar termos técnicos das abas de Configurações | 6 linhas em 4 arquivos | src/components/settings/InsightFaceMigrationBanner.tsx:70, src/components/settings/InsightFaceMigrationBanner.tsx:74, src/components/settings/FaceSettingsTab.tsx:31 +3 | backlog |
| G26 | Deixar claro quem recebe os avisos | 4 canais e 4 níveis com o mesmo cartão; 3 listas de destinatários | src/components/notification-settings/ChannelsTab.tsx:82, src/components/notification-settings/ChannelsTab.tsx:93, src/components/notification-settings/ChannelsTab.tsx:114 +3 | backlog |
| G27 | Juntar os avisos de bloqueio do navegador | 2 avisos repetidos, 4 falsos botões | src/components/settings/NotificationSettingsPanel.tsx:141, src/components/settings/NotificationSettingsPanel.tsx:167, src/components/settings/NotificationSettingsPanel.tsx:206 +2 | backlog |
| G28 | Dar saída quando as preferências de aviso não carregam | 1 beco sem saída | src/pages/NotificationSettingsPage.tsx:46, src/pages/NotificationSettingsPage.tsx:49, src/components/notification-settings/useNotificationConfig.ts:60 +1 | backlog |
| G29 | Escrever as opções de aviso em linguagem comum | 7 linhas em 3 arquivos | src/components/settings/NotificationSettingsPanel.tsx:210, src/components/settings/NotificationSettingsPanel.tsx:218, src/components/settings/NotificationSettingsPanel.tsx:222 +3 | backlog |
| G30 | Manter lista de câmeras e configuração lado a lado | colunas de 384 e 2.012 px; no celular o painel vem depois de toda a lista | src/pages/StreamSettingsPage.tsx:171, src/pages/StreamSettingsPage.tsx:173, src/pages/StreamSettingsPage.tsx:204 +3 | E110 |
| G31 | Segurar nomes longos na lista de câmeras da transmissão | 2 ícones sem `shrink-0`, 2 textos sem corte, 1 selo repetido | src/pages/StreamSettingsPage.tsx:222, src/pages/StreamSettingsPage.tsx:224, src/pages/StreamSettingsPage.tsx:226 +3 | backlog |
| G32 | Deixar digitar os limites sem o número pular | 5 campos usam a mesma função; 2 têm mínimo acima de 1 | src/pages/StreamAlertThresholdsPage.tsx:114, src/pages/StreamAlertThresholdsPage.tsx:117, src/pages/StreamAlertThresholdsPage.tsx:235 +1 | backlog |
| G33 | Juntar os limites de alerta num formulário de uma tela | 3 cartões, 6 controles, 976 px de página | src/pages/StreamAlertThresholdsPage.tsx:121, src/pages/StreamAlertThresholdsPage.tsx:138, src/pages/StreamAlertThresholdsPage.tsx:158 +3 | backlog |
| G34 | Avisar quando os limites mostrados não são os salvos | 1 leitura sem estado de erro, 1 ação sem retorno | src/pages/StreamAlertThresholdsPage.tsx:45, src/pages/StreamAlertThresholdsPage.tsx:63, src/pages/StreamAlertThresholdsPage.tsx:162 +2 | backlog |
| G35 | Usar nomes comuns nos limites de alerta | 2 nomes para 1 tela; 4 termos técnicos; 3 campos sem ajuda | src/pages/StreamAlertThresholdsPage.tsx:130, src/components/sidebar/config/categories.ts:416, src/pages/StreamAlertThresholdsPage.tsx:175 +4 | backlog |
| G36 | Arrumar título, largura e botão da tela do Telegram | 2 títulos, 2 descrições, 1 botão esticado | src/pages/TelegramSettingsPage.tsx:12, src/pages/TelegramSettingsPage.tsx:14, src/pages/TelegramSettingsPage.tsx:16 +3 | backlog |
| G37 | Mostrar se o Telegram já está configurado | 2 botões apagados sem explicação, 1 falha silenciosa | src/components/telegram/useTelegramConfig.ts:52, src/components/telegram/useTelegramConfig.ts:63, src/components/telegram/useTelegramConfig.ts:104 +3 | backlog |
| G38 | Compactar a lista de agentes locais | 2 tabelas (agentes e descobertas até 200 linhas) sem limite; botões 2 px desencontrados | src/pages/LocalAgentsPage.tsx:245, src/pages/LocalAgentsPage.tsx:219, src/pages/LocalAgentsPage.tsx:215 +1 | backlog |
| G39 | Não anunciar "Nenhuma descoberta" enquanto carrega ou falha | 1 aba com 2 estados faltando; 2 contadores que viram 0 | src/pages/LocalAgentsPage.tsx:296, src/pages/LocalAgentsPage.tsx:359, src/pages/LocalAgentsPage.tsx:182 +1 | backlog |
| G40 | Facilitar a instalação e a leitura dos agentes | 2 comandos sem copiar, 3 ícones sem legenda, 5 termos técnicos | src/pages/LocalAgentsPage.tsx:389, src/pages/LocalAgentsPage.tsx:398, src/pages/LocalAgentsPage.tsx:154 +4 | backlog |
| P01 | Alinhar o botão de menu do celular aos ícones do topo | 1 botão em todas as telas com menu a 375 px | src/components/sidebar/components/SidebarMobile.tsx:29, src/components/Header.tsx:44 | backlog |
| P02 | Rolar o menu lateral até a tela aberta | 0 usos de scrollIntoView em src/components/sidebar; 5 das 8 telas de administração afetadas | src/components/sidebar/components/nav/NavItemLink.tsx:79, src/components/sidebar/hooks/useSidebarState.ts:83, src/components/sidebar/components/SidebarNav.tsx:43 | backlog |
| P03 | Parar de mostrar "0 Seguro" no menu quando a consulta falha | 7 contadores em 1 hook; 2 rótulos enganosos | src/hooks/useSidebarStatus.ts:139, src/hooks/useSidebarStatus.ts:142, src/components/sidebar/config/categories.ts:200 +2 | E129 |
| P04 | Dizer uma coisa só sobre a conexão | 3 indicadores de conexão na mesma tela | src/components/Header.tsx:68, src/hooks/useOnlineStatus.ts:13, src/components/OfflineIndicator.tsx:143 +1 | E129 |
| P05 | Trocar "20 CSP anomalias" por um aviso que se entende | 1 selo em todas as telas do administrador | src/components/admin/CspAnomalyBadge.tsx:74, src/components/admin/CspAnomalyBadge.tsx:44, src/components/admin/CspAnomalyBadge.tsx:83 | backlog |
| P06 | Diferenciar o aviso de pânico enviado do que falhou | 2 avisos (sucesso e falha) no mesmo vermelho | src/hooks/usePanicButton.ts:73, src/hooks/usePanicButton.ts:78, src/hooks/usePanicButton.ts:79 | E113 |
| P07 | Dar informação útil à faixa de status | 6 textos em 2 arquivos | src/lib/systemStatus.ts:100, src/lib/systemStatus.ts:63, src/lib/systemStatus.ts:66 +1 | backlog |
| P08 | Fazer "Ver Tour" parecer tour e não recarregar a tela | 2 botões (menu aberto e recolhido) no mesmo arquivo | src/components/sidebar/components/SidebarFooter.tsx:69, src/components/sidebar/components/SidebarFooter.tsx:28, src/components/Header.tsx:137 | backlog |
| P09 | Tirar as reticências falsas e avisar que há mais resultados na busca | 1 mensagem e 4 grupos (câmeras, alertas, pessoas, zonas) | src/components/GlobalSearch.tsx:203, src/components/GlobalSearch.tsx:141, src/components/GlobalSearch.tsx:142 | backlog |
| P10 | Avisar o navegador de que o tema é escuro | 0 usos de color-scheme no CSS; 16 campos date/time nativos | src/components/api-keys/ApiKeysPanel.tsx:160 | backlog |
| P11 | Pôr "Esqueceu a senha?" ao lado do campo Senha | 1 tela (/ e /auth) | src/pages/auth/AuthForms.tsx:111, src/pages/auth/AuthForms.tsx:61, src/pages/auth/AuthForms.tsx:66 | E105 |
| P12 | Mostrar o erro dentro da janela Recuperar senha | 1 janela, 4 pontos | src/pages/Auth.tsx:194, src/pages/Auth.tsx:368, src/pages/Auth.tsx:379 +1 | backlog |
| P13 | Manter na tela o motivo de a entrada ter falhado | 3 mensagens cruas em 1 arquivo | src/pages/Auth.tsx:109, src/pages/Auth.tsx:155, src/pages/Auth.tsx:181 +1 | backlog |
| P14 | Acertar respiro e texto da verificação em duas etapas | 1 estado da tela | src/pages/Auth.tsx:265, src/components/ui/card.tsx:44, src/pages/Auth.tsx:269 | backlog |
| P15 | Limpar restos de acabamento no cartão de entrada | 2 pontos | src/components/OAuthButtons.tsx:68, src/pages/auth/AuthForms.tsx:145 | backlog |
| P16 | Avisar quando o link de nova senha não vale mais | 1 tela | src/pages/ResetPasswordPage.tsx:36, src/pages/ResetPasswordPage.tsx:37, src/pages/ResetPasswordPage.tsx:70 | backlog |
| P17 | Dar à tela Nova senha a mesma cara da entrada | 1 tela, 4 diferenças em relação a /auth | src/pages/ResetPasswordPage.tsx:98, src/pages/ResetPasswordPage.tsx:106, src/pages/ResetPasswordPage.tsx:112 +2 | backlog |
| P18 | Explicar a falha ao entrar por link e dar um botão | 1 tela | src/pages/AuthCallback.tsx:88, src/pages/AuthCallback.tsx:92, src/pages/AuthCallback.tsx:125 | backlog |
| P19 | Encolher o selo "Mais popular" e alinhar os três planos | 1 selo e 3 cartões | src/pages/PricingPage.tsx:155, src/pages/PricingPage.tsx:151, src/pages/PricingPage.tsx:166 +1 | backlog |
| P20 | Abrir a aba Criar conta quando a pessoa vem dos planos | 3 caminhos de cadastro | src/pages/PricingPage.tsx:38, src/pages/PricingPage.tsx:55, src/pages/Auth.tsx:306 +1 | backlog |
| P21 | Corrigir as respostas da página de preços | 4 textos | src/pages/PricingPage.tsx:92, src/pages/PricingPage.tsx:88, src/pages/PricingPage.tsx:91 +1 | backlog |
| P22 | Refazer textos e tamanho da página não encontrada | 1 tela, também usada por /cls-report e /dev/loading-states em produção | src/pages/NotFound.tsx:54, src/pages/NotFound.tsx:68, src/pages/NotFound.tsx:121 +2 | backlog |
| P23 | Tirar a documentação da API do carregamento eterno | 1 tela; script.onerror com 0 usos | src/pages/ApiDocsPage.tsx:27, src/pages/ApiDocsPage.tsx:64, src/pages/ApiDocsPage.tsx:57 | backlog |
| P24 | Dizer a quem recebeu a prova o que fazer quando o link falha | 2 mensagens cruas em 1 tela | src/pages/EvidenceSharePage.tsx:130, src/pages/EvidenceSharePage.tsx:69, src/pages/EvidenceSharePage.tsx:196 +1 | backlog |
| P25 | Tirar do Perfil o que não é verdade | 4 números, 1 cargo e 2 chaves em 1 tela; iguais nos cenários normal, vazio e erro | src/pages/ProfilePage.tsx:181, src/pages/ProfilePage.tsx:301, src/pages/ProfilePage.tsx:305 +5 | E130 |
| P26 | Mostrar a foto ou as iniciais de verdade | 2 avatares; UserAvatar tem 1 uso, sem nome nem imagem | src/pages/ProfilePage.tsx:139, src/pages/ProfilePage.tsx:143, src/components/Header.tsx:129 +1 | E106 |
| P27 | Levar o Salvar para junto dos campos do Perfil | 1 tela; 2 botões primários ("Salvar" e "Exportar meus dados") | src/pages/ProfilePage.tsx:110, src/pages/ProfilePage.tsx:117, src/pages/ProfilePage.tsx:230 | backlog |
| P28 | Avisar quando o Perfil não carregou | 1 consulta | src/pages/ProfilePage.tsx:43, src/pages/ProfilePage.tsx:49, src/pages/ProfilePage.tsx:67 | E130 |
| P29 | Encurtar o topo da Ajuda | 1 tela | src/pages/HelpPage.tsx:39, src/pages/HelpPage.tsx:40, src/pages/HelpPage.tsx:57 +1 | backlog |
| P30 | Esconder da Ajuda o que ainda não existe | 10 botões desligados: 6 tutoriais, 1 chat e 3 recursos | src/pages/HelpPage.tsx:162, src/pages/HelpPage.tsx:192, src/pages/HelpPage.tsx:171 +4 | backlog |
| P31 | Fazer a busca da Ajuda responder em qualquer aba | 1 busca | src/pages/HelpPage.tsx:56, src/pages/HelpPage.tsx:76, src/pages/HelpPage.tsx:120 +1 | backlog |
| P32 | Acertar os atalhos e nomes citados na Ajuda | 5 atalhos e 1 resposta | src/pages/HelpPage.tsx:68, src/pages/help/helpData.ts:87, src/pages/help/helpData.ts:90 +1 | backlog |
| P33 | Fazer aparecer as barras do gráfico "Volume por dia" | 2 gráficos em 2 telas (Uso da API e Relatórios CSP) | src/pages/ApiUsageDashboardPage.tsx:152, src/pages/ApiUsageDashboardPage.tsx:155, src/pages/CspReportsDashboardPage.tsx:212 +2 | E034 |
| P34 | Parar a rolagem lateral de Relatórios CSP no celular | 2 telas | src/pages/CspReportsDashboardPage.tsx:145, src/pages/CspReportsDashboardPage.tsx:187, src/pages/OperationsPage.tsx:299 +2 | E028 |
| P35 | Distribuir e traduzir os números de Relatórios CSP | 6 cartões e 1 tabela | src/pages/CspReportsDashboardPage.tsx:125, src/pages/CspReportsDashboardPage.tsx:134, src/pages/CspReportsDashboardPage.tsx:139 +3 | backlog |
| P36 | Encolher as listas longas de Operações | 4 listas sem limite de exibição; medido com 24 registros simulados por lista | src/pages/OperationsPage.tsx:423, src/components/admin/PartitionBacklogTrendCard.tsx:201, src/components/admin/MaintenanceAlertsCard.tsx:143 +2 | E111 |
| P37 | Usar verde e português para "deu certo" em Operações | 10 pontos em 6 arquivos | src/pages/OperationsPage.tsx:281, src/pages/OperationsPage.tsx:282, src/pages/OperationsPage.tsx:330 +7 | backlog |
| P38 | Trocar nomes internos nos títulos de Operações | 6 títulos ou botões | src/components/security/EnvelopeEncryptionCard.tsx:61, src/components/security/VaultAuditTimeline.tsx:98, src/components/security/EnvelopeEncryptionCard.tsx:108 +3 | backlog |
| P39 | Não dizer "nenhum incidente" quando a Manutenção não carregou | 2 cartões recebem lista vazia sem saber do erro | src/pages/MaintenanceConsolePage.tsx:100, src/pages/MaintenanceConsolePage.tsx:104, src/pages/MaintenanceConsolePage.tsx:109 +2 | backlog |
| P40 | Paginar os incidentes de Manutenção e corrigir a contagem dos filtros | 1 lista e todos os filtros por responsável | src/components/maintenance/MaintenanceAlertsCard.tsx:168, src/components/maintenance/MaintenanceAlertsCard.tsx:149, src/components/maintenance/MaintenanceAlertsCard.tsx:171 +1 | backlog |
| P41 | Trocar as metáforas da Manutenção por frases diretas | 7 textos em 3 arquivos | src/components/maintenance/MaintenanceAlertsCard.tsx:100, src/components/maintenance/MaintenanceAlertsCard.tsx:109, src/components/maintenance/MaintenanceAlertsCard.tsx:230 +4 | backlog |
| P42 | Identificar o equipamento em Obediência ao comando | 1 cartão, até 12 linhas | src/components/maintenance/CommandReliabilityCard.tsx:112, src/components/maintenance/DeviceSilenceCard.tsx:141 | backlog |
| P43 | Compactar a lista de Feedback | 1 tela, até 200 cartões | src/pages/AdminFeedbackPage.tsx:146, src/pages/AdminFeedbackPage.tsx:163, src/pages/AdminFeedbackPage.tsx:141 +2 | backlog |
| P44 | Acertar erro, vazio e confirmação em Feedback | 1 tela, 3 estados | src/pages/AdminFeedbackPage.tsx:132, src/pages/AdminFeedbackPage.tsx:109, src/pages/AdminFeedbackPage.tsx:121 +1 | backlog |
| P45 | Mostrar "relatório ainda não publicado" em Cobertura | 1 tela, igual nos 5 cenários capturados | src/pages/CoveragePage.tsx:28, src/pages/CoveragePage.tsx:34, src/pages/CoveragePage.tsx:125 +1 | backlog |
| X01 | Parar de cortar a borda direita do menu lateral | 1 componente; 66 de 78 telas | src/components/ui/scroll-area.tsx:15, src/components/sidebar/components/SidebarNav.tsx:43 | E003 |
| X02 | Criar a página de referência do design system | 0 páginas de referência; 1 rota de desenvolvimento já existe como modelo | src/App.tsx:1023, src/pages/LoadingStatesChecklistPage.tsx:1 | E149 |
| X03 | Quebrar as filas de botões nas sete telas que ainda rolam para o lado | 9 filas em 7 telas | src/components/admin/CameraHealthCard.tsx:109, src/components/security/VaultAuditTimeline.tsx:117, src/components/collab/CollabNotificationsCard.tsx:94 +6 | E017 |
