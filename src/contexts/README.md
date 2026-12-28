# Contextos React do VISÃO (`src/contexts/`)

Cinco contextos, cada um num arquivo, mais `ThemeProvider.tsx` (implementação do provider de
tema) e a pasta `__tests__/`:

| Arquivo                     | O que guarda                                             |
| --------------------------- | -------------------------------------------------------- |
| `AuthContext.tsx`           | usuário, sessão, papel (role) e ações de entrar/sair     |
| `ThemeContext.tsx`          | tema claro/escuro e preferências de acessibilidade       |
| `ThemeProvider.tsx`         | implementação do provider de tema (suporte a daltonismo) |
| `NotificationContext.tsx`   | notificações dentro do app                               |
| `HistoryContext.tsx`        | histórico de navegação para as ações de voltar           |
| `SkeletonToggleContext.tsx` | simulação de skeleton de carregamento usada em QA        |

Testes em `__tests__/`: `AuthContext`, `NotificationContext` e `ThemeProvider.colorblind`.

## Uso

```ts
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';

const { user, isAuthenticated, login, logout } = useAuth();
const { theme, setTheme } = useTheme();
```

Não há `index.tsx` de export central: importe pelo caminho do arquivo. A lista acima é completa —
versões antigas deste README descreviam 11 contextos que nunca existiram. Dados de câmeras e
alertas vêm de hooks com React Query (`src/hooks/`), não de contexto.

---

_Atualizado em 27/12/2026, conferido com `ls src/contexts`._
