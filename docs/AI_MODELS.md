# 🤖 AI Models - Projeto VISÃO

## Visão Geral

O sistema VISÃO utiliza diversos modelos de IA para processamento de vídeo em tempo real.

---

## 1. Face-api.js

### Descrição

Biblioteca JavaScript para detecção e reconhecimento facial no navegador.

### Modelos Utilizados

| Modelo               | Descrição            | Tamanho |
| -------------------- | -------------------- | ------- |
| `tinyFaceDetector`   | Detecção de faces    | ~190 KB |
| `faceLandmark68Net`  | 68 pontos faciais    | ~350 KB |
| `faceRecognitionNet` | Encoding facial 128D | ~6.2 MB |

São os três que o app carrega de fato (`src/hooks/useFaceAPI.ts:109-112`). Os modelos de expressão e de
idade/gênero **não** são usados e foram tirados de `src/config/models_config.ts`: não há finalidade
declarada para coletar esse dado pessoal.

### Configuração

```typescript
import * as faceapi from 'face-api.js';

// Carregar modelos
await faceapi.nets.tinyFaceDetector.loadFromUri('/models');
await faceapi.nets.faceLandmark68Net.loadFromUri('/models');
await faceapi.nets.faceRecognitionNet.loadFromUri('/models');
```

### Performance

| Métrica   | Valor      |
| --------- | ---------- |
| Detecção  | ~50-100ms  |
| Landmarks | ~20-40ms   |
| Encoding  | ~150-200ms |

---

## 2. Detecção de EPIs (PPE)

### Descrição

Modelo customizado para detecção de Equipamentos de Proteção Individual.

### Classes Detectadas

| Classe   | Código    | Cor        |
| -------- | --------- | ---------- |
| Capacete | `helmet`  | 🟢 Verde   |
| Colete   | `vest`    | 🟡 Amarelo |
| Óculos   | `glasses` | 🔵 Azul    |
| Máscara  | `mask`    | 🟣 Roxo    |
| Luvas    | `gloves`  | 🟠 Laranja |

### Configuração

```typescript
interface PPEConfig {
  requiredItems: ('helmet' | 'vest' | 'glasses' | 'mask' | 'gloves')[];
  confidence: number; // 0.0 - 1.0
  alertOnMissing: boolean;
}
```

---

## 3. Detecção de Placas (ALPR)

### Descrição

Reconhecimento automático de placas veiculares.

### Suporte

- Placas brasileiras (Mercosul e antigas)
- Leitura do texto da placa por IA de vis?o (edge `analyze-license-plate`, `_shared/visionProvider.ts`)
- Validação de formato

### Pipeline

1. Detecção da região da placa
2. Correção de perspectiva
3. Binarização e pré-processamento
4. Leitura do texto por IA de vis?o (edge `analyze-license-plate`)
5. Validação de padrão

---

## 4. Análise de Zonas

### Tipos de Zona

| Tipo         | Descrição                          |
| ------------ | ---------------------------------- |
| `restricted` | Área restrita - alerta ao entrar   |
| `counting`   | Contagem de pessoas                |
| `tripwire`   | Linha virtual - detecta cruzamento |
| `dwell`      | Tempo de permanência               |

### Algoritmos

- **Detecção de entrada/saída**: Ray casting
- **Contagem**: Centroid tracking
- **Permanência**: Timestamp delta

---

## 5. Heatmap

### Descrição

Mapa de calor baseado em movimentação.

### Configuração

```typescript
interface HeatmapConfig {
  resolution: number; // pixels
  decay: number; // 0.0 - 1.0
  colorScale: 'jet' | 'hot' | 'cool';
  maxIntensity: number;
}
```

---

## Requisitos de Hardware

| Componente | Mínimo    | Recomendado |
| ---------- | --------- | ----------- |
| CPU        | i5 8ª gen | i7 10ª gen  |
| RAM        | 8 GB      | 16 GB       |
| GPU        | Integrada | GTX 1060+   |
| WebGL      | 2.0       | 2.0         |

---

## Edge Functions (Supabase)

| Função                   | Descrição               |
| ------------------------ | ----------------------- |
| `analyze-image`          | Análise geral de imagem |
| `detect-faces`           | Detecção facial         |
| `compare-faces`          | Comparação 1:1          |
| `generate-face-encoding` | Gerar encoding          |
| `analyze-license-plate`  | OCR de placas           |

---

**Última atualização:** 06/01/2026
