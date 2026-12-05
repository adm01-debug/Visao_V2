# 🪝 Hooks do VISÃO

## Estrutura

```
hooks/
├── index.ts          # Export central (34 blocos de export)
├── <dominio>/        # analysis, clip-recorder, global-streaming, heatmap,
│                     # ml-models, notifications, plate-detections, ppe, settings
└── use*.ts           # hooks avulsos + testes ao lado do arquivo
```

Números reais (conferidos por `git ls-files "src/hooks/**"`): **190 arquivos `.ts`**,
**11 arquivos de teste** dentro de `src/hooks/` e **209 testes** no projeto inteiro.
A cobertura dos hooks não é de 100% — a lista abaixo é só dos hooks que existem.

## Hooks que existem hoje

### 📹 Câmeras e streaming

- `useCameras` (CRUD de câmeras), `useNvrs`, `useFirstSnapshot`, `useStreamHealth`
- `useVideoStream` (`video-stream/`: `useHLSConnection`, `useStreamState`, `useStreamStats`,
  `useStreamControls`) e `useCameraStreamUrl` — a URL do cofre
  nunca chega à tela; usa-se `substream_url` (ver `scripts/check-no-plain-rtsp.mjs`)
- `clip-recorder/` — gravação de clipes

### 🤖 IA e detecção

- `useFaceDetection`, `useFaceRecognition`, `useFaceSearch`, `useReferenceFaceMatch`
- `usePPEDetection` (+ `ppe/`), `useZoneDetection`, `useMLModels` (+ `ml-models/`)
- `analysis/`, `heatmap/`, `plate-detections/`

### 🔔 Alertas e notificações

- `useAlerts`, `useRealtimeAlerts`, `useRealtimeAlertNotifications`, `useNotifications`
- `notifications/`, `useCollabNotifications`, `useMaintenanceAlertBadge`

### 💾 Estado e armazenamento

- `useLocalStorage`, `useDebounce`, `useThrottle`, `useMounted`, `useCountdown`, `useHover`,
  `useFocus`, `useClickAway`, `useLockBodyScroll`, `useTitle`, `useScript`
- `settings/`, `useUserRole`

> Hooks como `useSessionStorage`, `useIndexedDB`, `useWebSocket`, `usePolling`,
> `useNetworkStatus`, `useServiceWorker`, `useClipRecorder`, `useFetch`, `useVirtualList`,
> `useIntersectionObserver`, `useFieldArray`, `useRetry`, `useKeyPress`, `usePrevious`,
> `useMediaDevices`, `useDarkMode`, `useDocumentTitle`, `useFeatureFlags`,
> `usePerformanceMetrics` e `useGeolocation` **não existem** neste projeto. Foram citados em
> relatórios antigos e removidos conscientemente; não os procure aqui.

---

_Atualizado em 05/12/2026 com base no código._
