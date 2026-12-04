# WebSocket Guide

> **Aviso de veracidade (2026-12-02).** O endpoint `wss://api.visao.app/ws`, o
> protocolo `auth`/`subscribe`/`heartbeat` e a fila offline descritos abaixo
> **não existem** neste repositório: `grep "new WebSocket(" src` → 0 ocorrências.
> O tempo real que o sistema usa de fato é o **Supabase Realtime**
> (`supabase.channel(...)`), visível em `src/hooks/useRealtimeAlertNotifications.ts`,
> `src/pages/NightSuspiciousEventsPage.tsx:103` e `src/pages/TestModePage.tsx:117`.
> Trate o que segue como **proposta**, não como API disponível.

## Overview

Real-time communication for VIS-O.

## Connection

```ts
const ws = new WebSocket('wss://api.vis-o.app/ws');
ws.onopen = () => console.log('Connected');
ws.onmessage = (event) => handleMessage(JSON.parse(event.data));
ws.onclose = () => console.log('Disconnected');
```

## Authentication

Send auth message after connection:

```json
{ "type": "auth", "token": "your-jwt-token" }
```

## Message Types

### Subscribe to Camera

```json
{ "type": "subscribe", "channel": "camera", "id": "camera-id" }
```

### Unsubscribe

```json
{ "type": "unsubscribe", "channel": "camera", "id": "camera-id" }
```

### Server Events

#### Alert

```json
{ "type": "alert", "data": { "id": "...", "severity": "high" } }
```

#### Camera Status

```json
{ "type": "camera_status", "data": { "id": "...", "status": "online" } }
```

## Reconnection

Implement exponential backoff:

```ts
let retries = 0;
const reconnect = () => {
  const delay = Math.min(1000 * Math.pow(2, retries), 30000);
  setTimeout(() => connect(), delay);
  retries++;
};
```

## Best Practices

1. Handle disconnections gracefully
2. Implement heartbeat ping/pong
3. Resubscribe on reconnect
4. Use message queue for offline

---

_Last updated: January 2026_
