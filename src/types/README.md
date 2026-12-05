# Tipos TypeScript do VISÃO (types/)

## Estado real

Os tipos de dados do Supabase (tabelas, inserts, updates) **não** ficam aqui: vêm
gerados em `src/integrations/supabase/types.ts` (`Database`, `Tables<'cameras'>`…).

Nesta pasta ficam só os tipos escritos à mão e as declarações de ambiente:

| Arquivo                 | Conteúdo                                                              |
| ----------------------- | --------------------------------------------------------------------- |
| `surveillance.ts`       | `Camera`, `Alert`, formatos usados pela UI de monitoramento           |
| `streaming.ts`          | Protocolos e configuração de stream                                   |
| `clips.ts`              | Clipes e gravações                                                    |
| `rules.ts`              | Motor de regras de automação                                          |
| `zones.ts`              | Zonas de detecção                                                     |
| `widgets.ts`            | `WIDGET_CATALOG` e tipos do painel de widgets                         |
| `themes.ts`             | Temas e tokens de cor                                                 |
| `coverage.ts`           | Relatórios de cobertura                                               |
| `continuousAnalysis.ts` | Análise contínua por câmera                                           |
| `faceRecognition.ts`    | Reconhecimento facial                                                 |
| `*.d.ts`                | Extensões de `window`/`navigator` e tipos de bibliotecas sem `@types` |

Os módulos que citam `camera.ts`, `alert.ts`, `user.ts`, `auth.ts`, `permissions.ts`,
`i18n.ts`, `http.ts` etc. **nunca existiram** neste repositório — não crie arquivo novo
para dar razão a este README antigo; adicione o tipo ao arquivo de domínio acima.

---

_Atualizado em 05/12/2026_
