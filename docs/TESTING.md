# 🧪 Guia de Testes - VISÃO

## Estrutura de Testes

```
src/
├── components/__tests__/   # Testes de componentes
├── hooks/__tests__/        # Testes de hooks
└── test/setup.ts           # Configuração global
```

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

## Cobertura

Não existe piso fixo de 80%. O gate compara a cobertura atual com
`coverage-baseline.json` (versionado) e reprova **regressão** acima de
`tolerancePp` (0,50 pp por padrão) em cada métrica:

```bash
npm run coverage          # roda Vitest com cobertura e gera o relatório
npm run coverage:check    # compara com o baseline (é o que a CI roda)
npm run coverage:baseline # regrava o baseline após melhoria real
```

O baseline de 2026-07-26 registra statements 7,92%, branches 6,36%,
functions 5,15% e lines 8,71% — é o piso de hoje, não uma meta. Também
rodam neste repositório: Playwright (`npm run test:e2e:ci`), Deno para as
edges (`deno test supabase/functions`) e as policies em `tests/rls`.
