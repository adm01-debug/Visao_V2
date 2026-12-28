# 🔒 Security Guide - Projeto VISÃO

## Práticas de Segurança

---

## 1. Autenticação

| Método  | Uso          |
| ------- | ------------ |
| JWT     | API requests |
| Session | Web app      |
| API Key | Integrações  |

---

## 2. Row Level Security (RLS)

```sql
-- Exemplo de política
CREATE POLICY "Users see own data"
ON cameras FOR SELECT
USING (auth.uid() = user_id);
```

---

## 3. HTTPS

- Todas comunicações via HTTPS
- Certificados TLS 1.3
- HSTS habilitado

---

## 4. Criptografia

| Dado           | Método                                                                  |
| -------------- | ----------------------------------------------------------------------- |
| Senhas         | bcrypt                                                                  |
| Face encodings | RLS por empresa + consentimento registrado (sem cifra pr?pria do vetor) |
| API keys       | SHA-256 (`api_keys.key_hash`, nunca sai do banco)                       |

---

## 5. Headers de Segurança

```nginx
add_header X-Frame-Options "SAMEORIGIN";
add_header X-Content-Type-Options "nosniff";
add_header X-XSS-Protection "1; mode=block";
add_header Content-Security-Policy "default-src 'self'";
```

---

## 6. Rate Limiting

| Endpoint       | Limite  |
| -------------- | ------- |
| `/api/*`       | 100/min |
| `/auth/*`      | 10/min  |
| `/recognition` | 50/min  |

---

## 7. Validação de Input

```typescript
import { z } from 'zod';

const alertSchema = z.object({
  type: z.enum(['intrusion', 'blacklist']),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  cameraId: z.string().uuid(),
});
```

---

## 8. LGPD Compliance

Estado real, conferido em 2026-12-02 — os check marks anteriores não
correspondiam ao código:

| Direito                                | Estado | Onde                                                                                                                                             |
| -------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Exportação / portabilidade (art. 18 V) | —      | pedido ao administrador do sistema; a edge `export-my-data` está desligada e responde 410                                                        |
| Direito ao esquecimento (art. 18 VI)   | ✅     | edge `delete-my-account` → `delete_user_data` + purga dos 10 buckets (`_shared/storagePurge.ts`)                                                 |
| Logs de auditoria                      | ✅     | `camera_vault_audit`, `edge_function_error_audit`, `api_usage_logs`                                                                              |
| **Consentimento explícito (art. 11)**  | ❌     | **não existe**: nenhuma coluna `consent_*` no schema e nenhuma tela de consentimento. Biometria é coletada sem registro de consentimento (N-170) |

> O item de consentimento é obrigação legal para dado biométrico (art. 11) e
> está aberto. Não marque como feito até existir coluna de consentimento,
> registro de quem consentiu e quando, e tela que colha isso.

---

## 9. Auditoria

```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY,
  user_id UUID,
  action TEXT,
  resource TEXT,
  ip_address INET,
  created_at TIMESTAMPTZ
);
```

---

## 10. Reportar Vulnerabilidades

Email: security@visao.app

**Não divulgue publicamente** até correção.

---

**Última atualização:** 06/01/2026
