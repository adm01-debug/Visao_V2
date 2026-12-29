# ♿ Accessibility Guide - Projeto VISÃO

## Conformidade WCAG 2.1

---

## 1. Níveis de Conformidade

| Nível | Status      |
| ----- | ----------- |
| A     | ✅ Completo |
| AA    | ✅ Completo |
| AAA   | 🔄 Parcial  |

---

## 2. ARIA Labels

```tsx
<button aria-label="Pausar gravação" aria-pressed={isPaused}>
  <PauseIcon aria-hidden="true" />
</button>
```

---

## 3. Navegação por Teclado

| Tecla      | Ação              |
| ---------- | ----------------- |
| Tab        | Próximo elemento  |
| Shift+Tab  | Elemento anterior |
| Enter      | Ativar            |
| Escape     | Fechar modal      |
| Arrow Keys | Navegar em listas |

---

## 4. Focus Management

```tsx
// Focus trap em modais
import { FocusTrap } from 'focus-trap-react';

<FocusTrap>
  <Dialog>...</Dialog>
</FocusTrap>;
```

---

## 5. Contraste de Cores

Medido por `src/__tests__/lib/contrasteDosTemas.test.ts` sobre os tokens reais
de `src/index.css` (tema padrão, calculado com `getContrastRatio`):

| Combinação                 | Token                      | Ratio   | Status |
| -------------------------- | -------------------------- | ------- | ------ |
| Texto / fundo              | `--foreground`             | 15,92:1 | ✅ AAA |
| Texto / cartão             | `--foreground`             | 14,95:1 | ✅ AAA |
| Texto secundário / fundo   | `--muted-foreground`       | 5,88:1  | ✅ AA  |
| Texto secundário / muted   | `--muted-foreground`       | 5,07:1  | ✅ AA  |
| Texto do botão / botão     | `--primary-foreground`     | 5,98:1  | ✅ AA  |
| Texto de erro / erro       | `--destructive-foreground` | 4,80:1  | ✅ AA  |
| Texto de sucesso / sucesso | `--success-foreground`     | 2,30:1  | ❌     |

O par de sucesso reprova em todos os 7 temas (1,70:1 a 3,17:1) e está travado
na lista fechada do teste com a etapa E073, que revisa a paleta de alto
contraste. Os demais temas também reprovam em `--primary` do midnight (3,37:1)
e `--destructive` do tema de alto contraste (3,64:1), pelos mesmos motivos e
com a mesma etapa. Qualquer par novo abaixo de 4,5:1 quebra o teste.

---

## 6. Screen Readers

```tsx
// Texto apenas para leitores
<span className="sr-only">
  Novo alerta de alta severidade
</span>

// Live regions
<div aria-live="polite" aria-atomic="true">
  {alertCount} novos alertas
</div>
```

---

## 7. Reduced Motion

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 8. Forms Acessíveis

```tsx
<label htmlFor="camera-name">
  Nome da câmera
</label>
<input
  id="camera-name"
  aria-required="true"
  aria-describedby="name-hint"
/>
<span id="name-hint">
  Nome único para identificação
</span>
```

---

## 9. Skip Links

```tsx
<a href="#main-content" className="skip-link">
  Pular para conteúdo principal
</a>
```

---

## 10. Testing

```bash

# Lighthouse
npm run lighthouse

# axe-core
npm run test:a11y
```

---

**Última atualização:** 06/01/2026
