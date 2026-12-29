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

# Ou usando docker-compose

docker-compose build

````

### Executar container

```bash
# Modo simples
docker run -d -p 80:80 --name visao visao:latest

# Com docker-compose (inclui Nginx)
docker-compose up -d
````

### Variáveis de ambiente

Criar arquivo `.env` na raiz:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sua-chave-anon
```

## ☁️ Deploy em Cloud Providers

> **Aviso de veracidade (2026-12-02).** O deploy real deste projeto é a
> **Vercel**, pelo projeto `visao-v2` conectado ao repositório: todo merge na
> `main` publica. Nenhum workflow do repositório publica em AWS, Google Cloud ou
> Azure, e não existe arquivo de configuração para nenhum dos três
> (`aws`/`gcloud`/`az` não aparecem em `.github/workflows/`). As receitas abaixo
> ficam como **alternativas não testadas** — seguir uma delas não substitui nem
> desliga a Vercel. Ver `docs/agentes/deploy-infra.md`.

### AWS (S3 + CloudFront)

1. Build do projeto:

```bash
npm run build
```

2. Upload para S3:

```bash
aws s3 sync dist/ s3://seu-bucket-visao --delete
```

3. Configurar CloudFront:

- Origem: bucket S3
- SSL: certificado ACM
- Comportamento: redirecionar para index.html em 404

### Google Cloud (Cloud Run)

```bash
# Build e push
gcloud builds submit --tag gcr.io/projeto/visao

# Deploy
gcloud run deploy visao \
  --image gcr.io/projeto/visao \
  --platform managed \
  --allow-unauthenticated
```

### Azure (Static Web Apps)

```bash
# Via Azure CLI
az staticwebapp create \
  --name visao \
  --resource-group meu-grupo \
  --source https://github.com/seu-usuario/visao \
  --branch main \
  --app-location "/" \
  --output-location "dist"
```

## 🔧 Configuração do Supabase

### 1. Criar projeto

Acesse [supabase.com](https://supabase.com) e crie um novo projeto.

### 2. Executar migrations

```bash
# Via CLI
supabase db push

# Ou execute manualmente os scripts em /supabase/migrations/
```

### 3. Configurar Storage

Criar buckets:

- `recordings` - Clips de vídeo
- `snapshots` - Screenshots
- `faces` - Imagens de rostos

### 4. Configurar Edge Functions

As edges `analyze-frame` e `process-alert` **não existem** — este trecho citava
nomes que nunca foram criados. Os nomes reais estão em `supabase/functions/`
(74 diretórios). Para publicar uma, use o slug do diretório:

## Seções complementares (guia da E180)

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

O endereco real e a edge `health` do Supabase, nao uma rota do site:

```bash
curl https://<projeto>.supabase.co/functions/v1/health
```

### Monitoramento depois do deploy

- **Erros e lentidao do front:** painel de logs do deploy na Vercel.
- **Edge Functions:** painel de logs do projeto no Supabase.
- **App rapido para o usuario:** tabela `web_vitals_events` (numeros no `docs/SLO.md`).
- **Consulta lenta no banco:** tabela `query_telemetry`.
- **Sistema de pe:** o endpoint `health` acima.

Sentry, Datadog e Better Stack **nao** estao contratados; nenhum guia deve pedir a configuracao deles.
O tempo de retencao de log de cada painel depende do plano e nao esta registrado no repositorio.

## Suporte

- Issues: [GitHub Issues](https://github.com/adm01-debug/Visao_V2/issues)
- Documentação: [`docs/`](https://github.com/adm01-debug/Visao_V2/tree/main/docs)

---

_Última atualização: dezembro de 2026 (etapa E180 do plano de 200 etapas)._
