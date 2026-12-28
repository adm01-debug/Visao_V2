# Modelos do reconhecimento facial

Os modelos saem **do próprio site** (`/models`), servidos desta pasta. Antes vinham
da CDN pública do jsdelivr, que é de terceiro: se ela caísse, mudasse o arquivo ou
bloqueasse o acesso, o reconhecimento facial parava sem aviso (E154 / decisão D24).

- **Origem:** `face-api.js@0.22.2`, diretório `weights` do repositório
  `justadudewhohacks/face-api.js` no GitHub.
- **Baixados:** 27/12/2026.
- **Tamanho no disco:** 7023338 bytes (~6.6 MB), dentro do limite de 8 MB da etapa.

## Modelos versionados

Só os três que a tela de rosto carrega (`src/config/models_config.ts`, `MODELOS_LOCAIS`):

| Modelo                     | Para quê                                        |
| -------------------------- | ----------------------------------------------- |
| `tiny_face_detector_model` | Achar as faces no frame                         |
| `face_landmark_68_model`   | 68 pontos de referência do rosto                |
| `face_recognition_model`   | Descriptor de 128D para comparar com o cadastro |

Os demais (`ssd_mobilenetv1_model`, `face_expression_model`, `age_gender_model`) **não**
estão aqui e não são usados pelo código.

## Hashes (SHA-256)

Confira com `sha256sum public/models/*`:

| Arquivo                                          | SHA-256                                                            |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| `face_landmark_68_model-shard1`                  | `4611ef65c87d836d03d684b30eec4d195d8b219fa1dd58fc58945831c6b9299b` |
| `face_recognition_model-shard1`                  | `412566a2b8d814d84c60b8055ec5d3b3b2328ef7cd7853384e03ec3db7b053d8` |
| `face_recognition_model-shard2`                  | `69350fdecd845c532e44dd8f7d0521c773505ef46b87cc34f46640a0cc334ecc` |
| `tiny_face_detector_model-shard1`                | `b7503ce7df31039b1c43316a9b865cab6a70dd748cc602d3fa28b551503c3871` |
| `face_landmark_68_model-weights_manifest.json`   | `d30f6cc341009ea4f8223876959289b96576fc54a2615f92da9741ab9c5f0bbc` |
| `face_recognition_model-weights_manifest.json`   | `6619f4126f845c1f7857f39cbd79565f375734f46e0dd25d9602f8dc21cda9f5` |
| `tiny_face_detector_model-weights_manifest.json` | `14c60659a31b6b7b1320077171b8f8adcb24ef0e62dde62ce603bcb49a1b49b5` |

## Voltar para a CDN

Troque `source` para `'cdn'` em `src/config/models_config.ts`. A URL continua registrada
lá e o teste `models_config.test.ts` cobre as duas opções.
