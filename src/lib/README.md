# Bibliotecas do VISÃO (lib/)

## Estado real

`src/lib/` é a camada de código puro do app: **79 módulos `.ts` na raiz** e
**19 subpastas por domínio**. Não existe `lib/index.ts` — cada consumidor
importa o módulo específico (`@/lib/<nome>`), o que mantém o bundle pequeno.

### Subpastas por domínio

`agents`, `alarms`, `analytics`, `collab`, `devices`, `emap`, `evidence`, `faces`, `ingest`, `insightface`, `integrations`, `maintenance`, `navigation`, `permissions`, `provenance`, `retention`, `testMode`, `views`, `vision`

### Módulos da raiz (por assunto)

- **Dados e exportação**: `exportUtils`, `pdfGenerator`, `heatmapExport`, `dateUtils`, `dateGrouping`
- **Rede e resiliência**: `fetcher`, `resilience`, `cacheUtils` (os três ainda sem tela que use), `queryTimeout`, `offlineStorage`, `errorReporter`, `errorTracking`, `logger`, `edgeErrorReason`, `edgeFunctionErrors`, `apiRetry`
- **Streaming**: `lazyHls`, `livePreviewErrors`, `rtspTemplates`, `rtspVariantBenchmark`, `streamQualityReport`, `previewTelemetry`, `frameCapture`, `vision`
- **Segurança e privacidade**: `sanitization`, `passwordPolicy`, `file-validation`, `schemas`, `motionMaskRedaction`, `motionMaskEditSchema`
- **Câmeras e dispositivos**: `devices/`, `onvifProfiles`, `ipUtils`, `firmwareDetector`, `firmwareFingerprints`, `clockSkew`, `zoneGeometry`
- **Alertas e som**: `alertSounds`, `alertSoundPresets`, `alertSoundAssets`, `escalationProfiles`, `maintenanceEscalation`, `maintenanceSourceAlerts`
- **UI/UX**: `haptics`, `lazyLoad`, `navigation`, `navigationCLSLog`, `mobileNavGuard`, `pictureInPicture`, `clsMonitor`, `accessibility`, `browserNotifications`, `browserInfo`
- **Operação**: `agentHealing`, `agentRestartBudget`, `relayHealingArbiter`, `relayLease`, `relayRedeliveryHealth`, `retention/`, `provenance/`, `evidence/`

Para a lista exata, rode `ls src/lib`. Este README é visão de conjunto, não índice.

---

_Atualizado em 05/12/2026_
