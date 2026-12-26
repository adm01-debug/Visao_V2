# Edge Functions - indice completo

O projeto tem **90** edge functions em `supabase/functions/` (fora `_shared/`). Este arquivo e o
indice unico: nao existe mais `EDGE_FUNCTIONS.md` (fundido aqui).

## Protecao lida de `supabase/config.toml`

- `JWT exigido` = `verify_jwt = true` declarado para a funcao.
- `JWT desligado` = `verify_jwt = false` declarado (a funcao faz a propria checagem, por
  `x-cron-secret`, chave de API ou assinatura).
- `padrao do projeto` = a funcao nao tem bloco proprio no `config.toml`; vale o `verify_jwt = true`
  global da primeira secao do arquivo.

## Indice

| Funcao                          | O que faz                              | Protecao no `config.toml`       |
| ------------------------------- | -------------------------------------- | ------------------------------- |
| `admin-slow-queries`            | Consultas lentas do banco              | JWT exigido                     |
| `admin-users`                   | Administracao de usuarios              | padrao do projeto (JWT exigido) |
| `agent-ingest`                  | Ingestao de dados do agente local      | padrao do projeto (JWT exigido) |
| `agent-pair`                    | Pareamento do agente local             | padrao do projeto (JWT exigido) |
| `alertmanager-silence`          | Silenciamento de alertas               | padrao do projeto (JWT exigido) |
| `analyze-image`                 | Analise de imagem por IA               | padrao do projeto (JWT exigido) |
| `analyze-license-plate`         | Leitura de placa (OCR)                 | padrao do projeto (JWT exigido) |
| `api-keys`                      | Gestao de chaves de API                | JWT desligado                   |
| `archive-warm-to-cold`          | Arquivamento warm -> cold              | JWT exigido                     |
| `camera-credentials-vault`      | Cofre de credenciais de camera         | padrao do projeto (JWT exigido) |
| `camera-health-monitor`         | Saude das cameras                      | padrao do projeto (JWT exigido) |
| `camera-io-control`             | Acionamento de IO da camera            | padrao do projeto (JWT exigido) |
| `camera-port-probe`             | Sonda de portas da camera              | padrao do projeto (JWT exigido) |
| `camera-ptz-control`            | Controle PTZ                           | JWT exigido                     |
| `check-ip`                      | Verificacao de IP                      | padrao do projeto (JWT exigido) |
| `collab-entries`                | Colaboracao entre redes                | JWT desligado                   |
| `compare-faces`                 | Comparacao 1:1 de faces                | padrao do projeto (JWT exigido) |
| `connectivity-resolution-alert` | Alerta de conectividade                | padrao do projeto (JWT exigido) |
| `cron-watchdog`                 | Vigia dos crons                        | padrao do projeto (JWT exigido) |
| `cron-watchdog-escalate`        | Escalonamento do vigia de crons        | padrao do projeto (JWT exigido) |
| `csp-anomaly-notify`            | Aviso de anomalia CSP                  | JWT desligado                   |
| `csp-report`                    | Recebimento de relatorio CSP           | padrao do projeto (JWT exigido) |
| `delete-my-account`             | Exclusao de conta (LGPD)               | padrao do projeto (JWT exigido) |
| `detect-behavior`               | Deteccao de comportamento              | padrao do projeto (JWT exigido) |
| `detect-faces`                  | Deteccao de faces                      | padrao do projeto (JWT exigido) |
| `device-commands`               | Comandos para dispositivo              | padrao do projeto (JWT exigido) |
| `device-connect`                | Conexao de dispositivo                 | padrao do projeto (JWT exigido) |
| `evidence-seal`                 | Selagem de evidencia                   | padrao do projeto (JWT exigido) |
| `evidence-share`                | Compartilhamento de evidencia          | padrao do projeto (JWT exigido) |
| `export-my-data`                | Exportacao de dados (LGPD)             | JWT desligado                   |
| `firmware-fingerprint`          | Fingerprint de firmware                | padrao do projeto (JWT exigido) |
| `fleet-health`                  | Saude da frota de cameras              | JWT exigido                     |
| `forget-user-media`             | Esquecimento de midia do usuario       | JWT exigido                     |
| `frame-producer`                | Produtor de frames                     | padrao do projeto (JWT exigido) |
| `generate-face-encoding`        | Geracao de encoding facial             | padrao do projeto (JWT exigido) |
| `get-mapbox-token`              | Token do Mapbox                        | padrao do projeto (JWT exigido) |
| `glacier-stuck-monitor`         | Monitor de restauracao Glacier         | JWT desligado                   |
| `health`                        | Healthcheck                            | JWT desligado                   |
| `ingest-auth`                   | Autenticacao de ingestao               | padrao do projeto (JWT exigido) |
| `insightface-analyze`           | Analise facial (InsightFace)           | padrao do projeto (JWT exigido) |
| `insightface-detect`            | Deteccao facial (InsightFace)          | padrao do projeto (JWT exigido) |
| `insightface-encode`            | Encoding facial (InsightFace)          | padrao do projeto (JWT exigido) |
| `insightface-liveness`          | Prova de vida (InsightFace)            | padrao do projeto (JWT exigido) |
| `insightface-migrate-batch`     | Migracao de encodings em lote          | padrao do projeto (JWT exigido) |
| `maintenance-alerts-dispatch`   | Despacho de alertas de manutencao      | JWT desligado                   |
| `mediamtx-proxy`                | Proxy da Control API do MediaMTX       | JWT exigido                     |
| `metrics-prometheus`            | Metricas Prometheus                    | JWT desligado                   |
| `monitoring-center-dispatch`    | Despacho para central de monitoramento | padrao do projeto (JWT exigido) |
| `monitoring-center-test-event`  | Evento de teste da central             | padrao do projeto (JWT exigido) |
| `nvr-recording-convert`         | Conversao de gravacao do NVR           | JWT exigido                     |
| `nvr-recording-download`        | Download de gravacao do NVR            | JWT exigido                     |
| `onvif-autodiscover`            | Descoberta ONVIF                       | padrao do projeto (JWT exigido) |
| `onvif-event-puller`            | Coleta de eventos ONVIF                | padrao do projeto (JWT exigido) |
| `perf-metrics-sink`             | Coleta de metricas de performance      | JWT desligado                   |
| `preview-telemetry-alert`       | Alerta de telemetria de preview        | JWT desligado                   |
| `process-automation-rules`      | Execucao de regras de automacao        | padrao do projeto (JWT exigido) |
| `process-frame`                 | Processamento de frame (deteccao)      | padrao do projeto (JWT exigido) |
| `promote-hot-to-warm`           | Promocao hot -> warm                   | JWT exigido                     |
| `promote-test-executions`       | Promocao de execucoes de teste         | padrao do projeto (JWT exigido) |
| `ptz-backends-test`             | Teste de backends PTZ                  | JWT exigido                     |
| `ptz-onvif-discover`            | Descoberta PTZ via ONVIF               | padrao do projeto (JWT exigido) |
| `ptz-presets-import`            | Importacao de presets PTZ              | JWT exigido                     |
| `public-api`                    | API publica com chave                  | JWT desligado                   |
| `push-notify`                   | Notificacao push                       | JWT desligado                   |
| `replay-rule-execution`         | Replay de execucao de regra            | padrao do projeto (JWT exigido) |
| `resolve-camera-url`            | Resolucao da URL da camera             | padrao do projeto (JWT exigido) |
| `resolve-media-url`             | Resolucao de URL de midia              | JWT exigido                     |
| `rtsp-preview`                  | Preview RTSP                           | JWT exigido                     |
| `rtsp-revalidate-scheduler`     | Revalidacao de RTSP                    | padrao do projeto (JWT exigido) |
| `run-retention`                 | Retencao de dados                      | padrao do projeto (JWT exigido) |
| `send-alert-notification`       | Envio de notificacao de alerta         | padrao do projeto (JWT exigido) |
| `send-report-email`             | Envio de relatorio por e-mail          | JWT desligado                   |
| `send-telegram`                 | Envio de mensagem no Telegram          | padrao do projeto (JWT exigido) |
| `settings-backup`               | Backup de configuracoes                | padrao do projeto (JWT exigido) |
| `storage-purge`                 | Limpeza de storage                     | JWT desligado                   |
| `storage-tiering-orchestrator`  | Orquestrador de tiering                | JWT exigido                     |
| `stream-health-probe`           | Sonda de saude do stream               | JWT desligado                   |
| `telegram-bot`                  | Bot do Telegram                        | padrao do projeto (JWT exigido) |
| `telegram-config`               | Configuracao do Telegram               | padrao do projeto (JWT exigido) |
| `timelapse-capture`             | Captura de timelapse                   | padrao do projeto (JWT exigido) |
| `timelapse-render`              | Renderizacao de timelapse              | padrao do projeto (JWT exigido) |
| `timeline-attest`               | Atestacao de linha do tempo            | padrao do projeto (JWT exigido) |
| `upload-media`                  | Upload de midia                        | JWT exigido                     |
| `validate-rtsp-stream`          | Validacao de stream RTSP               | padrao do projeto (JWT exigido) |
| `vault-coverage-watchdog`       | Vigia de cobertura do cofre            | JWT desligado                   |
| `watchdog-ack-sla-alert`        | Alerta de SLA de reconhecimento        | JWT desligado                   |
| `webhook-events-dispatch`       | Despacho de eventos de webhook         | padrao do projeto (JWT exigido) |
| `webhook-retry`                 | Retentativa de webhook                 | JWT desligado                   |
| `webhook-test`                  | Teste de webhook                       | JWT desligado                   |
| `wizard-apply-camera-setup`     | Aplicacao do wizard de camera          | JWT exigido                     |

## Chamada a partir do front

```typescript
import { supabase } from '@/integrations/supabase/client';

const { data, error } = await supabase.functions.invoke('detect-faces', {
  body: { imageBase64: 'data:image/...' },
});
```

## Deploy

```bash
supabase functions deploy
```

Regra: funcao nova entra no `supabase/config.toml` com `verify_jwt` explicito e ganha linha neste
indice na mesma PR.

---

_Atualizado em 27/12/2026, conferido com `ls -d supabase/functions/*/ | grep -v _shared | wc -l` (90)._
