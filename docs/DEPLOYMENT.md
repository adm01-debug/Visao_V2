# 🚀 Deploy — guia único

Todo deploy do VISÃO é publicado pela **Vercel**, pelo projeto `visao-v2` ligado a
este repositório (`vercel.json` na raiz define build, SPA rewrite e cabeçalhos de
segurança). Não existe ambiente de staging: previews de PR não são homologação.

## O que dispara o quê

| Gatilho                  | Resultado                                                                       |
| ------------------------ | ------------------------------------------------------------------------------- |
| Merge (squash) na `main` | Deploy de **produção** automático                                               |
| Pull request             | **Preview** por PR, URL exclusiva (não é staging, não recebe dados de produção) |
| Push em outra branch     | Pode gerar preview; a Vercel lê o `ignoreCommand` do `vercel.json` do commit    |

Nenhum workflow do `.github/workflows/` publica na Vercel: o deploy é feito pela
integração Git da própria Vercel. AWS, Google Cloud e Azure não são usados
(`aws`/`gcloud`/`az` não aparecem em `.github/workflows/`).

## Pré-requisitos

- Node **22** (`package.json` → `engines.node`, `.nvmrc`)
- `npm ci` na raiz
- Acesso ao painel da Vercel (`visao-v2`) e ao Supabase (`pmzxbffnbenkmzpnbehb`)

## Variáveis de ambiente

| Onde                                      | Quais                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------- |
| Vercel → Settings → Environment Variables | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_MEDIAMTX_URL` |
| Supabase → Edge Functions → Secrets       | ver `docs/CI-CD.md` (lista de segredos por função)                        |

`VITE_*` entra no bundle e é público — só valores publicáveis (URL do projeto e
chave publishable). Segredo de verdade (`service_role`, chave de provider) fica
só no Supabase.

## Voltar uma versão

1. **Painel:** Vercel → projeto `visao-v2` → aba _Deployments_ → escolha o deploy
   bom → menu `⋯` → **Rollback** (ou _Promote to Production_, conforme o plano).
2. **CLI:**
   ```bash
   vercel rollback
   vercel rollback <url-do-deploy> --yes
   ```
3. **Vercel API:** `POST /v9/projects/{id}/rollback/{deploymentId}` — mesma coisa
   pelo painel/CLI, sem tocar no código.

Rollback é imediato e não mexe no Git. Para corrigir de verdade, abra a PR.

## Supabase (banco e edge functions)

As migrations **não** são aplicadas pelo deploy da Vercel: vão pelo caminho do
`docs/DATABASE.md`. Para publicar uma edge function:

```bash
supabase functions deploy process-frame      # pipeline de frame
supabase functions deploy send-alert-notification
supabase functions deploy mediamtx-proxy
```

Para publicar todas, percorra os diretórios:

```bash
for fn in supabase/functions/*/; do
  [ -f "$fn/index.ts" ] && supabase functions deploy "$(basename "$fn")"
done
```

> `supabase/config.toml` declara `verify_jwt` para 39 funções. As demais usam o
> padrão da plataforma (`true`) — conferir antes de publicar.

Buckets usados: `recordings`, `snapshots`, `faces`.

## Docker (alternativa local/on-premise)

O deploy oficial é a Vercel. O Docker serve para rodar a stack completa em
máquina própria — instruções em `docs/DOCKER.md`.

## CI

O que roda em cada PR, quais checks são obrigatórios e quais segredos o CI usa:
`docs/CI-CD.md` (guia completo em `docs/CI.md`).

## Troubleshooting

### Streaming não funciona

1. Conferir CORS do servidor de mídia
2. Confirmar certificado SSL válido
3. Testar a URL do stream diretamente

### WebSocket desconecta

1. Conferir configuração de proxy
2. Ajustar timeout do proxy
3. Habilitar keep-alive

### Modelos de ML não carregam

1. Conferir CDN acessível
2. Testar fallback local
3. Ver console para erro de CORS

### Health check

```bash
curl https://<seu-dominio>/health
```

## Suporte

- Issues: [GitHub Issues](https://github.com/adm01-debug/Visao_V2/issues)
- Documentação: [`docs/`](https://github.com/adm01-debug/Visao_V2/tree/main/docs)

---

_Última atualização: dezembro de 2026 (etapa E180 do plano de 200 etapas)._
