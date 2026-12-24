# Utilitários do VISÃO (utils/)

## Estado real

`src/utils/` tem **só** este README e um `index.ts` vazio (mantido para não quebrar
imports antigos tipo `@/utils`). Não existem módulos por categoria aqui.

Os utilitários foram consolidados em pastas por domínio. O que antes se chamava
`utils/string.ts`, `utils/date.ts`, `utils/crypto.ts` etc. hoje vive em `src/lib/`:

| Precisa de                                              | Use                                                          |
| ------------------------------------------------------- | ------------------------------------------------------------ |
| `cn()` (classes)                                        | `@/lib/utils`                                                |
| Datas                                                   | `@/lib/dateUtils`, `@/lib/dateGrouping`                      |
| Exportação CSV/Excel/PDF                                | `@/lib/exportUtils`, `@/lib/pdfGenerator`                    |
| Sanitização / XSS                                       | `@/lib/sanitization`                                         |
| Validação de arquivo                                    | `@/lib/file-validation`, `@/lib/schemas`                     |
| Erros e logs                                            | `@/lib/logger`, `@/lib/errorReporter`, `@/lib/errorTracking` |
| Retry / resiliência                                     | `@/lib/resilience`, `@/lib/fetcher`                          |
| Cache e offline                                         | `@/lib/cacheUtils`, `@/lib/offlineStorage`                   |
| HLS / streaming                                         | `@/lib/lazyHls`, `@/lib/livePreviewErrors`                   |
| Hooks de comportamento (`useDebounce`, `useMediaQuery`) | `src/hooks`                                                  |

Para a lista completa, veja `src/lib/` (a pasta é a fonte da verdade).

---

_Atualizado em 05/12/2026_
