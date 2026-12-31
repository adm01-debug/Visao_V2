# Webhooks

O VISÃO **não recebe** webhook de terceiro em endpoint próprio: não há rota
`/api/webhooks/*`. O que existe é a saída — o sistema avisa o sistema do cliente
por HTTP.

| Peça                     | Onde                                                                    |
| ------------------------ | ----------------------------------------------------------------------- |
| Cadastro do destino      | aba Webhooks de Configurações (`notification_configs.webhook_urls`)     |
| Envio do alerta          | edge `send-alert-notification`                                          |
| Fila de eventos do banco | edge `webhook-events-dispatch` (cursor em `webhook_event_cursor`)       |
| Nova tentativa           | edge `webhook-retry` (fila em `webhook_retry_queue`)                    |
| Histórico de entregas    | tabela `webhook_deliveries` (lida por `src/services/webhookService.ts`) |
| Teste manual             | edge `webhook-test`                                                     |
| Assinatura               | `supabase/functions/_shared/webhookHmac.ts`                             |
| Contrato dos eventos     | `supabase/functions/_shared/webhookEvents.ts`                           |
| Lista de eventos         | `supabase/functions/_shared/webhookRetry.ts`                            |

Não existe entidade "webhook" com id: o destino é a URL. O histórico filtra pela
URL, que é o que identifica a entrega na prática.

---

## 1. Eventos

A lista canônica está em `EVENTOS_DE_WEBHOOK` (`_shared/webhookEvents.ts`):

| Evento                | Quando sai                               |
| --------------------- | ---------------------------------------- |
| `alert.created`       | alerta criado                            |
| `alert.acknowledged`  | alerta marcado como lido                 |
| `recognition.match`   | rosto reconhecido como pessoa cadastrada |
| `recognition.unknown` | rosto não reconhecido                    |
| `zone.violation`      | violação de zona                         |
| `camera.status`       | câmera ficou online/offline              |
| `recording.started`   | gravação começou                         |
| `recording.stopped`   | gravação terminou                        |

O teste manual aceita apenas `alert.created` e `ping` (ver seção 6).

---

## 2. Formato do corpo

```json
{
  "event": "alert.created",
  "data": {
    "alertId": "uuid",
    "type": "intrusion",
    "severity": "high",
    "cameraId": "uuid",
    "cameraName": "Entrada Principal",
    "imageUrl": "https://...",
    "timestamp": "2026-12-27T12:00:00Z"
  }
}
```

O nome do tipo vem no campo `event` (não em `type`), e o conteúdo em `data`.

---

## 3. Assinatura HMAC

Todo envio leva o cabeçalho `X-VISAO-Signature` no formato
`sha256=<hex>`, calculado com `WEBHOOK_SIGNING_SECRET` sobre o corpo cru.

```ts
import { createHmac, timingSafeEqual } from 'node:crypto';

const esperado = createHmac('sha256', process.env.WEBHOOK_SIGNING_SECRET!)
  .update(corpoCru)
  .digest('hex');
const recebido = (req.headers['x-visao-signature'] ?? '').replace(/^sha256=/, '');

const ok =
  recebido.length === esperado.length &&
  timingSafeEqual(Buffer.from(recebido), Buffer.from(esperado));
```

Compare o corpo **cru** (antes do `JSON.parse`) e use comparação de tempo
constante. O segredo não sai do servidor: o cliente recebe o valor pelo mesmo
canal seguro de onde já guarda a service role.

---

## 4. Nova tentativa

Quatro novas tentativas depois da original (cinco envios no total), com espera
crescente:

| Tentativa    | Espera   |
| ------------ | -------- |
| 1 (original) | imediata |
| 2            | 1 min    |
| 3            | 5 min    |
| 4            | 15 min   |
| 5            | 1 h      |

| Resposta da receptora | Tratamento                                   |
| --------------------- | -------------------------------------------- |
| `2xx`                 | entregue                                     |
| `3xx`                 | entregue (redirecionamento seguido)          |
| `4xx`                 | recusado pelo destino, **não** tenta de novo |
| `5xx`, timeout, DNS   | falha transitória, entra na fila             |
| URL fora da allowlist | bloqueado pelo sistema, não sai              |

O resultado de cada envio fica em `webhook_deliveries` com `status`
`delivered`, `rejected_by_target`, `refused` ou `error`.

---

## 5. Consultar o histórico

```ts
import { webhookService } from '@/services/webhookService';

const entregas = await webhookService.getLogs('https://destino.exemplo.com/hook', {
  limit: 100,
  status: 'error',
  desde: '2026-12-01',
});
```

O primeiro argumento é a **URL de destino**, não um id.

---

## 6. Testar o destino

A edge `webhook-test` manda o mesmo formato e a mesma assinatura do envio real e
grava o resultado no histórico. Só admin pode chamar.

```bash
curl -X POST https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1/webhook-test \
  -H "Authorization: Bearer $JWT_DO_ADMIN" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://destino.exemplo.com/hook", "event": "ping"}'
```

| Campo   | Obrigatório | Observação                                       |
| ------- | ----------- | ------------------------------------------------ |
| `url`   | sim         | http(s) e fora da allowlist não pode ser chamada |
| `event` | não         | `alert.created` ou `ping`; padrão `ping`         |

O corpo de teste leva `"test": true`, para a receptora descartar sem confundir
com alerta de verdade.

---

## 7. Quem consegue receber

Qualquer endpoint HTTP que aceite POST e responda 2xx rápido — o sistema do
cliente, um automação (n8n, Make, Zapier) ou um serviço de mensagem. URLs
privadas, loopback e metadados de nuvem são recusadas pela checagem de destino
(`_shared/webhookUrlGuard.ts`), então o destino precisa ser público.
