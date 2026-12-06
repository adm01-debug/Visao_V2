/* eslint-disable visao/no-hardcoded-colors -- Cores hex para PDFs (jsPDF) e CSV/XLSX, que não consomem tokens CSS. */
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ExportableAlert {
  id: string;
  camera_name: string;
  type: string;
  severity: string;
  message: string;
  timestamp: string;
  is_read: boolean;
  [key: string]: unknown;
}

interface ExportableCamera {
  id: string;
  name: string;
  location: string;
  status: string;
  detected_people: number | null;
  alerts_count: number | null;
  [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// Protecao de injecao
//
// O export tinha tres furos, todos alimentados por dado que o usuario digita
// (nome de camera, mensagem de alerta, nome de pessoa):
//
// 1. XSS no PDF: `exportToPDF` interpolava titulo, rotulos e TODA celula numa
//    template string de HTML e entregava por `printWindow.document.write`. Uma
//    camera chamada `<img src=x onerror=...>` executava na janela aberta.
// 2. XSS por quebra de atributo: `class="severity-${valor}"` recebia o valor
//    cru; `" onmouseover="..." ` escapava do atributo.
// 3. Injecao de formula no CSV: celula comecando com = + - @ e executada como
//    formula por Excel e Google Sheets (CWE-1236).
//
// As montagens viraram funcoes puras para que o conteudo seja testavel sem DOM
// nem download.
// ---------------------------------------------------------------------------

const ESCAPES_HTML: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Escapa o que vira texto ou valor de atributo no HTML de impressao. */
export function escaparHtml(valor: unknown): string {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => ESCAPES_HTML[c] ?? c);
}

const SEVERIDADES_CONHECIDAS = ['low', 'medium', 'high', 'critical'] as const;
const STATUS_CONHECIDOS = ['online', 'offline', 'alert', 'warning'] as const;

/**
 * Classe CSS da celula. Lista branca em vez de escape: um valor fora do
 * conjunto conhecido nao gera classe nenhuma, de modo que nada do dado do
 * usuario chega ao atributo.
 */
export function classeDaCelula(chave: string, valor: unknown): string {
  const v = String(valor ?? '');
  if (chave === 'severity' && (SEVERIDADES_CONHECIDAS as readonly string[]).includes(v)) {
    return `severity-${v}`;
  }
  if (chave === 'status' && (STATUS_CONHECIDOS as readonly string[]).includes(v)) {
    return `status-${v}`;
  }
  return '';
}

/** Caracteres que fazem a planilha tratar a celula como formula. */
const INICIO_DE_FORMULA = /^[=+\-@\t\r]/;

/**
 * Valor que comeca com `+` ou `-` mas e so um NUMERO nao e formula: a planilha
 * o le como numero e exibe igual. Prefixar transformava `-5` em texto `'-5`,
 * perdendo o alinhamento, a soma e a ordenacao da coluna.
 */
const NUMERO_PURO = /^[+-]?\d+([.,]\d+)?$/;

/**
 * Hifen e mais sozinhos sao placeholder de "sem valor", nao formula. Tres
 * chamadores geram exatamente isso: NvrDetailPage.tsx:445
 * (`channel_number ?? '-'`), useRecognitionData.ts:134 e
 * AnalysisHistoryPanel.tsx:161-166.
 */
const PLACEHOLDER = /^[+-]$/;

/**
 * Neutraliza formula prefixando com apostrofo, como recomenda o OWASP.
 *
 * A primeira versao prefixava TODO valor comecando com `= + - @ \t \r`, e isso
 * era largo demais: pegava numero negativo (`-5` -> `'-5`) e o placeholder `-`
 * que tres telas usam para "sem valor". Nenhum dos dois e formula. Agora o
 * apostrofo so entra quando o valor pode ser avaliado:
 *
 *   =1+1                 -> '=1+1    (formula)
 *   @SUM(A1:A9)          -> '@SUM…   (formula)
 *   -1+1                 -> '-1+1    (expressao, nao e numero puro)
 *   +55 11 99999-0000    -> '+55…    (o Excel tenta avaliar e da erro)
 *   -5                   -> -5       (numero; continua numero)
 *   -                    -> -        (placeholder; continua texto)
 */
export function protegerContraFormula(texto: string): string {
  if (!INICIO_DE_FORMULA.test(texto)) return texto;
  if (NUMERO_PURO.test(texto) || PLACEHOLDER.test(texto)) return texto;
  return `'${texto}`;
}

/** Celula de CSV: protege de formula e cita quando o conteudo exige. */
export function celulaCsv(valor: unknown): string {
  if (valor === null || valor === undefined) return '';
  const protegido = protegerContraFormula(String(valor));
  // Citar nao basta contra formula: a planilha avalia o conteudo depois de
  // remover as aspas. Por isso o apostrofo vem antes.
  if (/[",\n\r]/.test(protegido)) {
    return `"${protegido.replace(/"/g, '""')}"`;
  }
  return protegido;
}

/** Monta o CSV inteiro. Funcao pura, sem DOM. */
export function montarCsv<T extends Record<string, unknown>>(
  data: T[],
  keys: (keyof T)[],
  headerLabels: string[]
): string {
  return [
    headerLabels.map((h) => celulaCsv(h)).join(','),
    ...data.map((row) => keys.map((key) => celulaCsv(row[key])).join(',')),
  ].join('\n');
}

// CSV Export
export function exportToCSV<T extends Record<string, unknown>>(
  data: T[],
  filename: string,
  headers?: { key: keyof T; label: string }[]
) {
  if (data.length === 0) return;

  const keys = headers ? headers.map((h) => h.key) : (Object.keys(data[0] ?? 0) as (keyof T)[]);
  const headerLabels = headers ? headers.map((h) => h.label) : keys.map(String);

  downloadFile(montarCsv(data, keys, headerLabels), `${filename}.csv`, 'text/csv;charset=utf-8;');
}

/**
 * Celula de SpreadsheetML. Tipo explicito (`Number`) so quando o valor e
 * numero de verdade; o resto sai como `String` escapada, entao formula
 * digitada pelo usuario em nome de camera vira texto e nao e avaliada.
 */
export function celulaSpreadsheetMl(valor: unknown): string {
  const tipo = typeof valor === 'number' && Number.isFinite(valor) ? 'Number' : 'String';
  const texto =
    valor === null || valor === undefined
      ? ''
      : String(valor).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<Cell><Data ss:Type="${tipo}">${texto}</Data></Cell>`;
}

/**
 * Monta o XML de uma planilha do Excel (SpreadsheetML 2003) com uma aba.
 * Funcao pura: abre no Excel, LibreOffice e Google Sheets sem dependencia
 * nova no bundle.
 */
export function montarSpreadsheetMl<T extends Record<string, unknown>>(
  data: T[],
  title: string,
  headers?: { key: keyof T; label: string }[]
): string {
  if (data.length === 0) return '';

  const keys = headers ? headers.map((h) => h.key) : (Object.keys(data[0] ?? 0) as (keyof T)[]);
  const headerLabels = headers ? headers.map((h) => h.label) : keys.map(String);
  const linhas = [
    `<Row>${headerLabels.map(celulaSpreadsheetMl).join('')}</Row>`,
    ...data.map((row) => `<Row>${keys.map((key) => celulaSpreadsheetMl(row[key])).join('')}</Row>`),
  ];

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<?mso-application progid="Excel.Sheet"?>',
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"',
    ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">',
    '<Styles><Style ss:ID="Default" ss:Name="Normal"/></Styles>',
    `<Worksheet ss:Name="${escaparHtml(title).slice(0, 31) || 'Planilha'}"><Table>`,
    ...linhas,
    '</Table></Worksheet></Workbook>',
  ].join('\n');
}

/** Exporta para .xls (SpreadsheetML) — abre no Excel sem plugin. */
export function exportToXLSX<T extends Record<string, unknown>>(
  data: T[],
  filename: string,
  title: string,
  headers?: { key: keyof T; label: string }[]
) {
  if (data.length === 0) return;

  downloadFile(
    montarSpreadsheetMl(data, title, headers),
    `${filename}.xls`,
    'application/vnd.ms-excel;charset=utf-8;'
  );
}

// PDF Export (simple HTML-based)
/**
 * Monta o HTML do relatorio de impressao. Funcao pura, sem DOM: toda
 * interpolacao de dado do usuario passa por escaparHtml, e a classe da celula
 * sai de classeDaCelula (lista branca).
 */
export function montarHtmlDeImpressao<T extends Record<string, unknown>>(
  data: T[],
  title: string,
  headers?: { key: keyof T; label: string }[]
): string {
  if (data.length === 0) return '';

  const keys = headers ? headers.map((h) => h.key) : (Object.keys(data[0] ?? 0) as (keyof T)[]);
  const headerLabels = headers ? headers.map((h) => h.label) : keys.map(String);

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${escaparHtml(title)}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
        h1 { color: #1a1a2e; margin-bottom: 10px; }
        .date { color: #666; font-size: 12px; margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background: #0ea5e9; color: white; padding: 12px 8px; text-align: left; font-size: 12px; }
        td { padding: 10px 8px; border-bottom: 1px solid #ddd; font-size: 11px; }
        tr:nth-child(even) { background: #f9fafb; }
        .footer { margin-top: 30px; font-size: 10px; color: #666; text-align: center; }
        .severity-critical { color: #dc2626; font-weight: bold; }
        .severity-high { color: #ea580c; font-weight: bold; }
        .severity-medium { color: #d97706; }
        .severity-low { color: #6b7280; }
        .status-online { color: #16a34a; }
        .status-offline { color: #6b7280; }
        .status-alert { color: #dc2626; }
        .status-warning { color: #d97706; }
      </style>
    </head>
    <body>
      <h1>${escaparHtml(title)}</h1>
      <div class="date">Gerado em: ${format(new Date(), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR })}</div>
      <table>
        <thead>
          <tr>
            ${headerLabels.map((h) => `<th>${escaparHtml(h)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${data
            .map(
              (row) => `
            <tr>
              ${keys
                .map((key) => {
                  const value = row[key];
                  const strKey = String(key);
                  const cellClass = classeDaCelula(strKey, value);

                  return `<td class="${cellClass}">${escaparHtml(formatValue(value, strKey))}</td>`;
                })
                .join('')}
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
      <div class="footer">
        Relatório gerado automaticamente pelo Sistema de Vigilância Inteligente
      </div>
    </body>
    </html>
  `;
  return htmlContent;
}

export function exportToPDF<T extends Record<string, unknown>>(
  data: T[],
  _filename: string,
  title: string,
  headers?: { key: keyof T; label: string }[]
) {
  const htmlContent = montarHtmlDeImpressao(data, title, headers);
  if (!htmlContent) return;

  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
    };
  }
}

function formatValue(value: unknown, key: string): string {
  if (value === null || value === undefined) return '-';

  if (key === 'timestamp' || key === 'created_at' || key === 'updated_at') {
    return format(new Date(String(value)), 'dd/MM/yyyy HH:mm', { locale: ptBR });
  }

  if (key === 'is_read') {
    return value ? 'Sim' : 'Não';
  }

  if (key === 'severity') {
    const severityMap: Record<string, string> = {
      low: 'Baixo',
      medium: 'Médio',
      high: 'Alto',
      critical: 'Crítico',
    };
    return severityMap[String(value)] || String(value);
  }

  if (key === 'status') {
    const statusMap: Record<string, string> = {
      online: 'Online',
      offline: 'Offline',
      alert: 'Alerta',
      warning: 'Aviso',
    };
    return statusMap[String(value)] || String(value);
  }

  if (key === 'type') {
    const typeMap: Record<string, string> = {
      security: 'Segurança',
      safety: 'EPI',
      operations: 'Operações',
      access: 'Acesso',
      analytics: 'Analytics',
    };
    return typeMap[String(value)] || String(value);
  }

  return String(value);
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Alert export helpers
export const alertExportHeaders = [
  { key: 'timestamp' as const, label: 'Data/Hora' },
  { key: 'camera_name' as const, label: 'Câmera' },
  { key: 'type' as const, label: 'Tipo' },
  { key: 'severity' as const, label: 'Severidade' },
  { key: 'message' as const, label: 'Mensagem' },
  { key: 'is_read' as const, label: 'Lido' },
];

export const cameraExportHeaders = [
  { key: 'name' as const, label: 'Nome' },
  { key: 'location' as const, label: 'Localização' },
  { key: 'status' as const, label: 'Status' },
  { key: 'detected_people' as const, label: 'Pessoas Detectadas' },
  { key: 'alerts_count' as const, label: 'Alertas' },
];

export function exportAlerts(alerts: ExportableAlert[], format: 'csv' | 'pdf') {
  const filename = `alertas_${format === 'csv' ? new Date().toISOString().split('T')[0] : ''}`;

  if (format === 'csv') {
    exportToCSV(alerts, filename, alertExportHeaders);
  } else {
    exportToPDF(alerts, filename, 'Relatório de Alertas', alertExportHeaders);
  }
}

export function exportCameras(cameras: ExportableCamera[], format: 'csv' | 'pdf') {
  const filename = `cameras_${format === 'csv' ? new Date().toISOString().split('T')[0] : ''}`;

  if (format === 'csv') {
    exportToCSV(cameras, filename, cameraExportHeaders);
  } else {
    exportToPDF(cameras, filename, 'Relatório de Câmeras', cameraExportHeaders);
  }
}
