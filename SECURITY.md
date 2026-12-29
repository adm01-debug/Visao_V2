# 🔒 Política de Segurança — VISÃO

Este é o **único** documento de segurança do produto. Cada item abaixo tem o arquivo onde a
regra está implementada. Se uma afirmação não tem arquivo:linha, ela não está aqui.

## Reportando uma vulnerabilidade

**Não abra Issue pública.** Escreva para **seguranca@promobrindes.com.br** — o mesmo endereço
publicado em `public/.well-known/security.txt`.

Inclua: o que permite reproduzir, quem consegue explorar e o que ganharia, componente afetado
(front, edge function, RLS, integração) e impacto (LGPD, exposição de dado, escalada). Se tiver
sugestão de correção, mande junto.

**Meta de primeira resposta: 48 h úteis.** Isso é meta, não garantia contratual.

Não há chave PGP. O antigo `docs/security/pgp-public-key.asc` era um marcador (`This file is a
PLACEHOLDER`) e foi apagado — uma chave falsa dá a quem reporta a impressão errada de que o
relato está cifrado. Envie o relato em texto normal; se o assunto exigir canal cifrado, a
combinação é feita por e-mail antes do envio do conteúdo.

## Como as pessoas entram no sistema

| Forma                         | Onde está                         | Observação                                                    |
| ----------------------------- | --------------------------------- | ------------------------------------------------------------- |
| E-mail + senha                | `src/contexts/AuthContext.tsx:72` | fluxo principal                                               |
| Código por e-mail (OTP)       | `src/pages/Auth.tsx:148`          | login sem senha                                               |
| Cadastro                      | `src/contexts/AuthContext.tsx:57` | sujeito a confirmação                                         |
| Login social (Google, GitHub) | **não existe**                    | o guia antigo anunciava; nenhuma tela chama `signInWithOAuth` |

**Não há 2FA.** O guia antigo prometia TOTP e SMS; nenhum dos dois está no código.

## Autorização

- **Papel vive em `user_roles`** e é lido por `public.has_role(auth.uid(), 'admin')`. Toda RLS
  que separa admin de usuário comum usa essa função — nunca um e-mail ou flag no front.
- **A RLS é a trava real.** O front esconde botão por conveniência; quem protege o dado é a
  policy. Toda tabela de `public` nasce com GRANT + RLS + policy na mesma migration.
- Conferência automática: `npm run db:check:all`, que cobre RLS, GRANT e `SECURITY DEFINER`.

## O que roda em cada PR

O próprio CI é a verificação contínua de segurança: `npm audit` no `dependency-audit.yml`,
varredura de segredo, `db:check:all` e o ESLint com as regras de segurança. A lista completa e
completa está em `docs/CI-CD.md`.

## Calendário — o que rodar e com que frequência

| Quando                 | O que                                               | Comando                          |
| ---------------------- | --------------------------------------------------- | -------------------------------- |
| Cada PR                | Audit de dependência, varredura de segredo, RLS     | automático no CI                 |
| Mensal                 | `npm audit` completo e leitura de aviso do Supabase | `npm audit` · painel do Supabase |
| Trimestral             | Varredura passiva no próprio site deployado         | ZAP passivo na URL da Vercel     |
| A cada feature de auth | Reler as policies da tabela nova                    | `npm run db:check:all`           |

Datas e contagens reais das execuções ficam na aba **Actions** do repositório. Este documento
**não** guarda histórico de execução: número copiado para cá envelhece e vira promessa falsa.

## Fora de escopo / não implementado

Não prometa a cliente, em proposta ou questionário de segurança:

- 2FA (TOTP ou SMS);
- login por Google ou GitHub;
- chave PGP para relato cifrado;
- SOC 2, ISO 27001 ou qualquer certificação;
- pentest contratado.

Nenhum desses existe hoje. Se algum for contratado, ele entra aqui com o arquivo ou o certificado
que comprova.

---

_Última atualização: 30/12/2026 (etapa E188)._
