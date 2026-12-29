# E107 — Uso real em produção das telas de câmera e alarme (medido em 29/12/2026)

**Veredito:** as 8 áreas investigadas **nunca tiveram uma linha sequer em produção**. Não é "parcialmente usado" — é zero absoluto em todas. O código está ligado, as tabelas existem, mas nenhum usuário jamais criou registro.

## Consultas executadas (só SELECT, projeto `pmzxbffnbenkmzpnbehb`)

```bash
curl -s -I "$URL/rest/v1/<tabela>?select=id" \
  -H "apikey: $SECRET" -H "Authorization: Bearer $SECRET" \
  -H "Prefer: count=exact" -H "Range: 0-0" | grep -i content-range
```

| Tabela                   | Linhas | `max(created_at)` | Área (N-) | Situação                           |
| ------------------------ | ------ | ----------------- | --------- | ---------------------------------- |
| `nvrs`                   | 0      | —                 | N-023     | **pronto sem uso** — fecha em E151 |
| `monitor_groups`         | 0      | —                 | N-024     | **pronto sem uso** — resolvido     |
| `camera_schedules`       | 0      | —                 | N-026     | **pronto sem uso** — resolvido     |
| `camera_schedule_runs`   | 0      | —                 | N-026     | **pronto sem uso** — resolvido     |
| `motion_masks`           | 0      | —                 | N-026     | **pronto sem uso** — resolvido     |
| `device_registrations`   | 0      | —                 | N-049     | **pronto sem uso** — resolvido     |
| `event_alert_treatments` | 0      | —                 | N-095     | **pronto sem uso** — resolvido     |
| `timeline_attestations`  | 0      | —                 | N-025     | **pronto sem uso** — fecha em E149 |

`camera_schedule_runs` e `timeline_attestations` não têm coluna `created_at` (a consulta responderia `42703`); ambas devolveram `content-range: */0`, logo também estão vazias.

## Calibração: o banco responde

Para descartar a hipótese "a contagem está sempre zerada por falta de permissão":

| Tabela          | Linhas | `max(created_at)`    |
| --------------- | ------ | -------------------- |
| `cameras`       | **2**  | 2026-12-14T18:50:46Z |
| `alerts`        | **38** | 2026-12-29T02:37:01Z |
| `camera_events` | 0      | —                    |

Ou seja: o sistema **tem** 2 câmeras e **38 alertas reais**, mas 0 eventos de câmera, 0 grupos de monitoramento, 0 máscaras de movimento, 0 agendamentos e 0 tratamentos de alerta. O volume de alertas sem nenhum tratamento registrado significa que o fluxo de alerta funciona na geração e **não** é usado no tratamento.

## Consequência para o plano

O critério da ficha ("linha criada por usuário real nos últimos 30 dias = em uso; zero = pronto sem uso") fecha os 8 itens como **pronto sem uso**. Isso **não** significa que o código deva ser apagado: significa que a prioridade de investimento nessas telas cai, e que o esforço deve ir para ligar o que já existe antes de construir mais.

**Não** foi aberta issue sobre o executor de `camera_schedules`, porque o gatilho da ficha é "`camera_schedules` > 0 e `camera_schedule_runs` = 0" — aqui os dois são 0.

## Não verificado

- Não há como saber se as 8 tabelas ficaram vazias por desuso ou porque a tela nunca foi liberada para os usuários. Isso exigiria logs de acesso, que não foram consultados.
- Nenhum dado pessoal foi copiado para este documento (só contagens e datas).

## Como repetir

As mesmas 8 consultas, trocando `<tabela>`. `SUPABASE_SECRET_KEY` vai em `apikey` — a `SUPABASE_PUBLISHABLE_KEY` do arquivo de credenciais respondia `401` e não serve para leitura administrativa.
