# E115 — Quais suítes de tela passam a travar o merge

Medição feita em 30/12/2026 sobre as últimas 400 execuções do repositório
(`gh run list --repo adm01-debug/Visao_V2 --limit 400`). Taxa = aprovações ÷
(aprovações + falhas), descontando execuções canceladas e puladas.

| Workflow          | Execuções |  OK | Falha | Taxa |
| ----------------- | --------: | --: | ----: | ---: |
| CI                |        87 |  46 |     4 |  92% |
| Dependency Review |        42 |  40 |     0 | 100% |
| Security          |         3 |   3 |     0 | 100% |
| Lint              |         3 |   3 |     0 | 100% |
| CodeQL            |         3 |   3 |     0 | 100% |
| PR Test Suite     |        42 |  10 |     5 |  67% |
| E2E Playwright    |        43 |   3 |    11 |  21% |
| Automação local   |        38 |   6 |    17 |  26% |

## Decisão

**Trava o merge hoje:** `CI`, `Dependency Review`, `Security`, `Lint`, `CodeQL`.
Todas com 92% ou mais e falha sempre ligada a defeito real no código.

**Não trava ainda:** `E2E Playwright` (21%) e `PR Test Suite` (67%).
Uma suíte que reprova 4 vezes em 5 não protege o merge: ela vira ruído e todo
mundo aprende a ignorar o vermelho. As causas do E2E estão sendo corrigidas
uma a uma (seed, banco local, chave da sessão) e a promoção acontece quando a
taxa passar de 90% por 20 execuções seguidas.

**Não trava nunca:** `Automação local` (26%). Ela confere o ambiente da máquina
de quem desenvolve, não o produto; reprovar merge por causa dela é errado.

## Como promover uma suíte

1. Medir a taxa nas últimas 20 execuções.
2. Taxa ≥ 90% sem falha intermitente no mesmo teste.
3. Acrescentar o nome do job em `required_status_checks` do branch de proteção.
4. Se cair abaixo de 80% em duas semanas seguidas, retirar a exigência.

## Correção aplicada junto

`tests/e2e/mobile-nav-overlap.spec.ts:72-74` (PR #882): o `return` puro fazia o
Playwright contar como APROVADO um teste que não mediu nada; passou a
`test.skip` com motivo.
