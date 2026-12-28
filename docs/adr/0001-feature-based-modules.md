# ADR 0001: Módulos Baseados em Features (Feature-based Architecture)

## Status

Aceito

## Contexto

O projeto VISÃO cresceu rapidamente, ultrapassando 700 arquivos. Uma estrutura puramente técnica (components/ hooks/ pages/) torna-se difícil de navegar e propicia o acoplamento indevido entre domínios distintos (ex: Alertas vs. Reconhecimento Facial).

## Decisão

Adotamos uma arquitetura baseada em features. Cada funcionalidade principal deve ter seu próprio diretório em `src/components/`, contendo seus subcomponentes, hooks específicos e tipos locais.

**Regras de Dependência:**

1. Componentes de uma feature (ex: `src/components/alerts/`) só podem importar de outras features se for através de bibliotecas compartilhadas (`src/lib/`) ou componentes de UI genéricos (`src/components/ui/`).
2. Páginas (`src/pages/`) servem como orquestradores que compõem múltiplas features.

## Consequências

- **Positivas:** Maior manutenibilidade, facilidade de encontrar código relacionado, desacoplamento.
- **Negativas:** Requer disciplina para não criar dependências circulares entre features.
- **Neutral:** Aumenta ligeiramente a profundidade da árvore de diretórios.

## Adoção parcial (2026-12-26)

A regra vale para **arquivo novo**: todo componente criado a partir de agora nasce dentro da feature
em `src/components/<dominio>/`. Os componentes que já estão na raiz de `src/components/` não serão
movidos em bloco — a movimentação acontece por feature, quando ela for tocada, para não abrir um
diff enorme sem ganho de comportamento.

O motor de tradução foi removido em 2026-12-10. O sistema atende apenas **pt-BR**, conforme
[`docs/LANGUAGE_POLICY.md`](../LANGUAGE_POLICY.md); as pastas `src/i18n/` e os guias de tradução
não existem mais.
