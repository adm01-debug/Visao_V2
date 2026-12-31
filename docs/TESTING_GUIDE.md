# 🧪 Guia de Testes

## Estrutura de Testes

```
tests/
├── unit/           # Testes unitários
├── integration/    # Testes de integração
├── e2e/           # Testes end-to-end (Cypress)
└── performance/   # Testes de performance
```

## Executar Testes

### Unit Tests (Vitest)

```bash
# Todos os testes
npm run test

# Modo watch
npm run test -- --watch

# Cobertura
npm run coverage
```

### E2E Tests (Playwright)

```bash
# Interface gráfica
npx playwright test --ui

# Headless
npm run test:e2e
```

## Padrões de Teste

### Hook Tests

```typescript
import { renderHook, act } from '@testing-library/react';
import { useCamera } from '../useCamera';

describe('useCamera', () => {
  it('should initialize with empty cameras', () => {
    const { result } = renderHook(() => useCamera());
    expect(result.current.cameras).toEqual([]);
  });
});
```

### Component Tests

```typescript
import { render, screen } from '@testing-library/react';
import { Button } from '../Button';

describe('Button', () => {
  it('should render correctly', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });
});
```

## Cobertura Mínima

| Tipo       | Meta |
| ---------- | ---- |
| Statements | 80%  |
| Branches   | 70%  |
| Functions  | 80%  |
| Lines      | 80%  |

## Mocking

### Supabase

```typescript
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockResolvedValue({ data: [], error: null }),
  },
}));
```

### Chamadas ao backend

Não há servidor de mock HTTP: o padrão é mockar o cliente Supabase com `vi.mock` e devolver a
resposta que o teste precisa:

```typescript
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockResolvedValue({ data: [], error: null }),
    })),
  },
}));
```

Para ponta a ponta de verdade, use o Playwright em `tests/e2e` — nada de servidor de mock.
