# 🧩 Componentes do VISÃO

> Números medidos em **2026-12-02** na `main`. Os comandos que os produzem estão
> ao lado de cada um — se divergir, rode o comando, não confie no texto.

## Estrutura

```
components/
├── ui/               # 70 componentes base (shadcn/ui)
├── widgets/          # 18 widgets de dashboard
├── video-player/     # overlays e controles do player
├── cameras/          # cadastro, grade, preview, NVR
├── ppe/ zones/ ptz/  # domínios de visão computacional
├── admin/ settings/  # administração e configuração
└── __tests__/        # testes de componente (ver abaixo)
```

74 subpastas em `src/components/`. Listar: `ls -d src/components/*/`.

## Contagem

| Medida                                | Valor | Comando                                                                                                                    |
| ------------------------------------- | ----: | -------------------------------------------------------------------------------------------------------------------------- |
| Arquivos `.tsx` em `src/components/`  |   580 | `find src/components -name '*.tsx' \| wc -l`                                                                               |
| Idem, sem teste e sem story           |   538 | `find src/components -name '*.tsx' -not -path '*/__tests__/*' -not -name '*.stories.tsx' -not -name '*.test.tsx' \| wc -l` |
| Componentes base em `ui/`             |    70 | `ls src/components/ui/*.tsx \| wc -l`                                                                                      |
| Widgets de dashboard                  |    18 | `ls src/components/widgets/*.tsx \| grep -vE 'stories\|test' \| wc -l`                                                     |
| Arquivos de teste de componente       |    31 | `find src/components -name '*.test.tsx' -o -name '*.test.ts' \| wc -l`                                                     |
| Stories do Storybook em todo o `src/` |    16 | `find src -name '*.stories.tsx' \| wc -l`                                                                                  |

**Storybook não tem 100% de cobertura.** São 16 stories em todo o `src/`, e
**nenhuma** em `src/components/ui/` (`ls src/components/ui/*.stories.tsx` → 0).
A versão anterior deste arquivo afirmava "100% de cobertura — todos os 69
componentes UI têm stories"; não era verdade.

## Componentes principais (nomes conferidos um a um)

### 📹 Câmeras e vídeo

- `CameraCard`, `CameraGrid`, `CameraMap`, `VideoStreamPlayer`, `StreamPlayer`
- `cameras/LivePreviewPlayer`, `recordings/VideoPlayerDialog`, `WebcamCapture`
- `video-player/`: `VideoStatsOverlay`, `VideoStatusBadge`,
  `VideoDetectionOverlay`, `VideoQualitySelector`
- `clip-recorder/`: `CompactClipControls`, `FullClipControls`

### 🔔 Alertas e notificações

- `AlertCard`, `AlertFilters`, `AlertNotification`, `AlertsByCameraChart`
- `NotificationBell`, `NotificationsPanel`, `NotificationConfig`
- `ui/NotificationCenter`, `ui/notifications/NotificationCenter`

### 🤖 IA e detecção

- `ImageAnalysis`, `FaceRecognitionOverlay`, `LiveFaceRecognition`,
  `DetectionOverlay`
- `ppe/`: `PPERealtimeTab`, `PPEViolationsTab`, `PPEZonesTab`, `ComplianceCard`
- `license-plate/`: `PlateDetectionList`, `DetectionsHistoryTab`

### 📊 Dashboards e gráficos

- `Dashboard`, `HeatmapVisualization`
- `dashboard/`, `widgets/` (18 widgets), `analytics/`

### 🎛️ UI avançado

- `GlobalSearch`, `ZoneEditor`, `zone-editor/`, `zone-overlay/`, `ptz/`

### Nomes que este arquivo citava e que **não existem** no repositório

Removidos daqui para não mandar ninguém procurar código que nunca houve (ou que
já saiu): `VideoPlayer`, `HLSStreamGrid`, `RecordingPlayer`, `AlertList`,
`AIAnalysisPanel`, `PPEDetectionPanel`, `AnalyticsDashboard`,
`CustomizableDashboard`, `NetworkGraph`, `Treemap`, `Sunburst`,
`CommandPalette`, `RuleBuilder`, `RuleEngine`, `FloorPlanMap`.
Conferir: `find src -name '<Nome>.tsx'`.

---

_Atualizado em 02/12/2026 — com medição, não com estimativa._
