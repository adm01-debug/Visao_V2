# Security Best Practices

## Overview

This document outlines security best practices for the VIS-O application.

## Authentication

### Password Requirements

Regra em vigor, implementada em `src/lib/passwordPolicy.ts` e aplicada no
cadastro (`src/pages/Auth.tsx`) e na troca de senha
(`src/pages/ResetPasswordPage.tsx`):

- Mínimo de **8 caracteres**.
- Pelo menos **3 dos 5** requisitos: 8+ caracteres, uma maiúscula, uma
  minúscula, um número, um caractere não alfanumérico. Exigir todos os cinco
  era o que este documento prometia, mas não é o que o código faz — e a
  recomendação atual do NIST 800-63B é não impor regra de composição rígida.
- Senha presente na lista de vazadas embutida é **recusada**.
- Senha só de caractere repetido ou começando por sequência simples (`123`,
  `abc`...) com menos de 8 caracteres é **recusada**.
- Máximo de 72 caracteres (limite do bcrypt usado pelo Supabase Auth).

O **login não aplica** essa regra, de propósito: aplicar travaria usuário
existente cuja senha antiga é mais curta. A regra vale para senha nova.

> A política equivalente **no servidor** (Supabase Auth: `password_min_length`,
> `password_required_characters`, HIBP) **não foi verificada** nesta sessão — a
> Management API devolveu 403 para `/config/auth`. Sem essa confirmação, a
> barreira é só a do front.

### Session Management

- JWT do Supabase Auth; expiração e rotação são configuradas no projeto
  Supabase, não no front
- **Não há cookie HttpOnly.** A sessão fica no storage do browser
  (`src/integrations/supabase/client.ts:14-15`): é uma SPA, sem servidor de
  sessão. Qualquer texto que diga "Secure, HttpOnly cookies" neste projeto está
  errado

## Input Validation

### All Inputs Must Be Validated

- Use `src/lib/sanitization.ts` for input sanitization
- Use `src/lib/validation.ts` for input validation
- Never trust client-side validation alone

### SQL Injection Prevention

- Use parameterized queries (Supabase handles this)
- Never concatenate user input in queries

### XSS Prevention

- Use `src/lib/xss.ts` for XSS protection
- All dynamic content must be escaped
- Use React's built-in XSS protection

## API Security

### Rate Limiting

- Use `src/lib/rateLimiter.ts`
- API: 100 requests/minute
- Auth: 5 attempts/15 minutes
- Uploads: 10/hour

### CORS

- Whitelist allowed origins
- Never use `*` in production

### Headers

```
X-Frame-Options: SAMEORIGIN
X-Content-Type-Options: nosniff
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Content-Security-Policy: ...
```

## Data Protection

### Encryption

- TLS 1.3 for data in transit
- AES-256 for data at rest
- Use `src/lib/encryption.ts`

### Sensitive Data

- Never log sensitive data
- Mask in UI (e.g., passwords, tokens)
- Secure deletion when needed

## Error Handling

### Production Errors

- Never expose stack traces
- Log internally via `src/lib/errorReporting.ts`
- Show generic messages to users

## Dependencies

### Regular Updates

- Run `npm audit` weekly
- Update dependencies monthly
- Use Dependabot for alerts

### Verification

- Verify package integrity
- Use lock files
- Review new dependencies

## Environment Variables

### Never Commit Secrets

- Use `.env.example` as template
- Store secrets in secure vault
- Rotate regularly

### Production

- Use Kubernetes secrets
- Or cloud provider's secret manager

## Monitoring

### Log Everything

- Authentication attempts
- Authorization failures
- Rate limit hits
- Errors

### Alerts

- Unusual login patterns
- High error rates
- Rate limit spikes

## Incident Response

1. **Detect** - Monitor for anomalies
2. **Contain** - Limit damage
3. **Eradicate** - Remove threat
4. **Recover** - Restore services
5. **Learn** - Post-mortem

## Compliance

- LGPD (Brazil)
- GDPR (if applicable)
- ISO 27001 guidelines

## Contact

Security issues: security@vis-o.app

---

_Last updated: January 2026_
