/**
 * E116 — guardar tudo, para sempre: nenhuma tela apaga registro nem baixa rosto/placa.
 *
 * Guarda estática sobre `src/`: qualquer `.delete()` dirigido a uma tabela de
 * registro (ou `enfileirarSeOffline({ type: 'delete' })` nela) e qualquer chamada
 * de exportação a partir de tela quebram este teste. Se um dia a regra mudar, é
 * aqui que a conversa começa. As funções continuam no repositório de propósito —
 * o que se proíbe é ligá-las na tela.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = join(process.cwd(), 'src');

/** Tabelas de registro: histórico de pessoa, rosto, placa, análise e jornada. */
const TABELAS_DE_REGISTRO = [
  'alerts',
  'analysis_history',
  'recognition_logs',
  'zone_events',
  'registered_persons',
  'registered_plates',
  'plate_detections',
  'video_clips',
  'detection_reviews',
];

/**
 * Arquivos onde as funções de apagar/exportar são *definidas* (não ligadas na tela).
 * A tarefa manda preservar esses arquivos; o que se proíbe é a tela usá-los.
 */
const DEFINICOES_PRESERVADAS = [
  'src/lib/exportUtils.ts',
  'src/components/recognition-logs/useRecognitionData.ts',
  'src/components/journey/useJourneyData.ts',
  'src/hooks/useAlerts.ts',
  'src/hooks/useNotifications.ts',
  'src/hooks/useCameras.ts',
  'src/hooks/clip-recorder/useClipStorage.ts',
  'src/hooks/useDetectionReviews.ts',
  'src/hooks/useCameraDetectionRules.ts',
  'src/hooks/usePlateDetections.ts',
  'src/components/people/usePeopleData.ts',
  'src/components/license-plate/useLicensePlateData.ts',
  'src/components/settings/useSettingsData.ts',
];

/** Chamadas de exportação que tiram dado da tela. */
const EXPORTADORES = [
  'exportToCSV',
  'exportToPDF',
  'exportToXLSX',
  'exportAlerts',
  'exportCameras',
];

function arquivosFonte(dir: string): string[] {
  const saida: string[] = [];
  for (const nome of readdirSync(dir)) {
    const completo = join(dir, nome);
    if (statSync(completo).isDirectory()) {
      if (nome === '__tests__' || nome === 'test') continue;
      saida.push(...arquivosFonte(completo));
      continue;
    }
    if (/\.(ts|tsx)$/.test(nome) && !/\.test\.(ts|tsx)$/.test(nome)) saida.push(completo);
  }
  return saida;
}

function semComentarios(fonte: string): string {
  return fonte
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((linha) => !linha.trimStart().startsWith('//'))
    .join('\n');
}

const FONTES = arquivosFonte(RAIZ)
  .map((caminho) => ({
    caminho: relative(process.cwd(), caminho),
    texto: semComentarios(readFileSync(caminho, 'utf8')),
  }))
  .filter((f) => !DEFINICOES_PRESERVADAS.includes(f.caminho));

describe('E116 - registros nunca sao apagados pela tela', () => {
  for (const tabela of TABELAS_DE_REGISTRO) {
    it(`nenhum arquivo de src chama delete em "${tabela}"`, () => {
      const padrao = new RegExp(
        `from\\(['"\`]${tabela}['"\`]\\)[\\s\\S]{0,200}?\\.delete\\(\\)|` +
          `type:\\s*['"\`]delete['"\`][\\s\\S]{0,120}?table:\\s*['"\`]${tabela}['"\`]`
      );
      const infratores = FONTES.filter((f) => padrao.test(f.texto)).map((f) => f.caminho);
      expect(infratores).toEqual([]);
    });
  }
});

describe('E116 - nenhuma tela oferece baixar rosto, placa, analise ou jornada', () => {
  for (const exportador of EXPORTADORES) {
    it(`nenhum arquivo de src chama ${exportador}`, () => {
      const padrao = new RegExp(`\\b${exportador}\\s*\\(`);
      const infratores = FONTES.filter((f) => padrao.test(f.texto)).map((f) => f.caminho);
      expect(infratores).toEqual([]);
    });
  }
});

/**
 * As funções de apagar continuam no repositório (preservação), mas nenhuma tela
 * pode oferecê-las: qualquer arquivo fora das definições acima que as invoque é
 * infração — é o que prova "deixou de estar ligado na tela".
 */
/** Camadas de cliente/API declaram os métodos; só a tela é proibida de invocá-los. */
const CLIENTES_SEM_TELA = ['src/sdk/visao-api-client.ts'];

const APAGADORES_DE_REGISTRO = [
  'deleteAlert',
  'deleteClip',
  'deleteDetection',
  'deleteNotification',
  'deleteRegisteredPlate',
  'deletePeople',
  'removeReview',
  'handleClearData',
  'clearAllNotifications',
];

describe('E116 - apagar registro saiu da tela', () => {
  for (const apagador of APAGADORES_DE_REGISTRO) {
    it(`nenhum arquivo fora dos hooks chama ${apagador}`, () => {
      const padrao = new RegExp(`\\b${apagador}\\s*\\(`);
      const infratores = FONTES.filter(
        (f) => !CLIENTES_SEM_TELA.includes(f.caminho) && padrao.test(f.texto)
      ).map((f) => f.caminho);
      expect(infratores).toEqual([]);
    });
  }
});
