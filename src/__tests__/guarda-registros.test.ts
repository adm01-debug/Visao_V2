/**
 * E116 — guardar tudo, para sempre: nenhuma tela apaga registro nem tira rosto/placa da tela.
 *
 * Guarda estática sobre `src/`: qualquer `.delete()` dirigido a uma tabela de registro
 * (ou `enfileirarSeOffline({ type: 'delete' })` nela) e qualquer exportação a partir de
 * tela quebram este teste. As funções continuam no repositório de propósito — o que se
 * proíbe é ligá-las na tela. Arquivar é pelo gatilho (DELETE vira arquivo) ou pelas RPCs
 * `arquivar_cadastro` / `desarquivar_cadastro` / `limpar_dados`.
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
  'src/hooks/useDetectionReviews.ts',
  'src/hooks/useCameraDetectionRules.ts',
  'src/hooks/usePlateDetections.ts',
];

/** Camadas de cliente/API declaram os métodos; só a tela é proibida de invocá-los. */
const CLIENTES_SEM_TELA = ['src/sdk/visao-api-client.ts'];

/**
 * Hooks que ainda chamam o apagador do próprio domínio: a chamada cai no gatilho
 * `trg_aa_arquivar_no_lugar_de_excluir`, que converte o DELETE em arquivo. Nenhuma
 * linha some — por isso são preservados aqui.
 */
const HOOKS_COM_DELETE_QUE_ARQUIVA = [
  'src/components/people/usePeopleData.ts',
  'src/components/license-plate/useLicensePlateData.ts',
  'src/hooks/clip-recorder/useClipStorage.ts',
];

/** Chamadas de exportação que tiram dado da tela. */
const EXPORTADORES = [
  'exportToCSV',
  'exportToPDF',
  'exportToXLSX',
  'exportAlerts',
  'exportCameras',
  'exportarZonas',
];

/**
 * Apagadores que continuam no repositório, mas que nenhuma tela pode oferecer.
 * `handleClearData` fica fora desta lista: é a exceção declarada — ela arquiva e
 * exige motivo (`SettingsPage` → `useSettingsData.handleClearData`).
 */
const APAGADORES_DE_REGISTRO = [
  'deleteAlert',
  'deleteClip',
  'deleteDetection',
  'deleteNotification',
  'deleteRegisteredPlate',
  'deletePeople',
  'removeReview',
  'clearAllNotifications',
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
    if (/\.(ts|tsx)$/.test(nome)) saida.push(completo);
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
    // `relative` usa `\` no Windows e os filtros abaixo comparam com `/`.
    caminho: relative(process.cwd(), caminho).replace(/\\/g, '/'),
    texto: semComentarios(readFileSync(caminho, 'utf8')),
  }))
  .filter((f) => !DEFINICOES_PRESERVADAS.includes(f.caminho));

describe('E116 - registros nunca sao apagados pela tela', () => {
  for (const tabela of TABELAS_DE_REGISTRO) {
    it(`nenhum arquivo de src chama delete em "${tabela}" fora dos hooks que arquivam`, () => {
      const padrao = new RegExp(
        `from\\(['"\`]${tabela}['"\`]\\)[\\s\\S]{0,200}?\\.delete\\(\\)|` +
          `type:\\s*['"\`]delete['"\`][\\s\\S]{0,120}?table:\\s*['"\`]${tabela}['"\`]`
      );
      const infratores = FONTES.filter(
        (f) => !HOOKS_COM_DELETE_QUE_ARQUIVA.includes(f.caminho) && padrao.test(f.texto)
      ).map((f) => f.caminho);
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
