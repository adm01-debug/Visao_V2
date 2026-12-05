# Widgets do Dashboard VISÃO

Catálogo de widgets reutilizáveis do painel. O que está exportado aqui é o que existe:
`src/components/widgets/index.ts` é a fonte da verdade.

## Widgets disponíveis

### Câmeras

- `CamerasGridWidget` — grade de câmeras com status
- `CameraMapWidget` — câmeras no mapa

### Alertas

- `AlertsListWidget` — lista de alertas recentes
- `AlertsChartWidget` — gráfico de alertas por período

### Analytics

- `StatsWidget` — cartões de métricas
- `PeopleCountWidget` — contagem de pessoas
- `ActivityFeedWidget` — feed de atividade

### Sistema

- `SystemHealthWidget` — saúde do sistema
- `QuickActionsWidget` — atalhos de ação

`EnhancedWidgets` exporta os blocos de layout (`EnhancedWidgetWrapper`, `WidgetGrid`, `StatCard`,
`MiniChart`) e `EnhancedWidgetCatalog` é a versão alternativa do seletor. Os 9 widgets acima vêm de
`WIDGET_CATALOG` em `src/types/widgets.ts`.

## Uso

```tsx
import { StatsWidget, AlertsListWidget } from "@/components/widgets";

<StatsWidget ... />
<AlertsListWidget ... />
```

Para exibir o painel configurável pelo usuário, use `src/components/dashboard/WidgetBoard.tsx`
(combina `WidgetCatalog` + `WidgetRenderer` + arrastar-soltar, com persistência por usuário).

---

_Atualizado em 05/12/2026_
