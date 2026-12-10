# VISÃO — Observability Bundle (Onda Storage 18)

Arquivos versionados para provisionamento automático de Prometheus, Alertmanager e Grafana.

## Estrutura

```
observability/
├── prometheus/
│   ├── visao-tiering.rules.yml             # Regras de alerta (SLO, Glacier)
│   ├── visao-slo.rules.yml                 # Regras de alerta (SLO fast/medium/slow burn)
│   ├── visao-slo.recording.yml             # Recording rules do SLO
│   └── visao-deploy-freeze.recording.yml   # Recording rule do freeze de deploy
├── alertmanager/
│   └── visao-routing.yml          # Roteamento por severity + team (única config; ver abaixo)
├── blackbox/
│   ├── blackbox.yml               # Módulos de probe HTTP/TCP
│   └── prometheus-scrape.yml      # Scrape config dos probes
└── grafana/
    ├── visao-tiering-dashboard.json    # Dashboard SLO tiering + Glacier (uid: visao-tiering)
    ├── visao-blackbox-dashboard.json   # Dashboard probes externos + SSL (uid: visao-blackbox)
    └── visao-slo-dashboard.json        # Dashboard SLO multi-burn-rate
```

## Prometheus

Adicionar no `prometheus.yml`:

```yaml
rule_files:
  - /etc/prometheus/rules/visao-tiering.rules.yml
scrape_configs:
  - job_name: visao-tiering
    scrape_interval: 60s
    metrics_path: /functions/v1/metrics-prometheus
    scheme: https
    static_configs:
      - targets: ['<supabase-host>']
    authorization:
      type: Bearer
      credentials_file: /etc/prometheus/visao_token
```

O token vem do secret `PROMETHEUS_METRICS_BEARER_TOKEN` (Lovable Cloud).

## Alertmanager

Única config em vigor: `alertmanager/visao-routing.yml` (a antiga `prometheus/alertmanager.yml`,
um protótipo anterior com só 2 receivers, foi removida em 2026-12-10 por divergir desta).
Substituir os `*_file`/`*_url_file` por secrets reais do ambiente (`telegram_oncall_token`,
`pagerduty_key`, `slack_webhook*`, `jira_webhook`).

Roteamento: `critical` → Telegram on-call + PagerDuty (24/7); `warning` em horário comercial
(09h-19h BRT) → Slack; `warning` fora de horário e `info` → ticket Jira (sem pager).
Inibição: `critical` silencia `warning` do mesmo `alertname`/`slo`/`region`; fast burn silencia
medium/slow do mesmo SLO.

**Gap conhecido (N-323):** as sub-rotas por `team` (`storage`, `backend`) e por `severity="info"`
não têm nenhum emissor — nenhuma regra em `prometheus/*.rules.yml` seta os labels `team=storage`,
`team=backend` ou `severity=info` (confirmado por grep: só `severity=critical/warning` e um
`team=sre` existem). O label `region` também nunca é emitido, apesar de citado nos templates.
Até alguém decidir que alertas pertencem a qual time e emitir esses labels nas regras, essas
rotas ficam mortas.

## Grafana

Provisionar o dashboard via `dashboards/` do Grafana ou importar pelo UI usando o UID `visao-tiering`.
Variável `$operation` popula-se automaticamente a partir de `label_values(visao_tiering_slo_status, operation)`.
