# Dados estáticos do VISÃO (data/)

## Arquivos

### `ruleTemplates.ts`

Templates de regra usados pelo seletor de regras (`RuleTemplateSelector.tsx`) e pelo
assistente de cadastro de câmera (`CameraSetupWizard.tsx`). **Em uso ativo.**

### `mockRules.ts`

Regras de exemplo (aglomeração, intrusão, reconhecimento) e o mapa `conditionTypeLabels`
usado pelo editor de regras (`rule-editor/RuleEditorConstants.ts`). **Em uso ativo**
apenas pelos rótulos; a lista `mockRules` é dado de exemplo — não é gravada no banco.

### `mockData.ts`

Câmeras/alertas de demonstração (`mockCameras`, `mockAlerts`). **Não é importado por
nenhuma tela.** Fica como referência de formato; o app sempre lê do Supabase. Foi o
conteúdo deste arquivo que gerou as câmeras-fantasma em produção no passado (ver N-007
no inventário) — por isso nada aqui deve virar seed.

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
