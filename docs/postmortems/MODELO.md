# Modelo de post-mortem

Todo incidente Sev1 ou Sev2 — e qualquer um que tenha chegado ao cliente —
termina com um post-mortem neste diretório. O objetivo é entender o que
quebrou e impedir a repetição, não apontar culpados.

## Nome do arquivo

`AAAA-MM-DD-<slug-curto>.md` — a data é a do início do incidente, não a da
publicação do documento.

## Estrutura

```markdown
# <título curto do incidente>

- **Data e hora (BRT):** início — detecção — resolução
- **Duração do impacto:** X min / X h
- **Severidade:** Sev1 | Sev2 | Sev3
- **Serviço afetado:** <edge function, tabela, tela, integração>
- **Quem respondeu:** <nomes ou papéis>
- **Runbook usado:** <link em docs/runbooks/ ou "nenhum existia">

## Impacto

O que o cliente deixou de fazer, quantos clientes, quantas requisições ou
registros foram perdidos. Se não houve perda, diga isso explicitamente.

## Linha do tempo

| Hora (BRT) | O que aconteceu                                                          |
| ---------- | ------------------------------------------------------------------------ |
| 09:12      | Alerta `VisaoSloMetricsFastBurn` disparou                                |
| 09:15      | Triagem: identificado o job `storage-tiering-orchestrator-15min` travado |
| 09:40      | Mitigação aplicada (job pausado)                                         |
| 10:05      | Serviço normalizado, alerta silenciado                                   |

## Causa raiz

O mecanismo técnico real, com evidência (log, query, commit, issue). Se a
causa ainda não está fechada, escreva o que se sabe e o que falta investigar.

## Detecção

Como o problema foi percebido e quanto tempo levou até alguém agir. Se foi o
cliente quem avisou, registre — é sinal de alerta faltando.

## Correção

O que foi feito para restaurar o serviço, com horário e responsável.

## Prevenção

Ações que impedem a repetição. Cada uma com responsável e prazo; sem isso o
post-mortem não conta como concluído.

| Ação                              | Responsável | Prazo | Estado   |
| --------------------------------- | ----------- | ----- | -------- |
| Exemplo: versionar o cron no repo |             |       | pendente |

## O que funcionou e o que não funcionou

Resposta curta sobre o processo: runbook serviu? alerta chegou na hora certa?
Ferramenta faltou?
```

## Ligação com os runbooks

Cada runbook em `docs/runbooks/` termina apontando para cá. Ao abrir o
post-mortem, verifique se o runbook usado estava correto — se não estava,
corrija o runbook na mesma PR.
