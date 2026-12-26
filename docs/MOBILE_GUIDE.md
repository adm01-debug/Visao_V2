# Mobile Development Guide

## Overview

Mobile-specific considerations for VIS-O.

## Responsive Design

### Breakpoints

```css
sm: 640px
md: 768px
lg: 1024px
xl: 1280px
```

### Touch Targets

- Minimum 44x44px for touch targets
- 8px minimum spacing between targets

## Performance

### Optimizations

- Lazy load images
- Minimize JavaScript
- Use service workers
- Implement skeleton loading

### Image Loading

```tsx
<img
  src={thumbnail}
  loading="lazy"
  srcSet={`${small} 480w, ${medium} 768w, ${large} 1200w`}
  sizes="(max-width: 768px) 100vw, 50vw"
/>
```

## Gestures

### Pull to Refresh

O hook escuta `window` e só engata com o documento no topo (`scrollY === 0`), então
**não** assume o scroll vertical da tela nem exige container com `overflow`. Use
`progress` (0..1) e `isRefreshing` para desenhar o indicador. Telas que já têm
container próprio podem usar o componente `ui/mobile/PullToRefresh`.

```tsx
import { usePullToRefresh } from '@/hooks/usePullToRefresh';

const { progress, isRefreshing } = usePullToRefresh({
  onRefresh: async () => {
    await refetchData();
  },
});
```

## Offline

O VIS?O **n?o tem modo offline**: precisa de internet para abrir e n?o guarda tela nem dado em cache.
O service worker (`public/sw.js`) ? apenas push: recebe aviso, n?o serve conte?do do app nem
sincroniza em segundo plano. Se a conex?o cair com a tela aberta, as a??es entram na fila local do
cliente e sobem quando a internet volta.

## PWA

### Install Prompt

```ts
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  deferredPrompt = e;
});
```

---

_Last updated: January 2026_
