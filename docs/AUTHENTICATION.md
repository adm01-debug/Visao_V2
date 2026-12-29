# 🔐 Authentication Guide - Projeto VISÃO

## Visão Geral

Sistema de autenticação baseado em Supabase Auth com suporte a múltiplos métodos.

---

## 1. Métodos de Autenticação

| Método                       | Existe? | Onde está no código                  |
| ---------------------------- | ------- | ------------------------------------ |
| E-mail + senha               | **sim** | `src/contexts/AuthContext.tsx:72`    |
| Código por e-mail (OTP)      | **sim** | `src/pages/Auth.tsx:148`             |
| Cadastro                     | **sim** | `src/contexts/AuthContext.tsx:57`    |
| API Key                      | **sim** | edge `public-api`, ver abaixo        |
| OAuth (Google, GitHub, etc.) | **não** | nenhuma tela chama `signInWithOAuth` |
| 2FA (TOTP/SMS)               | **não** | não existe no código                 |

O guia antigo anunciava OAuth com Google e GitHub. Nao existe: o unico caminho de login com
provedor externo seria `supabase.auth.signInWithOAuth`, e ele nao e chamado em nenhum arquivo de
`src/`. Nao prometa login social a cliente.

### API Key (integrações)

Implementada em **N-182**. O cliente envia a chave em `X-Api-Key` ou em
`Authorization: Bearer` para `https://<projeto>.supabase.co/functions/v1/public-api`:

```bash
curl https://<projeto>.supabase.co/functions/v1/public-api/v1/cameras \
  -H "X-Api-Key: vsk_..."
```

- Emissão pela tela **Admin → Uso da API** (painel _Chaves de integrador_) ou pelo
  RPC `criar_api_key(nome, expira_em)`. A chave em claro aparece **uma única vez**;
  o banco guarda só o SHA-256 (`api_keys.key_hash`, fora do GRANT de `authenticated`).
- Limite de 10 chaves ativas por usuário; revogação por `revogar_api_key(id)`
  (carimba `revoked_at`, não apaga a linha).
- A chave não substitui a RLS: a edge troca a chave por uma sessão do dono
  (`_shared/apiKeys.ts`) e mantém as consultas sob as policies do usuário.
- Chave inválida, revogada ou expirada → `401`. Uso registrado em `api_usage_logs`
  (`last_used_at` em cada `api_keys`).

---

## 2. Fluxo de Login

### Email/Password

```typescript
import { supabase } from '@/integrations/supabase/client';

const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password123',
});

if (data.session) {
  // Autenticado com sucesso
  const accessToken = data.session.access_token;
}
```

### Magic Link

```typescript
const { error } = await supabase.auth.signInWithOtp({
  email: 'user@example.com',
  options: {
    emailRedirectTo: 'https://visao.app/auth/callback',
  },
});
```

### OAuth (Google)

```typescript
const { error } = await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo: 'https://visao.app/auth/callback',
  },
});
```

---

## 3. Registro de Usuário

```typescript
const { data, error } = await supabase.auth.signUp({
  email: 'newuser@example.com',
  password: 'securePassword123',
  options: {
    data: {
      full_name: 'João Silva',
      role: 'operator',
    },
  },
});
```

---

## 4. Logout

```typescript
await supabase.auth.signOut();
```

---

## 5. Session Management

### Obter Sessão Atual

```typescript
const {
  data: { session },
} = await supabase.auth.getSession();
```

### Verificar Usuário

```typescript
const {
  data: { user },
} = await supabase.auth.getUser();
```

### Refresh Token

```typescript
const { data, error } = await supabase.auth.refreshSession();
```

---

## 6. Auth Context

```tsx
// contexts/AuthContext.tsx
import { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be within AuthProvider');
  return context;
};
```

---

## 7. Protected Routes

```tsx
// components/ProtectedRoute.tsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();

  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/auth" replace />;

  return <>{children}</>;
};
```

---

## 8. Roles e Permissões

### Roles Disponíveis

| Role       | Descrição     | Permissões              |
| ---------- | ------------- | ----------------------- |
| `admin`    | Administrador | Todas                   |
| `manager`  | Gerente       | CRUD câmeras, alertas   |
| `operator` | Operador      | Visualizar, ack alertas |
| `viewer`   | Visualizador  | Somente leitura         |

### Verificar Permissão

`@/hooks/usePermissions` **não existe** — nunca existiu neste repositório. A
permissão fina é por **capacidade**, não por par verbo/recurso:

```typescript
import { useCapabilities } from '@/hooks/useCapabilities';

const { can, canAny, loading } = useCapabilities();

if (can('cameras.manage')) {
  // Pode criar, editar e remover câmeras
}
```

As capacidades vêm da RPC `my_capabilities` e a lista fechada está em
`src/lib/permissions/capabilities.ts` (21 capacidades: `cameras.view`,
`cameras.manage`, `cameras.ptz.control`, `recordings.export`,
`recordings.delete`, `alerts.acknowledge`, `users.grant_capability`,
`audit.view`…).

Para esconder um trecho de UI, prefira o guarda declarativo — enquanto as
permissões carregam, nada é liberado:

```tsx
import { RequireCapability } from '@/components/permissions/RequireCapability';

<RequireCapability capability="recordings.delete">
  <BotaoApagarGravacao />
</RequireCapability>;
```

> `RequireCapability` é ergonomia, não segurança: a autorização real está nas
> policies de RLS e nas rotinas do banco. O gate de rota continua sendo
> `ProtectedRoute minRole`.

---

## 9. Row Level Security (RLS)

### Políticas no Supabase

```sql
-- Usuários só veem suas próprias câmeras
CREATE POLICY "Users see own cameras" ON cameras
  FOR SELECT USING (auth.uid() = user_id);

-- Admins veem tudo
CREATE POLICY "Admins see all" ON cameras
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
```

---

## 10. Password Reset

```typescript
// Solicitar reset
const { error } = await supabase.auth.resetPasswordForEmail('user@example.com', {
  redirectTo: 'https://visao.app/auth/reset-password',
});

// Atualizar senha
const { error } = await supabase.auth.updateUser({
  password: 'newPassword123',
});
```

---

## 11. Configurações de Segurança

### Variáveis de Ambiente

```env
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### JWT Settings

| Config                 | Valor        |
| ---------------------- | ------------ |
| JWT Expiry             | 3600s (1h)   |
| Refresh Token Lifetime | 604800s (7d) |
| Password Min Length    | 8            |

---

**Última atualização:** 06/01/2026
