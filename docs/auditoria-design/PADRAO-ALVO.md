# PADRÃO-ALVO — VISÃO V2

Como cada coisa deve ficar. O padrão foi escolhido a partir do que **já predomina no código**, para a mudança ser a menor possível. Identidade (azul elétrico sobre fundo escuro, fontes Inter e JetBrains Mono, ícones lucide, cantos de 12 px) **não muda**.

As etapas do [PLANO-150.md](./PLANO-150.md) citam os nomes daqui. Os números que justificam cada decisão estão na [AUDITORIA.md](./AUDITORIA.md).

- **Parte A — Regra comum**: escala, espaço, proporção, estados. Serve para os outros sistemas da empresa.
- **Parte B — Próprio do VISÃO**: cores, severidades, marca. Só vale aqui.
- **Parte C — Tabela de migração**: valor atual → token.

---

## Parte A — Regra comum

### A1. Tela de trabalho x tela de vitrine

| Classe       | Telas                                                                                                 | Corpo | Título de página | Teto de tamanho                 |
| ------------ | ----------------------------------------------------------------------------------------------------- | ----- | ---------------- | ------------------------------- |
| **Trabalho** | todas as rotas com menu, mais `/dispositivos`, `/monitor/:id`, `/docs/api` e `/share/evidence/:token` | 14 px | 24 px            | 30 px, só em número de destaque |
| **Vitrine**  | `/`, `/auth`, `/reset-password`, `/precos`, `/acesso-negado`, `/auth/callback` e a página 404         | 16 px | 24 a 36 px       | 48 px, um por tela              |

Em tela de trabalho o tamanho é fixo: não cresce com a largura da janela.

### A2. Escala de texto — 8 papéis

| Papel (classe)       | Tamanho / linha | Peso | Tracking | Onde usa                                     | Situação                                                    |
| -------------------- | --------------- | ---- | -------- | -------------------------------------------- | ----------------------------------------------------------- |
| `text-showcase`      | 36 / 44         | 700  | -0.02em  | título de vitrine                            | criar                                                       |
| `text-stat`          | 30 / 36         | 700  | -0.01em  | número de destaque, com `tabular-nums`       | existe em `src/index.css:610`, sem uso; tirar o `font-mono` |
| `text-page-title`    | 24 / 32         | 700  | -0.01em  | o único `h1` da tela                         | existe em `src/index.css:627`                               |
| `text-section-title` | 18 / 28         | 600  | -0.01em  | `h2`, título de modal                        | existe em `src/index.css:623`, sem uso                      |
| `text-card-title`    | 16 / 24         | 600  | 0        | título de card e de painel                   | criar                                                       |
| `text-body`          | 14 / 20         | 400  | 0        | corpo, célula de tabela, botão (500)         | equivale a `text-sm`                                        |
| `text-label`         | 14 / 20         | 500  | 0        | rótulo de campo, item de menu                | equivale a `text-sm font-medium`                            |
| `text-caption`       | 12 / 16         | 400  | 0        | apoio, data, badge (500), legenda de gráfico | equivale a `text-xs`                                        |

Regras:

- **Nada abaixo de 12 px.** Se não cabe com 12 px, o problema é o espaço ou o texto, não a letra.
- Campo de digitação e seletor têm **16 px no celular** (`text-base md:text-sm`), para o iPhone não dar zoom sozinho.
- Uma tela tem um `h1`. O título da página não se repete no cabeçalho fixo.
- Pesos: 400, 500, 600 e 700. Nenhum outro é carregado.
- Inter em tudo. JetBrains Mono só em código, IP, MAC, identificador e hash.
- Coluna numérica: `tabular-nums text-right`.
- Texto corrido com no máximo 75 caracteres por linha (`max-w-prose`).

### A3. Espaço

Escala única: **4, 8, 12, 16, 24, 32, 48, 64 px** (`1, 2, 3, 4, 6, 8, 12, 16`). O degrau de 2 px (`0.5`) só vale dentro de badge.

| Token de uso               | Valor                                      | Classe                                      |
| -------------------------- | ------------------------------------------ | ------------------------------------------- |
| Margem da página           | 16 px no celular, 24 px a partir de 768 px | `p-4 md:p-6`, aplicada só pelo `MainLayout` |
| Entre seções da página     | 24 px                                      | `space-y-6`                                 |
| Entre cards da mesma grade | 16 px                                      | `gap-4`                                     |
| Dentro do card             | 16 px                                      | `p-4`                                       |
| Dentro do modal            | 24 px                                      | `p-6`                                       |
| Entre campos do formulário | 16 px                                      | `space-y-4`                                 |
| Rótulo → campo             | 8 px                                       | `space-y-2`                                 |
| Ícone → texto              | 8 px                                       | `gap-2`                                     |

### A4. Largura e grade

- O contêiner é um só: `PageContent`, em `src/components/layout/MainLayout.tsx`. Nenhuma página declara `container`, `mx-auto`, `max-w-*`, `px-*` ou `py-*` por conta própria.
- Lista, painel, mapa e grade de câmeras: **largura útil inteira**.
- Formulário, configuração e detalhe curto: `maxWidth="md"` (1024 px), **centralizado**.
- Cards da mesma fileira têm a mesma altura (`items-stretch` na grade, `h-full` no card).
- Sobrou coluna? A grade usa o número de colunas que divide a quantidade de itens.
- Imagem e vídeo com proporção travada: `aspect-video` em câmera, `aspect-square` em rosto, `object-cover`.
- Breakpoints em uso: `sm` 640, `md` 768, `lg` 1024, `xl` 1280.

### A5. Controles

| Tamanho                  | Altura | Uso                                           |
| ------------------------ | ------ | --------------------------------------------- |
| `xs` / `icon-xs` (criar) | 32 px  | dentro de tabela, card denso e barra de vídeo |
| `sm`                     | 36 px  | barra de ferramentas e filtros                |
| `default` / `icon`       | 40 px  | formulário e ação principal                   |

- Campo e botão na mesma linha têm a mesma altura.
- No toque, a área é de **44 × 44 px** (o desenho pode ser menor, a área não). No cabeçalho do celular são 7 botões em 375 px: 44 de altura por 40 de largura. Em qualquer tela, no mínimo 24 × 24 px.
- Hierarquia: `default` (um por tela) → `outline` → `ghost`; `destructive` só para o que apaga ou interrompe.
- Estados obrigatórios: normal, hover, foco visível (`ring-2 ring-ring ring-offset-2`), pressionado, desativado, carregando e, em campo, erro.
- Botão com ação em andamento mostra o giro e fica desativado (`loading`).

### A6. Forma, camada e movimento

| Dimensão | Tokens                                                                                                                                                     |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Raio     | `rounded-sm` 8 px (badge, item de lista) · `rounded-md` 10 px (botão, campo) · `rounded-lg` 12 px (card, modal) · `rounded-full` (avatar, ponto de estado) |
| Sombra   | `shadow-sm` card · `shadow-md` menu suspenso · `shadow-lg` modal e botão flutuante                                                                         |
| Borda    | 1 px `border-border`; em controle, `border-input`                                                                                                          |
| Camada   | `z-base` 10 · `z-sticky` 20 · `z-header` 30 · `z-overlay` 40 · `z-modal` 50 · `z-toast` 100                                                                |
| Duração  | 150 ms (cor, foco) · 200 ms (padrão) · 250 ms (painel e gaveta)                                                                                            |
| Curva    | `ease-out`                                                                                                                                                 |

Animação decorativa some com `prefers-reduced-motion`. Troque `transition-all` pela propriedade que de fato muda (`transition-colors`, `transition-transform`).

### A7. Ícones

- Só `lucide-react`, espessura 2.
- 16 px ao lado de texto · 20 ou 24 px solto · 48 px em estado vazio · 12 px só dentro de badge ou legenda de 12 px.
- Ícone sozinho em botão tem nome (`aria-label`) e dica (`Tooltip`).

### A8. Padrões de tela

| Padrão                                    | Regra                                                                                                                                                       |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cabeçalho de página (`PageHeader`, criar) | `h1` + descrição de uma linha à esquerda, ações à direita; no máximo 72 px de altura no notebook                                                            |
| Números de destaque (`StatsCard`)         | um componente só; rótulo 12 px, número 30 px, altura de até 96 px, quatro por fileira                                                                       |
| Tabela                                    | `@/components/ui/table`; cabeçalho fixo; linha de 40 a 44 px; texto à esquerda, número à direita; corte com `title`; ao menos 8 linhas visíveis em 1366×768 |
| Formulário                                | uma coluna, rótulo sempre visível, erro abaixo do campo dizendo como corrigir, obrigatório marcado                                                          |
| Vazio                                     | `@/components/ui/EmptyState`: ícone, frase, o que fazer em seguida                                                                                          |
| Carregando                                | esqueleto com a forma do conteúdo; giro só dentro de botão                                                                                                  |
| Erro                                      | frase clara + "Tentar novamente"; nunca texto técnico cru                                                                                                   |
| Confirmação                               | `@/components/ui/ConfirmDialog` citando o item pelo nome; nunca `window.confirm`                                                                            |
| Aviso rápido                              | `sonner`, um sistema só                                                                                                                                     |
| Modal                                     | `max-w-lg` padrão, `max-w-2xl` com formulário longo; altura máxima de 85% da tela, com rolagem interna; ações sempre à vista                                |
| Flutuantes                                | não cobrem conteúdo: a página reserva espaço no fim                                                                                                         |

### A9. Texto

Português do Brasil, um termo por conceito, verbo no botão ("Salvar", "Exportar"), só a primeira letra maiúscula, data `dd/mm/aaaa`, hora `HH:mm`, número com `Intl.NumberFormat('pt-BR')`: `1.234,5` e `R$ 1.234,56`.

| Usar                        | Em vez de              |
| --------------------------- | ---------------------- |
| Colaboradores               | Pessoas                |
| Análises                    | Analytics              |
| Linha do tempo              | Timeline               |
| Reprodução                  | Playback               |
| Histórico de reconhecimento | Logs de reconhecimento |
| Função                      | Role                   |
| Transmissão                 | Stream                 |

"Dashboard" continua "Dashboard": já é o nome que as pessoas usam.

### A10. Tela aprovada

Uma tela só passa quando, em **375, 1366 e 1920 px** e com conteúdo extremo (nome de 80 caracteres, número de 9 dígitos, lista vazia, 1 item, centenas):

1. não há área morta;
2. nada estoura, corta, sobrepõe ou rola para o lado;
3. o maior elemento é o mais importante para a tarefa.

---

## Parte B — Próprio do VISÃO

### B1. Duas camadas de cor

As cores já vivem como variáveis HSL em `src/index.css` (valor por tema) e são expostas por nome em `tailwind.config.ts`. Tela só usa o **nome semântico**. Valor literal (`#hex`, `hsl(217 …)`) só existe em `src/index.css`.

| Papel      | Token                                                                                |
| ---------- | ------------------------------------------------------------------------------------ |
| Fundos     | `background` · `card` · `popover` · `muted` · `surface-*`                            |
| Texto      | `foreground` · `muted-foreground` (sempre sem opacidade)                             |
| Ação       | `primary`                                                                            |
| Estado     | `success` · `warning` · `destructive`; como **texto**, a versão `-soft`              |
| Severidade | `severity-critical` · `-high` · `-medium` · `-low`; como **texto**, a versão `-soft` |
| Contorno   | `border` (decorativo) · `input` (contorno de controle) · `ring` (foco)               |

`border` é só separador decorativo e pode ficar discreto. O contorno de campo (`input`) precisa de 3:1.

### B2. Valores que mudam, por tema

Calculados pela fórmula de contraste da WCAG sobre `card`, `background`, `muted` e sobre a própria cor a 10% (no claro, também a 15%, que é o fundo dos selos). Entre parênteses, o contraste que resulta. "—" = já passa.

| Token                                     | Escuro (padrão)      | Claro                | SOC                  | Midnight             | Contraste          | Industrial           |
| ----------------------------------------- | -------------------- | -------------------- | -------------------- | -------------------- | ------------------ | -------------------- |
| `--input` (≥ 3)                           | `228 18% 44%` (3,04) | `220 13% 58%` (3,09) | `220 16% 42%` (3,06) | `230 18% 44%` (3,02) | `0 0% 37%` (3,02)  | `30 8% 40%` (3,01)   |
| `--success-foreground` → `228 25% 8%`     | (8,18)               | (6,50)               | (8,09)               | (6,59)               | (10,97)            | (5,94)               |
| `--destructive-foreground` → `228 25% 8%` | —                    | —                    | —                    | —                    | (5,17)             | —                    |
| `--primary-foreground`                    | —                    | —                    | —                    | `228 25% 8%` (5,59)  | —                  | —                    |
| `--muted-foreground` (≥ 4,5)              | —                    | —                    | —                    | `210 20% 55%` (4,58) | —                  | `30 5% 55%` (4,52)   |
| `--success-soft` (criar)                  | = `success` (6,57)   | `142 71% 27%` (4,71) | = `success` (6,58)   | = `success` (5,44)   | = `success` (9,67) | = `success` (4,69)   |
| `--warning-soft` (criar)                  | = `warning` (7,00)   | `38 92% 30%` (4,62)  | = `warning` (8,58)   | = `warning` (7,16)   | = `warning` (9,98) | = `warning` (7,72)   |
| `--severity-high-soft` (criar)            | = atual (4,91)       | `20 70% 38%` (4,68)  | = atual (4,97)       | = atual (4,95)       | = atual (5,20)     | = atual (4,66)       |
| `--severity-medium-soft` (criar)          | = atual (7,26)       | `42 75% 30%` (4,60)  | = atual (7,36)       | = atual (7,34)       | = atual (8,11)     | = atual (6,89)       |
| `--severity-low-soft` (criar)             | = atual (4,52)       | `217 55% 45%` (4,62) | = atual (4,58)       | = atual (4,55)       | = atual (4,81)     | `217 60% 62%` (4,66) |

No claro com modo daltônico ligado, as cinco versões `-soft` têm valores próprios, dados na etapa que as cria.

### B3. Marca

Escudo azul 40 px no menu lateral e 48 px no login. Botão de pânico vermelho, redondo, 56 px, sempre no canto inferior direito. O botão de feedback não fica por cima de conteúdo nem do pânico.

---

## Parte C — Migração: valor atual → token

As contagens são de `src/` (1.081 arquivos, sem testes) no commit `38e80f1`; até o `c6034bc` nenhuma linha mudou mais que 6 usos.

### C1. Texto

| Hoje                                                           | Usos     | Vira                                             |
| -------------------------------------------------------------- | -------- | ------------------------------------------------ |
| `text-[8px]`, `text-[9px]`, `text-[10px]`, `text-[11px]`       | 390      | `text-caption` (12 px)                           |
| `text-[…rem]`                                                  | 3        | papel mais próximo, nunca abaixo de 12 px        |
| `fontSize` 9 a 11 em gráfico                                   | 32 de 42 | 12                                               |
| `CardTitle` sem tamanho (24 px por herança)                    | 115      | `text-card-title`, no próprio componente         |
| `CardTitle` com `text-3xl` / `text-2xl`                        | 7        | número: `text-stat` · título: `text-card-title`  |
| `CardTitle` com `text-lg` / `text-xl`                          | 20       | `text-card-title`                                |
| `h1` com `text-3xl`, `text-xl` ou peso 600 em tela de trabalho | 9, 4 e 9 | `text-page-title`                                |
| `text-4xl` a `text-7xl`                                        | 6        | vitrine: `text-showcase` · trabalho: `text-stat` |
| `font-light` (300) e `font-extrabold` (800)                    | 0        | parar de carregar                                |

### C2. Espaço, forma e camada

| Hoje                                                   | Usos      | Vira                                                   |
| ------------------------------------------------------ | --------- | ------------------------------------------------------ |
| passo `1.5` (6 px)                                     | 252       | `2` (8 px); em badge, `1`                              |
| passo `2.5` (10 px)                                    | 59        | `3` (12 px)                                            |
| passo `3.5` (14 px)                                    | 4         | `4` (16 px)                                            |
| passo `5` (20 px)                                      | 20        | `6` (24 px); dentro de card, `4`                       |
| passo `9` e `10`                                       | 34        | `8` ou `12`; recuo de ícone em campo continua `pl-9`   |
| `rounded` (4 px)                                       | 158       | `rounded-sm`                                           |
| `rounded-xl`, `rounded-2xl`, `rounded-3xl`             | 75        | `rounded-lg`                                           |
| `z-50`                                                 | 38        | `z-modal`; no que não é janela, `z-header` ou `z-base` |
| `z-[60]`, `z-[100]`, `z-[200]`, `z-[9998]`, `z-[9999]` | 9         | `z-toast`; nas ferramentas de depuração pode ficar     |
| `duration-300`, `500`, `700`                           | 46, 8 e 1 | `duration-200`; gaveta, 250 ms                         |
| `transition-all`                                       | 90        | a propriedade que muda                                 |

### C3. Controles e ícones

| Hoje                                    | Usos        | Vira                                                         |
| --------------------------------------- | ----------- | ------------------------------------------------------------ |
| `h-6`, `h-7`, `h-8` avulsos em `Button` | 133         | `size="xs"` ou `size="icon-xs"`                              |
| `h-9` avulso em `Button` ou campo       | 9           | `size="sm"`                                                  |
| `<button>` nativo com visual próprio    | 70          | `Button`, salvo onde o elemento é o próprio card ou marcador |
| `<table>` nativa                        | 26          | `@/components/ui/table`                                      |
| ícone de 14 px (`3.5`)                  | 152         | 16 px                                                        |
| ícone de 10 px (`2.5`)                  | 14          | 12 px, só em badge                                           |
| ícone de 28 px (`7`)                    | 13          | 24 px                                                        |
| ícone de 40 px (`10`) em estado vazio   | parte de 47 | 48 px                                                        |

### C4. Cor

| Hoje                                                                                                                  | Vira                          |
| --------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `text-destructive` como texto                                                                                         | `text-destructive-soft`       |
| `text-severity-critical` como texto                                                                                   | `text-severity-critical-soft` |
| `text-success`, `text-warning`, `text-severity-*` como texto, inclusive por extenso (`text-[hsl(var(--severity-…))]`) | a versão `-soft`              |
| `text-muted-foreground/40` a `/80`                                                                                    | `text-muted-foreground`       |
| paleta crua (`bg-green-500`…)                                                                                         | token semântico equivalente   |
| `hsl(…)` e `#hex` em gráfico                                                                                          | `hsl(var(--token))`           |

### C5. Componentes

| Duplicatas                                                    | Fica                             |
| ------------------------------------------------------------- | -------------------------------- |
| `EmptyState` (3, mais 1 cópia dentro de `FaceWatchlistPanel`) | `@/components/ui/EmptyState`     |
| `LoadingSpinner` (3)                                          | `@/components/ui/LoadingSpinner` |
| `SearchInput` (3)                                             | `@/components/ui/SearchInput`    |
| `ConfirmDialog` (2)                                           | `@/components/ui/ConfirmDialog`  |
| `Tooltip` (3 fora de `ui/`)                                   | `@/components/ui/tooltip`        |
| `StatCard` (3) e `StatsCard`                                  | `@/components/StatsCard`         |
| `use-toast` e `sonner`                                        | `sonner`                         |
