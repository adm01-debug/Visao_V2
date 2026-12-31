# Serviços do VISÃO (services/)

## Estado real

`src/services/` tem **um** módulo além deste README:

| Arquivo                            | O que faz                                                                                                                          |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `webhookService.ts`                | Histórico de entregas de webhook: lê `webhook_deliveries` e chama a edge `webhook-test`. Usado pelas telas de notificação/webhook. |
| `__tests__/webhookService.test.ts` | Teste do módulo acima.                                                                                                             |

Os serviços descritos em versões antigas deste arquivo (authService, camerasService,
alertsService, notificationService, reportsService, analyticsService, zonesService…)
foram removidos e o acesso a dados passou para os **hooks** (`src/hooks/`), que chamam
o Supabase diretamente, e para as **edge functions** (`supabase/functions/`).

## Onde está cada coisa hoje

| Antes (services)                      | Hoje                                                            |
| ------------------------------------- | --------------------------------------------------------------- |
| `authService`                         | `src/contexts/AuthContext.tsx`                                  |
| `camerasService`                      | `src/hooks/useCameras.ts`, `src/hooks/useCameraSchedules.ts`    |
| `alertsService`                       | `src/hooks/useAlerts.ts`, `src/hooks/useRealtimeAlerts.ts`      |
| `notificationService`                 | `src/hooks/useNotifications.ts`, edge `send-alert-notification` |
| `webhookService`                      | **`src/services/webhookService.ts`** (existe e é usado)         |
| `zonesService`                        | `src/hooks/useZones*`, `src/components/ppe/PPEZonesTab.tsx`     |
| `reportsService` / `analyticsService` | `src/pages/AnalyticsPage.tsx`, `src/lib/exportUtils.ts`         |
| `streamingService`                    | `src/hooks/useMediaMTX.ts`, `supabase/functions/rtsp-preview`   |

**Regra da casa**: se você está criando um módulo de dados, prefira um hook em
`src/hooks/` seguindo o padrão dos vizinhos (estado de loading/erro + realtime).
Não recrie a camada de services sem decisão explícita de arquitetura.

---

_Atualizado em 27/12/2026, conferido com `ls src/services`._
