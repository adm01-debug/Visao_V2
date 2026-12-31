# E113 — Estabilidade do E2E na `main` (medição de 29/12/2026)

**Veredito:** o E2E não é instável. Ele está **sistematicamente vermelho por um defeito único e deterministico** — o helper de descoberta de rotas lê `src/App.tsx`, arquivo que não contém mais nenhuma rota com `minRole` (`grep -c minRole src/App.tsx` → `0`). Corrigido na PR #908.

## Medição

`gh run list --workflow e2e-playwright.yml --branch main --limit 100`:

| Conclusão    | Qtde |
| ------------ | ---- |
| `cancelled`  | 83   |
| `failure`    | 15   |
| `success`    | 1    |
| em andamento | 1    |

Últimos 20 runs (todos commits de 28–29/12/2026):

| Run         | Data        | Conclusão    | Shards                    |
| ----------- | ----------- | ------------ | ------------------------- |
| 52443308298 | 29/12 03:44 | em andamento | —                         |
| 52441930682 | 29/12 03:33 | failure      | 1/2 e 2/2                 |
| 52441166570 | 29/12 03:28 | failure      | 2/2                       |
| 52439698640 | 29/12 03:16 | failure      | —                         |
| 52437280954 | 29/12 02:58 | failure      | —                         |
| 52431446747 | 29/12 02:14 | failure      | —                         |
| 52429896516 | 29/12 02:02 | failure      | —                         |
| 52428821799 | 29/12 01:54 | failure      | —                         |
| 52427649122 | 29/12 01:45 | failure      | —                         |
| 52426119038 | 29/12 01:34 | failure      | —                         |
| 52425071185 | 29/12 01:26 | cancelled    | 2/2 falhou, 1/2 cancelado |
| 52424358397 | 29/12 01:20 | cancelled    | —                         |
| 52423996817 | 29/12 01:18 | cancelled    | —                         |
| 52422159839 | 29/12 01:05 | cancelled    | —                         |
| 52418242042 | 29/12 00:36 | cancelled    | —                         |
| 52415164693 | 29/12 00:14 | cancelled    | —                         |
| 52411630527 | 28/12 23:49 | cancelled    | —                         |
| 52410409474 | 28/12 23:41 | cancelled    | —                         |
| 52409979024 | 28/12 23:38 | cancelled    | —                         |
| 52408686170 | 28/12 23:29 | cancelled    | —                         |

## Classificação das falhas

| Causa                                                                                  | Tipo                                                      | Evidência                            |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------ |
| `Error: Nenhuma rota com minRole encontrada em src/App.tsx — o parsing quebrou`        | **defeito** (nosso código de teste)                       | run 52441930682, shard 2/2, 03:35:36 |
| `::error::Falha ao instalar browsers Playwright apos 5 tentativas (rede apt instavel)` | ambiente                                                  | mesmo run, 03:34:11                  |
| `cancelled` em massa                                                                   | ambiente/concorrência (runs novos cancelam os anteriores) | 83 de 100                            |

O log do mesmo run mostra `[e2e-setup] ✅ Sessão E2E pronta` às 03:35:35 — **o login e o Supabase funcionam**. O aviso `VITE_SUPABASE_URL (…) não resolve no DNS` aparece no log, mas a autenticação logo depois dá certo contra `.env.production` (`pmzxbffnbenkmzpnbehb.supabase.co`), então não é a causa da falha.

Os shards morrem em **~2 minutos** — tempo insuficiente para qualquer spec rodar. Confirma que a falha é de coleta, não de teste.

## Decisão de fluxo

**Seguir.** O E2E volta a ter valor assim que a #908 entrar: os 52 casos de `rbac-papeis` voltam a ser coletados. Não desligar spec, não aumentar tentativas, não mexer na senha da conta E2E (conforme a ficha).

## Pendências registradas (não corrigidas aqui)

1. `Falha ao instalar browsers Playwright apos 5 tentativas` — instabilidade de rede do runner. Não é defeito do sistema.
2. 83% dos runs terminam em `cancelled` — provavelmente `concurrency` cancelando runs antigos a cada push. Vale conferir em E117 (workflows, regra 8).
