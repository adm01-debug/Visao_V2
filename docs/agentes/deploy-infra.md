# Deploy e infraestrutura — VISÃO V2

Ler ao confirmar deploy, mexer em env var, domínio, Docker, k8s ou observabilidade.
Regras curtas em `AGENTS.md` (seção **Serviços**).

## 1. O que publica o front hoje

**Nenhum workflow deste repo faz deploy.** `deploy.yml` instala, roda `type-check:strict`, `npm run build`,
gera `version.json` e escreve no step summary -- e termina. `cd.yml` e pior: todos os passos tem
`|| true` + `continue-on-error`, entao ele fica verde mesmo com build quebrado. Nao use verde de `cd.yml`
como prova de deploy.

O deploy de verdade e a **integracao do Vercel** com `github.com/adm01-debug/Visao_V2`: mergulhar na `main`
dispara a publicacao. Configuracao em `vercel.json` (`npm run build`, saida `dist`, rewrite SPA).

| Item                 | Valor                                                                        |
| -------------------- | ---------------------------------------------------------------------------- |
| Time                 | `promo-brindes-2027`                                                         |
| Projeto              | `visao-v2`                                                                   |
| Endereco de producao | `https://visao-v2-kappa.vercel.app`                                          |
| Endereco oficial     | `https://visao-v2-kappa.vercel.app` (HTTP 200, sem login; medido 2026-12-25) |
| Regiao medida        | `gru1` (Sao Paulo)                                                           |

Medido em 2026-12-25 com um `HEAD` na raiz: **HTTP 200**, cabecalho `server: Vercel`. Ou seja: a `main`
publica normalmente, e uma verificacao por requisicao real e suficiente para dizer "deploy no ar".
Para confirmar que o deploy e **do commit que voce acabou de mergear**, leia `GET /version.json` (o
plugin `visao-version-json` do `vite.config.ts` grava o mesmo `BUILD_ID` do bundle) e compare com o
`npm run build` local. Medido em 2026-12-25: `{"buildId":"829b70e8a138"}`. O `buildId: unknown` de
entao nao acontece mais (corrigido na E019).

**Historico do guia:** uma versao anterior dizia que o deploy estava falhando em todos os HEADs da `main`.
Isso nao vale mais. Se voltar a acontecer, o sintoma e HTTP 5xx ou erro de build na aba do Vercel --
cheque antes de assumir, e nunca escreva "deploy confirmado" sem uma requisicao real (o `AGENTS.md` exige
prova, nao inferencia).

**Enderecos `.vercel.app` pedem login.** O dominio `vis-o.app` nao resolve e `visao.app` nao e do dono,
entao `https://visao-v2-kappa.vercel.app` e o endereco publico. Variacoes com o nome do time
(`visao-v2-promo-brindes-2027.vercel.app`) respondem **302** para `vercel.com/sso-api` (Vercel Authentication
ligada) ? 302 para SSO **nao** e deploy quebrado, e deploy protegido. Medido em 2026-12-24 com `curl -sI`.

Porta do container: o `Dockerfile` e `nginx-unprivileged` e escuta em **8080** (`EXPOSE 8080`,
`docker/nginx.conf`), nao em 80.

**Dominios mortos:** `vis-o.app` nao resolve (DNS sem registro) e `visao.app` nao e do dono. Nao cite
nenhum dos dois como endereco do sistema.

Medido de novo em 2026-12-29: `visao-v2-kappa.vercel.app` -> **200**; `vis-o.app`, `staging.vis-o.app`,
`app.vis-o.app` e `dev.vis-o.app` -> **000** (falha de DNS); `visao.app` -> 200, mas serve o site de CAD de
terceiro (`<title>Enhance any CAD drawing easily...`), **nao** o Visao. Nenhum subdominio `*.vis-o.app`
existe.

Os manifestos de `k8s/` apontavam para `vis-o.app` / `www.vis-o.app` e nunca publicaram nada: o cluster nao e
usado (o deploy real e Vercel) e o host do ingress era inexistente. Eles foram apagados em 2026-12-29 (E086),
junto com `app.yaml`, `fly.toml`, `netlify.toml`, `railway.json` e `render.yaml`. Se algum dia o cluster for
ligado, o host tem de ser preenchido com um dominio registrado de verdade. Os dois alvos que respondem estao
listados em `scripts/ci/check-uptime.mjs` (`ALVOS_OFICIAIS`) e sao os unicos a usar em monitoracao.

## 2. Oito alvos declarados, zero automatizados

`docs/estado/05-INFRA-CI.md:305-330` mediu os arquivos de plataforma na raiz. Resumo e as contradições
que já custaram tempo:

| Arquivo          | Promete                                       | Problema                                                         |
| ---------------- | --------------------------------------------- | ---------------------------------------------------------------- |
| `vercel.json`    | estático `dist/`                              | alvo real, via integração                                        |
| `netlify.toml`   | estático `dist/`                              | sem workflow                                                     |
| `render.yaml`    | estático                                      | sem workflow                                                     |
| `app.yaml` (GAE) | `runtime: nodejs20`                           | CI usa Node 22 — divergência                                     |
| `fly.toml`       | container do `Dockerfile`                     | `min_machines_running = 0`                                       |
| `heroku.yml`     | build do `Dockerfile` **e** `npm run preview` | contraditório: a imagem é nginx na porta 80 (`Dockerfile:35-54`) |
| `Procfile`       | `vite preview`                                | `vite preview` é servidor de desenvolvimento, não de produção    |
| `railway.json`   | NIXPACKS + `vite preview`                     | idem                                                             |

Não adicione alvo novo. Se o dono quiser consolidar, é tarefa própria: escolher um, apagar os outros.

## 3. Variáveis de ambiente

- `VITE_*` entra no **bundle público** — nunca segredo de servidor com esse prefixo. O contrato é cobrado
  por `npm run check:env-contract` (`scripts/check-env-contract.mjs`), que roda no `prebuild` e no CI.
- Vite injeta em **build time**: valor errado no `.env.production` = bundle errado, e trocar a env no
  painel sem rebuild não muda nada.
- Segredos de servidor (OpenAI, Telegram, Resend, Mapbox, Bitrix24, credenciais do MediaMTX) vivem como
  secret de edge function (`supabase secrets set`), nunca no front. Lista em `.env.example`.
- `.env.production` aponta para o projeto oficial (`pmzxbffnbenkmzpnbehb`) — ver `banco.md` §1.
- `k8s/secrets.yaml` está versionado: nunca coloque valor real nele.

## 4. Container e Kubernetes

- `Dockerfile`: build multi-stage terminando em nginx servindo `/usr/share/nginx/html:80`
  (`docker/nginx.conf`). `npm run docker:build|docker:run|docker:push`.
- `k8s/`: `deployment.yaml`, `service.yaml`, `ingress.yaml`, `hpa.yaml`, `configmap.yaml`, `secrets.yaml`.
  Nenhum workflow aplica (`k8s-deploy.yml` não publica). `kubectl apply -f k8s/` é manual.
- `docker/` guarda o stack do MediaMTX (compose normal e Swarm) — ver `mediamtx-streaming.md`.
- Mexer em Dockerfile, k8s ou stack = **chame o dono** antes de mergear (`AGENTS.md` → Fluxo Git).

## 5. Observabilidade e processos auxiliares

| Caminho                       | O que é                                                                                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `observability/prometheus/`   | scrape configs e regras de alerta                                                                                                               |
| `observability/alertmanager/` | rotas de alerta (edge `alertmanager-silence` silencia)                                                                                          |
| `observability/grafana/`      | dashboards                                                                                                                                      |
| `observability/blackbox/`     | probes de disponibilidade                                                                                                                       |
| `agent/`                      | agente Node de descoberta/relay de câmeras na rede do cliente (`agent/src/discover.ts`, `relay.ts`, `sender.ts`); pareia pela edge `agent-pair` |
| `workers/media-uploader`      | upload de segmentos de gravação                                                                                                                 |

Edges de automonitoramento que já existem (não reinvente): `cron-watchdog`, `cron-watchdog-escalate`,
`fleet-health`, `camera-health-monitor`, `connectivity-resolution-alert`, `csp-anomaly-notify`,
`admin-slow-queries`.

## 6. Checklist de "deploy confirmado"

1. PR mergeada em `main` (squash).
2. Deploy do Vercel para o commit do merge em estado `READY` — painel, porque o MCP dá 403.
3. Comportamento verificado em produção: request real, log de edge function ou query. Sem os três,
   diga em que ponto parou (`AGENTS.md` → Bugs e funcionalidades).
