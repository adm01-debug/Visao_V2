# E391 — 30 dias de guarda do vídeo contínuo e custo mensal

Medido em 30/12/2026. Ensaio cru: `_tmp/copilot/prova391/ENSAIO-391.txt`.

## O que estava errado

- A guarda de 30 dias foi aprovada em 23/12 (Q89), mas nunca valia: `createCamera`
  (`src/hooks/useCameras.ts:71`) faz INSERT só em `cameras`, e nada criava `recording_configs`.
- Produção: **2 câmeras, 0 configs, 0 clipes**. A rotina de retenção não tinha de onde ler o prazo.
- O cadastro também chega pela fila offline (`useCameras` enfileira a linha pronta), então corrigir só no
  front deixaria o buraco aberto.

## O que a migration faz

`supabase/migrations/20261230190000_e391_guarda_de_30_dias_e_custo.sql`

- Trigger `trg_camera_nasce_com_guarda` (AFTER INSERT em `cameras`): toda câmera nasce com
  `retention_days = 30`, `quality = medium`, `format = webm` — os defaults já aprovados da tabela.
- `ON CONFLICT (user_id, camera_id)` — o único real da tabela é esse par, não `camera_id` sozinho
  (descoberto no ensaio, primeira versão falhava).
- Backfill das câmeras que já existem sem config (as 2 de produção).
- Função `custo_mensal_do_video_continuo(cameras, kbps, dias, preco_gb)`.

## Custo mensal

Não há bitrate medido: `camera_bandwidth_samples` e `camera_bandwidth_hourly` estão **vazias**.
O cálculo sai da fórmula padrão, refeita sempre que houver medição:

```
GB por câmera por dia = kbps / 8 * 86400 / 1e6      (kbps x 10,8)
```

Premissa do dono: **6 câmeras, 30 dias de guarda**.

| Bitrate (H.264)     | GB/câmera/dia | GB/câmera em 30 d | 6 câmeras, 30 d        |
| ------------------- | ------------- | ----------------- | ---------------------- |
| 1 Mbps (SD)         | 11,06 GB      | 331,8 GB          | **1.990,7 GB** (~2 TB) |
| 2 Mbps (HD, padrão) | 22,12 GB      | 663,6 GB          | **3.981,3 GB** (~4 TB) |
| 4 Mbps (Full HD)    | 44,24 GB      | 1.327,1 GB        | **7.962,6 GB** (~8 TB) |

Custo em dinheiro = GB total x preço do GB no provedor de armazenamento. Na faixa de R$ 0,10/GB:
R$ 199 a R$ 796 por mês. A função aceita o preço e devolve `custo_mes`:

```sql
select public.custo_mensal_do_video_continuo(6, 2048, 30, 0.021);
-- {"gb_total_mes": 3981.3, "custo_mes": 83.61, ...}
```

**A confirmar na primeira gravação real:** o bitrate verdadeiro da primeira câmera. O valor de
`upload-media/index.ts` ("segmento HLS ~10s = 100 MB") dá 80 Mbps, que é absurdo para câmera IP e
não serve de base. Com uma amostra em `camera_bandwidth_hourly`, o custo passa de faixa para número.

## Ensaio (banco com a estrutura real de produção, 385/385 funções idênticas)

| Seção                  | Resultado                                                        |
| ---------------------- | ---------------------------------------------------------------- |
| 1. aplica              | exit=0                                                           |
| 2. câmera nova         | nasce com `retention=30 quality=medium format=webm enabled=true` |
| 3. segunda câmera      | também nasce com config                                          |
| 4. config já existente | não é duplicada (fica a do usuário: 7 dias)                      |
| 5. custo 6 câmeras     | 1.990,7 / 3.981,3 / 7.962,6 GB                                   |
| 6. custo com preço     | R$ 83,61 a 0,021/GB                                              |
| 7. volta               | trigger e função removidos                                       |
| 8. reaplica            | exit=0, trigger de volta                                         |
