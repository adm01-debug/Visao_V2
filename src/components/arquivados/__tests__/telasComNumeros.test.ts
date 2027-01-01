import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Tela que soma registro arquivável precisa dizer quantos ficaram de fora: sem isso, o número
 * cai depois de um arquivamento e parece perda de dado.
 */
const TELAS = {
  'src/pages/DashboardV2.tsx': ['alerts'],
  'src/pages/AnalyticsPage.tsx': [
    'alerts',
    'analysis_history',
    'recognition_logs',
    'plate_detections',
  ],
  'src/pages/WeeklyReportPage.tsx': ['recognition_logs'],
  'src/components/RecognitionAnalytics.tsx': ['recognition_logs'],
  'src/components/HeatmapVisualization.tsx': ['zone_events', 'recognition_logs'],
  'src/pages/JourneyReportsPage.tsx': ['recognition_logs', 'zone_events'],
  'src/pages/CollaboratorFlowMapPage.tsx': ['zone_events'],
  'src/pages/OutOfAreaEventsPage.tsx': ['zone_events'],
  'src/pages/RecognitionLogsPage.tsx': ['recognition_logs'],
} as const;

describe('aviso de arquivados', () => {
  it.each(Object.entries(TELAS))('%s avisa sobre as tabelas que soma', (arquivo, tabelas) => {
    const fonte = readFileSync(arquivo, 'utf8');
    expect(fonte).toMatch(/<AvisoDeArquivados\s/);
    const declaradas = /const TABELAS_DO_AVISO = \[([^\]]*)\]/.exec(fonte)?.[1] ?? '';
    expect(declaradas.match(/\w+/g)).toEqual([...tabelas]);
  });
});
