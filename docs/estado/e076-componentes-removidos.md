# E076 — componentes removidos e onde o conteúdo fica

Data: 29/12/2026 · Etapa E076 (N-247, N-221) · Risco R1, sem migration.

## Por que remover

Nenhum destes arquivos tem importador na `main`. A busca foi feita por **caminho de import**
(`grep -rn "ui/BottomSheet" src`, etc.), não por nome — busca por nome dá falso positivo porque
o projeto tem homônimos (`components/EventTimeline.tsx`, `components/SearchInput.tsx`,
`components/StatusBadge.tsx` via `getStatusBadge`, `PageSkeletons.tsx` com outro `TableSkeleton`).

| Arquivo removido                                         | Linhas (main) | Importadores                        | Substituto usado hoje                                                   |
| -------------------------------------------------------- | ------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| `src/components/ui/BottomSheet.tsx`                      | 138           | 0                                   | `ui/sheet.tsx` (shadcn)                                                 |
| `src/components/ui/bottom-sheet/ActionSheet.tsx`         | 59            | 0 (só reexportado pelo BottomSheet) | `ui/dropdown-menu.tsx`                                                  |
| `src/components/ui/bottom-sheet/FilterBottomSheet.tsx`   | 153           | 0 (dependia de `../BottomSheet`)    | `ui/popover.tsx` + `ui/select.tsx`                                      |
| `src/components/ui/EventTimeline.tsx`                    | 400           | 0                                   | `components/EventTimeline.tsx` (usado por `CameraModal.tsx`)            |
| `src/components/ui/LoadingSpinner.tsx`                   | 41            | 0                                   | `components/common/LoadingSpinner.tsx` (`SplashScreen` em `App.tsx:17`) |
| `src/components/ui/NotificationCenter.tsx`               | 286           | 0                                   | `components/NotificationsPanel.tsx`                                     |
| `src/components/ui/notifications/NotificationCenter.tsx` | —             | 0 (dependia de `../Notifications`)  | idem                                                                    |
| `src/components/ui/Notifications.tsx`                    | 217           | 0                                   | `components/NotificationsPanel.tsx` + `useNotifications`                |
| `src/components/ui/SearchInput.tsx`                      | 190           | 0                                   | `components/SearchInput.tsx` (`DashboardControlsBar.tsx:8`)             |
| `src/components/ui/mobile/useSwipe.ts`                   | 36            | 0 depois da limpeza do barrel       | não há equivalente em uso                                               |
| `src/components/StatusBadge.tsx`                         | 38            | 0                                   | `Badge` de `ui/badge.tsx`                                               |
| `src/components/TableSkeleton.tsx`                       | 33            | 0                                   | `PageSkeletons.tsx:50`                                                  |
| `src/components/Tooltip.tsx`                             | 49            | 0                                   | `ui/tooltip.tsx` (342 usos)                                             |

`src/components/ui/MobileInteractions.tsx` ficou só com o `Carousel` (o único export com
importador: `EnhancedCameraGrid.tsx:33`).

`src/components/ui/mobile/PullToRefresh.tsx` foi **mantido**: a tela de câmeras usa o hook
`usePullToRefresh` (`CamerasPage.tsx:21,157`), que documenta a dependência do componente.

## Onde o conteúdo continua

1. **`origin/main`** — os 13 arquivos estão no commit `270b18278a` e anteriores.
2. **Branch `copilot/chore-e076-componentes-mortos-261229-0545`** — o commit desta etapa tem o
   `git rm` completo, reversível com `git revert`.
3. **Tag de arquivo no GitHub** — `arquivo/2026-12-29/e076-componentes-removidos`, criada a partir
   da `main` anterior à remoção. É a garantia da regra "nada pode existir só no disco".

## Verificação executada

| Check                       | Resultado                                                                                                                                                            |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run type-check:strict` | **0 erros** (antes da limpeza dos 2 arquivos órfãos, apontou `FilterBottomSheet` e `notifications/NotificationCenter` — os 2 também sem importador, removidos junto) |
| `npm run build`             | **exit 0**                                                                                                                                                           |
| `npx vitest run src`        | **341 arquivos, 2959 testes, 0 falhas**                                                                                                                              |
| `grep -rn "useSwipe" src`   | 0 linhas (o único hit era o próprio arquivo)                                                                                                                         |
