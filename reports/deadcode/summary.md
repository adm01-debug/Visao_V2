# Dead Code Audit (knip)

**Gerado em:** 2026-12-24T09:11:11.145Z  
**Duração:** 5.00s  
**Total de achados:** 993

## Resumo por categoria

| Categoria | Quantidade |
|-----------|-----------:|
| files | 0 |
| dependencies | 21 |
| devDependencies | 6 |
| optionalPeerDependencies | 0 |
| unlisted | 35 |
| unresolved | 3 |
| exports | 420 |
| types | 301 |
| enumMembers | 0 |
| classMembers | 0 |
| duplicates | 117 |
| binaries | 90 |

## Dependências não utilizadas (21)

- package.json:362 — @radix-ui/react-aspect-ratio
- package.json:386 — @tanstack/react-virtual
- package.json:390 — ably
- package.json:396 — dom-accessibility-api
- package.json:397 — dompurify
- package.json:398 — embla-carousel-react
- package.json:400 — fast-glob
- package.json:401 — file-saver
- package.json:403 — helmet
- package.json:406 — immer
- package.json:407 — jotai
- package.json:412 — pusher-js
- package.json:416 — react-error-boundary
- package.json:420 — react-pdf
- package.json:421 — react-resizable-panels
- package.json:423 — react-virtuoso
- package.json:425 — sanitize-html
- package.json:426 — socket.io-client
- package.json:430 — uri-js
- package.json:431 — vaul
- package.json:435 — xss

## DevDependencies não utilizadas (6)

- package.json:444 — @rolldown/pluginutils
- package.json:450 — @tanstack/react-query-devtools
- package.json:469 — eslint-scope
- package.json:470 — eslint-visitor-keys
- package.json:471 — espree
- package.json:481 — openapi-typescript

## Imports não declarados em package.json (35)

- .eslintrc.cjs — @typescript-eslint/parser
- tests/load/k6-load-test.js:1 — k6
- supabase/functions/camera-ptz-control/index.ts:5 — npm
- scripts/gen-og-image.mjs:6 — playwright
- scripts/generate-icons.js:1 — sharp
- supabase/functions/admin-slow-queries/index.ts:7 — npm
- supabase/functions/agent-ingest/index.ts:4 — npm
- supabase/functions/agent-pair/index.ts:4 — npm
- supabase/functions/alertmanager-silence/index.ts:17 — npm
- supabase/functions/api-keys/index.ts:6 — npm
- supabase/functions/camera-io-control/index.ts:17 — npm
- supabase/functions/collab-entries/index.ts:16 — npm
- supabase/functions/csp-report/index.ts:12 — npm
- supabase/functions/device-commands/index.ts:26 — npm
- supabase/functions/device-connect/index.ts:17 — npm
- supabase/functions/evidence-seal/index.ts:22 — npm
- supabase/functions/evidence-share/index.ts:21 — npm
- supabase/functions/firmware-fingerprint/index.ts:10 — npm
- supabase/functions/fleet-health/index.ts:21 — npm
- supabase/functions/health/index.ts:6 — npm
- supabase/functions/ingest-auth/index.ts:15 — npm
- supabase/functions/insightface-migrate-batch/index.ts:6 — npm
- supabase/functions/metrics-prometheus/index.ts:4 — npm
- supabase/functions/monitoring-center-test-event/index.ts:14 — npm
- supabase/functions/onvif-autodiscover/index.ts:11 — npm
- supabase/functions/nvr-recording-download/index.ts:15 — npm
- supabase/functions/nvr-recording-convert/index.ts:25 — npm
- supabase/functions/perf-metrics-sink/index.ts:15 — npm
- supabase/functions/ptz-backends-test/index.ts:6 — npm
- supabase/functions/ptz-onvif-discover/index.ts:4 — npm
- supabase/functions/ptz-presets-import/index.ts:8 — npm
- supabase/functions/public-api/index.ts:6 — npm
- supabase/functions/rtsp-preview/index.ts:12 — npm
- supabase/functions/settings-backup/index.ts:4 — npm
- supabase/functions/timeline-attest/index.ts:23 — npm

## Imports não resolvidos (3)

- .eslintrc.cjs — eslint-plugin-react
- scripts/simulate-wave123-scenarios.mjs — src/lib/relayHealingArbiter.ts
- scripts/simulate-wave39-scenarios.mjs:3 — ../src/lib/dbHealthGuard.ts

## Exports não utilizados (420)

- src/lib/agentHealing.ts:77 — EMPTY_RELAY_STATS
- src/lib/devices/deviceEnrollment.ts:36 — ENROLLMENT_TTL_MS
- src/lib/views/detachedMonitor.ts:80 — makeWindowName
- src/lib/maintenanceEscalation.ts:120 — UNDELIVERED_DISPATCH
- src/lib/maintenanceEscalation.ts:279 — thresholdsFromProfile
- src/lib/retention/retentionAlerts.ts:44 — RETENTION_ROUTINE_PREFIX
- src/lib/faces/personTimeline.ts:52 — MIN_TRANSIT_MS
- src/lib/faces/faceSearch.ts:60 — MIN_SIMILARITY
- src/lib/faces/faceSearch.ts:61 — MAX_SIMILARITY
- src/lib/faces/faceSearch.ts:64 — MAX_CAMERAS
- src/lib/faces/faceSearch.ts:67 — UNKNOWN_ATTRIBUTE_POLICY
- src/lib/faces/faceSearch.ts:327 — sortFaceResults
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
- src/lib/vision/processors/index.ts:217 — DEFAULT_FACE_THRESHOLD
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
- src/lib/maintenance/suppressionRetention.ts:42 — SUPPRESSION_RETENTION_DAYS_MIN
- src/lib/maintenance/suppressionRetention.ts:43 — SUPPRESSION_RETENTION_DAYS_MAX
- src/lib/maintenance/suppressionRetention.ts:48 — SUPPRESSION_BATCH_CAP_MIN
- src/lib/maintenance/suppressionRetention.ts:49 — SUPPRESSION_BATCH_CAP_MAX
- src/lib/maintenance/suppressionRetention.ts:50 — SUPPRESSION_BATCH_CAP_DEFAULT
- src/lib/maintenance/suppressionRetention.ts:53 — SUPPRESSION_ANCHOR_MIN
- src/lib/maintenance/suppressionRetention.ts:54 — SUPPRESSION_ANCHOR_MAX
- _…e mais 370 itens (ver `raw.json`)._

## Tipos não utilizados (301)

- src/lib/devices/deviceEnrollment.ts:61 — AuthOutcome
- src/lib/devices/deviceEnrollment.ts:64 — AuthReason
- src/lib/views/detachedMonitor.ts:47 — DetachDecision
- src/lib/maintenanceEscalation.ts:69 — EscalationVerdictSeverity
- src/lib/faces/personTimeline.ts:57 — StayConfidence
- src/lib/faces/personTimeline.ts:76 — TransitFlag
- src/lib/faces/faceSearch.ts:90 — FaceAttributeFilter
- src/lib/faces/faceSearch.ts:97 — NormalizedAttributeFilter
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
- src/lib/vision/processors/index.ts:69 — FrameResolver
- src/lib/vision/processors/index.ts:81 — TimerFn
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
- src/lib/devices/remoteCommandDelivery.ts:63 — CommandStatus
- src/lib/devices/remoteCommandDelivery.ts:104 — PollAction
- src/lib/devices/remoteCommandDelivery.ts:118 — PollReason
- src/lib/devices/remoteCommandDelivery.ts:216 — ReportedOutcome
- src/lib/faces/referenceMatch.ts:104 — ReferenceMatch
- src/hooks/useNotifications.ts:32 — NotificationStatus
- src/hooks/useNotifications.ts:35 — NotificationStats
- src/hooks/useMLModels.ts:48 — ModelType
- src/hooks/useMLModels.ts:48 — ModelInfo
- _…e mais 251 itens (ver `raw.json`)._

## Exports duplicados (117)

- src/lib/escalationProfiles.ts — [{"name":"OPERATIONAL_PROFILE","line":118,"col":14,"pos":6003},{"name":"DEFAULT_ESCALATION_PROFILE","line":170,"col":14,"pos":8025}]
- src/components/api-keys/ApiKeysPanel.tsx — [{"name":"ApiKeysPanel","line":34,"col":17,"pos":1227},{"name":"default","line":232,"col":16,"pos":8081}]
- src/hooks/useNotifications.ts — [{"name":"useNotifications","line":39,"col":17,"pos":1058},{"name":"default","line":326,"col":16,"pos":10424}]
- src/components/NotificationsPanel.tsx — [{"name":"NotificationsPanel","line":109,"col":17,"pos":3715},{"name":"default","line":215,"col":16,"pos":7715}]
- src/components/permissions/RequireCapability.tsx — [{"name":"RequireCapability","line":30,"col":17,"pos":1199},{"name":"default","line":48,"col":16,"pos":1673}]
- src/components/AutomationRulesManager.tsx — [{"name":"AutomationRulesManager","line":30,"col":17,"pos":1107},{"name":"default","line":246,"col":16,"pos":8034}]
- src/components/BottomNavigation.tsx — [{"name":"BottomNavigation","line":15,"col":17,"pos":618},{"name":"default","line":241,"col":16,"pos":10422}]
- src/components/FeedbackWidget.tsx — [{"name":"FeedbackWidget","line":26,"col":17,"pos":929},{"name":"default","line":170,"col":16,"pos":5193}]
- src/components/GlobalSearch.tsx — [{"name":"GlobalSearch","line":24,"col":17,"pos":653},{"name":"default","line":323,"col":16,"pos":11738}]
- src/components/OfflineIndicator.tsx — [{"name":"OfflineIndicator","line":30,"col":17,"pos":783},{"name":"default","line":230,"col":16,"pos":7885}]
- src/components/PWAMigrationBanner.tsx — [{"name":"PWAMigrationBanner","line":19,"col":17,"pos":820},{"name":"default","line":117,"col":16,"pos":3943}]
- src/components/settings/NotificationSettingsPanel.tsx — [{"name":"NotificationSettingsPanel","line":27,"col":17,"pos":815},{"name":"default","line":298,"col":16,"pos":11248}]
- src/hooks/useKpiGoals.ts — [{"name":"useKpiGoals","line":37,"col":17,"pos":1318},{"name":"default","line":120,"col":16,"pos":3839}]
- src/hooks/useMLModels.ts — [{"name":"useMLModels","line":197,"col":17,"pos":5953},{"name":"default","line":453,"col":16,"pos":14298}]
- src/hooks/usePullToRefresh.ts — [{"name":"usePullToRefresh","line":44,"col":17,"pos":1650},{"name":"default","line":125,"col":16,"pos":4114}]
- src/services/webhookService.ts — [{"name":"webhookService","line":144,"col":14,"pos":4523},{"name":"default","line":146,"col":16,"pos":4584}]
- src/components/common/SkipLink.tsx — [{"name":"SkipLink","line":45,"col":14,"pos":1071},{"name":"default","line":46,"col":16,"pos":1122}]
- src/lib/dateUtils.ts — [{"name":"formatRelativeTime","line":36,"col":14,"pos":1193},{"name":"getTimeAgo","line":67,"col":14,"pos":2197},{"name":"getRelativeTime","line":68,"col":14,"pos":2243}]
- src/lib/logger.ts — [{"name":"logger","line":119,"col":14,"pos":3015},{"name":"default","line":150,"col":16,"pos":4315}]
- src/components/alarms/AlarmSchemeTable.tsx — [{"name":"AlarmSchemeTable","line":80,"col":17,"pos":2871},{"name":"default","line":252,"col":16,"pos":10059}]
- src/components/cameras/LivePreviewPlayer.tsx — [{"name":"LivePreviewPlayer","line":64,"col":17,"pos":2887},{"name":"default","line":454,"col":16,"pos":15964}]
- src/components/events/AnnotatedSnapshot.tsx — [{"name":"AnnotatedSnapshot","line":20,"col":17,"pos":733},{"name":"default","line":83,"col":16,"pos":2445}]
- src/components/skeletons/FiltersBarSkeleton.tsx — [{"name":"FiltersBarSkeleton","line":16,"col":17,"pos":396},{"name":"default","line":55,"col":16,"pos":1647}]
- src/components/skeletons/SkeletonErrorBoundary.tsx — [{"name":"SkeletonErrorBoundary","line":57,"col":14,"pos":1938},{"name":"default","line":114,"col":16,"pos":3489}]
- src/lib/lazyLoad.tsx — [{"name":"LazyPages","line":86,"col":14,"pos":2485},{"name":"default","line":95,"col":16,"pos":3042}]
- src/components/dev/SkeletonToggleButton.tsx — [{"name":"SkeletonToggleButton","line":10,"col":17,"pos":356},{"name":"default","line":48,"col":16,"pos":1649}]
- src/components/dev/SkeletonFailureToggleButton.tsx — [{"name":"SkeletonFailureToggleButton","line":26,"col":17,"pos":768},{"name":"default","line":73,"col":16,"pos":2314}]
- src/components/dev/MobileMenuChecklist.tsx — [{"name":"MobileMenuChecklist","line":41,"col":17,"pos":1459},{"name":"default","line":225,"col":16,"pos":7554}]
- src/components/ErrorBoundary.tsx — [{"name":"ErrorBoundary","line":27,"col":14,"pos":758},{"name":"default","line":184,"col":16,"pos":5657}]
- src/components/LoadingSpinner.tsx — [{"name":"LoadingSpinner","line":14,"col":14,"pos":352},{"name":"default","line":88,"col":16,"pos":3017}]
- src/components/layout/MainLayout.tsx — [{"name":"MainLayout","line":40,"col":17,"pos":1845},{"name":"default","line":169,"col":16,"pos":6051}]
- src/components/ProtectedRoute.tsx — [{"name":"ProtectedRoute","line":16,"col":14,"pos":517},{"name":"default","line":46,"col":16,"pos":1283}]
- src/components/PanicButton.tsx — [{"name":"PanicButton","line":17,"col":14,"pos":454},{"name":"default","line":95,"col":16,"pos":3594}]
- src/components/SessionIdleGuard.tsx — [{"name":"SessionIdleGuard","line":13,"col":17,"pos":569},{"name":"default","line":46,"col":16,"pos":1496}]
- src/lib/errorReporter.ts — [{"name":"errorReporter","line":134,"col":14,"pos":3583},{"name":"default","line":180,"col":16,"pos":5174}]
- src/hooks/useFaceDetection.ts — [{"name":"useFaceDetection","line":62,"col":17,"pos":1781},{"name":"default","line":242,"col":16,"pos":7135}]
- src/components/TimeAgo.tsx — [{"name":"TimeAgo","line":11,"col":14,"pos":252},{"name":"default","line":20,"col":16,"pos":554}]
- src/hooks/useOfflineSync.ts — [{"name":"useOfflineSync","line":53,"col":17,"pos":1186},{"name":"default","line":328,"col":16,"pos":8493}]
- src/hooks/useWebPush.ts — [{"name":"useWebPush","line":63,"col":17,"pos":2097},{"name":"default","line":200,"col":16,"pos":6458}]
- src/hooks/useOnlineStatus.ts — [{"name":"useOnlineStatus","line":16,"col":17,"pos":386},{"name":"default","line":20,"col":16,"pos":491}]
- src/components/cameras/AddCameraDialog.tsx — [{"name":"AddCameraDialog","line":195,"col":17,"pos":6299},{"name":"default","line":1882,"col":16,"pos":73383}]
- src/components/cameras/AddNvrDialog.tsx — [{"name":"AddNvrDialog","line":77,"col":17,"pos":2344},{"name":"default","line":420,"col":16,"pos":15069}]
- src/components/cameras/FirstCameraEmptyState.tsx — [{"name":"FirstCameraEmptyState","line":32,"col":17,"pos":905},{"name":"default","line":91,"col":16,"pos":3238}]
- src/components/cameras/CameraSetupWizard.tsx — [{"name":"CameraSetupWizard","line":92,"col":17,"pos":2844},{"name":"default","line":553,"col":16,"pos":20621}]
- src/components/cameras/RtspValidationPanel.tsx — [{"name":"RtspValidationPanel","line":57,"col":17,"pos":1974},{"name":"default","line":144,"col":16,"pos":5189}]
- src/components/EmptyState.tsx — [{"name":"EmptyState","line":18,"col":14,"pos":442},{"name":"default","line":119,"col":16,"pos":3255}]
- src/components/recordings/OfflineClipsPanel.tsx — [{"name":"OfflineClipsPanel","line":38,"col":17,"pos":1284},{"name":"default","line":179,"col":16,"pos":6322}]
- src/components/skeletons/SkeletonFallback.tsx — [{"name":"SkeletonFallback","line":25,"col":17,"pos":959},{"name":"default","line":128,"col":16,"pos":4065}]
- src/components/Sidebar.tsx — [{"name":"Sidebar","line":42,"col":14,"pos":1057},{"name":"default","line":43,"col":16,"pos":1106}]
- src/components/Header.tsx — [{"name":"Header","line":26,"col":14,"pos":1189},{"name":"default","line":149,"col":16,"pos":5596}]
- _…e mais 67 itens (ver `raw.json`)._

## Binários não utilizados (90)

- package.json — vite-bundle-analyzer
- package.json — k6
- package.json — semantic-release
- package.json — tsx
- scripts/inventario/gerar-repo.mjs — rg
- scripts/check-migrations-from-scratch.mjs — psql
- scripts/seed-healing-ci-user.mjs — psql
- scripts/exercise-healing-loop.mjs — psql
- scripts/check-monitoring-centers.mjs — psql
- scripts/check-definer-exposure.mjs — psql
- scripts/check-rls-exposure.mjs — psql
- scripts/check-dba-privileges.mjs — psql
- scripts/check-grants-tabelas.mjs — psql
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
- scripts/check-heatmap-snapshots.mjs — psql
- scripts/check-telegram-config.mjs — psql
- _…e mais 40 itens (ver `raw.json`)._
