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

## Situação de cada meta: medida ou não

| Meta                                        | Está medida? | Com o quê                                                                 |
| ------------------------------------------- | ------------ | ------------------------------------------------------------------------- |
| Web Vitals (LCP, INP, CLS, FCP, TTFB)       | **Sim**      | `web_vitals_events`, números na seção acima                               |
| Disponibilidade da edge                     | **Não**      | a edge `health` responde, mas ninguém faz polling e grava série histórica |
| Latência de alerta (detecção → notificação) | **Não**      | não há tabela com carimbo nas duas pontas                                 |
| Carregamento de HLS (first frame)           | **Não**      | não há medição publicada                                                  |
| Tempo de resposta do dashboard              | **Parcial**  | aparece como LCP/TTFB, não como tempo de resposta por rota                |
| Uptime do banco                             | **Não**      | depende do painel do Supabase; sem série no repositório                   |
| Taxa de sucesso de notificação              | **Não**      | não há contador de entregue/falhou por canal                              |

As linhas "Não" são meta aspiracional: não cite como número medido a cliente até existir a
consulta que as calcula.

## Monitoramento

O guia único das fontes reais, com o caminho de cada uma, é **[MONITORING.md](MONITORING.md)**.

---

_Última atualização: 2026-12-27_
