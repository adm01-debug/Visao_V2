/**
 * Templates de e-mail do Resend (`tmpl_alert_v1`, `tmpl_report_v1`).
 *
 * O `docs/INTEGRATIONS.md` prometia dois templates; ate aqui o HTML era montado
 * a mao dentro de `send-alert-notification`, sem escape — nome de camera com
 * `<` ou mensagem com `&` quebravam o layout e permitiam injecao de markup.
 * Aqui o HTML e o texto puro nascem do mesmo payload, sempre escapados.
 */

export const EMAIL_TEMPLATE_IDS = {
  alert: 'tmpl_alert_v1',
  report: 'tmpl_report_v1',
} as const;

export type EmailTemplateId = (typeof EMAIL_TEMPLATE_IDS)[keyof typeof EMAIL_TEMPLATE_IDS];

export interface RenderedEmail {
  templateId: EmailTemplateId;
  subject: string;
  html: string;
  text: string;
}

const SEVERITY_COLORS: Record<string, string> = {
  low: '#3B82F6',
  medium: '#F59E0B',
  high: '#F97316',
  critical: '#EF4444',
};

export const SEVERITY_LABELS: Record<string, string> = {
  low: 'BAIXA',
  medium: 'MEDIA',
  high: 'ALTA',
  critical: 'CRITICA',
};

/** Escapa texto livre para interpolar em HTML sem quebrar estrutura. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** So aceita URL http(s) absoluta; qualquer outra coisa vira `null`. */
export function safeUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.trim() === '') return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function formatWhen(iso: unknown): string {
  const date = new Date(String(iso ?? ''));
  if (Number.isNaN(date.getTime())) return 'data desconhecida';
  return date.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

function severityKey(severity: unknown): keyof typeof SEVERITY_COLORS {
  const key = String(severity ?? '').toLowerCase();
  return key in SEVERITY_COLORS ? (key as keyof typeof SEVERITY_COLORS) : 'medium';
}

function layout(titulo: string, cor: string, corpo: string): string {
  return `<div style="font-family: Arial, Helvetica, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
  <div style="background: ${cor}; color: #ffffff; padding: 20px; text-align: center;">
    <h1 style="margin: 0; font-size: 20px;">${titulo}</h1>
  </div>
  <div style="padding: 20px; background: #f9fafb; color: #111827; font-size: 14px; line-height: 1.5;">
${corpo}
  </div>
  <div style="padding: 12px 20px; color: #6b7280; font-size: 12px; text-align: center;">
    VISAO — monitoramento de cameras. Este aviso foi gerado automaticamente.
  </div>
</div>`;
}

export interface AlertEmailInput {
  severity: string;
  cameraName: string;
  type: string;
  message: string;
  timestamp: string;
  snapshotUrl?: string | null;
}

export function renderAlertEmail(input: AlertEmailInput): RenderedEmail {
  const severity = severityKey(input.severity);
  const label = SEVERITY_LABELS[severity];
  const cor = SEVERITY_COLORS[severity];
  const camera = input.cameraName ?? 'camera';
  const quando = formatWhen(input.timestamp);
  const imagen = safeUrl(input.snapshotUrl);

  const linhas: Array<[string, string]> = [
    ['Camera', String(camera)],
    ['Tipo', String(input.type ?? '')],
    ['Mensagem', String(input.message ?? '')],
    ['Data/Hora', quando],
  ];

  const corpo =
    `    <p style="margin: 0 0 12px 0;"><strong>Severidade:</strong> ${label}</p>\n` +
    linhas
      .map(
        ([rotulo, valor]) =>
          `    <p style="margin: 0 0 8px 0;"><strong>${escapeHtml(rotulo)}:</strong> ${escapeHtml(valor)}</p>`
      )
      .join('\n') +
    (imagen
      ? `\n    <p style="margin: 16px 0 0 0;"><img src="${escapeHtml(imagen)}" alt="Snapshot" style="max-width: 100%; border-radius: 8px;" /></p>`
      : '');

  return {
    templateId: EMAIL_TEMPLATE_IDS.alert,
    subject: `[${label}] Alerta VISAO - ${camera}`,
    html: layout('ALERTA VISAO', cor, corpo),
    text:
      `ALERTA VISAO\n\nSeveridade: ${label}\n` +
      linhas.map(([rotulo, valor]) => `${rotulo}: ${valor}`).join('\n'),
  };
}

/** Texto do numero no e-mail; `null` avisa que a leitura falhou. */
function rotuloNumero(valor: number | null | undefined): string {
  return typeof valor === 'number' && Number.isFinite(valor)
    ? String(valor)
    : 'nao foi possivel ler';
}

export interface ReportEmailInput {
  periodLabel: string;
  generatedAt: string;
  /**
   * Numeros do relatorio. `null` = a contagem falhou: a linha sai com
   * "nao foi possivel ler" em vez de 0, para nao passar dia ruim por tranquilo.
   */
  camerasTotal: number | null;
  camerasOnline: number | null;
  camerasOffline: number | null;
  alertsTotal: number | null;
  alertsBySeverity: Record<string, number | null>;
  deliveries: { sent: number | null; failed: number | null; pending: number | null };
  highlights?: string[];
  /**
   * E061: comparacao com o periodo anterior (fechamento mensal). Ausente no
   * relatorio de janela em horas, que continua igual.
   */
  comparison?: ReportEmailComparison;
}

export interface ReportEmailComparison {
  /** "outubro de 2026" */
  periodLabel: string;
  alertsTotal: number | null;
  /** Variacao dos alertas em %, `null` quando o mes anterior estava zerado. */
  alertsVariationPct: number | null;
}

/** "12%" / "+12%" / "-8%" — sinal explicito para nao passar queda por alta. */
function rotuloVariacao(valor: number | null | undefined): string {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return 'sem base no mes anterior';
  const sinal = valor > 0 ? '+' : '';
  return `${sinal}${valor}%`;
}

export function renderReportEmail(input: ReportEmailInput): RenderedEmail {
  const gerado = formatWhen(input.generatedAt);
  const severidades = Object.keys(SEVERITY_COLORS)
    .map((chave) => [chave, Number(input.alertsBySeverity?.[chave] ?? 0)] as const)
    .filter(([, total]) => total > 0)
    .map(
      ([chave, total]) =>
        `    <li>${escapeHtml(SEVERITY_LABELS[chave])}: <strong>${total}</strong></li>`
    );

  const corpo =
    `    <p style="margin: 0 0 12px 0;"><strong>Periodo:</strong> ${escapeHtml(input.periodLabel)}</p>\n` +
    `    <p style="margin: 0 0 12px 0;"><strong>Gerado em:</strong> ${escapeHtml(gerado)}</p>\n` +
    `    <h2 style="font-size: 15px; margin: 16px 0 8px 0;">Cameras</h2>\n` +
    `    <ul style="margin: 0 0 12px 18px; padding: 0;">\n` +
    `      <li>Total: <strong>${rotuloNumero(input.camerasTotal)}</strong></li>\n` +
    `      <li>Online: <strong>${rotuloNumero(input.camerasOnline)}</strong></li>\n` +
    `      <li>Offline: <strong>${rotuloNumero(input.camerasOffline)}</strong></li>\n` +
    `    </ul>\n` +
    `    <h2 style="font-size: 15px; margin: 16px 0 8px 0;">Alertas</h2>\n` +
    `    <ul style="margin: 0 0 12px 18px; padding: 0;">\n` +
    `      <li>Total: <strong>${rotuloNumero(input.alertsTotal)}</strong></li>\n` +
    (severidades.length ? severidades.join('\n') + '\n' : '') +
    `    </ul>\n` +
    `    <h2 style="font-size: 15px; margin: 16px 0 8px 0;">Entregas das centrais</h2>\n` +
    `    <ul style="margin: 0 0 12px 18px; padding: 0;">\n` +
    `      <li>Enviadas: <strong>${rotuloNumero(input.deliveries?.sent)}</strong></li>\n` +
    `      <li>Falhas: <strong>${rotuloNumero(input.deliveries?.failed)}</strong></li>\n` +
    `      <li>Na fila: <strong>${rotuloNumero(input.deliveries?.pending)}</strong></li>\n` +
    `    </ul>` +
    ((input.comparison ?? null)
      ? `\n    <h2 style="font-size: 15px; margin: 16px 0 8px 0;">Comparacao com ${escapeHtml(input.comparison!.periodLabel)}</h2>\n` +
        `    <ul style="margin: 0 0 12px 18px; padding: 0;">\n` +
        `      <li>Alertas no mes anterior: <strong>${rotuloNumero(input.comparison!.alertsTotal)}</strong></li>\n` +
        `      <li>Variacao: <strong>${escapeHtml(rotuloVariacao(input.comparison!.alertsVariationPct))}</strong></li>\n` +
        `    </ul>`
      : '') +
    ((input.highlights ?? []).length
      ? `\n    <h2 style="font-size: 15px; margin: 16px 0 8px 0;">Destaques</h2>\n    <ul style="margin: 0 0 12px 18px; padding: 0;">\n` +
        (input.highlights ?? []).map((item) => `      <li>${escapeHtml(item)}</li>`).join('\n') +
        '\n    </ul>'
      : '');

  const texto = [
    `Relatorio VISAO - ${input.periodLabel}`,
    `Gerado em: ${gerado}`,
    '',
    `Cameras: ${rotuloNumero(input.camerasTotal)} (online ${rotuloNumero(input.camerasOnline)}, offline ${rotuloNumero(input.camerasOffline)})`,
    `Alertas: ${rotuloNumero(input.alertsTotal)}`,
    ...Object.keys(SEVERITY_COLORS)
      .filter((chave) => Number(input.alertsBySeverity?.[chave] ?? 0) > 0)
      .map(
        (chave) => `  ${SEVERITY_LABELS[chave]}: ${Number(input.alertsBySeverity?.[chave] ?? 0)}`
      ),
    `Centrais: ${rotuloNumero(input.deliveries?.sent)} enviadas, ${rotuloNumero(input.deliveries?.failed)} falhas, ${rotuloNumero(input.deliveries?.pending)} na fila`,
    ...(input.comparison
      ? [
          `Comparacao com ${input.comparison.periodLabel}: ${rotuloNumero(input.comparison.alertsTotal)} alertas (${rotuloVariacao(input.comparison.alertsVariationPct)})`,
        ]
      : []),
  ].join('\n');

  return {
    templateId: EMAIL_TEMPLATE_IDS.report,
    subject: `Relatorio VISAO - ${input.periodLabel}`,
    html: layout('RESUMO VISAO', '#111827', corpo),
    text: texto,
  };
}
