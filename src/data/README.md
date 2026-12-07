# Dados estáticos do VISÃO (data/)

## Arquivos

### `ruleTemplates.ts`

Templates de regra usados pelo seletor de regras (`RuleTemplateSelector.tsx`) e pelo
assistente de cadastro de câmera (`CameraSetupWizard.tsx`). **Em uso ativo.**

### Removidos

`mockRules.ts` e `mockData.ts` foram apagados. O primeiro servia só ao extinto
`rule-editor/`; o segundo, como o texto abaixo já registrava, não era importado por
nenhuma tela e foi a origem das câmeras-fantasma em produção. A lista de condições do
editor agora vive em `src/components/automation/constants.ts`, derivada de
`CONDITION_EVENT_MAP` do motor (`process-automation-rules/engine.ts`).

### Não existem

`sampleData.ts` e `testData.ts` nunca existiram neste repositório. Os fixtures de teste
ficam ao lado de cada teste (`__tests__/`) ou em `src/test/`.

## Uso

```ts
import { ruleTemplates } from '@/data/ruleTemplates';
```

Prefira importar o arquivo direto; o barrel `index.ts` existe só por compatibilidade.

---

_Atualizado em 05/12/2026_
