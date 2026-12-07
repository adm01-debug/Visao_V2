/**
 * Onda 126 - N-057: regras de tela das centrais de monitoramento.
 *
 * A logica pura fica aqui (e nao no componente) para que a validacao do
 * formulario, a previa do quadro SIA DC-09 e o resumo da fila tenham teste
 * proprio. `monitoringCenter.ts` continua sendo a fonte da verdade do
 * protocolo; este arquivo so orquestra o que a tela mostra.
 */
import {
  MONITORING_CENTER_POLICY,
  backoffSeconds,
  contactIdForEvent,
  formatContactIdFrame,
  isValidAccountCode,
} from './monitoringCenter';

export interface FormularioConta {
  label: string;
  provider: string;
  accountCode: string;
  partitionCode: string;
  receiverNumber: string;
  linePrefix: string;
  endpointUrl: string;
  eventKinds: string[];
  /** Estado da conta no momento do cadastro (a edicao usa o interruptor da lista). */
  enabled: boolean;
}

/** Mensagens em portugues, na ordem em que devem aparecer na tela. */
export function validarContaCentral(form: FormularioConta): string[] {
  const erros: string[] = [];
  if (!form.label.trim()) erros.push('De um nome para identificar a central.');
  if (!form.provider.trim()) erros.push('Escolha a receptora.');
  if (!isValidAccountCode(form.accountCode)) {
    erros.push('A conta deve ter de 4 a 6 digitos hexadecimais (0-9, A-F).');
  }
  if (!/^https?:\/\/[^\s]+$/i.test(form.endpointUrl.trim())) {
    erros.push('O endpoint precisa comecar com http:// ou https://.');
  }
  if (form.eventKinds.length === 0) {
    erros.push('Selecione ao menos um tipo de evento para despachar.');
  }
  const semCodigo = form.eventKinds.filter((kind) => contactIdForEvent(kind) === null);
  if (semCodigo.length > 0) {
    erros.push(`Sem codigo Contact ID para: ${semCodigo.join(', ')}.`);
  }
  const particao = form.partitionCode.trim();
  if (particao && !/^[0-9A-Fa-f]{1,2}$/.test(particao)) {
    erros.push('A particao aceita 1 ou 2 digitos hexadecimais.');
  }
  if (form.receiverNumber.trim() && !/^\d{1,6}$/.test(form.receiverNumber.trim())) {
    erros.push('O numero da receptora aceita ate 6 digitos.');
  }
  if (form.linePrefix.trim() && !/^\d{1,6}$/.test(form.linePrefix.trim())) {
    erros.push('O prefixo de linha aceita ate 6 digitos.');
  }
  return erros;
}

export interface ContaQuadro {
  accountCode: string;
  partitionCode: string;
  receiverNumber: string;
  linePrefix: string;
}

/**
 * Quadro exato que sera entregue a receptora para o evento escolhido.
 * Devolve `null` quando o evento nao tem codigo Contact ID mapeado.
 */
export function previaQuadro(
  conta: ContaQuadro,
  eventKind: string,
  sequence: number,
  at: Date,
  zoneCode = '000'
): string | null {
  const mapeamento = contactIdForEvent(eventKind);
  if (!mapeamento) return null;
  return formatContactIdFrame({
    accountCode: conta.accountCode,
    code: mapeamento.code,
    qualifier: mapeamento.qualifier,
    partitionCode: conta.partitionCode.trim() || '00',
    zoneCode: zoneCode.trim() || '000',
    sequence,
    receiverNumber: conta.receiverNumber.trim() || '0',
    linePrefix: conta.linePrefix.trim() || '0',
    at,
  });
}

/** Exibe os caracteres de controle do protocolo em vez de quebrar a linha. */
export function quadroVisivel(quadro: string): string {
  return quadro.replace(/\r/g, 'CR').replace(/\n/g, 'LF ').trim();
}

export interface DespachoFila {
  status: string;
  next_attempt_at: string;
  attempts: number;
}

export interface ResumoFila {
  total: number;
  pendentes: number;
  entregues: number;
  falharam: number;
  expirados: number;
  atrasados: number;
  proximaTentativaIso: string | null;
}

/** Contagem por estado + qual pendente vence primeiro + quantos ja venceram. */
export function resumoFila(itens: DespachoFila[], agora: Date): ResumoFila {
  const resumo: ResumoFila = {
    total: itens.length,
    pendentes: 0,
    entregues: 0,
    falharam: 0,
    expirados: 0,
    atrasados: 0,
    proximaTentativaIso: null,
  };
  const agoraMs = agora.getTime();
  let menorMs = Number.POSITIVE_INFINITY;
  for (const item of itens) {
    if (item.status === 'delivered') resumo.entregues += 1;
    else if (item.status === 'failed') resumo.falharam += 1;
    else if (item.status === 'expired') resumo.expirados += 1;
    else resumo.pendentes += 1;

    if (item.status === 'pending' || item.status === 'claimed') {
      const quando = Date.parse(item.next_attempt_at);
      if (!Number.isFinite(quando)) continue;
      if (quando <= agoraMs) resumo.atrasados += 1;
      if (quando < menorMs) {
        menorMs = quando;
        resumo.proximaTentativaIso = item.next_attempt_at;
      }
    }
  }
  return resumo;
}

const ROTULOS: Record<string, string> = {
  pending: 'Na fila',
  claimed: 'Em entrega',
  delivered: 'Entregue',
  failed: 'Falhou',
  expired: 'Expirado',
};

export function rotuloStatus(status: string): string {
  return ROTULOS[status] ?? status;
}

export type VarianteBadge = 'default' | 'secondary' | 'destructive' | 'outline';

export function varianteStatus(status: string): VarianteBadge {
  if (status === 'delivered') return 'default';
  if (status === 'failed') return 'destructive';
  if (status === 'expired') return 'outline';
  return 'secondary';
}

/** Recuo que a proxima tentativa vai esperar, em texto curto. */
export function descricaoRecuo(attempts: number): string {
  const segundos = backoffSeconds(attempts);
  if (segundos >= 60) {
    const minutos = Math.round(segundos / 60);
    return `${minutos} min`;
  }
  return `${segundos} s`;
}

export interface EnfileiramentoVeredito {
  enfileirado: boolean;
  mensagem: string;
}

/**
 * Traduz o retorno de `enqueue_monitoring_center_event`.
 * A RPC responde `{queued:false, reason:'...'}` para evento nao assinado ou
 * deduplicado; mostrar isso como sucesso faria o operador achar que o teste
 * passou quando nada foi enfileirado.
 */
export function interpretarEnfileiramento(resposta: unknown): EnfileiramentoVeredito {
  const dados = (resposta ?? {}) as { queued?: unknown; reason?: unknown };
  if (dados.queued === true) {
    return {
      enfileirado: true,
      mensagem: 'Evento aceito na fila. A rotina de despacho entrega em ate 1 minuto.',
    };
  }
  const motivo = typeof dados.reason === 'string' ? dados.reason : 'sem_motivo';
  const minutosDedupe = Math.round(MONITORING_CENTER_POLICY.dedupeWindowSeconds / 60);
  const mensagens: Record<string, string> = {
    unknown_account: 'A central nao existe mais. Atualize a lista.',
    account_disabled: 'A central esta desligada; ligue-a antes de testar.',
    unmapped_event: 'Este evento nao tem codigo Contact ID mapeado.',
    event_not_subscribed: 'Esta central nao assina esse tipo de evento.',
    deduplicated: `O mesmo evento ja estava na fila (deduplicacao de ${minutosDedupe} min).`,
  };
  return { enfileirado: false, mensagem: mensagens[motivo] ?? `Nao enfileirado (${motivo}).` };
}

/** Formata um instante ISO para a tabela; tolera nulo. */
export function horaCurta(iso: string | null): string {
  if (!iso) return '-';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '-';
  return new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' });
}
