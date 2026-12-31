# 📈 Objetivos de Nível de Serviço (SLOs) — VISÃO

Definição de indicadores críticos para garantir a qualidade da experiência do usuário e a confiabilidade do sistema.

## 🚀 Performance (Latência)

| Indicador (SLI)                                 | Alvo (SLO)             | Justificativa                                 |
| ----------------------------------------------- | ---------------------- | --------------------------------------------- |
| **Tempo de Resposta Dashboard**                 | P95 < 2s               | Retenção do usuário e eficiência operacional. |
| **Latência de Alerta (Detecção → Notificação)** | P95 < 5s               | Crítico para segurança em tempo real.         |
| **Carregamento de Stream HLS**                  | P90 < 3s (First Frame) | Experiência de monitoramento fluida.          |

## 🛡️ Confiabilidade (Disponibilidade)

| Indicador (SLI)                     | Alvo (SLO) | Justificativa                                |
| ----------------------------------- | ---------- | -------------------------------------------- |
| **Uptime da API (Edge Functions)**  | 99.5%      | Sistema de segurança não pode ficar offline. |
| **Uptime do Banco de Dados**        | 99.9%      | Persistência de logs e alertas é vital.      |
| **Taxa de Sucesso de Notificações** | > 99%      | Garantir que o alerta chegue ao destino.     |

## 📈 Web Vitals medidos em produção (E065)

Leitura real de `public.web_vitals_events` em 2026-12-27, janela dos últimos 7 dias.
A edge `perf-metrics-sink` respondeu **HTTP 202** ao POST de teste e a linha foi gravada
(`id 447264`, `value 1234`), o que prova o caminho completo navegador → edge → banco.

| Métrica | Amostras (7 d) | p75 medido | Alvo Core Web Vitals | Situação  |
| ------- | -------------- | ---------- | -------------------- | --------- |
| **LCP** | 3.842          | **760 ms** | ≤ 2.500 ms           | ✅ dentro |
| **INP** | 130            | **112 ms** | ≤ 200 ms             | ✅ dentro |
| **CLS** | 529            | **0,0**    | ≤ 0,1                | ✅ dentro |

Referência adicional da mesma janela: FCP p75 296 ms (24.413 amostras), TTFB p75 3,1 ms (24.489 amostras).

**Leitura de negócio:** o app abre rápido em máquina real de usuário — LCP 3,3× abaixo do limite do Google.
O que pesa no carregamento são os chunk de fornecedores (`vendor-ml`, `vendor-charts`, `vendor-radix`),
todos com p75 abaixo de 145 ms; nenhum está no caminho crítico.

## 📊 Monitoramento

Os SLOs são monitorados via:

- **Sentry Performance:** Para latência de frontend e edge functions.
- **Better Stack:** Para uptime externo e health checks.
- **Query Telemetry (Tabela):** Para latência de queries SQL complexas.

---

_Última atualização: 2026-12-27_
