# 🧪 Guia de Testes - VISÃO

## Estrutura de Testes

Quatro suítes independentes:

| Suíte                      | Onde                                       | Runner                      | Comando                        |
| -------------------------- | ------------------------------------------ | --------------------------- | ------------------------------ |
| Unitário e componente      | `src/**/__tests__/`, `src/**/*.test.ts(x)` | Vitest + Testing Library    | `npm run test`                 |
| Ponta a ponta no navegador | `tests/e2e/*.spec.ts`                      | Playwright                  | `npm run test:e2e`             |
| Edge functions (Deno)      | `supabase/functions/**/*_test.ts`          | `deno test`                 | `deno test supabase/functions` |
| Isolamento de dados (RLS)  | `tests/rls/`                               | Vitest contra o banco local | `npm run db:check:rls`         |

Configuração global do Vitest: `src/test/setup.ts`.

## Executando Testes

```bash
# Todos os testes
npm run test

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

## Padrões

### Componentes

```tsx
import { render, screen } from '@testing-library/react';
import Component from '../Component';

describe('Component', () => {
  it('renders correctly', () => {
    render(<Component />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });
});
```

### Hooks

```tsx
import { renderHook, act } from '@testing-library/react';
import { useHook } from '../useHook';

describe('useHook', () => {
  it('returns correct value', () => {
    const { result } = renderHook(() => useHook());
    expect(result.current).toBeDefined();
  });
});
```

## Cobertura — a trava real

Não existe meta aspiracional de 80%: a cobertura é travada pelo **piso medido**, gravado em
`coverage-baseline.json` (versionado). O CI roda `npm run coverage:ci` e depois
`npm run coverage:check`, que compara o resultado com o piso de cada métrica e falha se a queda
passar de `tolerancePp` pontos percentuais.

Para subir o piso depois de uma melhora real de cobertura:

```bash
npm run coverage:baseline   # regrava coverage-baseline.json
```

O piso nunca é reduzido para fazer o CI passar — se a cobertura caiu, o código perdeu teste.
