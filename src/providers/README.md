# Providers do VISÃO (`src/providers/`)

A pasta tem **um arquivo** além deste README:

| Arquivo                         | O que faz                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `FilterPersistenceProvider.tsx` | Guarda os filtros escolhidos em cada rota e fornece o diálogo de confirmação usado pelo "Limpar filtros" (`useManagedFilters`). |

Os demais providers da aplicação **não** ficam aqui — estão em `src/contexts/` (auth, tema,
notificações, histórico, skeleton) e são montados em `src/App.tsx`, junto com o
`QueryClientProvider` do React Query e o `HelmetProvider`.

Não existe `AppProviders`, `AnalyticsProvider`, `SecurityProvider`, `QueryProvider`,
`ToastProvider` nem `ModalProvider`: versões antigas deste README descreviam esses sete
arquivos, que nunca existiram neste repositório.

---

_Atualizado em 27/12/2026, conferido com `ls src/providers` e `src/App.tsx`._
