# Accessibility Guide (WCAG 2.1 AA)

## Keyboard Navigation

All interactive elements must be keyboard accessible:

- Tab to navigate
- Enter/Space to activate
- Escape to close modals
- Arrow keys for lists

## Focus Management

Use `src/lib/accessibility.ts`:

```tsx
import { trapFocus, getFocusableElements } from '@/lib/accessibility';
```

## Screen Readers

- Use semantic HTML
- Add ARIA labels where needed
- Use `announceToScreenReader()` for dynamic updates

## Color Contrast

Minimum 4.5:1 for normal text, 3:1 for large text. Medido hoje nos tokens:
texto/fundo 15,92:1, texto secundário/fundo 5,88:1, botão primário 5,98:1;
o par de sucesso (2,30:1) está na lista de correção da E073. Rode
`npx vitest run src/__tests__/lib/contrasteDosTemas.test.ts` após mexer em
`src/index.css`.

```tsx
import { meetsContrastAA } from '@/lib/accessibility';
meetsContrastAA('#333333', '#ffffff'); // true
```

## Components

### Skip Link

```tsx
<SkipLink />
```

### Focus Trap

```tsx
<FocusTrap>
  <Modal />
</FocusTrap>
```

### Anúncio de navegação para leitor de tela

`<A11yAnnouncer />` **não existe** neste repositório. O componente real é
`RouteAnnouncer`, que anuncia a troca de rota numa região `aria-live`:

```tsx
import { RouteAnnouncer } from '@/components/ui/RouteAnnouncer';

<RouteAnnouncer />;
```

## Testing

- Use axe-core
- Test with screen readers
- Keyboard-only navigation test

---

_Last updated: January 2026_
