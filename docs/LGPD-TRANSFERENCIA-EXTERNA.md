# Transferência de imagem para provedores externos (LGPD art. 11 e art. 33)

Este documento existe porque o item **N-172** de `docs/estado/10-PLANEJADO-VS-IMPLEMENTADO.md`
apontava que rostos e placas saíam para `ai.gateway.lovable.dev` e `api.replicate.com` sem estar
declarado em `.env.example` nem documentado. Ele descreve **o que sai**, **para onde**, **por qual
edge** e **o que falta** para a conformidade fechar.

Base legal, contrato de operador (DPA) e país de tratamento são **decisão do dono/responsável
jurídico** — este documento entrega o inventário técnico, não a fundamentação legal.

## 1. Provedores que recebem imagem

| Provedor    | Variável                                                                  | Endpoint                                                                    | Edges que enviam                                                                                                                        | Dados enviados                                                                                                                              |
| ----------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| SiliconFlow | `SILICONFLOW_API_KEY`, `SILICONFLOW_BASE_URL`, `SILICONFLOW_VISION_MODEL` | `https://api.siliconflow.com/v1/chat/completions` (ou `api.siliconflow.cn`) | `detect-behavior`, `analyze-image`, `process-frame`, `analyze-license-plate`, `generate-face-encoding`, `detect-faces`, `compare-faces` | frame JPEG/PNG (cena completa, inclui rostos e placas), prompt de texto                                                                     |
| Replicate   | `REPLICATE_API_TOKEN`                                                     | `https://api.replicate.com/v1`                                              | `insightface-detect`, `insightface-encode`, `insightface-analyze`, `insightface-liveness`, `insightface-migrate-batch`                  | recorte de rosto (imagem) para `cjwbw/retinaface`, `lucataco/arcface`, `cjwbw/insightface-analysis`, `minivision/silent-face-anti-spoofing` |

Fonte: `supabase/functions/_shared/visionProvider.ts` (resolvedor único, SiliconFlow como único
provedor) e `supabase/functions/_shared/replicate.ts` (`REPLICATE_BASE` na linha 14,
`INSIGHTFACE_MODELS` na linha 204).

## 2. Provedores que recebem metadado ou alerta (não imagem)

| Provedor                        | Variável                                         | Dado                                                            |
| ------------------------------- | ------------------------------------------------ | --------------------------------------------------------------- |
| Supabase (banco, storage, edge) | `VITE_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | tudo — operador principal                                       |
| Telegram                        | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`         | texto de alerta, com link para o evento (sem imagem por padrão) |
| Resend                          | `RESEND_API_KEY`, `RESEND_FROM_EMAIL`            | e-mail de relatório/alerta                                      |
| Mapbox                          | `MAPBOX_PUBLIC_TOKEN`                            | tiles de mapa no navegador (sem dado de pessoa)                 |

## 3. O que já está implementado

- Consentimento explícito antes de qualquer foto/template: migration `20261212193000_consentimento_biometrico.sql`,
  trilha append-only `biometric_consent_events`, checkbox obrigatório em `PersonFormDialog` (N-170).
- Portabilidade: pedido ao administrador do sistema. A edge `export-my-data` está desligada (410).
- Conta: `delete-my-account` (N-173) bloqueia o acesso e não apaga nada; eliminação de dados é pedido ao
  administrador do sistema. Mídia de uma pessoa: `forget-user-media` (N-174).
- Provedor único: só a SiliconFlow. O fallback pelo gateway da Lovable foi removido (E047); sem
  `SILICONFLOW_API_KEY` as edges de visão respondem 503 e nenhuma imagem sai.
- `.env.example` declara as cinco variáveis de IA com comentário apontando para este documento.

## 4. O que falta (depende do dono)

1. **Base legal e DPA** de SiliconFlow e Replicate — registrar no contrato de operador do provedor.
2. ~~Decidir se o fallback Lovable continua permitido.~~ **Resolvido em E047**: o fallback foi
   removido; as imagens saem só para a SiliconFlow.
3. **Retenção do lado do provedor** — as edges não guardam a resposta além de `query_telemetry`
   (duração, tipo de consulta, sem imagem), mas o provedor retém o payload conforme a política dele.
4. **CSP**: `api.replicate.com` não está em `connect-src` de `index.html`. Não é defeito hoje porque a
   chamada é feita **só** pela edge (servidor), nunca pelo navegador — só passa a importar se algum
   código de front chamar o provedor direto.

## 5. Como verificar em produção

Qual provedor está configurado (sem revelar a chave):

```bash
supabase secrets list | grep -E 'SILICONFLOW|REPLICATE'
```

Volume de chamadas de IA por edge — a tabela não guarda imagem (rodar no SQL editor do projeto):

```sql
select query_type, count(*) from public.query_telemetry
where created_at > now() - interval '24 hours'
group by 1 order by 2 desc;
```
