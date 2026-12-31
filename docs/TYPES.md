# 📝 Types Reference — projeto VISÃO

Este arquivo lista **só o que existe**. A versão anterior descrevia campos, valores de
enum e grupos de pessoa que o código nunca teve — agente que lesse aquilo escrevia código
que não compila. Corrigido em E081 (27/12/2026).

Regra: cada nome abaixo é um `export type`/`export interface` de `src/types/*.ts`, ou um
alias de `Tables<'...'>` de `src/integrations/supabase/types.ts`. Antes de usar um tipo,
confira no arquivo citado; se divergir, o arquivo é a verdade.

---

## 1. Vigilância — `src/types/surveillance.ts`

```typescript
type AlertType     = 'security' | 'productivity' | 'safety' | 'intrusion';
type AlertSeverity = 'low' | 'medium' | 'high' | 'critical';
type CameraStatus  = 'online' | 'offline' | 'alert' | 'warning';

interface Camera        { id; name; location; status: CameraStatus; thumbnail?; lastActivity?; detectedPeople?; alerts? }
interface Alert         { id; cameraId; cameraName; type: AlertType; severity: AlertSeverity; message; timestamp; isRead; thumbnail? }
interface AnalyticsData { /* ver arquivo */ }

type RuleConditionType = /* ver arquivo */
type RuleAction        = 'alert' | 'notification' | 'record' | 'alarm';
interface RuleCondition { /* ver arquivo */ }
interface Rule          { /* ver arquivo */ }
```

## 2. Regras — `src/types/rules.ts`

Os tipos de banco vêm gerados, não são reescritos à mão:

```typescript
type DbRule = Tables<'rules'>;
type DbRuleInsert = TablesInsert<'rules'>;
type DbRuleUpdate = TablesUpdate<'rules'>;

type RuleCategory = Database['public']['Enums']['rule_category'];
type RuleSeverity = Database['public']['Enums']['rule_severity'];
type RuleActionType = Database['public']['Enums']['rule_action'];
type RuleConditionType = Database['public']['Enums']['condition_type'];
type RuleConditionOperator = Database['public']['Enums']['condition_operator'];
```

Mais: `RuleCondition`, `RuleSchedule`, `UIRule`, `Rule`, `RuleTriggerType`, `RuleTrigger`,
e os legados `RuleLegacyConditionOperator`, `RuleLegacyCondition`, `RuleLegacyActionType`,
`RuleLegacyAction`, `RuleActionConfig`, `RuleLegacySchedule`, `RuleViolation`.

## 3. Streaming e PTZ — `src/types/streaming.ts`

```typescript
type StreamProtocol = 'hls' | 'webrtc' | 'rtsp' | 'mjpeg';
type StreamQuality  = 'auto' | '2160p' | '1440p' | '1080p' | '720p' | '480p' | '360p';
type StreamStatus   = /* ver arquivo */
```

Interfaces: `StreamConfig`, `StreamState`, `StreamStats`, `StreamError`, `StreamEvents`,
`PTZCapabilities`, `PTZPreset`, `PTZCommand`, `CameraStream`, `StreamRecording`;
type `StreamErrorCode`.

## 4. Gravações — `src/types/clips.ts`

```typescript
type ClipFormat = 'mp4' | 'webm' | 'hls' | 'dash';
type ClipStatus = 'recording' | 'processing' | 'ready' | 'error' | 'deleted';
type RecordingTrigger = 'manual' | 'alert' | 'motion' | 'schedule' | 'rule' | 'api';
```

Interfaces: `Clip`, `ClipMetadata`, `ClipRecordingConfig`, `ClipFilter`, `ClipExportOptions`,
`ClipEvent`; types `ClipEventType`, `VideoClip` (= `Clip`), `ClipFilters` (= `ClipFilter`).

## 5. Temas — `src/types/themes.ts`

```typescript
type ThemeMode = 'light' | 'dark' | 'system';
type ThemeVariant = 'default' | 'soc' | 'midnight' | 'contrast' | 'industrial';
```

Interfaces: `ThemeConfig`, `ThemeState`.

## 6. Widgets do painel — `src/types/widgets.ts`

`WidgetType`, `WidgetConfig`, `WidgetSize`, `WidgetInstance`, `DashboardLayout`.

## 7. Cobertura de testes — `src/types/coverage.ts`

`CoverageMetric`, `CoverageFileEntry`, `CoverageTotals`, `CoverageAlert`, `CoverageReport`;
types `CoverageMetricKey` (= `keyof CoverageTotals`), `CoverageStatus` = `'good' | 'warning' | 'poor'`.

## 8. Módulos com pasta própria

Cada um tem `types.ts` + `helpers.ts` + `index.ts`; importe sempre pelo caminho do módulo:

| Módulo                | Entrada                         |
| --------------------- | ------------------------------- |
| Análise contínua      | `src/types/continuousAnalysis/` |
| Zonas                 | `src/types/zones/`              |
| Reconhecimento facial | `src/types/faceRecognition/`    |

## 9. API e eventos (declarações globais)

- `src/types/api.d.ts` — `ApiResponse<T>`, `ApiError`, `PaginatedResponse<T>`
- `src/types/events.d.ts` — `AppEvent<T>`, `AlertEvent`, `CameraEvent`
- `src/types/*.d.ts` restantes — extensões de APIs do navegador (screen capture, eye-dropper,
  file system access, network information, memory do performance, media display)

## 10. Tipos do banco — `src/integrations/supabase/types.ts`

Gerado pelo Supabase (`supabase gen types`). **Não edite à mão.** Use sempre por alias:

```typescript
import type { Tables, TablesInsert, TablesUpdate, Database } from '@/integrations/supabase/types';

type Camera = Tables<'cameras'>;
type Insert = TablesInsert<'alerts'>;
```

Exemplo de uso real: `src/types/rules.ts:9-17`.
