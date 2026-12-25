# Hooks - VISAO V2

> **Este arquivo e um apontador.** A lista viva de hooks fica em
> **[`src/hooks/README.md`](../src/hooks/README.md)**, escrito ao lado do codigo e atualizado junto com ele.
> Nao mantenha aqui uma segunda lista: duas listas divergem e a desatualizada vira armadilha.

## Como achar um hook

```bash
git ls-files "src/hooks/**" | grep -i <assunto>     # ex.: grep -i camera
```

O README descreve a organizacao: `src/hooks/index.ts` como export central, hooks por dominio em
subpastas (`analysis/`, `clip-recorder/`, `global-streaming/`, `heatmap/`, `ml-models/`,
`notifications/`, `plate-detections/`, `ppe/`, `settings/`) e hooks avulsos em `use*.ts`, com o teste ao lado.

## Aviso sobre nomes antigos

Uma versao anterior deste arquivo listava 17 hooks. Desses, 12 existem de fato (`useAlerts`,
`useCameras`, `useRules`, `usePlateDetections`, `useNotifications`, `useFaceDetection`,
`useZoneDetection`, `usePPEDetection`, `useVideoStream`, `useMediaMTX`, `useOnboardingTour` e o
export central de `settings/`). **Quatro nunca existiram com esse nome:** `usePeople`,
`useFaceRecognition`, `useClipRecorder` e `useSettings`. Se precisar de pessoas, busque o equivalente de
`people`; de reconhecimento facial, `useFaceSearch`/`useReferenceFaceMatch`; de gravacao de clipe,
o dominio `clip-recorder/`; de configuracoes, o dominio `settings/`. Nao crie um arquivo novo com o nome
antigo so porque este documento o citava.

Verificado em 2026-12-25 contra `git ls-files`.
