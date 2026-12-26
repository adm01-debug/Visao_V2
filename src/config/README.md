# Configuração do VISÃO (`src/config/`)

A pasta tem **um módulo** além deste README:

| Arquivo                 | O que faz                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| `models_config.ts`      | Configuração dos modelos de IA (limiares de detecção, modelos habilitados) consumida pelos hooks de ML. |
| `models_config.test.ts` | Teste do módulo acima.                                                                                  |

Não existem `api.ts`, `env.ts`, `features.ts`, `ipWhitelist.ts`, `locale.ts`, `routes.ts`,
`sidebar-config.ts`, `supabase.ts` nem `theme.ts` — versões antigas deste README listavam 13
arquivos.

Onde cada configuração realmente mora hoje:

| Configuração            | Onde está                                                     |
| ----------------------- | ------------------------------------------------------------- |
| URL e chave do Supabase | `src/integrations/supabase/client.ts` (via `import.meta.env`) |
| Variáveis de ambiente   | lidas direto de `import.meta.env` no ponto de uso             |
| Rotas                   | `src/App.tsx`                                                 |
| Menu lateral            | componente de sidebar em `src/components/layout/`             |
| Tema                    | `src/contexts/ThemeContext.tsx` + tokens do Tailwind          |
| IPs e CORS              | edge functions (`supabase/functions/_shared/cors.ts`)         |

---

_Atualizado em 27/12/2026, conferido com `ls src/config`._
