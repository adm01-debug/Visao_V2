# 🔗 Integrações do VISÃO

> ⚠️ **Correção (2026-12-07, N-206): a lista "24 integrações" abaixo NÃO existe.**
> `src/integrations/` contém apenas `supabase/client.ts` e `supabase/types.ts`.
> Não há `import { slack, discord, whatsapp } from '@/integrations'`, nem
> adaptadores de AWS, Azure, GCP, Firebase, Stripe, MercadoPago, Twitch,
> YouTube, Zoom, Bitrix24, Google Calendar ou MS Graph — grep = 0 em todo o repo.
>
> **Bitrix24 (2026-12-24):** fora do ecossistema. Nada novo deve ser construido
> em cima dele - CRM, pipeline e automacao sao do proprio VISAO. Ver
> `docs/estado/06-INTEGRACOES.md`.
>
> Integrações **reais**: Supabase (Postgres + Auth + Storage + Realtime), Telegram
> (`notify-alert`), Resend (e-mail), MediaMTX (streaming), Mapbox
> (`get-mapbox-token`) e NVR Dahua por CGI (`nvr-recording-download`).
> O catálogo completo com estado está em `docs/INTEGRATIONS.md`.

---

## (histórico) lista original, mantida como referência do que foi planejado

## Integrações Disponíveis (24)

### ☁️ Cloud Providers

- **AWS** - Amazon Web Services (S3, Rekognition)
- **Azure** - Microsoft Azure (Cognitive Services)
- **GCP** - Google Cloud Platform
- **Firebase** - Backend as a Service

### 💰 Pagamentos

- **Stripe** - Processamento de pagamentos
- **MercadoPago** - Pagamentos no Brasil

### 💬 Comunicação

- **Slack** - Notificações para equipes
- **Discord** - Alertas em servidores
- **WhatsApp** - Mensagens via API
- **SMS** - Notificações por SMS
- **Email** - Notificações por email

### 🤖 IA

- **OpenAI** - GPT e análise de imagem
- **Anthropic** - Claude API

### 📹 Video/Streaming

- **Twitch** - Streaming ao vivo
- **YouTube** - Upload e streaming
- **Zoom** - Videoconferência
- **WebRTC** - Comunicação em tempo real

### 🔧 Ferramentas

- **Google Calendar** - Agendamento
- **Microsoft Graph** - Office 365

### 📁 Armazenamento

- **S3** - Object storage
- **Supabase** - Backend completo

### 🎥 Processamento de Vídeo

- **FFmpeg** - Transcodificação
- **GStreamer** - Pipeline de mídia

## Como Usar

```typescript
import { slack, discord, whatsapp } from '@/integrations';

// Enviar notificação para Slack
await slack.sendNotification({
  channel: '#alerts',
  message: 'Novo alerta detectado',
});

// Enviar para WhatsApp
await whatsapp.sendMessage({
  to: '+5511999999999',
  message: 'Alerta de segurança',
});
```

---

_Atualizado em 10/01/2026_
