# Dead Code Audit (knip)

**Gerado em:** 2026-12-07T05:39:05.903Z  
**Duração:** 3.85s  
**Total de achados:** 998

## Resumo por categoria

| Categoria | Quantidade |
|-----------|-----------:|
| files | 0 |
| dependencies | 28 |
| devDependencies | 5 |
| optionalPeerDependencies | 0 |
| unlisted | 32 |
| unresolved | 1 |
| exports | 436 |
| types | 296 |
| enumMembers | 0 |
| classMembers | 0 |
| duplicates | 114 |
| binaries | 86 |

## Dependências não utilizadas (28)

- package.json:354 — @radix-ui/react-aspect-ratio
- package.json:358 — @radix-ui/react-context-menu
- package.json:361 — @radix-ui/react-hover-card
- package.json:363 — @radix-ui/react-menubar
- package.json:364 — @radix-ui/react-navigation-menu
- package.json:382 — @tanstack/react-virtual
- package.json:386 — ably
- package.json:392 — dom-accessibility-api
- package.json:393 — dompurify
- package.json:394 — embla-carousel-react
- package.json:396 — fast-glob
- package.json:397 — file-saver
- package.json:399 — helmet
- package.json:402 — i18next
- package.json:403 — i18next-browser-languagedetector
- package.json:405 — input-otp
- package.json:406 — jotai
- package.json:411 — pusher-js
- package.json:415 — react-error-boundary
- package.json:418 — react-i18next
- package.json:420 — react-pdf
- package.json:421 — react-resizable-panels
- package.json:423 — react-virtuoso
- package.json:425 — sanitize-html
- package.json:426 — socket.io-client
- package.json:430 — uri-js
- package.json:431 — vaul
- package.json:435 — xss

## DevDependencies não utilizadas (5)

- package.json:445 — @rolldown/pluginutils
- package.json:451 — @tanstack/react-query-devtools
- package.json:470 — eslint-scope
- package.json:471 — eslint-visitor-keys
- package.json:472 — espree

## Imports não declarados em package.json (32)

- .eslintrc.cjs — eslint-plugin-react
- .eslintrc.cjs — @typescript-eslint/parser
- prettier.config.js — prettier-plugin-tailwindcss
- supabase/functions/camera-ptz-control/index.ts:5 — npm
- tests/load/k6-load-test.js:1 — k6
- supabase/functions/admin-slow-queries/index.ts:7 — npm
- supabase/functions/agent-ingest/index.ts:4 — npm
- supabase/functions/agent-pair/index.ts:4 — npm
- supabase/functions/alertmanager-silence/index.ts:17 — npm
- supabase/functions/camera-io-control/index.ts:17 — npm
- supabase/functions/csp-report/index.ts:12 — npm
- supabase/functions/device-commands/index.ts:26 — npm
- supabase/functions/device-connect/index.ts:17 — npm
- supabase/functions/evidence-seal/index.ts:22 — npm
- supabase/functions/firmware-fingerprint/index.ts:10 — npm
- supabase/functions/fleet-health/index.ts:21 — npm
- supabase/functions/health/index.ts:6 — npm
- supabase/functions/ingest-auth/index.ts:15 — npm
- supabase/functions/insightface-migrate-batch/index.ts:6 — npm
- supabase/functions/metrics-prometheus/index.ts:4 — npm
- supabase/functions/nvr-recording-convert/index.ts:25 — npm
- supabase/functions/nvr-recording-download/index.ts:15 — npm
- supabase/functions/onvif-autodiscover/index.ts:11 — npm
- supabase/functions/ptz-backends-test/index.ts:6 — npm
- supabase/functions/ptz-onvif-discover/index.ts:4 — npm
- supabase/functions/ptz-presets-import/index.ts:8 — npm
- supabase/functions/public-api/index.ts:5 — npm
- supabase/functions/rtsp-preview/index.ts:12 — npm
- supabase/functions/settings-backup/index.ts:4 — npm
- supabase/functions/timeline-attest/index.ts:23 — npm
- scripts/gen-og-image.mjs:6 — playwright
- scripts/generate-icons.js:1 — sharp

## Imports não resolvidos (1)

- scripts/simulate-wave123-scenarios.mjs — src/lib/relayHealingArbiter.ts

## Exports não utilizados (436)

- src/lib/agentHealing.ts:77 — EMPTY_RELAY_STATS
- src/lib/devices/deviceEnrollment.ts:36 — ENROLLMENT_TTL_MS
- src/lib/views/detachedMonitor.ts:80 — makeWindowName
- src/lib/maintenanceEscalation.ts:120 — UNDELIVERED_DISPATCH
- src/lib/maintenanceEscalation.ts:279 — thresholdsFromProfile
- src/lib/retention/retentionAlerts.ts:44 — RETENTION_ROUTINE_PREFIX
- src/lib/devices/remoteCommandDelivery.ts:60 — isEffectful
- src/lib/devices/remoteCommandDelivery.ts:67 — TERMINAL_STATUSES
- src/lib/faces/faceSearch.ts:60 — MIN_SIMILARITY
- src/lib/faces/faceSearch.ts:61 — MAX_SIMILARITY
- src/lib/faces/faceSearch.ts:64 — MAX_CAMERAS
- src/lib/faces/faceSearch.ts:67 — UNKNOWN_ATTRIBUTE_POLICY
- src/lib/faces/faceSearch.ts:327 — sortFaceResults
- src/lib/faces/referenceMatch.ts:57 — REFERENCE_LIVENESS_FLOOR
- src/lib/faces/personTimeline.ts:52 — MIN_TRANSIT_MS
- src/lib/faces/timelineAttestation.ts:51 — ATTESTATION_FORMAT
- src/lib/faces/timelineAttestation.ts:52 — ATTESTATION_VERSION
- src/lib/faces/timelineAttestation.ts:53 — ATTESTATION_ALGORITHM
- src/lib/faces/timelineAttestation.ts:62 — ATTESTATION_DISCLOSURE
- src/lib/faces/timelineAttestation.ts:71 — ATTESTATION_HOW_TO_VERIFY
- src/lib/faces/timelineAttestation.ts:397 — stayPayload
- src/lib/faces/timelineAttestation.ts:417 — buildAttestationChain
- src/lib/faces/attestationBatch.ts:55 — DOSSIER_FORMAT
- src/lib/provenance/readingProvenance.ts:83 — CORROBORATION_FLOOR
- src/lib/provenance/readingProvenance.ts:93 — PROVENANCE_DESCRIPTION
- src/lib/vision/frameBus.ts:420 — isUnknownConsumer
- src/lib/vision/pipelineFleet.ts:74 — worstPressure
- src/lib/vision/pipelineMetrics.ts:63 — DEFAULT_LATENCY_BUCKETS_MS
- src/lib/vision/pipelineMetrics.ts:164 — DEFAULT_COST_MODEL
- src/lib/vision/pipelineMetrics.ts:451 — metricsVerdictRank
- src/lib/vision/pipelineMetrics.ts:465 — DEFAULT_METRICS_THRESHOLDS
- src/lib/vision/processors/index.ts:217 — DEFAULT_FACE_THRESHOLD
- src/lib/alarms/admissionRetention.ts:42 — BATCH_CAP_MIN
- src/lib/alarms/admissionRetention.ts:43 — BATCH_CAP_MAX
- src/lib/alarms/admissionRetention.ts:99 — readInstant
- src/lib/alarms/admissionBacklogAlert.ts:53 — ADMISSION_BACKLOG_PREFIX
- src/lib/alarms/admissionBacklogAlert.ts:56 — ADMISSION_BACKLOG_JOB
- src/lib/alarms/admissionBacklogAlert.ts:280 — buildBacklogAlert
- src/lib/alarms/admissionOrphanTrend.ts:66 — orphanTrendLabel
- src/lib/alarms/admissionTrendAlert.ts:63 — ADMISSION_TREND_JOB
- src/lib/alarms/admissionTrendAlert.ts:66 — TREND_CADENCE_MINUTES
- src/lib/alarms/admissionTrendAlert.ts:69 — COOLDOWN_FLOOR_MINUTES
- src/lib/alarms/admissionTrendAlert.ts:70 — COOLDOWN_CEILING_MINUTES
- src/lib/alarms/admissionOrphanAlert.ts:57 — ADMISSION_RECONCILE_PREFIX
- src/lib/alarms/admissionOrphanAlert.ts:60 — ADMISSION_RECONCILE_JOB
- src/lib/alarms/reconcileSnapshotRetention.ts:46 — SNAPSHOT_BATCH_CAP_MIN
- src/lib/alarms/reconcileSnapshotRetention.ts:47 — SNAPSHOT_BATCH_CAP_MAX
- src/lib/alarms/reconcileSnapshotRetention.ts:125 — readInstant
- src/lib/escalationProfiles.ts:164 — ESCALATION_PROFILES
- src/lib/escalationProfiles.ts:170 — DEFAULT_ESCALATION_PROFILE
- _…e mais 386 itens (ver `raw.json`)._

## Tipos não utilizados (296)

- src/lib/devices/deviceEnrollment.ts:61 — AuthOutcome
- src/lib/devices/deviceEnrollment.ts:64 — AuthReason
- src/lib/views/detachedMonitor.ts:47 — DetachDecision
- src/lib/maintenanceEscalation.ts:69 — EscalationVerdictSeverity
- src/lib/devices/remoteCommandDelivery.ts:63 — CommandStatus
- src/lib/devices/remoteCommandDelivery.ts:104 — PollAction
- src/lib/devices/remoteCommandDelivery.ts:118 — PollReason
- src/lib/devices/remoteCommandDelivery.ts:216 — ReportedOutcome
- src/lib/faces/faceSearch.ts:90 — FaceAttributeFilter
- src/lib/faces/faceSearch.ts:97 — NormalizedAttributeFilter
- src/lib/faces/referenceMatch.ts:104 — ReferenceMatch
- src/lib/faces/personTimeline.ts:57 — StayConfidence
- src/lib/faces/personTimeline.ts:76 — TransitFlag
- src/lib/faces/timelineAttestation.ts:135 — TimelineEvidenceStats
- src/lib/faces/timelineAttestation.ts:147 — AttestationIssuance
- src/lib/faces/timelineAttestation.ts:160 — AttestationWindow
- src/lib/faces/timelineAttestation.ts:176 — AttestedStay
- src/lib/faces/timelineAttestation.ts:190 — AttestedTransit
- src/lib/faces/attestationBatch.ts:58 — DossierEntry
- src/lib/faces/attestationBatch.ts:175 — SealConflict
- src/lib/provenance/readingProvenance.ts:179 — ProvenanceCaveatCode
- src/lib/provenance/readingProvenance.ts:188 — ProvenanceCaveat
- src/lib/vision/frameBus.ts:95 — FrameDelivery
- src/lib/vision/frameBus.ts:112 — ConsumerStats
- src/lib/vision/frameBus.ts:119 — ConsumerSlot
- src/lib/vision/pipelineFleet.ts:183 — FleetBuckets
- src/lib/vision/pipelineMetrics.ts:67 — LatencyDigest
- src/lib/vision/pipelineMetrics.ts:159 — CostModel
- src/lib/vision/pipelineMetrics.ts:166 — CostLedger
- src/lib/vision/pipelineMetrics.ts:221 — DropCounts
- src/lib/vision/pipelineMetrics.ts:442 — MetricsVerdict
- src/lib/vision/processors/index.ts:69 — FrameResolver
- src/lib/vision/processors/index.ts:81 — TimerFn
- src/lib/alarms/admissionRetention.ts:56 — RetentionOutcome
- src/lib/alarms/admissionRetention.ts:58 — RetentionDecision
- src/lib/alarms/admissionRetention.ts:85 — RetentionRefusal
- src/lib/alarms/reconcileSnapshotRetention.ts:68 — SnapshotVerdict
- src/lib/alarms/reconcileSnapshotRetention.ts:78 — SnapshotOutcome
- src/lib/alarms/reconcileSnapshotRetention.ts:80 — SnapshotDecision
- src/lib/alarms/reconcileSnapshotRetention.ts:110 — SnapshotPurgeRefusal
- src/lib/escalationProfiles.ts:87 — EscalationAnchorMode
- src/lib/maintenance/suppressionRetention.ts:59 — RetentionChannel
- src/lib/maintenance/suppressionRetention.ts:75 — SuppressionOutcome
- src/lib/maintenance/suppressionRetention.ts:77 — SuppressionDecision
- src/lib/maintenance/suppressionRetention.ts:84 — SuppressionRefusal
- src/lib/maintenance/conditionSilence.ts:62 — SilenceChannel
- src/lib/maintenance/conditionSilence.ts:77 — ChannelSilenceState
- src/lib/maintenance/conditionSilence.ts:79 — ChannelSilenceView
- src/lib/maintenance/suppressionLedger.ts:48 — SuppressionChannel
- src/lib/maintenance/suppressionLedger.ts:72 — ConditionSuppression
- _…e mais 246 itens (ver `raw.json`)._

## Exports duplicados (114)

- src/lib/escalationProfiles.ts — [{"name":"OPERATIONAL_PROFILE","line":118,"col":14,"pos":6003},{"name":"DEFAULT_ESCALATION_PROFILE","line":170,"col":14,"pos":8025}]
- src/hooks/useMLModels.ts — [{"name":"useMLModels","line":197,"col":17,"pos":5953},{"name":"default","line":453,"col":16,"pos":14298}]
- src/lib/dateUtils.ts — [{"name":"formatRelativeTime","line":36,"col":14,"pos":1193},{"name":"getTimeAgo","line":67,"col":14,"pos":2197},{"name":"getRelativeTime","line":68,"col":14,"pos":2243}]
- src/lib/logger.ts — [{"name":"logger","line":119,"col":14,"pos":3015},{"name":"default","line":150,"col":16,"pos":4315}]
- src/hooks/useNotifications.ts — [{"name":"useNotifications","line":39,"col":17,"pos":1058},{"name":"default","line":326,"col":16,"pos":10424}]
- src/components/NotificationsPanel.tsx — [{"name":"NotificationsPanel","line":109,"col":17,"pos":3715},{"name":"default","line":215,"col":16,"pos":7715}]
- src/components/AutomationRulesManager.tsx — [{"name":"AutomationRulesManager","line":30,"col":17,"pos":1107},{"name":"default","line":246,"col":16,"pos":8034}]
- src/components/BottomNavigation.tsx — [{"name":"BottomNavigation","line":15,"col":17,"pos":618},{"name":"default","line":241,"col":16,"pos":10422}]
- src/components/GlobalSearch.tsx — [{"name":"GlobalSearch","line":24,"col":17,"pos":653},{"name":"default","line":323,"col":16,"pos":11738}]
- src/components/OfflineIndicator.tsx — [{"name":"OfflineIndicator","line":30,"col":17,"pos":783},{"name":"default","line":230,"col":16,"pos":7885}]
- src/components/PWAMigrationBanner.tsx — [{"name":"PWAMigrationBanner","line":19,"col":17,"pos":820},{"name":"default","line":117,"col":16,"pos":3943}]
- src/components/cameras/LivePreviewPlayer.tsx — [{"name":"LivePreviewPlayer","line":64,"col":17,"pos":2887},{"name":"default","line":454,"col":16,"pos":15964}]
- src/components/settings/NotificationSettingsPanel.tsx — [{"name":"NotificationSettingsPanel","line":26,"col":17,"pos":766},{"name":"default","line":227,"col":16,"pos":8178}]
- src/components/skeletons/FiltersBarSkeleton.tsx — [{"name":"FiltersBarSkeleton","line":16,"col":17,"pos":396},{"name":"default","line":55,"col":16,"pos":1647}]
- src/components/skeletons/TabsSkeleton.tsx — [{"name":"TabsSkeleton","line":13,"col":17,"pos":309},{"name":"default","line":29,"col":16,"pos":719}]
- src/components/skeletons/SkeletonErrorBoundary.tsx — [{"name":"SkeletonErrorBoundary","line":57,"col":14,"pos":1938},{"name":"default","line":114,"col":16,"pos":3489}]
- src/lib/lazyLoad.tsx — [{"name":"LazyPages","line":86,"col":14,"pos":2485},{"name":"default","line":95,"col":16,"pos":3042}]
- src/components/dev/SkeletonToggleButton.tsx — [{"name":"SkeletonToggleButton","line":10,"col":17,"pos":356},{"name":"default","line":48,"col":16,"pos":1649}]
- src/components/dev/SkeletonFailureToggleButton.tsx — [{"name":"SkeletonFailureToggleButton","line":26,"col":17,"pos":768},{"name":"default","line":73,"col":16,"pos":2314}]
- src/components/dev/MobileMenuChecklist.tsx — [{"name":"MobileMenuChecklist","line":41,"col":17,"pos":1459},{"name":"default","line":225,"col":16,"pos":7554}]
- src/components/ErrorBoundary.tsx — [{"name":"ErrorBoundary","line":27,"col":14,"pos":758},{"name":"default","line":184,"col":16,"pos":5657}]
- src/components/LoadingSpinner.tsx — [{"name":"LoadingSpinner","line":14,"col":14,"pos":352},{"name":"default","line":88,"col":16,"pos":3017}]
- src/components/layout/MainLayout.tsx — [{"name":"MainLayout","line":39,"col":17,"pos":1781},{"name":"default","line":161,"col":16,"pos":5517}]
- src/components/ProtectedRoute.tsx — [{"name":"ProtectedRoute","line":16,"col":14,"pos":517},{"name":"default","line":46,"col":16,"pos":1283}]
- src/components/PanicButton.tsx — [{"name":"PanicButton","line":17,"col":14,"pos":454},{"name":"default","line":95,"col":16,"pos":3594}]
- src/lib/errorReporter.ts — [{"name":"errorReporter","line":134,"col":14,"pos":3583},{"name":"default","line":180,"col":16,"pos":5174}]
- src/components/TimeAgo.tsx — [{"name":"TimeAgo","line":11,"col":14,"pos":252},{"name":"default","line":20,"col":16,"pos":554}]
- src/hooks/useOfflineSync.ts — [{"name":"useOfflineSync","line":55,"col":17,"pos":1301},{"name":"default","line":353,"col":16,"pos":9240}]
- src/components/skeletons/SkeletonFallback.tsx — [{"name":"SkeletonFallback","line":25,"col":17,"pos":959},{"name":"default","line":128,"col":16,"pos":4065}]
- src/components/Sidebar.tsx — [{"name":"Sidebar","line":42,"col":14,"pos":1057},{"name":"default","line":43,"col":16,"pos":1106}]
- src/components/Header.tsx — [{"name":"Header","line":18,"col":14,"pos":945},{"name":"default","line":122,"col":16,"pos":4603}]
- src/components/recordings/OfflineClipsPanel.tsx — [{"name":"OfflineClipsPanel","line":38,"col":17,"pos":1284},{"name":"default","line":179,"col":16,"pos":6322}]
- src/hooks/useGlobalShortcuts.ts — [{"name":"useGlobalShortcuts","line":15,"col":17,"pos":305},{"name":"default","line":208,"col":16,"pos":5338}]
- src/components/ShortcutsHelpDialog.tsx — [{"name":"ShortcutsHelpDialog","line":28,"col":17,"pos":699},{"name":"default","line":78,"col":16,"pos":2592}]
- src/components/PageSkeletons.tsx — [{"name":"PageSkeleton","line":105,"col":17,"pos":3399},{"name":"default","line":128,"col":16,"pos":4081}]
- src/components/OnboardingTour.tsx — [{"name":"OnboardingTour","line":158,"col":17,"pos":4103},{"name":"default","line":235,"col":16,"pos":6143}]
- src/components/cameras/AddCameraDialog.tsx — [{"name":"AddCameraDialog","line":195,"col":17,"pos":6299},{"name":"default","line":1856,"col":16,"pos":72209}]
- src/components/cameras/AddNvrDialog.tsx — [{"name":"AddNvrDialog","line":76,"col":17,"pos":2266},{"name":"default","line":383,"col":16,"pos":13467}]
- src/components/cameras/FirstCameraEmptyState.tsx — [{"name":"FirstCameraEmptyState","line":32,"col":17,"pos":905},{"name":"default","line":91,"col":16,"pos":3238}]
- src/components/cameras/CameraSetupWizard.tsx — [{"name":"CameraSetupWizard","line":92,"col":17,"pos":2844},{"name":"default","line":553,"col":16,"pos":20621}]
- src/components/cameras/RtspValidationPanel.tsx — [{"name":"RtspValidationPanel","line":57,"col":17,"pos":1974},{"name":"default","line":144,"col":16,"pos":5189}]
- src/components/EmptyState.tsx — [{"name":"EmptyState","line":18,"col":14,"pos":442},{"name":"default","line":119,"col":16,"pos":3255}]
- src/components/admin/AgentHealingTrailCard.tsx — [{"name":"AgentHealingTrailCard","line":44,"col":17,"pos":1813},{"name":"default","line":168,"col":16,"pos":6683}]
- src/hooks/useFaceRecognitionAlerts.ts — [{"name":"useFaceRecognitionAlerts","line":95,"col":17,"pos":2553},{"name":"default","line":357,"col":16,"pos":9797}]
- src/components/playback/SyncPlaybackGrid.tsx — [{"name":"SyncPlaybackGrid","line":48,"col":17,"pos":1599},{"name":"default","line":258,"col":16,"pos":8947}]
- src/components/LiveFaceRecognition.tsx — [{"name":"LiveFaceRecognition","line":31,"col":17,"pos":1087},{"name":"default","line":228,"col":16,"pos":7400}]
- src/hooks/useFaceAPI.ts — [{"name":"useFaceAPI","line":60,"col":17,"pos":1617},{"name":"default","line":159,"col":16,"pos":4522}]
- src/components/LicensePlateRecognition.tsx — [{"name":"LicensePlateRecognition","line":21,"col":17,"pos":886},{"name":"default","line":201,"col":16,"pos":7545}]
- src/components/ReportsPanel.tsx — [{"name":"ReportsPanel","line":19,"col":17,"pos":783},{"name":"default","line":267,"col":16,"pos":9052}]
- src/hooks/usePPEDetection.ts — [{"name":"usePPEDetection","line":46,"col":17,"pos":1200},{"name":"default","line":592,"col":16,"pos":21140}]
- _…e mais 64 itens (ver `raw.json`)._

## Binários não utilizados (86)

- package.json — vite-bundle-analyzer
- package.json — k6
- package.json — storybook
- package.json — i18next-parser
- package.json — semantic-release
- package.json — tsx
- scripts/inventario/gerar-repo.mjs — rg
- scripts/seed-healing-ci-user.mjs — psql
- scripts/exercise-healing-loop.mjs — psql
- scripts/check-monitoring-centers.mjs — psql
- scripts/check-definer-exposure.mjs — psql
- scripts/check-rls-exposure.mjs — psql
- scripts/check-dba-privileges.mjs — psql
- scripts/check-delete-account-lgpd.mjs — psql
- scripts/check-settings-backup-import.mjs — psql
- scripts/check-partition-coverage.mjs — psql
- scripts/check-partition-drain.mjs — psql
- scripts/check-partition-quarantine.mjs — psql
- scripts/check-maintenance-alerts.mjs — psql
- scripts/check-maintenance-dispatch.mjs — psql
- scripts/check-maintenance-sources.mjs — psql
- scripts/check-camera-clock-skew.mjs — psql
- scripts/check-partition-backlog-trend.mjs — psql
- scripts/check-agent-healing.mjs — psql
- scripts/check-error-blame.mjs — psql
- scripts/check-blame-routing.mjs — psql
- scripts/check-capabilities.mjs — psql
- scripts/check-alarm-recurrence.mjs — psql
- scripts/check-alarm-schemes.mjs — psql
- scripts/check-armed-now.ts — psql
- scripts/check-event-admission.ts — psql
- scripts/check-admission-ledger.ts — psql
- scripts/check-favorite-views.mjs — psql
- scripts/check-device-silence.mjs — psql
- scripts/check-device-connect.mjs — psql
- scripts/check-device-enrollment.mjs — psql
- scripts/check-camera-schedules-executor.mjs — psql
- scripts/check-cron-jobs-commands.mjs — psql
- scripts/check-root-cause-correlation.mjs — psql
- scripts/check-maintenance-escalation.mjs — psql
- scripts/check-agent-restart-budget.mjs — psql
- scripts/check-relay-task-window.mjs — psql
- scripts/check-relay-verdict.mjs — psql
- scripts/check-relay-lease.mjs — psql
- scripts/check-relay-redelivery.mjs — psql
- scripts/check-healing-arbiter.mjs — psql
- scripts/check-ingest-endpoints.mjs — psql
- scripts/check-dwell-analytics.mjs — psql
- scripts/check-collab-network.mjs — psql
- scripts/check-collab-governance.mjs — psql
- _…e mais 36 itens (ver `raw.json`)._
