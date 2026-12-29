# Monitoramento — o que existe de verdade

Este é o **único** guia de monitoramento do VISÃO. Ele lista só o que está no código, com o
caminho de cada fonte. Se uma ferramenta não aparece aqui, ela não existe no sistema.

> Guias antigos citavam Sentry, Datadog, Better Stack, OpenTelemetry e endpoints `/health/live` e
> `/health/ready`. **Nada disso está no repositório** e nenhum desses serviços foi contratado.
> O que existe são as quatro fontes abaixo.

## As quatro fontes reais

### 1. Edge `health` — o sistema está de pé?

`supabase/functions/health/index.ts`. É pública, sem auth, com rate limit de 60 req/min por IP e
probe de banco com teto de 3 s. É o endereço para um monitor externo de uptime fazer polling.

```
GET https://<projeto>.supabase.co/functions/v1/health
```

Resposta: status resumido do sistema. Nunca expõe segredo, ID de usuário nem dado de negócio.

### 2. `query_telemetry` — as consultas ao banco estão lentas?

Tabela criada em `supabase/migrations/20260404150500_cria_profiles_e_query_telemetry_antes_do_uso.sql:68`,
com índice por `created_at` (`:86-87`). Serve para achar consulta SQL complexa que demora.

```sql
select created_at, query_name, duration_ms
from public.query_telemetry
where created_at > now() - interval '1 day'
order by duration_ms desc
limit 20;
```

### 3. `web_vitals_events` — o app está rápido na máquina do usuário?

Tabela criada em `supabase/migrations/20261214140000_web_vitals_events.sql:8`. O navegador mede
LCP, INP, CLS, FCP e TTFB em `src/lib/perfMetrics.ts:111` e grava por PostgREST; a edge
`perf-metrics-sink` é o sink público que responde 202. RLS: só o admin lê.

Os números medidos ficam no `docs/SLO.md`, seção "Web Vitals medidos em produção".

```sql
select name, count(*) as amostras, percentile_cont(0.75) within group (order by value) as p75
from public.web_vitals_events
where kind = 'web-vital' and received_at > now() - interval '7 days'
group by name
order by name;
```

### 4. Checks do CI — o código continua saudável?

Cada push passa pelos workflows de `.github/workflows/`. O resultado fica na aba **Actions** do
repositório. Um check vermelho é a primeira coisa a olhar quando algo quebrou.

## O que **não** existe

| Ferramenta citada em guias antigos | Situação                                             |
| ---------------------------------- | ---------------------------------------------------- |
| Sentry (erros e performance)       | não contratado, sem SDK no repo                      |
| Datadog                            | não contratado, sem SDK no repo                      |
| Better Stack                       | não contratado, sem SDK no repo                      |
| OpenTelemetry                      | sem `@opentelemetry/*` no `package.json`             |
| `/health/live` e `/health/ready`   | não existem; a edge `health` é o endereço real       |
| Painel de memória e CPU no app     | não existe                                           |
| Retenção de 30 dias de métrica     | **não definido**; a tabela não tem rotina de limpeza |

Erro de aplicação vai por `src/lib/errorReporter.ts`; ele não é enviado a serviço externo.

## Logs em produção

- **Edge Functions:** painel de logs do projeto no Supabase.
- **Front-end (Vercel):** painel de logs do deploy.

O tempo de retenção de cada painel depende do plano contratado. Isso **não** está registrado no
repositório e não deve ser prometido a cliente antes de ser confirmado.
